/**
 * PURE GAME ENGINE - CORE STATE MACHINE & ACTION DISPATCHER
 * Độc lập 100% với DOM, CSS, SVG và Socket.IO.
 */

import {
  createStandardBoard,
  createRandomBoard,
  create56StandardBoard,
  create56RandomBoard,
  createSeafarersStandardBoard,
  createSeafarersRandomBoard,
  createFourIslandsStandardBoard,
  createFourIslandsRandomBoard,
  createFogIslandsStandardBoard,
  createFogIslandsRandomBoard,
  createThroughTheDesertStandardBoard,
  createThroughTheDesertRandomBoard,
  isSeafarersBoard,
  getIslandDisplayName,
  getTargetVictoryPoints,
  SCENARIOS,
  TERRAINS
} from './board.js';

import {
  createInitialBank,
  createEmptyResources,
  getTotalResourceCount,
  canAfford,
  deductCost,
  addResources,
  distributeProduction,
  BUILDING_COSTS
} from './resources.js';

import {
  validateSettlementPlacement,
  validateCityPlacement,
  validateRoadPlacement,
  validateShipPlacement,
  validateShipMovement,
  PIECE_LIMITS
} from './rules.js';

import {
  createDevCardDeck,
  buyDevCard,
  canPlayDevCard,
  executeMonopoly,
  executeYearOfPlenty,
  DEV_CARD_TYPES
} from './developmentCards.js';

import {
  createTradeOffer,
  executePlayerTrade,
  executeBankTrade
} from './trading.js';

import {
  checkDiscardRequirements,
  executeDiscard,
  executeMoveRobber,
  executeMovePirate,
  getEligibleStealVictims,
  getEligiblePirateVictims,
  executeSteal
} from './robber.js';

import {
  updateLongestRoadAward,
  updateLargestArmyAward,
  calculateVictoryPoints
} from './scoring.js';

export const GAME_PHASES = {
  SETUP_ROUND_1: 'SETUP_ROUND_1',         // Lượt đặt 1 (xuôi): Settlement -> Road
  SETUP_ROUND_2: 'SETUP_ROUND_2',         // Lượt đặt 2 (ngược): Settlement -> Road + nhận tài nguyên
  TURN_ROLL: 'TURN_ROLL',                 // Đầu lượt, chờ gieo xúc xắc (hoặc đánh Knight trước)
  TURN_ROBBER_DISCARD: 'TURN_ROBBER_DISCARD', // Chờ người chơi > 7 thẻ bỏ bài khi ra 7
  TURN_ROBBER_MOVE: 'TURN_ROBBER_MOVE',   // Chờ di chuyển Tên cướp
  TURN_ROBBER_STEAL: 'TURN_ROBBER_STEAL', // Chờ chọn người bị cướp
  TURN_MAIN: 'TURN_MAIN',                 // Giai đoạn chính: Giao dịch & Xây dựng
  GAME_OVER: 'GAME_OVER'                  // Kết thúc ván đấu
};

export class CatanEngine {
  constructor(playersList, options = {}) {
    const maxAllowed = options.maxPlayers || (options.is56 || (playersList && playersList.length > 4) ? 6 : 4);
    if (!playersList || playersList.length < 2 || playersList.length > maxAllowed) {
      throw new Error(`Catan yêu cầu từ 2 đến ${maxAllowed} người chơi.`);
    }

    const isSeafarers = Boolean(options.gameMode === 'seafarers' || options.board?.isSeafarers || (options.board && Object.values(options.board.hexes || {}).some(h => h.terrain === 'sea')));
    const is56 = !isSeafarers && Boolean(options.is56 || playersList.length > 4 || (options.board && Object.keys(options.board.hexes || {}).length === 30));
    this.is56 = is56;
    this.isSeafarers = isSeafarers;
    this.gameMode = isSeafarers ? 'seafarers' : (options.gameMode || 'basic');
    this.scenario = options.scenario || (options.board?.scenario || (isSeafarers ? 'heading_for_new_shores' : null));
    this.targetVictoryPoints = Number(options.targetVictoryPoints) || getTargetVictoryPoints(this.gameMode, this.scenario);
    this.board = options.board || (isSeafarers
      ? (this.scenario === 'the_four_islands'
        ? (options.isRandomBoard ? createFourIslandsRandomBoard() : createFourIslandsStandardBoard())
        : (this.scenario === 'the_fog_islands'
          ? (options.isRandomBoard ? createFogIslandsRandomBoard() : createFogIslandsStandardBoard())
          : (this.scenario === 'through_the_desert'
            ? (options.isRandomBoard ? createThroughTheDesertRandomBoard() : createThroughTheDesertStandardBoard())
            : (options.isRandomBoard ? createSeafarersRandomBoard() : createSeafarersStandardBoard()))))
      : (is56
        ? (options.isRandomBoard ? create56RandomBoard() : create56StandardBoard())
        : (options.isRandomBoard ? createRandomBoard() : createStandardBoard())));
    this.bank = createInitialBank(is56 ? 24 : 19);
    this.devCardDeck = createDevCardDeck(is56);
    this.eventLog = [];

    this.players = {};

    let order = playersList.map(p => p.id);
    if (options.randomizeTurnOrder) {
      // Fisher-Yates shuffle ngẫu nhiên thứ tự người chơi khi bắt đầu ván
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
    }
    this.turnOrder = order;

    playersList.forEach((p, idx) => {
      this.players[p.id] = {
        id: p.id,
        name: p.name || `Người chơi ${idx + 1}`,
        color: p.color || { hex: '#e74c3c' },
        resources: createEmptyResources(),
        pieces: {
          roadsRemaining: PIECE_LIMITS.roads,
          settlementsRemaining: PIECE_LIMITS.settlements,
          citiesRemaining: PIECE_LIMITS.cities,
          shipsRemaining: PIECE_LIMITS.ships || 15
        },
        devCards: [],
        knightsPlayed: 0,
        hasLongestRoad: false,
        longestRoadLength: 0,
        hasLargestArmy: false,
        publicVictoryPoints: 0,
        totalVictoryPoints: 0,
        homeIslands: [],
        foreignIslandsSettled: []
      };
    });

    // Quản lý tiến trình ván đấu
    this.phase = GAME_PHASES.SETUP_ROUND_1;
    this.turnNumber = 1;
    this.currentTurnIndex = 0; // Chỉ số trong turnOrder
    this.setupStep = 'SETTLEMENT'; // 'SETTLEMENT' | 'ROAD'
    this.setupLastSettlementVertexId = null;

    this.dice = [1, 1];
    this.diceRolledThisTurn = false;
    this.devCardPlayedThisTurn = false;

    // Trạng thái Seafarers
    this.shipMovedThisTurn = false;
    this.pendingGoldClaims = []; // [{ id, hexId, playerId, count }]

    // Trạng thái phụ
    this.pendingDiscards = {}; // { [playerId]: count }
    this.eligibleStealVictims = [];
    this.pendingTrade = null;

    this.awards = {
      longestRoad: { playerId: null, length: 0 },
      largestArmy: { playerId: null, count: 0 }
    };

    this.winnerId = null;
    this.lastProduction = null;
    this.lastProductionId = null;
    this.lastSpent = null;
    this.lastBankTrade = null;
    this.lastPlayerTrade = null;
    this.lastSteal = null;
    this.lastDevCardBought = null;
    this.lastDevCardPlayed = null;
  }

  getCurrentPlayer() {
    return this.players[this.turnOrder[this.currentTurnIndex]];
  }

  logEvent(text, type = 'info') {
    this.eventLog.push({
      time: Date.now(),
      text,
      type
    });
  }

  checkAndRevealFog(playerId, vertexIds) {
    if (this.scenario !== 'the_fog_islands' || !this.board?.fogStack) return [];

    const player = this.players[playerId];
    if (!player) return [];

    const discovered = [];
    const checkedHexIds = new Set();

    for (const vId of vertexIds) {
      const vertex = this.board.vertices[vId];
      if (!vertex) continue;

      for (const hexId of vertex.adjacentHexIds) {
        if (checkedHexIds.has(hexId)) continue;
        checkedHexIds.add(hexId);

        const hex = this.board.hexes[hexId];
        if (hex && hex.isFog && !hex.revealed) {
          let tile = this.board.fogStack.pop();
          if (!tile) {
            tile = { terrain: 'sea', number: null };
          }

          hex.terrain = tile.terrain;
          hex.diceNumber = tile.number;
          hex.number = tile.number;
          hex.revealed = true;
          hex.discoveredBy = playerId;

          if (tile.terrain === 'gold_field') {
            hex.resource = 'choice';
          } else if (tile.terrain === 'sea') {
            hex.resource = null;
          } else {
            const tDef = Object.values(TERRAINS).find(t => t.id === tile.terrain);
            hex.resource = tDef?.resource || null;
          }

          let rewardResource = null;
          if (tile.terrain !== 'sea') {
            const resMap = {
              forest: 'wood',
              pasture: 'sheep',
              fields: 'wheat',
              hills: 'clay',
              mountains: 'ore'
            };
            if (resMap[tile.terrain]) {
              rewardResource = resMap[tile.terrain];
              if (this.bank[rewardResource] > 0) {
                this.bank[rewardResource] -= 1;
                player.resources[rewardResource] = (player.resources[rewardResource] || 0) + 1;
              }
              const terrainName = TERRAINS[tile.terrain.toUpperCase()]?.name || tile.terrain;
              this.logEvent(`🌫️ ${player.name} đã khám phá ô [${terrainName}] (Số ${tile.number}) trong sương mù và nhận thưởng 1 ${rewardResource}!`, 'success');
            } else if (tile.terrain === 'gold_field') {
              rewardResource = 'gold_field';
              if (!this.pendingGoldClaims) this.pendingGoldClaims = [];
              this.pendingGoldClaims.push({
                id: `gold_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                hexId: hex.id,
                playerId,
                count: 1
              });
              this.logEvent(`🪙 ${player.name} đã khám phá ô [Dòng Sông Vàng] (Số ${tile.number}) trong sương mù và được chọn 1 tài nguyên bất kỳ!`, 'success');
            }
          } else {
            this.logEvent(`🌊 ${player.name} đã khám phá một vùng biển trong sương mù!`, 'info');
          }

          discovered.push({
            hexId: hex.id,
            terrain: hex.terrain,
            number: hex.diceNumber,
            rewardResource,
            playerId
          });
        }
      }
    }

    if (discovered.length > 0) {
      this.updateScores();
    }

    return discovered;
  }

  // ========================================================
  // 1. GIAI ĐOẠN KHỞI TẠO (SETUP PHASE)
  // ========================================================

  setupBuildSettlement(playerId, vertexId) {
    if (this.phase !== GAME_PHASES.SETUP_ROUND_1 && this.phase !== GAME_PHASES.SETUP_ROUND_2) {
      return { success: false, error: 'Không phải giai đoạn thiết lập ban đầu.' };
    }

    const currentP = this.getCurrentPlayer();
    if (currentP.id !== playerId) {
      return { success: false, error: 'Chưa tới lượt của bạn.' };
    }

    if (this.setupStep !== 'SETTLEMENT') {
      return { success: false, error: 'Bạn phải đặt con đường nối với khu định cư vừa xây.' };
    }

    const validation = validateSettlementPlacement(this.board, vertexId, playerId, { isSetupPhase: true });
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    // Ở Kịch bản 1 và 4: Giai đoạn thiết lập ban đầu bắt buộc phải đặt trên Đảo Chính
    if (this.isSeafarers && (this.scenario === 'through_the_desert' || this.scenario === 'heading_for_new_shores')) {
      const touchesMain = this.board.vertices[vertexId]?.adjacentHexIds.some(hId => this.board.hexes[hId]?.islandId === 'main');
      if (!touchesMain) {
        return { success: false, error: 'Trong giai đoạn thiết lập ban đầu, bạn bắt buộc phải đặt nhà trên Đảo Chính.' };
      }
    }

    // Ở Kịch bản 3 (Đảo sương mù): Giai đoạn thiết lập ban đầu chỉ được đặt trên Đảo Tây Bắc hoặc Đảo Đông Nam
    if (this.isSeafarers && this.scenario === 'the_fog_islands') {
      const touchesStartingIsland = this.board.vertices[vertexId]?.adjacentHexIds.some(hId => {
        const iId = this.board.hexes[hId]?.islandId;
        return iId === 'island_nw' || iId === 'island_se';
      });
      if (!touchesStartingIsland) {
        return { success: false, error: 'Trong giai đoạn thiết lập ban đầu, bạn chỉ được đặt nhà trên Đảo Tây Bắc hoặc Đảo Đông Nam.' };
      }
    }

    // Đặt khu định cư
    const vertex = this.board.vertices[vertexId];
    const playerColorHex = (typeof currentP.color === 'string' ? currentP.color : currentP.color?.hex) || '#e74c3c';
    vertex.building = { playerId, type: 'settlement', color: playerColorHex };
    currentP.pieces.settlementsRemaining -= 1;
    this.setupLastSettlementVertexId = vertexId;

    // Ghi nhận Đảo xuất phát (Home Island) trong Seafarers
    if (this.isSeafarers) {
      const touchingLandHex = vertex.adjacentHexIds.map(hId => this.board.hexes[hId]).find(h => h && h.islandId);
      if (touchingLandHex) {
        const islandId = touchingLandHex.islandId;
        if (!currentP.homeIslands) currentP.homeIslands = [];
        if (!currentP.homeIslands.includes(islandId)) {
          currentP.homeIslands.push(islandId);
        }
      }
    }

    // Nếu ở SETUP_ROUND_2 -> Nhận tài nguyên khởi đầu từ các ô kề không phải Sa mạc
    if (this.phase === GAME_PHASES.SETUP_ROUND_2) {
      const initialResources = [];
      const prodEvents = [];
      vertex.adjacentHexIds.forEach(hexId => {
        const hex = this.board.hexes[hexId];
        if (hex && hex.resource && hex.resource !== 'choice') {
          currentP.resources[hex.resource] += 1;
          this.bank[hex.resource] -= 1;
          initialResources.push(hex.resource);
          prodEvents.push({ hexId, resource: hex.resource, playerId, count: 1 });
        }
      });
      this.lastProduction = prodEvents;
      this.lastProductionId = `prod_setup_${Date.now()}_${Math.random()}`;
      this.logEvent(`${currentP.name} đặt Khu định cư thứ hai và nhận [${initialResources.join(', ')}]`, 'success');
    } else {
      this.lastProduction = null;
      this.lastProductionId = null;
      this.logEvent(`${currentP.name} đặt Khu định cư đầu tiên`, 'info');
    }

    this.setupStep = 'ROAD';
    this.updateScores();
    const discoveredHexes = this.checkAndRevealFog(playerId, [vertexId]);
    return { success: true, discoveredHexes };
  }

  setupBuildRoad(playerId, edgeId) {
    if (this.phase !== GAME_PHASES.SETUP_ROUND_1 && this.phase !== GAME_PHASES.SETUP_ROUND_2) {
      return { success: false, error: 'Không phải giai đoạn thiết lập ban đầu.' };
    }

    const currentP = this.getCurrentPlayer();
    if (currentP.id !== playerId) {
      return { success: false, error: 'Chưa tới lượt của bạn.' };
    }

    if (this.setupStep !== 'ROAD') {
      return { success: false, error: 'Bạn phải đặt khu định cư trước.' };
    }

    const validation = validateRoadPlacement(this.board, edgeId, playerId, {
      isSetupPhase: true,
      setupSettlementVertexId: this.setupLastSettlementVertexId
    });

    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    // Đặt đường
    const edge = this.board.edges[edgeId];
    const roadColorHex = (typeof currentP.color === 'string' ? currentP.color : currentP.color?.hex) || '#e74c3c';
    edge.road = { playerId, color: roadColorHex };
    currentP.pieces.roadsRemaining -= 1;
    this.logEvent(`${currentP.name} đặt con đường nối với Khu định cư`, 'info');

    // Chuyển lượt trong Setup Phase
    this.setupStep = 'SETTLEMENT';
    this.setupLastSettlementVertexId = null;

    if (this.phase === GAME_PHASES.SETUP_ROUND_1) {
      if (this.currentTurnIndex < this.turnOrder.length - 1) {
        // Tiếp tục theo chiều xuôi
        this.currentTurnIndex += 1;
      } else {
        // Đã tới người cuối cùng -> Chuyển sang SETUP_ROUND_2 (người cuối cùng đi tiếp)
        this.phase = GAME_PHASES.SETUP_ROUND_2;
        this.logEvent('Bắt đầu lượt đặt thứ hai theo chiều ngược lại.', 'system');
      }
    } else if (this.phase === GAME_PHASES.SETUP_ROUND_2) {
      if (this.currentTurnIndex > 0) {
        // Tiếp tục theo chiều ngược
        this.currentTurnIndex -= 1;
      } else {
        // Hoàn tất giai đoạn thiết lập! Bắt đầu ván đấu chính thức với Player 1
        this.phase = GAME_PHASES.TURN_ROLL;
        this.currentTurnIndex = 0;
        this.turnNumber = 1;
        this.logEvent('Giai đoạn thiết lập hoàn tất! Bắt đầu lượt chơi thông thường.', 'system');
      }
    }

    this.updateScores();
    const discoveredHexes = this.checkAndRevealFog(playerId, edge.vertexIds);
    return { success: true, discoveredHexes };
  }

  setupBuildShip(playerId, edgeId) {
    if (this.phase !== GAME_PHASES.SETUP_ROUND_1 && this.phase !== GAME_PHASES.SETUP_ROUND_2) {
      return { success: false, error: 'Không phải giai đoạn thiết lập ban đầu.' };
    }

    const currentP = this.getCurrentPlayer();
    if (currentP.id !== playerId) {
      return { success: false, error: 'Chưa tới lượt của bạn.' };
    }

    if (this.setupStep !== 'ROAD') {
      return { success: false, error: 'Bạn phải đặt khu định cư trước.' };
    }

    if (currentP.pieces.shipsRemaining <= 0) {
      return { success: false, error: 'Bạn đã sử dụng hết tối đa 15 con tàu.' };
    }

    const validation = validateShipPlacement(this.board, edgeId, playerId, {
      isSetupPhase: true,
      setupSettlementVertexId: this.setupLastSettlementVertexId
    });

    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    // Đặt tàu
    const edge = this.board.edges[edgeId];
    const shipColorHex = (typeof currentP.color === 'string' ? currentP.color : currentP.color?.hex) || '#e74c3c';
    edge.ship = { playerId, color: shipColorHex, builtThisTurn: false };
    currentP.pieces.shipsRemaining -= 1;
    this.logEvent(`${currentP.name} đặt con tàu ven biển nối với Khu định cư`, 'info');

    // Chuyển lượt trong Setup Phase
    this.setupStep = 'SETTLEMENT';
    this.setupLastSettlementVertexId = null;

    if (this.phase === GAME_PHASES.SETUP_ROUND_1) {
      if (this.currentTurnIndex < this.turnOrder.length - 1) {
        this.currentTurnIndex += 1;
      } else {
        this.phase = GAME_PHASES.SETUP_ROUND_2;
        this.logEvent('Bắt đầu lượt đặt thứ hai theo chiều ngược lại.', 'system');
      }
    } else if (this.phase === GAME_PHASES.SETUP_ROUND_2) {
      if (this.currentTurnIndex > 0) {
        this.currentTurnIndex -= 1;
      } else {
        this.phase = GAME_PHASES.TURN_ROLL;
        this.currentTurnIndex = 0;
        this.turnNumber = 1;
        this.logEvent('Giai đoạn thiết lập hoàn tất! Bắt đầu lượt chơi thông thường.', 'system');
      }
    }

    this.updateScores();
    const discoveredHexes = this.checkAndRevealFog(playerId, edge.vertexIds);
    return { success: true, discoveredHexes };
  }

  // ========================================================
  // 2. GIEO XÚC XẮC & THU HOẠCH TÀI NGUYÊN
  // ========================================================

  rollDice(playerId) {
    if (this.phase !== GAME_PHASES.TURN_ROLL) {
      return { success: false, error: 'Chưa thể gieo xúc xắc lúc này.' };
    }

    const currentP = this.getCurrentPlayer();
    if (currentP.id !== playerId) {
      return { success: false, error: 'Chưa tới lượt của bạn.' };
    }

    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
    const sum = d1 + d2;

    this.dice = [d1, d2];
    this.diceRolledThisTurn = true;
    this.logEvent(`${currentP.name} gieo xúc xắc được ${sum} (${d1} + ${d2})`, 'dice');

    if (sum === 7) {
      // Kích hoạt sự kiện Tên cướp và số 7
      const pending = checkDiscardRequirements(this.players);
      const needDiscardIds = Object.keys(pending);

      if (needDiscardIds.length > 0) {
        this.phase = GAME_PHASES.TURN_ROBBER_DISCARD;
        this.pendingDiscards = pending;
        this.logEvent(`Xúc xắc ra 7! Có ${needDiscardIds.length} người chơi phải bỏ một nửa số thẻ tài nguyên.`, 'warning');
      } else {
        this.phase = GAME_PHASES.TURN_ROBBER_MOVE;
        this.logEvent(`Xúc xắc ra 7! Không ai có quá 7 thẻ. ${currentP.name} phải di chuyển Tên cướp.`, 'warning');
      }

      this.lastProduction = null;
      this.lastProductionId = null;
      return { success: true, dice: [d1, d2], sum, isSeven: true };
    } else {
      // Thu hoạch tài nguyên bình thường
      const { distributions, depletedResources, productionEvents, goldClaims } = distributeProduction(this.board, sum, this.players, this.bank);
      this.lastProduction = productionEvents || [];
      this.lastProductionId = `prod_${Date.now()}_${Math.random()}`;

      if (goldClaims && goldClaims.length > 0) {
        this.pendingGoldClaims = goldClaims.map((claim, idx) => ({
          id: `gold_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
          hexId: claim.hexId,
          playerId: claim.playerId,
          count: claim.count
        }));
        const claimerNames = goldClaims.map(c => this.players[c.playerId]?.name).filter(Boolean).join(', ');
        this.logEvent(`🪙 Dòng Sông Vàng sản xuất! [${claimerNames}] được tự do chọn nhận tài nguyên từ Ngân hàng.`, 'success');
      }

      if (depletedResources.length > 0) {
        this.logEvent(`Ngân hàng không đủ tài nguyên [${depletedResources.join(', ')}], không ai được nhận loại này!`, 'warning');
      }

      this.phase = GAME_PHASES.TURN_MAIN;
      return { success: true, dice: [d1, d2], sum, isSeven: false, distributions, productionEvents, goldClaims };
    }
  }

  // ========================================================
  // 3. XỬ LÝ SỰ KIỆN SỐ 7 & TÊN CƯỚP
  // ========================================================

  discardResources(playerId, discardedResources) {
    if (this.phase !== GAME_PHASES.TURN_ROBBER_DISCARD) {
      return { success: false, error: 'Không phải giai đoạn bỏ bài.' };
    }

    const required = this.pendingDiscards[playerId];
    if (required === undefined) {
      return { success: false, error: 'Bạn không nằm trong danh sách phải bỏ bài.' };
    }

    const player = this.players[playerId];
    const result = executeDiscard(player, this.bank, discardedResources, required);
    if (!result.success) {
      return result;
    }

    delete this.pendingDiscards[playerId];
    this.lastSpent = { id: `spent_${Date.now()}_${Math.random()}`, playerId, cost: { ...discardedResources }, type: 'discard' };
    this.lastProduction = null;
    this.lastProductionId = null;
    this.logEvent(`${player.name} đã bỏ ${required} thẻ tài nguyên.`, 'info');

    // Nếu tất cả người chơi đã bỏ bài xong -> Chuyển sang di chuyển Tên cướp
    if (Object.keys(this.pendingDiscards).length === 0) {
      this.phase = GAME_PHASES.TURN_ROBBER_MOVE;
      const currentP = this.getCurrentPlayer();
      this.logEvent(`Tất cả đã bỏ bài xong. ${currentP.name} hãy di chuyển Tên cướp.`, 'system');
    }

    return { success: true };
  }

  autoDiscardForPlayer(playerId) {
    if (this.phase !== GAME_PHASES.TURN_ROBBER_DISCARD) return { success: false };
    const required = this.pendingDiscards[playerId];
    if (required === undefined) return { success: false };

    const player = this.players[playerId];
    if (!player) {
      delete this.pendingDiscards[playerId];
      if (Object.keys(this.pendingDiscards).length === 0) {
        this.phase = GAME_PHASES.TURN_ROBBER_MOVE;
        const currentP = this.getCurrentPlayer();
        this.logEvent(`Tất cả đã hoàn tất bỏ bài. ${currentP.name} hãy di chuyển Tên cướp.`, 'system');
      }
      return { success: true };
    }

    // Tự động chọn ngẫu nhiên các thẻ tài nguyên có sẵn để bỏ
    const pool = [];
    for (const [res, count] of Object.entries(player.resources || {})) {
      for (let i = 0; i < count; i++) pool.push(res);
    }

    const discarded = { wood: 0, clay: 0, sheep: 0, wheat: 0, ore: 0 };
    for (let i = 0; i < required && pool.length > 0; i++) {
      const idx = Math.floor(Math.random() * pool.length);
      const picked = pool.splice(idx, 1)[0];
      discarded[picked] = (discarded[picked] || 0) + 1;
    }

    return this.discardResources(playerId, discarded);
  }

  checkAndAdvanceFromSteal() {
    if (this.phase !== GAME_PHASES.TURN_ROBBER_STEAL) return;
    this.eligibleStealVictims = (this.eligibleStealVictims || []).filter(v => {
      const p = this.players[v.id || v];
      return p && getTotalResourceCount(p.resources) > 0;
    });

    if (this.eligibleStealVictims.length === 0) {
      this.phase = this.diceRolledThisTurn ? GAME_PHASES.TURN_MAIN : GAME_PHASES.TURN_ROLL;
      this.logEvent('Không còn đối thủ hợp lệ để cướp tài nguyên. Tiếp tục lượt chơi.', 'info');
    }
  }

  moveRobber(playerId, targetHexId) {
    if (this.phase !== GAME_PHASES.TURN_ROBBER_MOVE) {
      return { success: false, error: 'Chưa tới bước di chuyển Tên cướp.' };
    }

    const currentP = this.getCurrentPlayer();
    if (currentP.id !== playerId) {
      return { success: false, error: 'Chỉ người đang trong lượt mới có quyền di chuyển Tên cướp.' };
    }

    const targetHex = this.board.hexes[targetHexId];
    if (targetHex && targetHex.terrain === 'sea') {
      return this.movePirate(playerId, targetHexId);
    }

    const result = executeMoveRobber(this.board, targetHexId);
    if (!result.success) {
      return result;
    }

    this.logEvent(`${currentP.name} đã chuyển Tên cướp sang ô ${targetHexId}.`, 'info');

    // Tìm các nạn nhân hợp lệ
    const victims = getEligibleStealVictims(this.board, targetHexId, playerId, this.players);
    this.eligibleStealVictims = victims;

    if (victims.length > 0) {
      this.phase = GAME_PHASES.TURN_ROBBER_STEAL;
      return {
        success: true,
        mustSteal: true,
        victims: victims.map(v => ({
          id: v.id,
          name: v.name,
          color: v.color,
          totalResourceCount: getTotalResourceCount(v.resources || {})
        }))
      };
    } else {
      this.phase = this.diceRolledThisTurn ? GAME_PHASES.TURN_MAIN : GAME_PHASES.TURN_ROLL;
      return { success: true, mustSteal: false };
    }
  }

  movePirate(playerId, targetHexId) {
    if (this.phase !== GAME_PHASES.TURN_ROBBER_MOVE) {
      return { success: false, error: 'Chưa tới bước di chuyển Cướp Biển.' };
    }

    const currentP = this.getCurrentPlayer();
    if (currentP.id !== playerId) {
      return { success: false, error: 'Chỉ người đang trong lượt mới có quyền di chuyển Cướp Biển.' };
    }

    const targetHex = this.board.hexes[targetHexId];
    if (targetHex && targetHex.terrain !== 'sea') {
      return this.moveRobber(playerId, targetHexId);
    }

    const result = executeMovePirate(this.board, targetHexId);
    if (!result.success) {
      return result;
    }

    this.logEvent(`${currentP.name} đã chuyển Cướp Biển sang ô biển ${targetHexId}.`, 'warning');

    // Tìm các nạn nhân hợp lệ có Tàu kề ô biển này
    const victims = getEligiblePirateVictims(this.board, targetHexId, playerId, this.players);
    this.eligibleStealVictims = victims;

    if (victims.length > 0) {
      this.phase = GAME_PHASES.TURN_ROBBER_STEAL;
      return {
        success: true,
        mustSteal: true,
        victims: victims.map(v => ({
          id: v.id,
          name: v.name,
          color: v.color,
          totalResourceCount: getTotalResourceCount(v.resources || {})
        }))
      };
    } else {
      this.phase = this.diceRolledThisTurn ? GAME_PHASES.TURN_MAIN : GAME_PHASES.TURN_ROLL;
      return { success: true, mustSteal: false };
    }
  }

  claimGoldResource(playerId, { claimId, resources } = {}) {
    if (!this.pendingGoldClaims || this.pendingGoldClaims.length === 0) {
      return { success: false, error: 'Không có phần thưởng Dòng Sông Vàng nào đang chờ nhận.' };
    }

    const claimIndex = this.pendingGoldClaims.findIndex(c => c.playerId === playerId && (!claimId || c.id === claimId));
    if (claimIndex === -1) {
      return { success: false, error: 'Bạn không có lượt chọn tài nguyên Dòng Sông Vàng.' };
    }

    const claim = this.pendingGoldClaims[claimIndex];
    const player = this.players[playerId];

    // Kiểm tra tổng số lượng tài nguyên yêu cầu phải bằng claim.count
    let totalRequested = 0;
    for (const [res, count] of Object.entries(resources || {})) {
      if (count > 0) {
        if (!['wood', 'clay', 'sheep', 'wheat', 'ore'].includes(res)) {
          return { success: false, error: `Loại tài nguyên ${res} không hợp lệ.` };
        }
        totalRequested += count;
        if ((this.bank[res] || 0) < count) {
          return { success: false, error: `Ngân hàng không đủ tài nguyên ${res}.` };
        }
      }
    }

    if (totalRequested !== claim.count) {
      return { success: false, error: `Bạn cần chọn chính xác ${claim.count} tài nguyên.` };
    }

    // Trao tài nguyên từ ngân hàng cho người chơi
    const received = [];
    for (const [res, count] of Object.entries(resources)) {
      if (count > 0) {
        player.resources[res] += count;
        this.bank[res] -= count;
        for (let i = 0; i < count; i++) received.push(res);
      }
    }

    this.pendingGoldClaims.splice(claimIndex, 1);
    this.logEvent(`${player.name} nhận [${received.join(', ')}] từ Dòng Sông Vàng.`, 'success');
    return { success: true, received };
  }

  stealResource(playerId, victimPlayerId) {
    if (this.phase !== GAME_PHASES.TURN_ROBBER_STEAL) {
      return { success: false, error: 'Chưa tới bước cướp tài nguyên.' };
    }

    const currentP = this.getCurrentPlayer();
    if (currentP.id !== playerId) {
      return { success: false, error: 'Chưa tới lượt của bạn.' };
    }

    const victim = this.players[victimPlayerId];
    if (!victim || !this.eligibleStealVictims.some(v => (v.id || v) === victimPlayerId)) {
      return { success: false, error: 'Đối thủ này không hợp lệ để cướp.' };
    }

    const result = executeSteal(currentP, victim);
    if (!result.success) {
      return result;
    }

    this.lastSteal = {
      id: `steal_${Date.now()}_${Math.random()}`,
      stealerId: playerId,
      victimId: victim.id,
      stolenResource: result.stolenResource
    };

    this.logEvent(`${currentP.name} đã cướp 1 thẻ tài nguyên từ ${victim.name}.`, 'warning');
    this.eligibleStealVictims = [];
    this.phase = this.diceRolledThisTurn ? GAME_PHASES.TURN_MAIN : GAME_PHASES.TURN_ROLL;

    return {
      success: true,
      stolenResource: result.stolenResource,
      victimId: victim.id,
      victimName: victim.name
    };
  }

  // ========================================================
  // 4. XÂY DỰNG CÔNG TRÌNH TRONG LƯỢT CHÍNH (MAIN PHASE)
  // ========================================================

  buildRoad(playerId, edgeId, { free = false } = {}) {
    if (this.phase !== GAME_PHASES.TURN_MAIN) {
      return { success: false, error: 'Không thể xây đường ở giai đoạn này.' };
    }

    const currentP = this.getCurrentPlayer();
    if (currentP.id !== playerId) {
      return { success: false, error: 'Chưa tới lượt của bạn.' };
    }

    if (currentP.pieces.roadsRemaining <= 0) {
      return { success: false, error: 'Bạn đã sử dụng hết tối đa 15 con đường.' };
    }

    const cost = BUILDING_COSTS.road;
    if (!free && !canAfford(currentP.resources, cost)) {
      return { success: false, error: 'Không đủ tài nguyên xây đường (Cần 1 Gỗ, 1 Đất sét).' };
    }

    const validation = validateRoadPlacement(this.board, edgeId, playerId, { isSetupPhase: false });
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    if (!free) {
      deductCost(currentP.resources, cost, this.bank);
      this.lastSpent = { id: `spent_${Date.now()}_${Math.random()}`, playerId, cost, type: 'road' };
      this.lastProduction = null;
      this.lastProductionId = null;
    }

    const edge = this.board.edges[edgeId];
    const roadColorHex = (typeof currentP.color === 'string' ? currentP.color : currentP.color?.hex) || '#e74c3c';
    edge.road = { playerId, color: roadColorHex };
    currentP.pieces.roadsRemaining -= 1;

    this.logEvent(`${currentP.name} đã xây một con đường`, 'info');
    this.updateScores();
    const discoveredHexes = this.checkAndRevealFog(playerId, edge.vertexIds);
    return { success: true, discoveredHexes };
  }

  buildSettlement(playerId, vertexId) {
    if (this.phase !== GAME_PHASES.TURN_MAIN) {
      return { success: false, error: 'Không thể xây khu định cư ở giai đoạn này.' };
    }

    const currentP = this.getCurrentPlayer();
    if (currentP.id !== playerId) {
      return { success: false, error: 'Chưa tới lượt của bạn.' };
    }

    if (currentP.pieces.settlementsRemaining <= 0) {
      return { success: false, error: 'Bạn đã sử dụng hết tối đa 5 Khu định cư.' };
    }

    const cost = BUILDING_COSTS.settlement;
    if (!canAfford(currentP.resources, cost)) {
      return { success: false, error: 'Không đủ tài nguyên xây Khu định cư (Cần 1 Gỗ, 1 Đất sét, 1 Cừu, 1 Lúa mì).' };
    }

    const validation = validateSettlementPlacement(this.board, vertexId, playerId, { isSetupPhase: false });
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    deductCost(currentP.resources, cost, this.bank);
    this.lastSpent = { id: `spent_${Date.now()}_${Math.random()}`, playerId, cost, type: 'settlement' };
    this.lastProduction = null;
    this.lastProductionId = null;

    const vertex = this.board.vertices[vertexId];
    const playerColorHex = (typeof currentP.color === 'string' ? currentP.color : currentP.color?.hex) || '#e74c3c';
    vertex.building = { playerId, type: 'settlement', color: playerColorHex };
    currentP.pieces.settlementsRemaining -= 1;

    // Kiểm tra thưởng Khám phá Đảo mới trong Seafarers (+2 VP Đặc biệt - không áp dụng cho Đảo sương mù)
    if (this.scenario !== 'the_fog_islands') {
      const homeIslands = (currentP.homeIslands && currentP.homeIslands.length > 0) ? currentP.homeIslands : ['main'];
      const foreignHex = vertex.adjacentHexIds.map(hId => this.board.hexes[hId]).find(h => h && h.islandId && !homeIslands.includes(h.islandId));
      if (foreignHex) {
        const islandId = foreignHex.islandId;
        if (!currentP.foreignIslandsSettled) currentP.foreignIslandsSettled = [];
        if (!currentP.foreignIslandsSettled.includes(islandId)) {
          currentP.foreignIslandsSettled.push(islandId);
          const islandName = getIslandDisplayName(islandId);
          this.logEvent(`🌟 ${currentP.name} đã khám phá và định cư hòn đảo mới (${islandName})! Nhận 2 Điểm Chiến Thắng Đặc Biệt!`, 'victory');
        }
      }
    }

    this.logEvent(`${currentP.name} đã xây một Khu định cư (+1 Điểm)`, 'success');
    this.updateScores();
    const discoveredHexes = this.checkAndRevealFog(playerId, [vertexId]);
    return { success: true, discoveredHexes };
  }

  buildShip(playerId, edgeId, { free = false } = {}) {
    if (this.phase !== GAME_PHASES.TURN_MAIN) {
      return { success: false, error: 'Không thể đóng tàu ở giai đoạn này.' };
    }

    const currentP = this.getCurrentPlayer();
    if (currentP.id !== playerId) {
      return { success: false, error: 'Chưa tới lượt của bạn.' };
    }

    if (currentP.pieces.shipsRemaining <= 0) {
      return { success: false, error: 'Bạn đã sử dụng hết tối đa 15 con tàu.' };
    }

    const cost = BUILDING_COSTS.ship;
    if (!free && !canAfford(currentP.resources, cost)) {
      return { success: false, error: 'Không đủ tài nguyên đóng tàu (Cần 1 Gỗ, 1 Cừu).' };
    }

    const validation = validateShipPlacement(this.board, edgeId, playerId, { isSetupPhase: false });
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    if (!free) {
      deductCost(currentP.resources, cost, this.bank);
      this.lastSpent = { id: `spent_${Date.now()}_${Math.random()}`, playerId, cost, type: 'ship' };
      this.lastProduction = null;
      this.lastProductionId = null;
    }

    const edge = this.board.edges[edgeId];
    const shipColorHex = (typeof currentP.color === 'string' ? currentP.color : currentP.color?.hex) || '#e74c3c';
    edge.ship = { playerId, color: shipColorHex, builtThisTurn: true };
    currentP.pieces.shipsRemaining -= 1;

    this.logEvent(`${currentP.name} đã đóng một chiếc tàu`, 'info');
    this.updateScores();
    const discoveredHexes = this.checkAndRevealFog(playerId, edge.vertexIds);
    return { success: true, discoveredHexes };
  }

  moveShip(playerId, fromEdgeId, toEdgeId) {
    if (this.phase !== GAME_PHASES.TURN_MAIN) {
      return { success: false, error: 'Không thể di chuyển tàu ở giai đoạn này.' };
    }

    const currentP = this.getCurrentPlayer();
    if (currentP.id !== playerId) {
      return { success: false, error: 'Chưa tới lượt của bạn.' };
    }

    const validation = validateShipMovement(this.board, fromEdgeId, toEdgeId, playerId, {
      shipMovedThisTurn: this.shipMovedThisTurn
    });
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    const fromEdge = this.board.edges[fromEdgeId];
    const toEdge = this.board.edges[toEdgeId];

    toEdge.ship = { ...fromEdge.ship, builtThisTurn: false };
    fromEdge.ship = null;
    this.shipMovedThisTurn = true;

    this.logEvent(`${currentP.name} đã di chuyển một chiếc tàu`, 'info');
    this.updateScores();
    const discoveredHexes = this.checkAndRevealFog(playerId, toEdge.vertexIds);
    return { success: true, discoveredHexes };
  }

  buildCity(playerId, vertexId) {
    if (this.phase !== GAME_PHASES.TURN_MAIN) {
      return { success: false, error: 'Không thể nâng cấp thành phố ở giai đoạn này.' };
    }

    const currentP = this.getCurrentPlayer();
    if (currentP.id !== playerId) {
      return { success: false, error: 'Chưa tới lượt của bạn.' };
    }

    if (currentP.pieces.citiesRemaining <= 0) {
      return { success: false, error: 'Bạn đã sử dụng hết tối đa 4 Thành phố.' };
    }

    const cost = BUILDING_COSTS.city;
    if (!canAfford(currentP.resources, cost)) {
      return { success: false, error: 'Không đủ tài nguyên nâng cấp Thành phố (Cần 2 Lúa mì, 3 Quặng).' };
    }

    const validation = validateCityPlacement(this.board, vertexId, playerId);
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    deductCost(currentP.resources, cost, this.bank);
    this.lastSpent = { id: `spent_${Date.now()}_${Math.random()}`, playerId, cost, type: 'city' };
    this.lastProduction = null;
    this.lastProductionId = null;

    const vertex = this.board.vertices[vertexId];
    vertex.building.type = 'city';
    currentP.pieces.citiesRemaining -= 1;
    currentP.pieces.settlementsRemaining += 1; // Thu hồi lại 1 quân Settlement về kho

    this.logEvent(`${currentP.name} đã nâng cấp lên Thành phố (+2 Điểm)`, 'success');
    this.updateScores();
    return { success: true };
  }

  // ========================================================
  // 5. THẺ PHÁT TRIỂN (DEVELOPMENT CARDS)
  // ========================================================

  buyDevCardAction(playerId) {
    if (this.phase !== GAME_PHASES.TURN_MAIN) {
      return { success: false, error: 'Chỉ có thể mua thẻ phát triển trong lượt chính.' };
    }

    const currentP = this.getCurrentPlayer();
    if (currentP.id !== playerId) {
      return { success: false, error: 'Chưa tới lượt của bạn.' };
    }

    const result = buyDevCard(this.devCardDeck, currentP, this.bank, this.turnNumber);
    if (!result.success) {
      return result;
    }

    this.lastSpent = { id: `spent_${Date.now()}_${Math.random()}`, playerId, cost: BUILDING_COSTS.devCard, type: 'dev_card' };
    this.lastDevCardBought = {
      id: `buy_dev_${Date.now()}_${Math.random()}`,
      playerId,
      cardType: result.card?.type || 'dev_card'
    };
    this.lastProduction = null;
    this.lastProductionId = null;
    this.logEvent(`${currentP.name} đã mua 1 Thẻ phát triển.`, 'info');
    this.updateScores();
    return { success: true, card: result.card };
  }

  playKnight(playerId) {
    // Được phép đánh Knight TRƯỚC HOẶC SAU khi gieo xúc xắc
    if (this.phase !== GAME_PHASES.TURN_ROLL && this.phase !== GAME_PHASES.TURN_MAIN) {
      return { success: false, error: 'Không thể đánh thẻ Knight lúc này.' };
    }

    const currentP = this.getCurrentPlayer();
    if (currentP.id !== playerId) {
      return { success: false, error: 'Chưa tới lượt của bạn.' };
    }

    const knightCard = currentP.devCards.find(c => c.type === DEV_CARD_TYPES.KNIGHT && !c.isPlayed);
    if (!knightCard) {
      return { success: false, error: 'Bạn không có thẻ Knight.' };
    }

    const validation = canPlayDevCard(knightCard, this.turnNumber, this.devCardPlayedThisTurn);
    if (!validation.canPlay) {
      return { success: false, error: validation.error };
    }

    knightCard.isPlayed = true;
    currentP.knightsPlayed = (currentP.knightsPlayed || 0) + 1;
    this.devCardPlayedThisTurn = true;
    this.lastDevCardPlayed = {
      id: `play_knight_${Date.now()}_${Math.random()}`,
      playerId,
      cardType: DEV_CARD_TYPES.KNIGHT
    };

    this.logEvent(`${currentP.name} đã đánh thẻ Knight! Đội hiệp sĩ: ${currentP.knightsPlayed}`, 'warning');

    // Chuyển sang bước di chuyển tên cướp
    this.phase = GAME_PHASES.TURN_ROBBER_MOVE;
    this.updateScores();

    return { success: true };
  }

  playYearOfPlenty(playerId, res1, res2) {
    if (this.phase !== GAME_PHASES.TURN_MAIN) {
      return { success: false, error: 'Chỉ có thể đánh thẻ trong giai đoạn chính.' };
    }

    const currentP = this.getCurrentPlayer();
    if (currentP.id !== playerId) {
      return { success: false, error: 'Chưa tới lượt của bạn.' };
    }

    const card = currentP.devCards.find(c => c.type === DEV_CARD_TYPES.YEAR_OF_PLENTY && !c.isPlayed);
    if (!card) return { success: false, error: 'Bạn không có thẻ Year of Plenty.' };

    const check = canPlayDevCard(card, this.turnNumber, this.devCardPlayedThisTurn);
    if (!check.canPlay) return { success: false, error: check.error };

    const result = executeYearOfPlenty(currentP, this.bank, res1, res2);
    if (!result.success) return result;

    card.isPlayed = true;
    this.devCardPlayedThisTurn = true;
    this.lastDevCardPlayed = {
      id: `play_yop_${Date.now()}_${Math.random()}`,
      playerId,
      cardType: DEV_CARD_TYPES.YEAR_OF_PLENTY,
      res1,
      res2
    };

    this.logEvent(`${currentP.name} dùng Year of Plenty để nhận [${res1}, ${res2}].`, 'success');

    return { success: true };
  }

  playMonopoly(playerId, targetResource) {
    if (this.phase !== GAME_PHASES.TURN_MAIN) {
      return { success: false, error: 'Chỉ có thể đánh thẻ trong giai đoạn chính.' };
    }

    const currentP = this.getCurrentPlayer();
    if (currentP.id !== playerId) {
      return { success: false, error: 'Chưa tới lượt của bạn.' };
    }

    const card = currentP.devCards.find(c => c.type === DEV_CARD_TYPES.MONOPOLY && !c.isPlayed);
    if (!card) return { success: false, error: 'Bạn không có thẻ Monopoly.' };

    const check = canPlayDevCard(card, this.turnNumber, this.devCardPlayedThisTurn);
    if (!check.canPlay) return { success: false, error: check.error };

    const collected = executeMonopoly(this.players, playerId, targetResource);
    card.isPlayed = true;
    this.devCardPlayedThisTurn = true;
    this.lastDevCardPlayed = {
      id: `play_monopoly_${Date.now()}_${Math.random()}`,
      playerId,
      cardType: DEV_CARD_TYPES.MONOPOLY,
      targetResource,
      count: collected
    };

    this.logEvent(`${currentP.name} đánh Monopoly độc quyền [${targetResource}], gom được tổng cộng ${collected} thẻ!`, 'warning');

    return { success: true, count: collected };
  }

  // ========================================================
  // 6. GIAO DỊCH (TRADING)
  // ========================================================

  tradeWithBankAction(playerId, giveResource, getResource) {
    if (this.phase !== GAME_PHASES.TURN_MAIN) {
      return { success: false, error: 'Chỉ có thể giao dịch trong giai đoạn chính.' };
    }

    const currentP = this.getCurrentPlayer();
    if (currentP.id !== playerId) {
      return { success: false, error: 'Chưa tới lượt của bạn.' };
    }

    const result = executeBankTrade(this.board, currentP, this.bank, giveResource, getResource);
    if (!result.success) return result;

    this.lastBankTrade = {
      id: `bank_trade_${Date.now()}_${Math.random()}`,
      playerId,
      giveResource,
      giveCount: result.ratioUsed,
      getResource,
      getCount: 1
    };

    this.logEvent(`${currentP.name} đã đổi ${result.ratioUsed} ${giveResource} lấy 1 ${getResource} qua Cảng/Ngân hàng.`, 'info');
    return { success: true, ratioUsed: result.ratioUsed };
  }

  // ========================================================
  // 7. KẾT THÚC LƯỢT & ĐIỂM SỐ
  // ========================================================

  updateScores() {
    // 1. Cập nhật danh hiệu Longest Road
    this.awards.longestRoad = updateLongestRoadAward(this.board, this.players, this.awards.longestRoad);

    // 2. Cập nhật danh hiệu Largest Army
    this.awards.largestArmy = updateLargestArmyAward(this.players, this.awards.largestArmy);

    // 3. Tính điểm chiến thắng cho từng người
    Object.values(this.players).forEach(player => {
      const { publicPoints, totalPoints } = calculateVictoryPoints(player, this.board);
      player.totalVictoryPoints = totalPoints;

      // Kiểm tra điều kiện thắng (10 điểm ở Cơ bản, 14 điểm ở Kịch bản 1, 13 điểm ở Kịch bản 2 trên lượt của mình)
      const targetVp = this.targetVictoryPoints || getTargetVictoryPoints(this.gameMode, this.scenario);
      const isCurrentPlayer = (player.id === this.turnOrder[this.currentTurnIndex]);
      if (totalPoints >= targetVp && isCurrentPlayer && this.phase !== GAME_PHASES.SETUP_ROUND_1 && this.phase !== GAME_PHASES.SETUP_ROUND_2) {
        this.phase = GAME_PHASES.GAME_OVER;
        this.winnerId = player.id;
        this.logEvent(`🎉 CHÚC MỪNG ${player.name} ĐÃ ĐẠT ${totalPoints}/${targetVp} ĐIỂM VÀ GIÀNH CHIẾN THẮNG!`, 'victory');
      }
    });
  }

  endTurn(playerId) {
    if (this.phase !== GAME_PHASES.TURN_MAIN) {
      return { success: false, error: 'Bạn phải hoàn tất các bước bắt buộc trước khi kết thúc lượt.' };
    }

    const currentP = this.getCurrentPlayer();
    if (currentP.id !== playerId) {
      return { success: false, error: 'Chưa tới lượt của bạn.' };
    }

    this.logEvent(`${currentP.name} kết thúc lượt.`, 'info');

    // Tự động phân phối phần thưởng Dòng Sông Vàng nếu còn sót lại trước khi hết lượt
    if (this.pendingGoldClaims && this.pendingGoldClaims.length > 0) {
      this.pendingGoldClaims.forEach(claim => {
        const p = this.players[claim.playerId];
        if (p) {
          const avail = ['wood', 'clay', 'sheep', 'wheat', 'ore'].filter(r => (this.bank[r] || 0) > 0);
          for (let i = 0; i < claim.count && avail.length > 0; i++) {
            const picked = avail[Math.floor(Math.random() * avail.length)];
            p.resources[picked] += 1;
            this.bank[picked] -= 1;
          }
        }
      });
      this.pendingGoldClaims = [];
    }

    // Reset cờ di chuyển tàu và tàu vừa đóng trong lượt
    this.shipMovedThisTurn = false;
    Object.values(this.board.edges).forEach(e => {
      if (e.ship) {
        e.ship.builtThisTurn = false;
      }
    });

    // Chuyển sang người tiếp theo
    this.currentTurnIndex = (this.currentTurnIndex + 1) % this.turnOrder.length;
    this.turnNumber += 1;
    this.diceRolledThisTurn = false;
    this.devCardPlayedThisTurn = false;
    this.pendingTrade = null;
    this.phase = GAME_PHASES.TURN_ROLL;

    // Xóa toàn bộ sự kiện tạm thời của lượt vừa kết thúc để không bị lặp lại ở lượt sau
    this.lastProduction = null;
    this.lastProductionId = null;
    this.lastSpent = null;
    this.lastBankTrade = null;
    this.lastPlayerTrade = null;
    this.lastSteal = null;
    this.lastDevCardBought = null;
    this.lastDevCardPlayed = null;

    const nextP = this.getCurrentPlayer();
    this.logEvent(`Tới lượt ${nextP.name} (Lượt ${this.turnNumber}).`, 'system');

    return { success: true, nextPlayerId: nextP.id };
  }

  /**
   * Tạo bản snapshot trạng thái phù hợp và bảo mật cho từng người chơi
   */
  getPlayerView(viewerPlayerId) {
    const isGameOver = (this.phase === GAME_PHASES.GAME_OVER);

    const playersView = {};
    Object.values(this.players).forEach(p => {
      const isSelf = (p.id === viewerPlayerId);

      if (isSelf || isGameOver) {
        // Chủ sở hữu (hoặc khi đã kết thúc ván) nhìn thấy đầy đủ thẻ bài của mình
        playersView[p.id] = {
          id: p.id,
          name: p.name,
          color: p.color,
          resources: { ...p.resources },
          totalResourceCount: getTotalResourceCount(p.resources),
          pieces: { ...p.pieces },
          devCards: p.devCards.map(c => ({ id: c.id, type: c.type, turnBought: c.turnBought, isPlayed: c.isPlayed })),
          knightsPlayed: p.knightsPlayed,
          hasLongestRoad: p.hasLongestRoad,
          longestRoadLength: p.longestRoadLength,
          hasLargestArmy: p.hasLargestArmy,
          publicVictoryPoints: p.publicVictoryPoints,
          totalVictoryPoints: p.totalVictoryPoints,
          homeIslands: [...(p.homeIslands || [])],
          foreignIslandsSettled: [...(p.foreignIslandsSettled || [])],
          foreignIslandsCount: (p.foreignIslandsSettled || []).length
        };
      } else {
        // Đối thủ chỉ nhìn thấy tổng số thẻ, ẩn loại thẻ bài bí mật
        playersView[p.id] = {
          id: p.id,
          name: p.name,
          color: p.color,
          totalResourceCount: getTotalResourceCount(p.resources),
          pieces: { ...p.pieces },
          totalDevCardCount: p.devCards.filter(c => !c.isPlayed).length,
          knightsPlayed: p.knightsPlayed,
          hasLongestRoad: p.hasLongestRoad,
          longestRoadLength: p.longestRoadLength,
          hasLargestArmy: p.hasLargestArmy,
          publicVictoryPoints: p.publicVictoryPoints,
          homeIslands: [...(p.homeIslands || [])],
          foreignIslandsSettled: [...(p.foreignIslandsSettled || [])],
          foreignIslandsCount: (p.foreignIslandsSettled || []).length
        };
      }
    });

    return {
      phase: this.phase,
      gameMode: this.gameMode,
      scenario: this.scenario,
      isSeafarers: this.isSeafarers,
      targetVictoryPoints: this.targetVictoryPoints,
      turnNumber: this.turnNumber,
      currentTurnPlayerId: this.turnOrder[this.currentTurnIndex],
      turnOrder: this.turnOrder,
      dice: this.dice,
      diceRolledThisTurn: this.diceRolledThisTurn,
      board: this.board,
      bank: { ...this.bank },
      devCardsRemaining: this.devCardDeck.length,
      awards: this.awards,
      winnerId: this.winnerId,
      players: playersView,
      pendingDiscards: this.pendingDiscards,
      shipMovedThisTurn: this.shipMovedThisTurn,
      pendingGoldClaims: this.pendingGoldClaims || [],
      pirateHexId: this.board.pirateHexId,
      eligibleStealVictims: this.eligibleStealVictims.map(v => {
        const p = this.players[v.id || v] || v;
        return {
          id: p.id,
          name: p.name,
          color: p.color,
          totalResourceCount: getTotalResourceCount(p.resources || {})
        };
      }),
      lastProduction: this.lastProduction,
      lastProductionId: this.lastProductionId,
      lastSpent: this.lastSpent,
      lastBankTrade: this.lastBankTrade,
      lastPlayerTrade: this.lastPlayerTrade,
      lastSteal: this.lastSteal ? {
        id: this.lastSteal.id,
        stealerId: this.lastSteal.stealerId,
        victimId: this.lastSteal.victimId,
        resource: (this.lastSteal.stealerId === viewerPlayerId || this.lastSteal.victimId === viewerPlayerId)
          ? this.lastSteal.stolenResource
          : (this.lastSteal.stolenResource || 'resource')
      } : null,
      lastDevCardBought: this.lastDevCardBought ? {
        id: this.lastDevCardBought.id,
        playerId: this.lastDevCardBought.playerId,
        cardType: (this.lastDevCardBought.playerId === viewerPlayerId) ? this.lastDevCardBought.cardType : 'dev_card'
      } : null,
      lastDevCardPlayed: this.lastDevCardPlayed,
      setupStep: this.setupStep,
      setupLastSettlementVertexId: this.setupLastSettlementVertexId,
      eventLog: this.eventLog.slice(-15)
    };
  }
}
