import { MONOPOLY_SPACES, PROPERTY_GROUPS, getSpace, getPropertiesInGroup } from './boardData.js';
import { CHANCE_CARDS, COMMUNITY_CHEST_CARDS, shuffleDeck } from './cardsData.js';

export const MONOPOLY_PHASES = {
  TURN_START: 'TURN_START',
  TURN_DECISION: 'TURN_DECISION',
  AUCTION: 'AUCTION',
  TURN_MAIN: 'TURN_MAIN',
  DEBT: 'DEBT',
  GAME_OVER: 'GAME_OVER'
};

export class MonopolyEngine {
  constructor(playersList, options = {}) {
    this.startingCash = options.startingCash || 1500;
    this.players = {};
    this.turnOrder = [];
    this.currentTurnIndex = 0;
    this.phase = MONOPOLY_PHASES.TURN_START;
    this.winner = null;
    this.logs = [];

    // Khởi tạo xúc xắc và biến đếm xúc xắc đôi
    this.dice = [1, 2];
    this.doublesCount = 0;
    this.lastRollWasDoubles = false;

    // Bộ bài Cơ hội & Khí vận
    this.chanceDeck = shuffleDeck(CHANCE_CARDS);
    this.communityChestDeck = shuffleDeck(COMMUNITY_CHEST_CARDS);
    this.lastDrawnCard = null;

    // Trạng thái Bất động sản (40 ô)
    this.properties = {};
    MONOPOLY_SPACES.forEach((space) => {
      if (['property', 'railroad', 'utility'].includes(space.type)) {
        this.properties[space.index] = {
          owner: null,
          houses: 0,
          hotel: false,
          mortgaged: false
        };
      }
    });

    // Trạng thái Đấu giá (Auction)
    this.auction = null;

    // Trạng thái Nợ (Debt)
    this.debt = null; // { debtorId, creditorId: 'bank'|playerId, amount, reason }

    // Trạng thái Trao đổi (Trade)
    this.activeTrade = null;

    // Khởi tạo danh sách người chơi
    const order = [...playersList];
    if (options.randomizeTurnOrder !== false) {
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
    }

    order.forEach((p, idx) => {
      this.turnOrder.push(p.id);
      this.players[p.id] = {
        id: p.id,
        name: p.name,
        color: p.color?.hex || '#e74c3c',
        money: this.startingCash,
        position: 0, // Bắt đầu tại GO
        inJail: false,
        jailTurns: 0,
        getOutOfJailCards: 0,
        bankrupt: false,
        propertiesCount: 0
      };
    });

    this.logEvent(`Trò chơi Cờ Tỷ Phú bắt đầu! Thứ tự: ${this.turnOrder.map(id => this.players[id].name).join(' -> ')}`, 'system');
  }

  getCurrentPlayer() {
    return this.players[this.turnOrder[this.currentTurnIndex]];
  }

  getActivePlayers() {
    return this.turnOrder.map(id => this.players[id]).filter(p => !p.bankrupt);
  }

  logEvent(message, type = 'info') {
    this.logs.push({
      id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      timestamp: Date.now(),
      message,
      type
    });
    if (this.logs.length > 100) this.logs.shift();
  }

  calculateNetWorth(playerId) {
    const player = this.players[playerId];
    if (!player || player.bankrupt) return 0;

    let netWorth = player.money;
    Object.entries(this.properties).forEach(([idxStr, prop]) => {
      if (prop.owner === playerId) {
        const space = getSpace(parseInt(idxStr, 10));
        if (prop.mortgaged) {
          netWorth += space.mortgageValue || 0;
        } else {
          netWorth += space.price || 0;
        }
        if (space.houseCost) {
          netWorth += (prop.houses * space.houseCost) + (prop.hotel ? 5 * space.houseCost : 0);
        }
      }
    });

    return netWorth;
  }

  ownsCompleteGroup(playerId, groupKey) {
    if (!playerId || !groupKey) return false;
    const groupSpaces = getPropertiesInGroup(groupKey);
    return groupSpaces.every(s => this.properties[s.index]?.owner === playerId);
  }

  isGroupFreeOfHouses(groupKey) {
    const groupSpaces = getPropertiesInGroup(groupKey);
    return groupSpaces.every(s => (this.properties[s.index]?.houses === 0 && !this.properties[s.index]?.hotel));
  }

  hasMortgagedInGroup(groupKey) {
    const groupSpaces = getPropertiesInGroup(groupKey);
    return groupSpaces.some(s => this.properties[s.index]?.mortgaged);
  }

  // ==========================================
  // LẮC XÚC XẮC & DI CHUYỂN
  // ==========================================
  rollDice(playerId, forcedDice = null) {
    const currentP = this.getCurrentPlayer();
    if (playerId !== currentP.id) {
      return { success: false, error: 'Chưa đến lượt của bạn.' };
    }

    if (this.phase !== MONOPOLY_PHASES.TURN_START) {
      return { success: false, error: 'Bạn đã lắc xúc xắc hoặc đang trong giai đoạn ra quyết định.' };
    }

    const d1 = forcedDice ? forcedDice[0] : Math.floor(Math.random() * 6) + 1;
    const d2 = forcedDice ? forcedDice[1] : Math.floor(Math.random() * 6) + 1;
    this.dice = [d1, d2];
    const isDoubles = (d1 === d2);
    this.lastRollWasDoubles = isDoubles;
    const steps = d1 + d2;

    this.logEvent(`🎲 ${currentP.name} lắc được ${d1} và ${d2} (Tổng: ${steps})${isDoubles ? ' - ĐÔI!' : ''}`, 'info');

    // 1. Trường hợp đang trong tù
    if (currentP.inJail) {
      if (isDoubles) {
        currentP.inJail = false;
        currentP.jailTurns = 0;
        this.doublesCount = 0;
        this.logEvent(`🔓 ${currentP.name} lắc được ĐÔI và được ra tù miễn phí!`, 'success');
        return this.movePlayer(currentP.id, steps, { canRollAgain: false });
      } else {
        currentP.jailTurns += 1;
        if (currentP.jailTurns >= 3) {
          // Lần thứ 3 không ra đôi: bắt buộc nộp $50 phạt để ra tù
          this.logEvent(`⚠️ ${currentP.name} đã ở tù 3 lượt không ra đôi, phải trả $50 tiền phạt để ra tù!`, 'warning');
          return this.chargePlayer(currentP.id, 'bank', 50, 'Tiền phạt ra tù', () => {
            currentP.inJail = false;
            currentP.jailTurns = 0;
            return this.movePlayer(currentP.id, steps, { canRollAgain: false });
          });
        } else {
          this.logEvent(`⛓️ ${currentP.name} không lắc được đôi, tiếp tục ở lại trong tù (Lượt ${currentP.jailTurns}/3).`, 'info');
          this.phase = MONOPOLY_PHASES.TURN_MAIN;
          return { success: true, inJail: true, dice: this.dice };
        }
      }
    }

    // 2. Trường hợp ngoài tù
    if (isDoubles) {
      this.doublesCount += 1;
      if (this.doublesCount >= 3) {
        // Lắc đôi 3 lần liên tiếp: Bị tống vào tù!
        this.logEvent(`🚨 ${currentP.name} lắc ĐÔI 3 lần liên tiếp! Bị bắt vào tù vì chạy quá tốc độ!`, 'danger');
        this.sendToJail(currentP.id);
        this.phase = MONOPOLY_PHASES.TURN_MAIN;
        return { success: true, sentToJail: true, dice: this.dice };
      }
    } else {
      this.doublesCount = 0;
    }

    return this.movePlayer(currentP.id, steps, { canRollAgain: isDoubles });
  }

  movePlayer(playerId, steps, options = {}) {
    const player = this.players[playerId];
    const oldPos = player.position;
    let newPos = (oldPos + steps) % 40;
    if (newPos < 0) newPos += 40;

    // Kiểm tra đi qua hoặc đến ô GO (vị trí 0)
    if (steps > 0 && (oldPos + steps >= 40)) {
      player.money += 200;
      this.logEvent(`🚩 ${player.name} đi qua hoặc đáp vào ô Bắt Đầu (GO) và nhận $200!`, 'success');
    }

    player.position = newPos;
    const landedSpace = getSpace(newPos);
    this.logEvent(`🚶 ${player.name} đi ${steps} bước và dừng tại [${landedSpace.name}] (${landedSpace.englishName})`, 'info');

    const res = this.handleSpaceLanding(playerId, landedSpace, options);
    return { ...res, dice: this.dice, position: newPos };
  }

  sendToJail(playerId) {
    const player = this.players[playerId];
    player.position = 10;
    player.inJail = true;
    player.jailTurns = 0;
    this.doublesCount = 0;
    this.lastRollWasDoubles = false;
  }

  handleSpaceLanding(playerId, space, options = {}) {
    const player = this.players[playerId];

    // 1. Ô Bắt Đầu (GO), Bãi đỗ xe (Free Parking), Thăm tù (Jail)
    if (space.type === 'go' || space.type === 'free_parking' || space.type === 'jail') {
      this.phase = MONOPOLY_PHASES.TURN_MAIN;
      return { success: true, space, phase: this.phase, canRollAgain: options.canRollAgain };
    }

    // 2. Ô Vào Tù (Go To Jail)
    if (space.type === 'go_to_jail') {
      this.logEvent(`👮 ${player.name} đáp vào ô Vào Tù! Bị áp giải thẳng vào Nhà Tù!`, 'danger');
      this.sendToJail(playerId);
      this.phase = MONOPOLY_PHASES.TURN_MAIN;
      return { success: true, space, sentToJail: true };
    }

    // 3. Ô Nộp Thuế (Income Tax, Luxury Tax)
    if (space.type === 'tax') {
      const tax = space.taxAmount || 100;
      this.logEvent(`💸 ${player.name} phải nộp ${space.name}: $${tax}`, 'warning');
      return this.chargePlayer(playerId, 'bank', tax, space.name, () => {
        this.phase = MONOPOLY_PHASES.TURN_MAIN;
        return { success: true, space, paidTax: tax, canRollAgain: options.canRollAgain };
      });
    }

    // 4. Ô Cơ Hội (Chance) hoặc Khí Vận (Community Chest)
    if (space.type === 'chance' || space.type === 'community_chest') {
      const isChance = (space.type === 'chance');
      const card = isChance ? this.drawChanceCard() : this.drawCommunityChestCard();
      this.lastDrawnCard = { ...card, spaceType: space.type };
      this.logEvent(`🎴 ${player.name} rút lá bài [${space.name}]: "${card.title}" - ${card.text}`, 'info');
      return this.applyCardEffect(playerId, card, options);
    }

    // 5. Ô Bất động sản / Ga Tàu / Tiện ích
    if (['property', 'railroad', 'utility'].includes(space.type)) {
      const propState = this.properties[space.index];

      // a) Chưa có chủ sở hữu -> Mua hoặc Đấu giá
      if (!propState.owner) {
        this.phase = MONOPOLY_PHASES.TURN_DECISION;
        return {
          success: true,
          space,
          decisionRequired: true,
          price: space.price,
          canBuy: player.money >= space.price,
          canRollAgain: options.canRollAgain
        };
      }

      // b) Thuộc sở hữu của chính mình
      if (propState.owner === playerId) {
        this.logEvent(`🏡 ${player.name} dừng chân tại bất động sản của chính mình.`, 'info');
        this.phase = MONOPOLY_PHASES.TURN_MAIN;
        return { success: true, space, phase: this.phase, canRollAgain: options.canRollAgain };
      }

      // c) Thuộc sở hữu của đối thủ
      const owner = this.players[propState.owner];

      // Nếu đang bị thế chấp: Miễn tiền thuê!
      if (propState.mortgaged) {
        this.logEvent(`ℹ️ [${space.name}] đang bị thế chấp bởi ${owner.name}, không phải trả tiền thuê.`, 'info');
        this.phase = MONOPOLY_PHASES.TURN_MAIN;
        return { success: true, space, phase: this.phase, canRollAgain: options.canRollAgain };
      }

      // Tính tiền thuê chuẩn quốc tế
      const rent = this.calculateRent(space.index, this.dice[0] + this.dice[1]);
      this.logEvent(`💰 ${player.name} phải trả tiền thuê $${rent} cho ${owner.name} tại [${space.name}]`, 'warning');

      return this.chargePlayer(playerId, owner.id, rent, `Tiền thuê [${space.name}]`, () => {
        this.phase = MONOPOLY_PHASES.TURN_MAIN;
        return { success: true, space, rentPaid: rent, to: owner.name, canRollAgain: options.canRollAgain };
      });
    }

    this.phase = MONOPOLY_PHASES.TURN_MAIN;
    return { success: true, space, canRollAgain: options.canRollAgain };
  }

  // ==========================================
  // TÍNH TIỀN THUÊ (RENT) CHUẨN QUỐC TẾ
  // ==========================================
  calculateRent(spaceIndex, diceSum = 7) {
    const space = getSpace(spaceIndex);
    const prop = this.properties[spaceIndex];
    if (!prop || !prop.owner || prop.mortgaged) return 0;

    const ownerId = prop.owner;

    // 1. Đất thường (Street Property)
    if (space.type === 'property') {
      if (prop.hotel) {
        return space.rent[5];
      }
      if (prop.houses > 0) {
        return space.rent[prop.houses];
      }
      // Chưa xây nhà: nếu sở hữu trọn bộ màu thì tiền thuê gấp đôi!
      const hasFullGroup = this.ownsCompleteGroup(ownerId, space.group);
      return hasFullGroup ? (space.rent[0] * 2) : space.rent[0];
    }

    // 2. Ga Tàu (Railroad)
    if (space.type === 'railroad') {
      const ownedRailroads = [5, 15, 25, 35].filter(idx => this.properties[idx]?.owner === ownerId).length;
      return space.rent[Math.min(ownedRailroads - 1, 3)] || 25;
    }

    // 3. Tiện Ích (Utility)
    if (space.type === 'utility') {
      const ownedUtilities = [12, 28].filter(idx => this.properties[idx]?.owner === ownerId).length;
      const mult = (ownedUtilities >= 2) ? 10 : 4;
      return diceSum * mult;
    }

    return 0;
  }

  // ==========================================
  // QUYẾT ĐỊNH MUA HOẶC ĐẤU GIÁ
  // ==========================================
  buyProperty(playerId) {
    const currentP = this.getCurrentPlayer();
    if (playerId !== currentP.id) return { success: false, error: 'Không phải lượt của bạn.' };
    if (this.phase !== MONOPOLY_PHASES.TURN_DECISION) return { success: false, error: 'Không thể mua vào lúc này.' };

    const space = getSpace(currentP.position);
    const prop = this.properties[space.index];

    if (!prop || prop.owner) return { success: false, error: 'Bất động sản này không khả dụng để mua.' };
    if (currentP.money < space.price) return { success: false, error: 'Bạn không đủ tiền để mua bất động sản này.' };

    currentP.money -= space.price;
    prop.owner = currentP.id;
    currentP.propertiesCount = (currentP.propertiesCount || 0) + 1;

    this.logEvent(`🎉 ${currentP.name} đã mua [${space.name}] với giá niêm yết $${space.price}!`, 'success');
    this.phase = MONOPOLY_PHASES.TURN_MAIN;

    return { success: true, space, owner: currentP.id, remainingMoney: currentP.money };
  }

  declineProperty(playerId) {
    const currentP = this.getCurrentPlayer();
    if (playerId !== currentP.id) return { success: false, error: 'Không phải lượt của bạn.' };
    if (this.phase !== MONOPOLY_PHASES.TURN_DECISION) return { success: false, error: 'Không có bất động sản nào đang chờ quyết định.' };

    const space = getSpace(currentP.position);
    this.logEvent(`📢 ${currentP.name} từ chối mua [${space.name}]. Bắt đầu Đấu Giá công khai theo luật chuẩn!`, 'info');

    return this.startAuction(space.index);
  }

  // ==========================================
  // ĐẤU GIÁ CHUẨN QUỐC TẾ (AUCTION)
  // ==========================================
  startAuction(spaceIndex) {
    const activePlayers = this.getActivePlayers();
    if (activePlayers.length === 0) {
      this.phase = MONOPOLY_PHASES.TURN_MAIN;
      return { success: false, error: 'Không có người chơi tham gia đấu giá.' };
    }

    this.phase = MONOPOLY_PHASES.AUCTION;
    this.auction = {
      spaceIndex,
      currentBid: 10, // Khởi điểm $10
      highestBidderId: null,
      activeBidders: activePlayers.map(p => p.id),
      passedBidders: new Set()
    };

    const space = getSpace(spaceIndex);
    this.logEvent(`🔨 Bắt đầu đấu giá [${space.name}]. Giá khởi điểm: $10.`, 'info');

    return { success: true, phase: this.phase, auction: this.getPublicAuction() };
  }

  placeBid(playerId, bidAmount) {
    if (this.phase !== MONOPOLY_PHASES.AUCTION || !this.auction) {
      return { success: false, error: 'Hiện không có phiên đấu giá nào.' };
    }

    const player = this.players[playerId];
    if (!player || player.bankrupt) return { success: false, error: 'Người chơi không hợp lệ.' };
    if (this.auction.passedBidders.has(playerId)) {
      return { success: false, error: 'Bạn đã bỏ lượt đấu giá này.' };
    }

    if (bidAmount <= this.auction.currentBid) {
      return { success: false, error: `Giá đặt phải lớn hơn giá hiện tại ($${this.auction.currentBid}).` };
    }

    if (player.money < bidAmount) {
      return { success: false, error: 'Bạn không đủ tiền mặt để đặt mức giá này.' };
    }

    this.auction.currentBid = bidAmount;
    this.auction.highestBidderId = playerId;
    this.logEvent(`🏷️ ${player.name} đặt giá $${bidAmount} cho [${getSpace(this.auction.spaceIndex).name}]`, 'info');

    return { success: true, auction: this.getPublicAuction() };
  }

  passBid(playerId) {
    if (this.phase !== MONOPOLY_PHASES.AUCTION || !this.auction) {
      return { success: false, error: 'Hiện không có phiên đấu giá nào.' };
    }

    const player = this.players[playerId];
    this.auction.passedBidders.add(playerId);
    this.logEvent(`🏳️ ${player?.name || playerId} đã bỏ cuộc trong phiên đấu giá.`, 'info');

    // Kiểm tra xem còn bao nhiêu người chơi chưa pass
    const remainingBidders = this.auction.activeBidders.filter(id => !this.auction.passedBidders.has(id));

    // Nếu chỉ còn 1 người hoặc tất cả đã pass
    if (remainingBidders.length <= 1) {
      const winnerId = this.auction.highestBidderId || (remainingBidders.length === 1 ? remainingBidders[0] : null);
      return this.finalizeAuction(winnerId);
    }

    return { success: true, auction: this.getPublicAuction() };
  }

  finalizeAuction(winnerId) {
    const spaceIndex = this.auction.spaceIndex;
    const space = getSpace(spaceIndex);
    const prop = this.properties[spaceIndex];

    if (winnerId && this.auction.highestBidderId) {
      const winner = this.players[winnerId];
      const price = this.auction.currentBid;
      winner.money -= price;
      prop.owner = winnerId;
      winner.propertiesCount = (winner.propertiesCount || 0) + 1;
      this.logEvent(`🏆 ${winner.name} đã thắng đấu giá [${space.name}] với mức giá $${price}!`, 'success');
    } else {
      this.logEvent(`❌ Không có ai mua [${space.name}] trong phiên đấu giá. Tài sản vẫn thuộc về Ngân hàng.`, 'info');
    }

    this.auction = null;
    this.phase = MONOPOLY_PHASES.TURN_MAIN;
    return { success: true, phase: this.phase, owner: prop.owner };
  }

  getPublicAuction() {
    if (!this.auction) return null;
    const space = getSpace(this.auction.spaceIndex);
    return {
      spaceIndex: this.auction.spaceIndex,
      spaceName: space.name,
      englishName: space.englishName,
      group: space.group,
      currentBid: this.auction.currentBid,
      highestBidderId: this.auction.highestBidderId,
      highestBidderName: this.auction.highestBidderId ? this.players[this.auction.highestBidderId]?.name : null,
      passedBidders: Array.from(this.auction.passedBidders)
    };
  }

  // ==========================================
  // XÂY DỰNG NHÀ & KHÁCH SẠN (HOUSES & HOTELS)
  // ==========================================
  buildHouse(playerId, spaceIndex) {
    const player = this.players[playerId];
    if (this.phase !== MONOPOLY_PHASES.TURN_MAIN && this.phase !== MONOPOLY_PHASES.TURN_START) {
      return { success: false, error: 'Chỉ có thể xây nhà trong lượt của bạn khi không trong tranh chấp.' };
    }

    const space = getSpace(spaceIndex);
    const prop = this.properties[spaceIndex];

    if (!space || space.type !== 'property') return { success: false, error: 'Ô này không thể xây nhà.' };
    if (prop.owner !== playerId) return { success: false, error: 'Bạn không sở hữu bất động sản này.' };

    // Phải sở hữu trọn bộ màu
    if (!this.ownsCompleteGroup(playerId, space.group)) {
      return { success: false, error: 'Bạn phải sở hữu trọn bộ tất cả các ô cùng màu mới được phép xây nhà.' };
    }

    // Không được có ô nào trong bộ màu đang bị thế chấp
    if (this.hasMortgagedInGroup(space.group)) {
      return { success: false, error: 'Không thể xây nhà khi có ô cùng màu đang bị thế chấp.' };
    }

    if (prop.hotel) {
      return { success: false, error: 'Bất động sản này đã đạt cấp tối đa (Khách sạn).' };
    }

    const houseCost = space.houseCost;
    if (player.money < houseCost) {
      return { success: false, error: `Bạn cần $${houseCost} để xây nhà/khách sạn.` };
    }

    // Quy tắc xây đều (Even Building Rule chuẩn quốc tế):
    // Số nhà trên ô này không được vượt quá số nhà của ô ít nhà nhất trong nhóm + 1
    const groupSpaces = getPropertiesInGroup(space.group);
    const houseCounts = groupSpaces.map(s => {
      const p = this.properties[s.index];
      return p.hotel ? 5 : p.houses;
    });
    const currentLevel = prop.hotel ? 5 : prop.houses;
    const minLevel = Math.min(...houseCounts);

    if (currentLevel > minLevel) {
      return { success: false, error: 'Luật xây đều chuẩn quốc tế: Bạn phải xây đều các ô trong cùng bộ màu trước khi nâng cấp thêm.' };
    }

    player.money -= houseCost;
    if (prop.houses === 4) {
      prop.houses = 0;
      prop.hotel = true;
      this.logEvent(`🏨 ${player.name} đã nâng cấp lên KHÁCH SẠN tại [${space.name}] (-$${houseCost})!`, 'success');
    } else {
      prop.houses += 1;
      this.logEvent(`🏡 ${player.name} đã xây Ngôi nhà thứ ${prop.houses} tại [${space.name}] (-$${houseCost})!`, 'success');
    }

    return { success: true, spaceIndex, houses: prop.houses, hotel: prop.hotel, money: player.money };
  }

  sellHouse(playerId, spaceIndex) {
    const player = this.players[playerId];
    const space = getSpace(spaceIndex);
    const prop = this.properties[spaceIndex];

    if (!space || space.type !== 'property' || prop.owner !== playerId) {
      return { success: false, error: 'Bất động sản không hợp lệ.' };
    }

    if (prop.houses === 0 && !prop.hotel) {
      return { success: false, error: 'Ô này chưa có nhà để bán.' };
    }

    // Quy tắc bán đều (Even Selling Rule)
    const groupSpaces = getPropertiesInGroup(space.group);
    const houseLevels = groupSpaces.map(s => {
      const p = this.properties[s.index];
      return p.hotel ? 5 : p.houses;
    });
    const currentLevel = prop.hotel ? 5 : prop.houses;
    const maxLevel = Math.max(...houseLevels);

    if (currentLevel < maxLevel) {
      return { success: false, error: 'Luật bán đều chuẩn quốc tế: Bạn phải hạ cấp từ những ô có cấp độ cao nhất trước.' };
    }

    const refund = Math.floor(space.houseCost / 2);
    player.money += refund;

    if (prop.hotel) {
      prop.hotel = false;
      prop.houses = 4;
      this.logEvent(`🏚️ ${player.name} đã bán Khách sạn tại [${space.name}], hoàn lại 4 nhà và nhận $${refund}.`, 'info');
    } else {
      prop.houses -= 1;
      this.logEvent(`🏚️ ${player.name} đã bán 1 ngôi nhà tại [${space.name}] và nhận $${refund}.`, 'info');
    }

    // Nếu đang trong trạng thái Nợ (Debt), kiểm tra xem đã đủ trả nợ chưa
    if (this.debt && this.debt.debtorId === playerId) {
      this.checkDebtResolution();
    }

    return { success: true, spaceIndex, houses: prop.houses, hotel: prop.hotel, money: player.money };
  }

  // ==========================================
  // THẾ CHẤP & CHUỘC THẾ CHẤP (MORTGAGE)
  // ==========================================
  mortgageProperty(playerId, spaceIndex) {
    const player = this.players[playerId];
    const space = getSpace(spaceIndex);
    const prop = this.properties[spaceIndex];

    if (!space || !prop || prop.owner !== playerId) return { success: false, error: 'Bạn không sở hữu ô này.' };
    if (prop.mortgaged) return { success: false, error: 'Ô này đã được thế chấp rồi.' };

    // Không được thế chấp nếu trong cùng nhóm màu còn có nhà/khách sạn
    if (space.group && !this.isGroupFreeOfHouses(space.group)) {
      return { success: false, error: 'Bạn phải bán hết toàn bộ nhà/khách sạn trên các ô cùng màu trước khi thế chấp.' };
    }

    const mortgageValue = space.mortgageValue || Math.floor(space.price / 2);
    prop.mortgaged = true;
    player.money += mortgageValue;

    this.logEvent(`🏦 ${player.name} đã thế chấp [${space.name}] và nhận $${mortgageValue} từ ngân hàng.`, 'info');

    if (this.debt && this.debt.debtorId === playerId) {
      this.checkDebtResolution();
    }

    return { success: true, spaceIndex, mortgaged: true, money: player.money };
  }

  unmortgageProperty(playerId, spaceIndex) {
    const player = this.players[playerId];
    const space = getSpace(spaceIndex);
    const prop = this.properties[spaceIndex];

    if (!space || !prop || prop.owner !== playerId) return { success: false, error: 'Bạn không sở hữu ô này.' };
    if (!prop.mortgaged) return { success: false, error: 'Ô này hiện không bị thế chấp.' };

    // Chuộc thế chấp tốn giá trị thế chấp + 10% tiền lãi
    const mortgageValue = space.mortgageValue || Math.floor(space.price / 2);
    const unmortgageCost = Math.round(mortgageValue * 1.1);

    if (player.money < unmortgageCost) {
      return { success: false, error: `Bạn cần $${unmortgageCost} để chuộc thế chấp (gồm 10% lãi ngân hàng).` };
    }

    player.money -= unmortgageCost;
    prop.mortgaged = false;

    this.logEvent(`📜 ${player.name} đã chuộc thế chấp [${space.name}] với chi phí $${unmortgageCost}.`, 'success');

    return { success: true, spaceIndex, mortgaged: false, money: player.money };
  }

  // ==========================================
  // XỬ LÝ NHÀ TÙ (JAIL OPTIONS)
  // ==========================================
  payJailFine(playerId) {
    const currentP = this.getCurrentPlayer();
    if (playerId !== currentP.id) return { success: false, error: 'Chưa đến lượt của bạn.' };
    if (!currentP.inJail) return { success: false, error: 'Bạn hiện không ở trong tù.' };
    if (this.phase !== MONOPOLY_PHASES.TURN_START) return { success: false, error: 'Chỉ có thể nộp phạt đầu lượt.' };

    if (currentP.money < 50) return { success: false, error: 'Bạn không đủ $50 để nộp phạt ra tù.' };

    currentP.money -= 50;
    currentP.inJail = false;
    currentP.jailTurns = 0;
    this.logEvent(`💰 ${currentP.name} đã nộp phạt $50 và được ra tù ngay lập tức!`, 'success');

    return { success: true, inJail: false, money: currentP.money };
  }

  useJailCard(playerId) {
    const currentP = this.getCurrentPlayer();
    if (playerId !== currentP.id) return { success: false, error: 'Chưa đến lượt của bạn.' };
    if (!currentP.inJail) return { success: false, error: 'Bạn hiện không ở trong tù.' };
    if (this.phase !== MONOPOLY_PHASES.TURN_START) return { success: false, error: 'Chỉ có thể dùng thẻ đầu lượt.' };

    if ((currentP.getOutOfJailCards || 0) <= 0) {
      return { success: false, error: 'Bạn không có Thẻ Ra Tù Miễn Phí nào.' };
    }

    currentP.getOutOfJailCards -= 1;
    currentP.inJail = false;
    currentP.jailTurns = 0;
    this.logEvent(`🎫 ${currentP.name} đã sử dụng Thẻ Ra Tù Miễn Phí và được trả tự do!`, 'success');

    return { success: true, inJail: false, remainingCards: currentP.getOutOfJailCards };
  }

  // ==========================================
  // HỆ THỐNG THU TIỀN & XỬ LÝ NỢ (DEBT & BANKRUPTCY)
  // ==========================================
  chargePlayer(debtorId, creditorId, amount, reason, onSuccessCallback) {
    const debtor = this.players[debtorId];
    if (!debtor) return { success: false };

    // Nếu người chơi có đủ tiền mặt
    if (debtor.money >= amount) {
      debtor.money -= amount;
      if (creditorId && creditorId !== 'bank') {
        const creditor = this.players[creditorId];
        if (creditor) creditor.money += amount;
      }
      if (typeof onSuccessCallback === 'function') {
        return onSuccessCallback();
      }
      return { success: true, paid: amount };
    }

    // Nếu KHÔNG ĐỦ TIỀN MẶT -> Chuyển sang trạng thái DEBT (Nợ)
    this.phase = MONOPOLY_PHASES.DEBT;
    this.debt = {
      debtorId,
      creditorId,
      amount,
      reason,
      onSuccessCallback
    };

    const maxLiquidation = this.calculateMaxLiquidation(debtorId);
    this.logEvent(`⚠️ ${debtor.name} không đủ tiền mặt để trả $${amount} (${reason}). Cần bán nhà hoặc thế chấp để thanh toán! (Khả năng huy động tối đa: $${maxLiquidation + debtor.money})`, 'danger');

    return {
      success: true,
      phase: this.phase,
      inDebt: true,
      debtAmount: amount,
      currentMoney: debtor.money,
      canPayAfterLiquidation: (maxLiquidation + debtor.money >= amount)
    };
  }

  calculateMaxLiquidation(playerId) {
    let sum = 0;
    Object.entries(this.properties).forEach(([idxStr, prop]) => {
      if (prop.owner === playerId) {
        const space = getSpace(parseInt(idxStr, 10));
        if (prop.houses > 0 || prop.hotel) {
          const totalHouses = prop.hotel ? 5 : prop.houses;
          sum += Math.floor((totalHouses * space.houseCost) / 2);
        }
        if (!prop.mortgaged) {
          sum += space.mortgageValue || Math.floor(space.price / 2);
        }
      }
    });
    return sum;
  }

  checkDebtResolution() {
    if (!this.debt) return;
    const debtor = this.players[this.debt.debtorId];
    if (debtor.money >= this.debt.amount) {
      const amount = this.debt.amount;
      const creditorId = this.debt.creditorId;
      debtor.money -= amount;

      if (creditorId && creditorId !== 'bank') {
        const creditor = this.players[creditorId];
        if (creditor) creditor.money += amount;
      }

      this.logEvent(`✅ ${debtor.name} đã gom đủ tiền và hoàn tất thanh toán khoản nợ $${amount}!`, 'success');
      const callback = this.debt.onSuccessCallback;
      this.debt = null;
      this.phase = MONOPOLY_PHASES.TURN_MAIN;

      if (typeof callback === 'function') {
        callback();
      }
    }
  }

  payDebt(playerId) {
    if (this.phase !== MONOPOLY_PHASES.DEBT || !this.debt || this.debt.debtorId !== playerId) {
      return { success: false, error: 'Bạn không có khoản nợ nào cần thanh toán.' };
    }
    const debtor = this.players[playerId];
    if (debtor.money < this.debt.amount) {
      return { success: false, error: `Bạn chưa đủ tiền mặt để trả khoản nợ $${this.debt.amount}. Hãy thế chấp thêm hoặc bán nhà.` };
    }
    this.checkDebtResolution();
    return { success: true, phase: this.phase, remainingMoney: debtor.money };
  }

  declareBankruptcy(playerId) {
    if (!this.debt || this.debt.debtorId !== playerId) {
      return { success: false, error: 'Bạn chỉ có thể tuyên bố phá sản khi không có khả năng thanh toán nợ.' };
    }

    const debtor = this.players[playerId];
    const creditorId = this.debt.creditorId;
    debtor.bankrupt = true;

    this.logEvent(`💥 ${debtor.name} CHÍNH THỨC TUYÊN BỐ PHÁ SẢN! Bị loại khỏi ván cờ.`, 'danger');

    // Chuyển giao tài sản
    if (creditorId && creditorId !== 'bank') {
      const creditor = this.players[creditorId];
      if (creditor) {
        creditor.money += Math.max(0, debtor.money);
        // Chuyển giao bất động sản
        Object.entries(this.properties).forEach(([idxStr, prop]) => {
          if (prop.owner === playerId) {
            prop.owner = creditorId;
            creditor.propertiesCount = (creditor.propertiesCount || 0) + 1;
          }
        });
        creditor.getOutOfJailCards = (creditor.getOutOfJailCards || 0) + (debtor.getOutOfJailCards || 0);
        this.logEvent(`💼 Toàn bộ tài sản và đất đai của ${debtor.name} đã được chuyển giao cho ${creditor.name}.`, 'warning');
      }
    } else {
      // Nợ ngân hàng: Toàn bộ đất đai trả về Ngân hàng, dỡ bỏ thế chấp
      Object.entries(this.properties).forEach(([idxStr, prop]) => {
        if (prop.owner === playerId) {
          prop.owner = null;
          prop.houses = 0;
          prop.hotel = false;
          prop.mortgaged = false;
        }
      });
      this.logEvent(`🏦 Toàn bộ bất động sản của ${debtor.name} đã được trả về Ngân hàng.`, 'info');
    }

    debtor.money = 0;
    this.debt = null;

    // Kiểm tra điều kiện thắng
    const remainingActive = this.getActivePlayers();
    if (remainingActive.length === 1) {
      this.winner = remainingActive[0].id;
      this.phase = MONOPOLY_PHASES.GAME_OVER;
      this.logEvent(`👑 CHÚC MỪNG ${remainingActive[0].name} ĐÃ GIÀNH CHIẾN THẮNG TRÒ CHƠI CỜ TỶ PHÚ!`, 'success');
      return { success: true, gameOver: true, winner: remainingActive[0] };
    }

    // Chuyển lượt sang người kế tiếp
    this.phase = MONOPOLY_PHASES.TURN_START;
    this.advanceTurn();
    return { success: true, gameOver: false };
  }

  // ==========================================
  // BÀI CƠ HỘI & KHÍ VẬN (CARDS EXECUTION)
  // ==========================================
  drawChanceCard() {
    if (this.chanceDeck.length === 0) {
      this.chanceDeck = shuffleDeck(CHANCE_CARDS);
    }
    return this.chanceDeck.pop();
  }

  drawCommunityChestCard() {
    if (this.communityChestDeck.length === 0) {
      this.communityChestDeck = shuffleDeck(COMMUNITY_CHEST_CARDS);
    }
    return this.communityChestDeck.pop();
  }

  applyCardEffect(playerId, card, options = {}) {
    const player = this.players[playerId];

    switch (card.action) {
      case 'move_to': {
        const dest = card.destination;
        const currentPos = player.position;
        const steps = (dest >= currentPos) ? (dest - currentPos) : (40 - currentPos + dest);
        return this.movePlayer(playerId, steps, options);
      }
      case 'move_relative': {
        return this.movePlayer(playerId, card.steps, options);
      }
      case 'go_to_jail': {
        this.sendToJail(playerId);
        this.phase = MONOPOLY_PHASES.TURN_MAIN;
        return { success: true, card, sentToJail: true };
      }
      case 'get_out_of_jail': {
        player.getOutOfJailCards = (player.getOutOfJailCards || 0) + 1;
        this.phase = MONOPOLY_PHASES.TURN_MAIN;
        return { success: true, card, getOutOfJailCards: player.getOutOfJailCards, canRollAgain: options.canRollAgain };
      }
      case 'collect': {
        player.money += card.amount;
        this.phase = MONOPOLY_PHASES.TURN_MAIN;
        return { success: true, card, collected: card.amount, canRollAgain: options.canRollAgain };
      }
      case 'pay': {
        return this.chargePlayer(playerId, 'bank', card.amount, card.title, () => {
          this.phase = MONOPOLY_PHASES.TURN_MAIN;
          return { success: true, card, paid: card.amount, canRollAgain: options.canRollAgain };
        });
      }
      case 'pay_each_player': {
        const activeOpponents = this.getActivePlayers().filter(p => p.id !== playerId);
        const total = activeOpponents.length * card.amount;
        return this.chargePlayer(playerId, 'bank', total, card.title, () => {
          activeOpponents.forEach(p => { p.money += card.amount; });
          this.phase = MONOPOLY_PHASES.TURN_MAIN;
          return { success: true, card, paidEach: card.amount, canRollAgain: options.canRollAgain };
        });
      }
      case 'collect_from_each_player': {
        const activeOpponents = this.getActivePlayers().filter(p => p.id !== playerId);
        let collectedTotal = 0;
        activeOpponents.forEach(p => {
          const deduct = Math.min(p.money, card.amount);
          p.money -= deduct;
          collectedTotal += deduct;
        });
        player.money += collectedTotal;
        this.phase = MONOPOLY_PHASES.TURN_MAIN;
        return { success: true, card, collectedTotal, canRollAgain: options.canRollAgain };
      }
      case 'property_repairs': {
        let houseCount = 0;
        let hotelCount = 0;
        Object.entries(this.properties).forEach(([idxStr, prop]) => {
          if (prop.owner === playerId) {
            if (prop.hotel) hotelCount += 1;
            else houseCount += prop.houses;
          }
        });
        const cost = (houseCount * card.houseCost) + (hotelCount * card.hotelCost);
        this.logEvent(`🔧 Chi phí sửa chữa: ${houseCount} nhà x $${card.houseCost} + ${hotelCount} khách sạn x $${card.hotelCost} = $${cost}`, 'warning');
        return this.chargePlayer(playerId, 'bank', cost, card.title, () => {
          this.phase = MONOPOLY_PHASES.TURN_MAIN;
          return { success: true, card, repairsCost: cost, canRollAgain: options.canRollAgain };
        });
      }
      case 'nearest_utility': {
        const currentPos = player.position;
        // Tiện ích ở vị trí 12 và 28
        const target = (currentPos < 12 || currentPos >= 28) ? 12 : 28;
        const steps = (target >= currentPos) ? (target - currentPos) : (40 - currentPos + target);
        return this.movePlayer(playerId, steps, options);
      }
      case 'nearest_railroad': {
        const currentPos = player.position;
        // Ga tàu ở vị trí 5, 15, 25, 35
        const rrs = [5, 15, 25, 35];
        let target = rrs.find(pos => pos > currentPos);
        if (target === undefined) target = 5;
        const steps = (target >= currentPos) ? (target - currentPos) : (40 - currentPos + target);
        return this.movePlayer(playerId, steps, options);
      }
      default:
        this.phase = MONOPOLY_PHASES.TURN_MAIN;
        return { success: true, card, canRollAgain: options.canRollAgain };
    }
  }

  // ==========================================
  // TRAO ĐỔI (TRADE) GIỮA CÁC NGƯỜI CHƠI
  // ==========================================
  createTradeOffer(initiatorId, targetPlayerId, tradeData) {
    if (initiatorId === targetPlayerId) return { success: false, error: 'Không thể tự trao đổi với chính mình.' };
    const initiator = this.players[initiatorId];
    const target = this.players[targetPlayerId];
    if (!initiator || !target || initiator.bankrupt || target.bankrupt) {
      return { success: false, error: 'Người chơi trao đổi không hợp lệ.' };
    }

    // Validate tài sản và tiền đưa ra
    const { giveCash = 0, giveProperties = [], giveJailCards = 0, receiveCash = 0, receiveProperties = [], receiveJailCards = 0 } = tradeData;

    if (initiator.money < giveCash) return { success: false, error: 'Bạn không đủ tiền mặt để đưa ra trao đổi.' };
    if ((initiator.getOutOfJailCards || 0) < giveJailCards) return { success: false, error: 'Bạn không đủ Thẻ ra tù để trao đổi.' };

    for (const pIdx of giveProperties) {
      if (this.properties[pIdx]?.owner !== initiatorId) {
        return { success: false, error: `Bạn không sở hữu bất động sản ô số ${pIdx}.` };
      }
    }

    this.activeTrade = {
      id: `trade_${Date.now()}`,
      fromPlayerId: initiatorId,
      toPlayerId: targetPlayerId,
      giveCash,
      giveProperties,
      giveJailCards,
      receiveCash,
      receiveProperties,
      receiveJailCards
    };

    this.logEvent(`🤝 ${initiator.name} đã gửi đề nghị trao đổi cho ${target.name}.`, 'info');
    return { success: true, trade: this.activeTrade };
  }

  respondTrade(targetPlayerId, accept) {
    if (!this.activeTrade || this.activeTrade.toPlayerId !== targetPlayerId) {
      return { success: false, error: 'Không có lời đề nghị trao đổi nào đang chờ bạn.' };
    }

    const trade = this.activeTrade;
    const initiator = this.players[trade.fromPlayerId];
    const target = this.players[trade.toPlayerId];

    if (!accept) {
      this.logEvent(`❌ ${target.name} đã từ chối đề nghị trao đổi của ${initiator.name}.`, 'info');
      this.activeTrade = null;
      return { success: true, accepted: false };
    }

    // Kiểm tra lại điều kiện tài chính
    if (initiator.money < trade.giveCash || target.money < trade.receiveCash) {
      this.activeTrade = null;
      return { success: false, error: 'Một trong hai bên không đủ tiền mặt để hoàn tất giao dịch.' };
    }

    // Thực hiện trao đổi
    initiator.money -= trade.giveCash;
    target.money += trade.giveCash;

    target.money -= trade.receiveCash;
    initiator.money += trade.receiveCash;

    initiator.getOutOfJailCards = (initiator.getOutOfJailCards || 0) - trade.giveJailCards + trade.receiveJailCards;
    target.getOutOfJailCards = (target.getOutOfJailCards || 0) - trade.receiveJailCards + trade.giveJailCards;

    trade.giveProperties.forEach(pIdx => {
      if (this.properties[pIdx]) {
        this.properties[pIdx].owner = target.id;
      }
    });

    trade.receiveProperties.forEach(pIdx => {
      if (this.properties[pIdx]) {
        this.properties[pIdx].owner = initiator.id;
      }
    });

    this.logEvent(`🎉 Giao dịch thành công giữa ${initiator.name} và ${target.name}!`, 'success');
    this.activeTrade = null;
    return { success: true, accepted: true };
  }

  cancelTrade(playerId) {
    if (this.activeTrade && (this.activeTrade.fromPlayerId === playerId || this.activeTrade.toPlayerId === playerId)) {
      this.activeTrade = null;
      return { success: true };
    }
    return { success: false, error: 'Không thể hủy giao dịch này.' };
  }

  // ==========================================
  // KẾT THÚC LƯỢT (END TURN)
  // ==========================================
  endTurn(playerId) {
    const currentP = this.getCurrentPlayer();
    if (playerId !== currentP.id) {
      return { success: false, error: 'Không phải lượt của bạn.' };
    }

    if (this.phase === MONOPOLY_PHASES.TURN_START) {
      return { success: false, error: 'Bạn phải lắc xúc xắc trước khi kết thúc lượt.' };
    }

    if (this.phase === MONOPOLY_PHASES.TURN_DECISION) {
      return { success: false, error: 'Bạn phải chọn Mua hoặc Từ chối ô đất trước khi kết thúc lượt.' };
    }

    if (this.phase === MONOPOLY_PHASES.AUCTION) {
      return { success: false, error: 'Đang diễn ra phiên đấu giá.' };
    }

    if (this.phase === MONOPOLY_PHASES.DEBT) {
      return { success: false, error: 'Bạn đang nợ tiền, hãy thanh toán hoặc tuyên bố phá sản.' };
    }

    // Nếu vừa lắc ra đôi và chưa bị phạt vào tù -> được lắc tiếp!
    if (this.lastRollWasDoubles && !currentP.inJail && this.doublesCount > 0 && this.doublesCount < 3) {
      this.phase = MONOPOLY_PHASES.TURN_START;
      this.logEvent(`🎲 ${currentP.name} lắc ĐÔI nên được đi tiếp lượt phụ! Hãy lắc xúc xắc tiếp.`, 'success');
      return { success: true, rollAgain: true, phase: this.phase };
    }

    this.doublesCount = 0;
    this.lastRollWasDoubles = false;
    this.advanceTurn();

    const nextP = this.getCurrentPlayer();
    this.logEvent(`Đến lượt của ${nextP.name}.`, 'info');

    return { success: true, rollAgain: false, nextPlayerId: nextP.id, phase: this.phase };
  }

  advanceTurn() {
    const active = this.getActivePlayers();
    if (active.length <= 1) {
      this.phase = MONOPOLY_PHASES.GAME_OVER;
      this.winner = active[0]?.id || null;
      return;
    }

    do {
      this.currentTurnIndex = (this.currentTurnIndex + 1) % this.turnOrder.length;
    } while (this.getCurrentPlayer().bankrupt);

    this.phase = MONOPOLY_PHASES.TURN_START;
    this.doublesCount = 0;
    this.lastRollWasDoubles = false;
    this.lastDrawnCard = null;
  }

  // ==========================================
  // VIEW TRẢ VỀ CHO CLIENT
  // ==========================================
  getPlayerView(viewerPlayerId) {
    const currentP = this.getCurrentPlayer();

    // Map chi tiết 40 ô trên bàn cờ
    const spacesView = MONOPOLY_SPACES.map(space => {
      const prop = this.properties[space.index];
      const ownerObj = prop?.owner ? this.players[prop.owner] : null;

      return {
        ...space,
        owner: prop?.owner || null,
        ownerName: ownerObj?.name || null,
        ownerColor: ownerObj?.color || null,
        houses: prop?.houses || 0,
        hotel: Boolean(prop?.hotel),
        mortgaged: Boolean(prop?.mortgaged),
        currentRent: prop?.owner ? this.calculateRent(space.index, this.dice[0] + this.dice[1]) : 0
      };
    });

    // Thông tin người chơi kèm danh sách bất động sản sở hữu
    const playersView = this.turnOrder.map(id => {
      const p = this.players[id];
      const ownedSpaces = Object.entries(this.properties)
        .filter(([idxStr, prop]) => prop.owner === id)
        .map(([idxStr]) => parseInt(idxStr, 10));

      return {
        id: p.id,
        name: p.name,
        color: p.color,
        money: p.money,
        position: p.position,
        inJail: p.inJail,
        jailTurns: p.jailTurns,
        getOutOfJailCards: p.getOutOfJailCards || 0,
        bankrupt: p.bankrupt,
        netWorth: this.calculateNetWorth(p.id),
        ownedSpaces
      };
    });

    return {
      gameType: 'monopoly',
      phase: this.phase,
      currentTurnPlayerId: currentP?.id || null,
      currentTurnIndex: this.currentTurnIndex,
      isMyTurn: (currentP?.id === viewerPlayerId),
      dice: this.dice,
      doublesCount: this.doublesCount,
      lastRollWasDoubles: this.lastRollWasDoubles,
      winner: this.winner,
      winnerName: this.winner ? this.players[this.winner]?.name : null,
      spaces: spacesView,
      players: playersView,
      auction: this.getPublicAuction(),
      debt: (this.debt?.debtorId === viewerPlayerId) ? {
        amount: this.debt.amount,
        creditorName: (this.debt.creditorId === 'bank') ? 'Ngân hàng' : this.players[this.debt.creditorId]?.name,
        reason: this.debt.reason
      } : null,
      activeTrade: this.activeTrade,
      lastDrawnCard: this.lastDrawnCard,
      recentLogs: this.logs.slice(-20)
    };
  }
}
