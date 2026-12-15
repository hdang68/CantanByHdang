import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSeafarersStandardBoard,
  createSeafarersRandomBoard,
  createFourIslandsStandardBoard,
  createFourIslandsRandomBoard,
  createFogIslandsStandardBoard,
  createFogIslandsRandomBoard,
  createThroughTheDesertStandardBoard,
  createThroughTheDesertRandomBoard,
  isSeafarersBoard,
  isSeaEdge,
  isCoastalEdge,
  isInlandEdge,
  isEdgeBlockedByPirate,
  SCENARIOS,
  getIslandDisplayName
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
  assert.equal(engine.targetVictoryPoints, 14);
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

test('Seafarers Scenario 2: The Four Islands Board Topology & Ports', () => {
  const board = createFourIslandsStandardBoard();
  assert.equal(isSeafarersBoard(board), true);
  assert.equal(board.scenario, 'the_four_islands');

  // Verify 4 distinct islands (20 land hexes) + 29 sea hexes
  const landHexes = Object.values(board.hexes).filter(h => h.islandId);
  const seaHexes = Object.values(board.hexes).filter(h => h.terrain === 'sea');
  assert.equal(landHexes.length, 20, 'Should have 20 land hexes across 4 islands');
  assert.equal(seaHexes.length, 29, 'Should have 29 sea hexes in standard setup');

  // Verify Pirate on central sea crossroads (q: 0, r: 0)
  assert.ok(board.pirateHexId, 'Pirate must be placed');
  const pirateHex = board.hexes[board.pirateHexId];
  assert.equal(pirateHex.coord.q, 0);
  assert.equal(pirateHex.coord.r, 0);
  assert.equal(pirateHex.terrain, 'sea');

  // Verify Robber on Desert
  assert.ok(board.robberHexId, 'Robber must be placed');
  const robberHex = board.hexes[board.robberHexId];
  assert.equal(robberHex.terrain, 'desert');

  // Verify 4 distinct island groups (NW, NE, SW, SE)
  const nwHexes = Object.values(board.hexes).filter(h => h.islandId === 'island_nw');
  const neHexes = Object.values(board.hexes).filter(h => h.islandId === 'island_ne');
  const swHexes = Object.values(board.hexes).filter(h => h.islandId === 'island_sw');
  const seHexes = Object.values(board.hexes).filter(h => h.islandId === 'island_se');
  assert.equal(nwHexes.length, 5);
  assert.equal(neHexes.length, 5);
  assert.equal(swHexes.length, 5);
  assert.equal(seHexes.length, 5);

  // Verify 9 coastal ports properly assigned without vertex overlap
  assert.equal(board.ports.length, 9, 'Should have 9 coastal ports');
  const portVertexIds = new Set();
  board.ports.forEach(port => {
    port.vertexIds.forEach(vId => {
      assert.ok(!portVertexIds.has(vId), `Port vertex collision detected: ${vId}`);
      portVertexIds.add(vId);
    });
  });

  // Verify random board for Scenario 2
  const randomBoard = createFourIslandsRandomBoard();
  assert.equal(Object.keys(randomBoard.hexes).length, 49);
  assert.ok(randomBoard.pirateHexId);
  assert.ok(randomBoard.robberHexId);
});

test('Seafarers Scenario 2: Home Islands Setup and Foreign Island Victory Points Rule', () => {
  const players = [
    { id: 'p1', name: 'Alice', color: { hex: '#e74c3c' } },
    { id: 'p2', name: 'Bob', color: { hex: '#3498db' } }
  ];

  const engine = new CatanEngine(players, {
    gameMode: 'seafarers',
    scenario: 'the_four_islands',
    randomizeTurnOrder: false
  });

  assert.equal(engine.gameMode, 'seafarers');
  assert.equal(engine.scenario, 'the_four_islands');
  assert.equal(engine.targetVictoryPoints, 13);

  // Find vertices on each island
  const findIslandVertex = (islandId) => {
    return Object.keys(engine.board.vertices).find(vId => {
      const v = engine.board.vertices[vId];
      return v.adjacentHexIds.some(hId => engine.board.hexes[hId]?.islandId === islandId);
    });
  };

  const vNW = findIslandVertex('island_nw');
  const vNE = findIslandVertex('island_ne');
  const vSW = findIslandVertex('island_sw');
  const vSE = findIslandVertex('island_se');

  assert.ok(vNW && vNE && vSW && vSE, 'Vertices found on all 4 islands');

  // ROUND 1: Alice places on NW
  const r1Alice = engine.setupBuildSettlement('p1', vNW);
  assert.equal(r1Alice.success, true);
  // In setup phase, Alice should NOT get foreign island bonus
  assert.deepEqual(engine.players.p1.foreignIslandsSettled, []);
  assert.deepEqual(engine.players.p1.homeIslands, ['island_nw']);

  const eNW = engine.board.vertices[vNW].adjacentEdgeIds[0];
  engine.setupBuildRoad('p1', eNW);

  // Bob places on SW
  const r1Bob = engine.setupBuildSettlement('p2', vSW);
  assert.equal(r1Bob.success, true);
  assert.deepEqual(engine.players.p2.foreignIslandsSettled, []);
  assert.deepEqual(engine.players.p2.homeIslands, ['island_sw']);

  const eSW = engine.board.vertices[vSW].adjacentEdgeIds[0];
  engine.setupBuildRoad('p2', eSW);

  // ROUND 2 (Reverse order: Bob -> Alice)
  // Bob places on SW again (same island) -> Bob has 1 home island: ['island_sw']
  const vSW2 = Object.keys(engine.board.vertices).find(vId => {
    if (vId === vSW || engine.board.vertices[vSW].adjacentVertexIds.includes(vId)) return false;
    const v = engine.board.vertices[vId];
    return v.adjacentHexIds.some(hId => engine.board.hexes[hId]?.islandId === 'island_sw');
  });
  const r2Bob = engine.setupBuildSettlement('p2', vSW2);
  assert.equal(r2Bob.success, true);
  assert.deepEqual(engine.players.p2.homeIslands, ['island_sw']);

  const eSW2 = engine.board.vertices[vSW2].adjacentEdgeIds[0];
  engine.setupBuildRoad('p2', eSW2);

  // Alice places on NE (second island) -> Alice has 2 home islands: ['island_nw', 'island_ne']
  const r2Alice = engine.setupBuildSettlement('p1', vNE);
  assert.equal(r2Alice.success, true);
  assert.deepEqual(engine.players.p1.foreignIslandsSettled, []);
  assert.deepEqual(engine.players.p1.homeIslands, ['island_nw', 'island_ne']);

  const eNE = engine.board.vertices[vNE].adjacentEdgeIds[0];
  engine.setupBuildRoad('p1', eNE);

  // Setup phase complete -> Game starts
  assert.equal(engine.phase, GAME_PHASES.TURN_ROLL);

  // MAIN PHASE: Test Foreign Island Colonization (+2 Special VP)
  engine.phase = GAME_PHASES.TURN_MAIN;
  engine.currentTurnIndex = 0; // Alice turn

  // Alice builds a new settlement on SE (Foreign Island for Alice!)
  // Prepare connecting ship and resources
  const eSE = engine.board.vertices[vSE].adjacentEdgeIds[0];
  engine.board.edges[eSE].ship = { playerId: 'p1', color: '#e74c3c' };
  engine.players.p1.resources = { wood: 1, clay: 1, sheep: 1, wheat: 1 };

  const buildResAlice = engine.buildSettlement('p1', vSE);
  assert.equal(buildResAlice.success, true);
  assert.deepEqual(engine.players.p1.foreignIslandsSettled, ['island_se']);
  // Alice VP: 3 settlements (3 VP) + 1 foreign island (2 VP) = 5 VP
  assert.equal(engine.players.p1.publicVictoryPoints, 5);

  // Alice builds a second settlement on the SAME foreign island (SE) -> NO extra discovery bonus
  const vSE2 = Object.keys(engine.board.vertices).find(vId => {
    if (vId === vSE || engine.board.vertices[vSE].adjacentVertexIds.includes(vId)) return false;
    const v = engine.board.vertices[vId];
    return v.adjacentHexIds.some(hId => engine.board.hexes[hId]?.islandId === 'island_se');
  });
  const eSE2 = engine.board.vertices[vSE2].adjacentEdgeIds[0];
  engine.board.edges[eSE2].ship = { playerId: 'p1', color: '#e74c3c' };
  engine.players.p1.resources = { wood: 1, clay: 1, sheep: 1, wheat: 1 };

  const buildResAlice2 = engine.buildSettlement('p1', vSE2);
  assert.equal(buildResAlice2.success, true);
  assert.deepEqual(engine.players.p1.foreignIslandsSettled, ['island_se']);
  // Alice VP: 4 settlements (4 VP) + 1 foreign island (2 VP) = 6 VP
  assert.equal(engine.players.p1.publicVictoryPoints, 6);
});

test('Scenario 4 (Through the Desert): Board Topology & Setup', () => {
  const board = createThroughTheDesertStandardBoard();
  assert.equal(isSeafarersBoard(board), true);
  assert.equal(board.scenario, SCENARIOS.THROUGH_THE_DESERT);
  assert.equal(Object.keys(board.hexes).length, 58, 'Should have exactly 58 hexes');

  // Verify robber on center desert (2, -1) and pirate on south sea (1, 4)
  assert.ok(board.robberHexId, 'Robber must be placed');
  assert.ok(board.pirateHexId, 'Pirate must be placed');
  const robberHex = board.hexes[board.robberHexId];
  const pirateHex = board.hexes[board.pirateHexId];
  assert.equal(robberHex.terrain, 'desert');
  assert.equal(robberHex.coord.q, 2);
  assert.equal(robberHex.coord.r, -1);
  assert.equal(pirateHex.terrain, 'sea');
  assert.equal(pirateHex.coord.q, 1);
  assert.equal(pirateHex.coord.r, 4);

  // Verify 9 coastal ports on main island
  assert.equal(Object.keys(board.ports).length, 9, 'Should have 9 coastal ports');

  // Verify island categories
  const islands = new Set(Object.values(board.hexes).map(h => h.islandId).filter(Boolean));
  assert.ok(islands.has('main'));
  assert.ok(islands.has('strip_ne'));
  assert.ok(islands.has('island_sw'));
  assert.ok(islands.has('island_sc'));
  assert.ok(islands.has('island_se'));

  // Verify random board generation
  const randomBoard = createThroughTheDesertRandomBoard();
  assert.equal(Object.keys(randomBoard.hexes).length, 58);
  assert.equal(randomBoard.scenario, SCENARIOS.THROUGH_THE_DESERT);

  // Verify red numbers (6, 8) are not adjacent on random board
  const hexesWithRed = Object.values(randomBoard.hexes).filter(h => h.number === 6 || h.number === 8);
  for (const h of hexesWithRed) {
    const neighborHexes = Object.values(randomBoard.hexes).filter(other => {
      if (other.id === h.id) return false;
      const dq = Math.abs(other.coord.q - h.coord.q);
      const dr = Math.abs(other.coord.r - h.coord.r);
      const ds = Math.abs((-other.coord.q - other.coord.r) - (-h.coord.q - h.coord.r));
      return dq <= 1 && dr <= 1 && ds <= 1;
    });
    for (const n of neighborHexes) {
      assert.notEqual(n.number, 6, `Hex ${h.id} (${h.number}) adjacent to hex ${n.id} (6)`);
      assert.notEqual(n.number, 8, `Hex ${h.id} (${h.number}) adjacent to hex ${n.id} (8)`);
    }
  }
});

test('Scenario 4 (Through the Desert): Setup Placement Restrictions & Foreign Area Colonization', () => {
  const players = [
    { id: 'p1', name: 'Alice', color: { hex: '#e74c3c' } },
    { id: 'p2', name: 'Bob', color: { hex: '#3498db' } }
  ];

  const engine = new CatanEngine(players, {
    gameMode: 'seafarers',
    scenario: 'through_the_desert',
    randomizeTurnOrder: false
  });

  assert.equal(engine.scenario, 'through_the_desert');
  assert.equal(engine.targetVictoryPoints, 14, 'Scenario 4 requires 14 VP to win');

  // Find a vertex on foreign land strip (strip_ne)
  const vStripNE = Object.keys(engine.board.vertices).find(vId => {
    const v = engine.board.vertices[vId];
    return v.adjacentHexIds.some(hId => engine.board.hexes[hId]?.islandId === 'strip_ne') &&
           !v.adjacentHexIds.some(hId => engine.board.hexes[hId]?.islandId === 'main');
  });
  assert.ok(vStripNE, 'Foreign strip_ne vertex found');

  // Find a vertex on Southwest Island (island_sw)
  const vIslandSW = Object.keys(engine.board.vertices).find(vId => {
    const v = engine.board.vertices[vId];
    return v.adjacentHexIds.some(hId => engine.board.hexes[hId]?.islandId === 'island_sw') &&
           !v.adjacentHexIds.some(hId => engine.board.hexes[hId]?.islandId === 'main');
  });
  assert.ok(vIslandSW, 'Foreign island_sw vertex found');

  // Find a vertex on Main Island (main)
  const vMain = Object.keys(engine.board.vertices).find(vId => {
    const v = engine.board.vertices[vId];
    return v.adjacentHexIds.some(hId => engine.board.hexes[hId]?.islandId === 'main') &&
           !v.adjacentHexIds.some(hId => ['strip_ne', 'island_sw', 'island_sc', 'island_se'].includes(engine.board.hexes[hId]?.islandId));
  });
  assert.ok(vMain, 'Main island vertex found');

  // RULE CHECK: Cannot place setup settlement on foreign areas
  const invalidRes1 = engine.setupBuildSettlement('p1', vStripNE);
  assert.equal(invalidRes1.success, false);
  assert.match(invalidRes1.error, /Đảo Chính/);

  const invalidRes2 = engine.setupBuildSettlement('p1', vIslandSW);
  assert.equal(invalidRes2.success, false);
  assert.match(invalidRes2.error, /Đảo Chính/);

  // Placing on main island succeeds
  const validRes = engine.setupBuildSettlement('p1', vMain);
  assert.equal(validRes.success, true);
  assert.equal(engine.setupStep, 'ROAD');

  // Build road adjacent to vMain
  const eMain = engine.board.vertices[vMain].adjacentEdgeIds[0];
  engine.setupBuildRoad('p1', eMain);

  // Setup Bob's first settlement
  const vMainBob = Object.keys(engine.board.vertices).find(vId => {
    if (vId === vMain || engine.board.vertices[vMain].adjacentVertexIds.includes(vId)) return false;
    const v = engine.board.vertices[vId];
    return v.adjacentHexIds.some(hId => engine.board.hexes[hId]?.islandId === 'main') &&
           !v.adjacentHexIds.some(hId => ['strip_ne', 'island_sw', 'island_sc', 'island_se'].includes(engine.board.hexes[hId]?.islandId));
  });
  engine.setupBuildSettlement('p2', vMainBob);
  engine.setupBuildRoad('p2', engine.board.vertices[vMainBob].adjacentEdgeIds[0]);

  // Reverse round: Bob 2nd settlement
  const vMainBob2 = Object.keys(engine.board.vertices).find(vId => {
    if (vId === vMain || vId === vMainBob ||
        engine.board.vertices[vMain].adjacentVertexIds.includes(vId) ||
        engine.board.vertices[vMainBob].adjacentVertexIds.includes(vId)) return false;
    const v = engine.board.vertices[vId];
    return v.adjacentHexIds.some(hId => engine.board.hexes[hId]?.islandId === 'main');
  });
  engine.setupBuildSettlement('p2', vMainBob2);
  engine.setupBuildRoad('p2', engine.board.vertices[vMainBob2].adjacentEdgeIds[0]);

  // Reverse round: Alice 2nd settlement
  const vMainAlice2 = Object.keys(engine.board.vertices).find(vId => {
    if (vId === vMain || vId === vMainBob || vId === vMainBob2 ||
        engine.board.vertices[vMain].adjacentVertexIds.includes(vId) ||
        engine.board.vertices[vMainBob].adjacentVertexIds.includes(vId) ||
        engine.board.vertices[vMainBob2].adjacentVertexIds.includes(vId)) return false;
    const v = engine.board.vertices[vId];
    return v.adjacentHexIds.some(hId => engine.board.hexes[hId]?.islandId === 'main');
  });
  engine.setupBuildSettlement('p1', vMainAlice2);
  engine.setupBuildRoad('p1', engine.board.vertices[vMainAlice2].adjacentEdgeIds[0]);

  // Setup complete -> Enter game
  assert.equal(engine.phase, GAME_PHASES.TURN_ROLL);

  // Transition to main phase to test colonization
  engine.phase = GAME_PHASES.TURN_MAIN;
  engine.currentTurnIndex = 0; // Alice
  // Alice initial VP = 2 (from 2 settlements)
  assert.equal(engine.players.p1.publicVictoryPoints, 2);

  // Alice connects and builds settlement on strip_ne
  const eStrip = engine.board.vertices[vStripNE].adjacentEdgeIds[0];
  engine.board.edges[eStrip].road = { playerId: 'p1', color: '#e74c3c' };
  engine.players.p1.resources = { wood: 1, clay: 1, sheep: 1, wheat: 1 };

  const buildResStrip = engine.buildSettlement('p1', vStripNE);
  assert.equal(buildResStrip.success, true);
  assert.deepEqual(engine.players.p1.foreignIslandsSettled, ['strip_ne']);
  // Alice VP: 3 settlements (3 VP) + 1 foreign area (2 VP) = 5 VP
  assert.equal(engine.players.p1.publicVictoryPoints, 5);

  // Alice connects and builds settlement on island_sw
  const eSW = engine.board.vertices[vIslandSW].adjacentEdgeIds[0];
  engine.board.edges[eSW].ship = { playerId: 'p1', color: '#e74c3c' };
  engine.players.p1.resources = { wood: 1, clay: 1, sheep: 1, wheat: 1 };

  const buildResSW = engine.buildSettlement('p1', vIslandSW);
  assert.equal(buildResSW.success, true);
  assert.deepEqual(engine.players.p1.foreignIslandsSettled, ['strip_ne', 'island_sw']);
  // Alice VP: 4 settlements (4 VP) + 2 foreign areas (4 VP) = 8 VP
  assert.equal(engine.players.p1.publicVictoryPoints, 8);
});

test('Scenario 3 (The Fog Islands): Board Topology & Setup', () => {
  const board = createFogIslandsStandardBoard();
  assert.equal(isSeafarersBoard(board), true);
  assert.equal(board.scenario, SCENARIOS.THE_FOG_ISLANDS);
  assert.equal(Object.keys(board.hexes).length, 42, 'Should have exactly 42 hexes');

  // Verify robber on SE Hills 12 and pirate on north sea (1, -3)
  assert.ok(board.robberHexId, 'Robber must be placed');
  assert.ok(board.pirateHexId, 'Pirate must be placed');
  const robberHex = board.hexes[board.robberHexId];
  const pirateHex = board.hexes[board.pirateHexId];
  assert.equal(robberHex.terrain, 'hills');
  assert.equal(robberHex.diceNumber, 12);
  assert.equal(pirateHex.terrain, 'sea');
  assert.equal(pirateHex.coord.q, 1);
  assert.equal(pirateHex.coord.r, -3);

  // Verify 9 coastal ports (4 on NW, 5 on SE)
  assert.equal(Object.keys(board.ports).length, 9, 'Should have 9 coastal ports');

  // Verify fog hexes count and initial hidden state
  const fogHexes = Object.values(board.hexes).filter(h => h.isFog);
  assert.equal(fogHexes.length, 12, 'Should have 12 fog hexes');
  fogHexes.forEach(h => {
    assert.equal(h.revealed, false);
    assert.equal(h.terrain, 'fog');
  });

  // Verify fog stack
  assert.equal(board.fogStack.length, 12, 'Fog stack should have 12 tiles');

  // Random board generation
  const randomBoard = createFogIslandsRandomBoard();
  assert.equal(Object.keys(randomBoard.hexes).length, 42);
  assert.equal(randomBoard.scenario, SCENARIOS.THE_FOG_ISLANDS);
  assert.equal(randomBoard.fogStack.length, 12);
});

test('Scenario 3 (The Fog Islands): Starting Placement & Fog Discovery Mechanics', () => {
  const players = [
    { id: 'p1', name: 'Alice', color: { hex: '#e74c3c' } },
    { id: 'p2', name: 'Bob', color: { hex: '#3498db' } }
  ];

  const engine = new CatanEngine(players, {
    gameMode: 'seafarers',
    scenario: 'the_fog_islands',
    randomizeTurnOrder: false
  });

  assert.equal(engine.scenario, 'the_fog_islands');
  assert.equal(engine.targetVictoryPoints, 12, 'Scenario 3 requires 12 VP to win');

  // Find vertex strictly on NW island
  const vNW = Object.keys(engine.board.vertices).find(vId => {
    const v = engine.board.vertices[vId];
    return v.adjacentHexIds.some(hId => engine.board.hexes[hId]?.islandId === 'island_nw') &&
           !v.adjacentHexIds.some(hId => engine.board.hexes[hId]?.islandId === 'island_fog');
  });
  assert.ok(vNW, 'NW vertex found');

  // Find vertex strictly on Fog hex
  const vFog = Object.keys(engine.board.vertices).find(vId => {
    const v = engine.board.vertices[vId];
    return v.adjacentHexIds.every(hId => engine.board.hexes[hId]?.islandId === 'island_fog');
  });
  if (vFog) {
    const invalidRes = engine.setupBuildSettlement('p1', vFog);
    assert.equal(invalidRes.success, false);
  }

  // Setup Alice on NW
  const res1 = engine.setupBuildSettlement('p1', vNW);
  assert.equal(res1.success, true);
  engine.setupBuildRoad('p1', engine.board.vertices[vNW].adjacentEdgeIds[0]);

  // Setup Bob on SE
  const vSE = Object.keys(engine.board.vertices).find(vId => {
    const v = engine.board.vertices[vId];
    return v.adjacentHexIds.some(hId => engine.board.hexes[hId]?.islandId === 'island_se') &&
           !v.adjacentHexIds.some(hId => engine.board.hexes[hId]?.islandId === 'island_fog');
  });
  assert.ok(vSE, 'SE vertex found');
  engine.setupBuildSettlement('p2', vSE);
  engine.setupBuildRoad('p2', engine.board.vertices[vSE].adjacentEdgeIds[0]);

  // Reverse setup: Bob 2nd settlement
  const vSE2 = Object.keys(engine.board.vertices).find(vId => {
    if (vId === vSE || engine.board.vertices[vSE].adjacentVertexIds.includes(vId)) return false;
    const v = engine.board.vertices[vId];
    return v.adjacentHexIds.some(hId => engine.board.hexes[hId]?.islandId === 'island_se') &&
           !v.adjacentHexIds.some(hId => engine.board.hexes[hId]?.islandId === 'island_fog');
  });
  engine.setupBuildSettlement('p2', vSE2);
  engine.setupBuildRoad('p2', engine.board.vertices[vSE2].adjacentEdgeIds[0]);

  // Reverse setup: Alice 2nd settlement
  const vNW2 = Object.keys(engine.board.vertices).find(vId => {
    if (vId === vNW || engine.board.vertices[vNW].adjacentVertexIds.includes(vId)) return false;
    const v = engine.board.vertices[vId];
    return v.adjacentHexIds.some(hId => engine.board.hexes[hId]?.islandId === 'island_nw') &&
           !v.adjacentHexIds.some(hId => engine.board.hexes[hId]?.islandId === 'island_fog');
  });
  engine.setupBuildSettlement('p1', vNW2);
  engine.setupBuildRoad('p1', engine.board.vertices[vNW2].adjacentEdgeIds[0]);

  // Game enters main phase
  engine.phase = GAME_PHASES.TURN_MAIN;
  engine.currentTurnIndex = 0; // Alice turn

  // Find an unrevealed fog hex
  const fogHex = Object.values(engine.board.hexes).find(h => h.isFog && !h.revealed);
  assert.ok(fogHex, 'Unrevealed fog hex exists');

  // Find a vertex touching this fog hex
  const borderVertexId = fogHex.vertexIds[0];
  const borderEdgeId = engine.board.vertices[borderVertexId].adjacentEdgeIds[0];

  // Force-place a known land tile on top of fogStack to test resource reward
  engine.board.fogStack.push({ terrain: 'fields', number: 6 });

  // Connect ship to border edge by placing an existing ship on an adjacent edge
  engine.players.p1.resources = { wood: 5, clay: 5, sheep: 5, wheat: 5, ore: 5 };
  const initialWheat = engine.players.p1.resources.wheat;

  // Connect Alice's network to one of borderEdgeId's vertices
  const edgeObj = engine.board.edges[borderEdgeId];
  const connectVertexId = edgeObj.vertexIds[0];
  const adjEdgeId = engine.board.vertices[connectVertexId].adjacentEdgeIds.find(e => e !== borderEdgeId);
  if (adjEdgeId) {
    engine.board.edges[adjEdgeId].ship = { playerId: 'p1', color: '#e74c3c' };
  }

  // Build a ship directly adjacent to the fog hex
  engine.board.edges[borderEdgeId].ship = null;
  const shipRes = engine.buildShip('p1', borderEdgeId, { free: true });
  assert.equal(shipRes.success, true, shipRes.error);

  // Verify that the fog hex was revealed!
  assert.equal(fogHex.revealed, true);
  assert.equal(fogHex.terrain, 'fields');
  assert.equal(fogHex.diceNumber, 6);
  // Verify Alice received 1 wheat reward per revealed fields tile!
  const revealedFields = (shipRes.discoveredHexes || []).filter(h => h.terrain === 'fields').length;
  assert.ok(revealedFields >= 1, 'At least 1 fields tile was revealed');
  assert.equal(engine.players.p1.resources.wheat, initialWheat + revealedFields);

  // Verify settlement on revealed land does NOT award foreign discovery VP (+2) in Scenario 3
  const vFogRevealed = fogHex.vertexIds[1];
  const resSettlement = engine.buildSettlement('p1', vFogRevealed);
  if (resSettlement.success) {
    // Should have 1 VP for settlement, not 1 + 2 bonus VP
    assert.equal(engine.players.p1.foreignIslandsSettled?.length || 0, 0);
  }
});


