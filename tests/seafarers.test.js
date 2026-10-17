import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSeafarersStandardBoard,
  createSeafarersRandomBoard,
  isSeafarersBoard,
  isSeaEdge,
  isCoastalEdge,
  isInlandEdge,
  isEdgeBlockedByPirate
} from '../src/game/board.js';
import { CatanEngine, GAME_PHASES } from '../src/game/engine.js';
import { validateShipPlacement, validateShipMovement, isOpenShip } from '../src/game/rules.js';

test('Seafarers Board Geometry & Setup', () => {
  const board = createSeafarersStandardBoard();
  assert.equal(isSeafarersBoard(board), true);
  assert.equal(Object.keys(board.hexes).length, 48);
  assert.ok(board.robberHexId, 'Robber must be placed');
  assert.ok(board.pirateHexId, 'Pirate must be placed');
  assert.equal(board.hexes[board.pirateHexId].terrain, 'sea');
  assert.equal(board.hexes[board.robberHexId].terrain, 'desert');

  // Verify Gold Fields exist
  const goldHexes = Object.values(board.hexes).filter(h => h.terrain === 'gold_field');
  assert.equal(goldHexes.length, 2, 'Should have 2 gold fields');

  // Verify Ports
  assert.equal(Object.keys(board.ports).length, 9, 'Should have 9 coastal ports on main island');

  // Random board
  const randomBoard = createSeafarersRandomBoard();
  assert.equal(Object.keys(randomBoard.hexes).length, 48);
  assert.ok(randomBoard.pirateHexId);
});

test('Seafarers Initial Setup: Coastal Settlement & Ship Placement', () => {
  const players = [
    { id: 'p1', name: 'Alice', color: { hex: '#e74c3c' } },
    { id: 'p2', name: 'Bob', color: { hex: '#3498db' } }
  ];

  const engine = new CatanEngine(players, { gameMode: 'seafarers', randomizeTurnOrder: false });
  assert.equal(engine.gameMode, 'seafarers');
  assert.equal(engine.isSeafarers, true);
  assert.equal(engine.targetVictoryPoints, 12);
  assert.equal(engine.players.p1.pieces.shipsRemaining, 15);

  // Find a coastal vertex on the main island that touches a sea edge
  const coastalVertexId = Object.keys(engine.board.vertices).find(vId => {
    const vertex = engine.board.vertices[vId];
    return vertex.adjacentHexIds.some(hId => engine.board.hexes[hId]?.terrain === 'sea') &&
           vertex.adjacentHexIds.some(hId => engine.board.hexes[hId]?.islandId === 'main');
  });
  assert.ok(coastalVertexId, 'Coastal vertex found');

  // P1 builds coastal settlement
  const resSet = engine.setupBuildSettlement('p1', coastalVertexId);
  assert.equal(resSet.success, true);
  assert.equal(engine.setupStep, 'ROAD');

  // Find an adjacent edge that touches sea
  const coastalEdgeId = engine.board.vertices[coastalVertexId].adjacentEdgeIds.find(eId => isSeaEdge(engine.board, eId));
  assert.ok(coastalEdgeId, 'Coastal edge found');

  // P1 builds ship instead of road
  const resShip = engine.setupBuildShip('p1', coastalEdgeId);
  assert.equal(resShip.success, true);
  assert.equal(engine.players.p1.pieces.shipsRemaining, 14);
  assert.equal(engine.board.edges[coastalEdgeId].ship.playerId, 'p1');
});

test('Seafarers Ship Building, Movement & Blockade Rules', () => {
  const players = [
    { id: 'p1', name: 'Alice', color: { hex: '#e74c3c' } },
    { id: 'p2', name: 'Bob', color: { hex: '#3498db' } }
  ];

  const engine = new CatanEngine(players, { gameMode: 'seafarers', randomizeTurnOrder: false });
  engine.phase = GAME_PHASES.TURN_MAIN;
  engine.currentTurnIndex = 0; // p1 turn

  // Give resources to P1
  engine.players.p1.resources = { wood: 5, sheep: 5, clay: 5, wheat: 5, ore: 5 };

  // Place a settlement on coast
  const coastalVertexId = Object.keys(engine.board.vertices).find(vId => {
    const vertex = engine.board.vertices[vId];
    return vertex.adjacentHexIds.some(hId => engine.board.hexes[hId]?.terrain === 'sea') &&
           vertex.adjacentHexIds.some(hId => engine.board.hexes[hId]?.islandId === 'main');
  });
  engine.board.vertices[coastalVertexId].building = { playerId: 'p1', type: 'settlement', color: '#e74c3c' };

  // 1. Cannot build ship deep inland
  const inlandEdgeId = Object.keys(engine.board.edges).find(eId => isInlandEdge(engine.board, eId));
  if (inlandEdgeId) {
    const resInland = engine.buildShip('p1', inlandEdgeId);
    assert.equal(resInland.success, false, 'Ship cannot be built inland');
  }

  // 2. Build ship connected to coastal settlement
  const adjSeaEdges = engine.board.vertices[coastalVertexId].adjacentEdgeIds.filter(eId => isSeaEdge(engine.board, eId));
  const shipEdge1 = adjSeaEdges[0];
  const build1 = engine.buildShip('p1', shipEdge1);
  assert.equal(build1.success, true);
  assert.equal(engine.board.edges[shipEdge1].ship.playerId, 'p1');
  assert.equal(engine.players.p1.pieces.shipsRemaining, 14);

  // 3. Cannot move a ship built in the current turn
  if (adjSeaEdges.length > 1) {
    const shipEdge2 = adjSeaEdges[1];
    const moveBuilt = engine.moveShip('p1', shipEdge1, shipEdge2);
    assert.equal(moveBuilt.success, false, 'Cannot move ship built in current turn');
  }

  // Simulate next turn: ship is no longer builtThisTurn
  engine.board.edges[shipEdge1].ship.builtThisTurn = false;
  engine.shipMovedThisTurn = false;

  // Now move the open ship to another valid edge
  if (adjSeaEdges.length > 1) {
    const shipEdge2 = adjSeaEdges[1];
    const moveRes = engine.moveShip('p1', shipEdge1, shipEdge2);
    assert.equal(moveRes.success, true);
    assert.equal(engine.board.edges[shipEdge1].ship, null);
    assert.equal(engine.board.edges[shipEdge2].ship.playerId, 'p1');
    assert.equal(engine.shipMovedThisTurn, true);

    // Cannot move a second time in the same turn
    const moveAgain = engine.moveShip('p1', shipEdge2, shipEdge1);
    assert.equal(moveAgain.success, false, 'Max 1 ship move per turn');
  }
});

test('Seafarers Pirate Movement & Stealing', () => {
  const players = [
    { id: 'p1', name: 'Alice', color: { hex: '#e74c3c' } },
    { id: 'p2', name: 'Bob', color: { hex: '#3498db' } }
  ];

  const engine = new CatanEngine(players, { gameMode: 'seafarers', randomizeTurnOrder: false });
  engine.phase = GAME_PHASES.TURN_ROBBER_MOVE;
  engine.currentTurnIndex = 0; // p1 turn

  // Give resources to Bob
  engine.players.p2.resources.wood = 2;

  // Place a ship for Bob on an edge adjacent to a sea hex
  const targetSeaHex = Object.values(engine.board.hexes).find(h => h.terrain === 'sea' && h.id !== engine.board.pirateHexId);
  assert.ok(targetSeaHex, 'Sea hex found');
  const targetEdgeId = targetSeaHex.edgeIds[0];
  engine.board.edges[targetEdgeId].ship = { playerId: 'p2', color: '#3498db' };

  // Alice moves Pirate to targetSeaHex
  const moveRes = engine.movePirate('p1', targetSeaHex.id);
  assert.equal(moveRes.success, true);
  assert.equal(engine.board.pirateHexId, targetSeaHex.id);
  assert.equal(engine.board.hexes[targetSeaHex.id].hasPirate, true);
  assert.equal(moveRes.mustSteal, true);
  assert.equal(moveRes.victims[0].id, 'p2');

  // Alice steals from Bob
  const stealRes = engine.stealResource('p1', 'p2');
  assert.equal(stealRes.success, true);
  assert.equal(stealRes.stolenResource, 'wood');
  assert.equal(engine.players.p1.resources.wood, 1);
  assert.equal(engine.players.p2.resources.wood, 1);

  // Pirate blockades ship building on that edge
  assert.equal(isEdgeBlockedByPirate(engine.board, targetEdgeId), true);
});

test('Seafarers Gold Field Claiming & Foreign Island Discovery Bonus', () => {
  const players = [
    { id: 'p1', name: 'Alice', color: { hex: '#e74c3c' } },
    { id: 'p2', name: 'Bob', color: { hex: '#3498db' } }
  ];

  const engine = new CatanEngine(players, { gameMode: 'seafarers', randomizeTurnOrder: false });

  // 1. Test Gold Field
  const goldHex = Object.values(engine.board.hexes).find(h => h.terrain === 'gold_field');
  assert.ok(goldHex, 'Gold field found');
  goldHex.diceNumber = 5;

  // Place Alice settlement adjacent to Gold Field
  const goldVertexId = goldHex.vertexIds[0];
  engine.board.vertices[goldVertexId].building = { playerId: 'p1', type: 'settlement', color: '#e74c3c' };

  // Trigger roll of 5
  engine.phase = GAME_PHASES.TURN_ROLL;
  // Mock random to roll 5 (2 + 3)
  const origRandom = Math.random;
  let count = 0;
  Math.random = () => {
    count++;
    if (count === 1) return 1 / 6; // d1 = 2
    if (count === 2) return 2 / 6; // d2 = 3
    return 0.5;
  };
  const rollRes = engine.rollDice('p1');
  Math.random = origRandom;

  assert.equal(rollRes.sum, 5);
  assert.ok(engine.pendingGoldClaims.length > 0, 'Pending gold claim generated');
  assert.equal(engine.pendingGoldClaims[0].playerId, 'p1');
  assert.equal(engine.pendingGoldClaims[0].count, 1);

  // Alice claims 1 ore
  const claimRes = engine.claimGoldResource('p1', {
    claimId: engine.pendingGoldClaims[0].id,
    resources: { ore: 1 }
  });
  assert.equal(claimRes.success, true);
  assert.equal(engine.players.p1.resources.ore, 1);
  assert.equal(engine.pendingGoldClaims.length, 0);

  // 2. Test Foreign Island Discovery (+2 Special VP)
  // Find a vertex on a foreign island not violating distance rule with goldVertexId
  const foreignVertexId = Object.keys(engine.board.vertices).find(vId => {
    if (vId === goldVertexId || engine.board.vertices[goldVertexId]?.adjacentVertexIds.includes(vId)) return false;
    const v = engine.board.vertices[vId];
    return v.adjacentHexIds.some(hId => {
      const h = engine.board.hexes[hId];
      return h && h.islandId && h.islandId !== 'main';
    });
  });
  assert.ok(foreignVertexId, 'Foreign vertex found');

  // Place connecting ship to make placement valid
  const adjEdge = engine.board.vertices[foreignVertexId].adjacentEdgeIds[0];
  engine.board.edges[adjEdge].ship = { playerId: 'p1', color: '#e74c3c' };

  // Give resources to build settlement
  engine.players.p1.resources = { wood: 1, clay: 1, sheep: 1, wheat: 1 };
  engine.phase = GAME_PHASES.TURN_MAIN;

  const buildRes = engine.buildSettlement('p1', foreignVertexId);
  assert.equal(buildRes.success, true);
  assert.equal(engine.players.p1.foreignIslandsSettled.length, 1);

  // Check victory points: 2 settlements (2 VP) + 2 VP island discovery chit = 4 VP
  assert.equal(engine.players.p1.publicVictoryPoints, 4);
  assert.equal(engine.players.p1.totalVictoryPoints, 4);
});
