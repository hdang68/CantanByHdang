import test from 'node:test';
import assert from 'node:assert/strict';
import { MonopolyEngine, MONOPOLY_PHASES } from '../src/monopoly/engine.js';
import { MONOPOLY_SPACES, getSpace } from '../src/monopoly/boardData.js';

test('Monopoly: Board Data & 40 Spaces Configuration', () => {
  assert.equal(MONOPOLY_SPACES.length, 40, 'Monopoly board must have exactly 40 spaces');
  assert.equal(MONOPOLY_SPACES[0].type, 'go');
  assert.equal(MONOPOLY_SPACES[10].type, 'jail');
  assert.equal(MONOPOLY_SPACES[20].type, 'free_parking');
  assert.equal(MONOPOLY_SPACES[30].type, 'go_to_jail');
  assert.equal(MONOPOLY_SPACES[39].id, 'boardwalk');
  assert.equal(MONOPOLY_SPACES[39].price, 400);
});

test('Monopoly: Engine Initialization & Starting Cash', () => {
  const players = [
    { id: 'p1', name: 'Alice', color: { hex: '#e74c3c' } },
    { id: 'p2', name: 'Bob', color: { hex: '#3498db' } }
  ];
  const engine = new MonopolyEngine(players, { startingCash: 1500, randomizeTurnOrder: false });

  assert.equal(engine.turnOrder.length, 2);
  assert.equal(engine.players.p1.money, 1500);
  assert.equal(engine.players.p2.money, 1500);
  assert.equal(engine.players.p1.position, 0);
  assert.equal(engine.phase, MONOPOLY_PHASES.TURN_START);
});

test('Monopoly: Movement & Passing GO Rewards $200', () => {
  const players = [
    { id: 'p1', name: 'Alice', color: { hex: '#e74c3c' } },
    { id: 'p2', name: 'Bob', color: { hex: '#3498db' } }
  ];
  const engine = new MonopolyEngine(players, { startingCash: 1500, randomizeTurnOrder: false });

  // Alice rolls (1, 2) -> moves 3 steps to Baltic Avenue (Brown 2)
  const rollRes = engine.rollDice('p1', [1, 2]);
  assert.equal(rollRes.success, true);
  assert.equal(engine.players.p1.position, 3);
  assert.equal(engine.phase, MONOPOLY_PHASES.TURN_DECISION);

  // Alice moves 38 more steps (lands on space 1, passing GO at space 0)
  engine.players.p1.money = 1500;
  engine.movePlayer('p1', 38);
  assert.equal(engine.players.p1.position, 1);
  // Passed GO: 1500 + 200 = 1700
  assert.equal(engine.players.p1.money, 1700);
});

test('Monopoly: Buying Properties & Rent Collection', () => {
  const players = [
    { id: 'p1', name: 'Alice', color: { hex: '#e74c3c' } },
    { id: 'p2', name: 'Bob', color: { hex: '#3498db' } }
  ];
  const engine = new MonopolyEngine(players, { startingCash: 1500, randomizeTurnOrder: false });

  // Alice rolls to Baltic Ave (space 3, price $60)
  engine.rollDice('p1', [1, 2]);
  const buyRes = engine.buyProperty('p1');
  assert.equal(buyRes.success, true);
  assert.equal(engine.properties[3].owner, 'p1');
  assert.equal(engine.players.p1.money, 1500 - 60);

  // End Alice's turn
  engine.endTurn('p1');
  assert.equal(engine.getCurrentPlayer().id, 'p2');

  // Bob lands on Baltic Ave (space 3) -> pays rent $4 to Alice
  engine.rollDice('p2', [1, 2]);
  assert.equal(engine.players.p2.position, 3);
  // Rent for Baltic base is $4
  assert.equal(engine.players.p2.money, 1500 - 4);
  assert.equal(engine.players.p1.money, 1440 + 4);
});

test('Monopoly: Complete Color Group Doubles Base Rent', () => {
  const players = [
    { id: 'p1', name: 'Alice', color: { hex: '#e74c3c' } },
    { id: 'p2', name: 'Bob', color: { hex: '#3498db' } }
  ];
  const engine = new MonopolyEngine(players, { startingCash: 1500, randomizeTurnOrder: false });

  // Alice owns both Brown properties (Mediterranean #1 and Baltic #3)
  engine.properties[1].owner = 'p1';
  engine.properties[3].owner = 'p1';

  assert.equal(engine.ownsCompleteGroup('p1', 'brown'), true);

  // Base rent for Mediterranean is $2, doubled is $4
  assert.equal(engine.calculateRent(1), 4);
  // Base rent for Baltic is $4, doubled is $8
  assert.equal(engine.calculateRent(3), 8);
});

test('Monopoly: House & Hotel Building (Even Building Rule)', () => {
  const players = [
    { id: 'p1', name: 'Alice', color: { hex: '#e74c3c' } },
    { id: 'p2', name: 'Bob', color: { hex: '#3498db' } }
  ];
  const engine = new MonopolyEngine(players, { startingCash: 1500, randomizeTurnOrder: false });

  engine.properties[1].owner = 'p1';
  engine.properties[3].owner = 'p1';
  engine.phase = MONOPOLY_PHASES.TURN_MAIN;

  // Build 1 house on Mediterranean (#1) - cost $50
  const build1 = engine.buildHouse('p1', 1);
  assert.equal(build1.success, true);
  assert.equal(engine.properties[1].houses, 1);
  assert.equal(engine.players.p1.money, 1500 - 50);

  // Try to build a 2nd house on Mediterranean before Baltic has 1 (Must fail due to Even Building Rule!)
  const buildInvalid = engine.buildHouse('p1', 1);
  assert.equal(buildInvalid.success, false);
  assert.match(buildInvalid.error, /Luật xây đều/);

  // Build 1 house on Baltic (#3)
  const build2 = engine.buildHouse('p1', 3);
  assert.equal(build2.success, true);
  assert.equal(engine.properties[3].houses, 1);

  // Now building 2nd house on #1 is allowed
  const build3 = engine.buildHouse('p1', 1);
  assert.equal(build3.success, true);
  assert.equal(engine.properties[1].houses, 2);
});

test('Monopoly: Railroads & Utilities Rent Calculation', () => {
  const players = [
    { id: 'p1', name: 'Alice', color: { hex: '#e74c3c' } }
  ];
  const engine = new MonopolyEngine(players, { startingCash: 1500 });

  // 1 Railroad owned
  engine.properties[5].owner = 'p1';
  assert.equal(engine.calculateRent(5), 25);

  // 2 Railroads owned
  engine.properties[15].owner = 'p1';
  assert.equal(engine.calculateRent(5), 50);

  // 3 Railroads owned
  engine.properties[25].owner = 'p1';
  assert.equal(engine.calculateRent(5), 100);

  // 4 Railroads owned
  engine.properties[35].owner = 'p1';
  assert.equal(engine.calculateRent(5), 200);

  // Utilities: 1 owned -> 4x dice
  engine.properties[12].owner = 'p1';
  assert.equal(engine.calculateRent(12, 7), 28);

  // Utilities: 2 owned -> 10x dice
  engine.properties[28].owner = 'p1';
  assert.equal(engine.calculateRent(12, 7), 70);
});

test('Monopoly: Mortgage and Unmortgage', () => {
  const players = [
    { id: 'p1', name: 'Alice', color: { hex: '#e74c3c' } }
  ];
  const engine = new MonopolyEngine(players, { startingCash: 1500 });

  // Alice owns Boardwalk (#39, price $400, mortgage $200)
  engine.properties[39].owner = 'p1';
  const initMoney = engine.players.p1.money;

  // Mortgage Boardwalk
  const mortRes = engine.mortgageProperty('p1', 39);
  assert.equal(mortRes.success, true);
  assert.equal(engine.properties[39].mortgaged, true);
  assert.equal(engine.players.p1.money, initMoney + 200);

  // Rent on mortgaged property is 0
  assert.equal(engine.calculateRent(39), 0);

  // Unmortgage costs 200 + 10% ($20) = $220
  const unmortRes = engine.unmortgageProperty('p1', 39);
  assert.equal(unmortRes.success, true);
  assert.equal(engine.properties[39].mortgaged, false);
  assert.equal(engine.players.p1.money, initMoney + 200 - 220);
});

test('Monopoly: Jail Mechanics (Go to Jail, 3 Doubles, Paying Fine, Card)', () => {
  const players = [
    { id: 'p1', name: 'Alice', color: { hex: '#e74c3c' } },
    { id: 'p2', name: 'Bob', color: { hex: '#3498db' } }
  ];
  const engine = new MonopolyEngine(players, { startingCash: 1500, randomizeTurnOrder: false });

  // Landing on Go To Jail (space 30)
  engine.movePlayer('p1', 30);
  assert.equal(engine.players.p1.inJail, true);
  assert.equal(engine.players.p1.position, 10);

  // End turn for Alice
  engine.endTurn('p1');

  // Bob takes turn: roll and end turn
  engine.rollDice('p2', [1, 2]);
  if (engine.phase === MONOPOLY_PHASES.TURN_DECISION) engine.buyProperty('p2');
  engine.endTurn('p2');

  // Alice is in jail at TURN_START. Pays $50 fine to get out
  const fineRes = engine.payJailFine('p1');
  assert.equal(fineRes.success, true, fineRes.error);
  assert.equal(engine.players.p1.inJail, false);
  assert.equal(engine.players.p1.money, 1500 - 50);

  // Test 3 consecutive doubles
  engine.players.p1.inJail = false;
  engine.doublesCount = 2;
  engine.phase = MONOPOLY_PHASES.TURN_START;
  const roll3Doubles = engine.rollDice('p1', [4, 4]);
  assert.equal(roll3Doubles.sentToJail, true);
  assert.equal(engine.players.p1.inJail, true);
  assert.equal(engine.players.p1.position, 10);
});

test('Monopoly: Auction when property is declined', () => {
  const players = [
    { id: 'p1', name: 'Alice', color: { hex: '#e74c3c' } },
    { id: 'p2', name: 'Bob', color: { hex: '#3498db' } }
  ];
  const engine = new MonopolyEngine(players, { startingCash: 1500, randomizeTurnOrder: false });

  // Alice lands on Boardwalk (#39)
  engine.movePlayer('p1', 39);
  assert.equal(engine.phase, MONOPOLY_PHASES.TURN_DECISION);

  // Alice declines to buy Boardwalk at $400
  const declineRes = engine.declineProperty('p1');
  assert.equal(declineRes.success, true);
  assert.equal(engine.phase, MONOPOLY_PHASES.AUCTION);

  // Bob bids $150
  const bid1 = engine.placeBid('p2', 150);
  assert.equal(bid1.success, true);
  assert.equal(engine.auction.currentBid, 150);
  assert.equal(engine.auction.highestBidderId, 'p2');

  // Alice passes
  const passAlice = engine.passBid('p1');
  assert.equal(passAlice.success, true);
  // Bob wins Boardwalk for $150!
  assert.equal(engine.properties[39].owner, 'p2');
  assert.equal(engine.players.p2.money, 1500 - 150);
  assert.equal(engine.phase, MONOPOLY_PHASES.TURN_MAIN);
});

test('Monopoly: Bankruptcy and Winner Determination', () => {
  const players = [
    { id: 'p1', name: 'Alice', color: { hex: '#e74c3c' } },
    { id: 'p2', name: 'Bob', color: { hex: '#3498db' } }
  ];
  const engine = new MonopolyEngine(players, { startingCash: 1500, randomizeTurnOrder: false });

  // Alice has $50 cash and owes Bob $500 rent
  engine.players.p1.money = 50;
  engine.chargePlayer('p1', 'p2', 500, 'Rent', () => {});

  assert.equal(engine.phase, MONOPOLY_PHASES.DEBT);

  // Alice declares bankruptcy
  const bankRes = engine.declareBankruptcy('p1');
  assert.equal(bankRes.success, true);
  assert.equal(engine.players.p1.bankrupt, true);
  // Bob should be the winner!
  assert.equal(engine.phase, MONOPOLY_PHASES.GAME_OVER);
  assert.equal(engine.winner, 'p2');
});
