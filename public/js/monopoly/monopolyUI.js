/**
 * Monopoly UI Controller
 * Quản lý thanh điều khiển, danh sách người chơi, các modal Title Deed, Đấu Giá, Trao Đổi
 */

export class MonopolyUI {
  constructor(socket, gameStateGetter) {
    this.socket = socket;
    this.getGameState = gameStateGetter;
    this.selectedSpace = null;
    this.initElements();
  }

  initElements() {
    this.container = document.getElementById('monopolyContainer');
    this.hudPlayers = document.getElementById('monopolyHudPlayers');
    this.actionDock = document.getElementById('monopolyActionDock');
    this.modalDeed = document.getElementById('modalMonopolyDeed');
    this.modalAuction = document.getElementById('modalMonopolyAuction');
    this.modalTrade = document.getElementById('modalMonopolyTrade');
    this.modalCard = document.getElementById('modalMonopolyCard');
    this.modalBuild = document.getElementById('modalMonopolyBuild');

    this.attachDomEvents();
  }

  attachDomEvents() {
    // Nút đóng modal
    document.querySelectorAll('.close-monopoly-modal').forEach(btn => {
      btn.addEventListener('click', () => {
        if (this.modalDeed) this.modalDeed.classList.add('hidden');
        if (this.modalAuction) this.modalAuction.classList.add('hidden');
        if (this.modalTrade) this.modalTrade.classList.add('hidden');
        if (this.modalCard) this.modalCard.classList.add('hidden');
        if (this.modalBuild) this.modalBuild.classList.add('hidden');
      });
    });

    // Sự kiện các nút hành động trong Dock
    const btnRoll = document.getElementById('btnMonopolyRoll');
    const btnBuy = document.getElementById('btnMonopolyBuy');
    const btnDecline = document.getElementById('btnMonopolyDecline');
    const btnManage = document.getElementById('btnMonopolyManage');
    const btnJailFine = document.getElementById('btnMonopolyJailFine');
    const btnJailCard = document.getElementById('btnMonopolyJailCard');
    const btnTrade = document.getElementById('btnMonopolyTrade');
    const btnPayDebt = document.getElementById('btnMonopolyPayDebt');
    const btnBankruptcy = document.getElementById('btnMonopolyBankruptcy');
    const btnEndTurn = document.getElementById('btnMonopolyEndTurn');

    if (btnRoll) {
      btnRoll.addEventListener('click', () => {
        this.socket.emit('monopoly:roll_dice', {}, (res) => {
          if (!res.success && res.error) alert(res.error);
        });
      });
    }

    if (btnBuy) {
      btnBuy.addEventListener('click', () => {
        this.socket.emit('monopoly:buy_property', {}, (res) => {
          if (!res.success && res.error) alert(res.error);
        });
      });
    }

    if (btnDecline) {
      btnDecline.addEventListener('click', () => {
        this.socket.emit('monopoly:decline_property', {}, (res) => {
          if (!res.success && res.error) alert(res.error);
        });
      });
    }

    if (btnManage) {
      btnManage.addEventListener('click', () => {
        this.openBuildManager();
      });
    }

    if (btnJailFine) {
      btnJailFine.addEventListener('click', () => {
        this.socket.emit('monopoly:pay_jail_fine', {}, (res) => {
          if (!res.success && res.error) alert(res.error);
        });
      });
    }

    if (btnJailCard) {
      btnJailCard.addEventListener('click', () => {
        this.socket.emit('monopoly:use_jail_card', {}, (res) => {
          if (!res.success && res.error) alert(res.error);
        });
      });
    }

    if (btnTrade) {
      btnTrade.addEventListener('click', () => {
        this.openTradeModal();
      });
    }

    if (btnPayDebt) {
      btnPayDebt.addEventListener('click', () => {
        this.socket.emit('monopoly:pay_debt', {}, (res) => {
          if (!res.success && res.error) alert(res.error);
        });
      });
    }

    if (btnBankruptcy) {
      btnBankruptcy.addEventListener('click', () => {
        if (confirm('Bạn có chắc chắn muốn TUYÊN BỐ PHÁ SẢN không? Toàn bộ tài sản sẽ bị thanh lý và bạn sẽ rời cuộc chơi!')) {
          this.socket.emit('monopoly:declare_bankruptcy', {}, (res) => {
            if (!res.success && res.error) alert(res.error);
          });
        }
      });
    }

    if (btnEndTurn) {
      btnEndTurn.addEventListener('click', () => {
        this.socket.emit('monopoly:end_turn', {}, (res) => {
          if (!res.success && res.error) alert(res.error);
        });
      });
    }
  }

  update(state, myPlayerId) {
    if (!state || state.gameType !== 'monopoly') return;

    this.renderPlayersHUD(state, myPlayerId);
    this.renderActionDock(state, myPlayerId);
    this.checkPopups(state, myPlayerId);
  }

  renderPlayersHUD(state, myPlayerId) {
    if (!this.hudPlayers) return;

    const players = state.players || [];
    const html = players.map(p => {
      const isCurrent = (p.id === state.currentTurnPlayerId);
      const isMe = (p.id === myPlayerId);

      // Nhóm màu các ô đất sở hữu
      const groupColors = {
        brown: '#8B4513',
        light_blue: '#29B6F6',
        pink: '#E91E63',
        orange: '#FF9800',
        red: '#F44336',
        yellow: '#FDD835',
        green: '#4CAF50',
        dark_blue: '#1565C0',
        railroad: '#37474F',
        utility: '#FBC02D'
      };

      const ownedPills = (p.ownedSpaces || []).map(sIdx => {
        const space = state.spaces[sIdx];
        const color = groupColors[space?.group] || '#718096';
        return `<span class="prop-chip" style="background:${color};" title="${space?.name} ($${space?.price})">${space?.englishName?.substring(0, 3)}</span>`;
      }).join('');

      let statusBadge = '';
      if (p.bankrupt) {
        statusBadge = `<span class="player-badge bankrupt">PHÁ SẢN</span>`;
      } else if (p.inJail) {
        statusBadge = `<span class="player-badge in-jail">⛓️ TRONG TÙ</span>`;
      } else if (isCurrent) {
        statusBadge = `<span class="player-badge current-turn">ĐANG ĐI LƯỢT</span>`;
      }

      return `
        <div class="monopoly-player-card ${isCurrent ? 'active-turn' : ''} ${p.bankrupt ? 'is-bankrupt' : ''} ${isMe ? 'is-me' : ''}">
          <div class="card-header">
            <span class="avatar-dot" style="background: ${p.color};"></span>
            <div class="player-identity">
              <span class="player-name">${p.name} ${isMe ? '(Bạn)' : ''}</span>
              ${statusBadge}
            </div>
          </div>

          <div class="card-metrics">
            <div class="metric-item">
              <span class="metric-label">Tiền mặt</span>
              <strong class="metric-val text-gold">$${p.money.toLocaleString()}</strong>
            </div>
            <div class="metric-item">
              <span class="metric-label">Tổng tài sản</span>
              <strong class="metric-val text-cyan">$${p.netWorth.toLocaleString()}</strong>
            </div>
          </div>

          ${p.getOutOfJailCards > 0 ? `<div class="jail-card-badge">🎫 Có ${p.getOutOfJailCards} Thẻ Ra Tù</div>` : ''}

          <div class="player-properties-strip">
            ${ownedPills || '<span class="empty-hint">Chưa sở hữu đất</span>'}
          </div>
        </div>
      `;
    }).join('');

    this.hudPlayers.innerHTML = html;
  }

  renderActionDock(state, myPlayerId) {
    if (!this.actionDock) return;

    const isMyTurn = (state.currentTurnPlayerId === myPlayerId);
    const myPlayer = state.players.find(p => p.id === myPlayerId);
    const phase = state.phase;

    const btnRoll = document.getElementById('btnMonopolyRoll');
    const btnBuy = document.getElementById('btnMonopolyBuy');
    const btnDecline = document.getElementById('btnMonopolyDecline');
    const btnManage = document.getElementById('btnMonopolyManage');
    const btnJailFine = document.getElementById('btnMonopolyJailFine');
    const btnJailCard = document.getElementById('btnMonopolyJailCard');
    const btnTrade = document.getElementById('btnMonopolyTrade');
    const btnPayDebt = document.getElementById('btnMonopolyPayDebt');
    const btnBankruptcy = document.getElementById('btnMonopolyBankruptcy');
    const btnEndTurn = document.getElementById('btnMonopolyEndTurn');

    // Ẩn tất cả theo mặc định
    [btnRoll, btnBuy, btnDecline, btnManage, btnJailFine, btnJailCard, btnTrade, btnPayDebt, btnBankruptcy, btnEndTurn].forEach(b => {
      if (b) b.classList.add('hidden');
    });

    if (myPlayer?.bankrupt || state.phase === 'GAME_OVER') return;

    // Luôn cho phép Trao đổi (Trade) và Quản lý Bất động sản (Build/Mortgage)
    if (btnManage) btnManage.classList.remove('hidden');
    if (btnTrade) btnTrade.classList.remove('hidden');

    if (!isMyTurn) return;

    // Đang trong lượt của tôi:
    if (phase === 'TURN_START') {
      if (myPlayer.inJail) {
        if (btnJailFine && myPlayer.money >= 50) btnJailFine.classList.remove('hidden');
        if (btnJailCard && myPlayer.getOutOfJailCards > 0) btnJailCard.classList.remove('hidden');
      }
      if (btnRoll) btnRoll.classList.remove('hidden');
    } else if (phase === 'TURN_DECISION') {
      const mySpace = state.spaces[myPlayer.position];
      if (btnBuy) {
        btnBuy.innerHTML = `💰 Mua ${mySpace?.name} ($${mySpace?.price})`;
        btnBuy.disabled = (myPlayer.money < mySpace?.price);
        btnBuy.classList.remove('hidden');
      }
      if (btnDecline) btnDecline.classList.remove('hidden');
    } else if (phase === 'DEBT' && state.debt) {
      if (btnPayDebt) {
        btnPayDebt.innerHTML = `💸 Trả nợ $${state.debt.amount}`;
        btnPayDebt.disabled = (myPlayer.money < state.debt.amount);
        btnPayDebt.classList.remove('hidden');
      }
      if (btnBankruptcy) btnBankruptcy.classList.remove('hidden');
    } else if (phase === 'TURN_MAIN') {
      if (btnEndTurn) {
        if (state.lastRollWasDoubles && state.doublesCount > 0 && state.doublesCount < 3) {
          btnEndTurn.innerHTML = `🎲 ĐI TIẾP LƯỢT ĐÔI!`;
        } else {
          btnEndTurn.innerHTML = `⏩ KẾT THÚC LƯỢT`;
        }
        btnEndTurn.classList.remove('hidden');
      }
    }
  }

  checkPopups(state, myPlayerId) {
    // 1. Kiểm tra Đấu giá (Auction)
    if (state.phase === 'AUCTION' && state.auction) {
      this.openAuctionModal(state.auction, myPlayerId);
    } else if (this.modalAuction && !this.modalAuction.classList.contains('hidden')) {
      this.modalAuction.classList.add('hidden');
    }

    // 2. Kiểm tra Lá bài vừa rút
    if (state.lastDrawnCard && !state.lastDrawnCard.viewed) {
      this.openCardModal(state.lastDrawnCard);
      state.lastDrawnCard.viewed = true;
    }
  }

  // ==========================================
  // TITLE DEED MODAL (XEM SỔ ĐỎ BẤT ĐỘNG SẢN)
  // ==========================================
  showSpaceDeed(space) {
    if (!space || !this.modalDeed) return;
    this.selectedSpace = space;

    const state = this.getGameState();
    const isOwner = (space.owner && state.players.some(p => p.id === space.owner && p.id === this.socket.data?.playerId));

    const deedHeader = document.getElementById('deedColorHeader');
    const deedName = document.getElementById('deedName');
    const deedEnglish = document.getElementById('deedEnglish');
    const deedRentTable = document.getElementById('deedRentTable');
    const deedMortgage = document.getElementById('deedMortgage');
    const deedActions = document.getElementById('deedActions');

    const groupColors = {
      brown: '#8B4513',
      light_blue: '#29B6F6',
      pink: '#E91E63',
      orange: '#FF9800',
      red: '#F44336',
      yellow: '#FDD835',
      green: '#4CAF50',
      dark_blue: '#1565C0',
      railroad: '#37474F',
      utility: '#FBC02D'
    };

    if (deedHeader) {
      deedHeader.style.background = groupColors[space.group] || '#2D3748';
      deedHeader.style.color = (space.group === 'yellow' || space.group === 'light_blue') ? '#000' : '#fff';
    }

    if (deedName) deedName.textContent = space.name;
    if (deedEnglish) deedEnglish.textContent = space.englishName;

    if (deedRentTable) {
      if (space.type === 'property') {
        deedRentTable.innerHTML = `
          <div class="rent-row"><span class="rent-label">Tiền thuê cơ bản:</span> <strong>$${space.rent[0]}</strong></div>
          <div class="rent-row"><span class="rent-label">Thuê trọn bộ màu:</span> <strong>$${space.rent[0] * 2}</strong></div>
          <div class="rent-row"><span class="rent-label">Với 1 Ngôi nhà:</span> <strong>$${space.rent[1]}</strong></div>
          <div class="rent-row"><span class="rent-label">Với 2 Ngôi nhà:</span> <strong>$${space.rent[2]}</strong></div>
          <div class="rent-row"><span class="rent-label">Với 3 Ngôi nhà:</span> <strong>$${space.rent[3]}</strong></div>
          <div class="rent-row"><span class="rent-label">Với 4 Ngôi nhà:</span> <strong>$${space.rent[4]}</strong></div>
          <div class="rent-row highlight-hotel"><span class="rent-label">Với KHÁCH SẠN:</span> <strong>$${space.rent[5]}</strong></div>
          <div class="deed-footer-note">Giá xây mỗi Nhà / Khách sạn: $${space.houseCost}</div>
        `;
      } else if (space.type === 'railroad') {
        deedRentTable.innerHTML = `
          <div class="rent-row"><span>Sở hữu 1 Ga Tàu:</span> <strong>$25</strong></div>
          <div class="rent-row"><span>Sở hữu 2 Ga Tàu:</span> <strong>$50</strong></div>
          <div class="rent-row"><span>Sở hữu 3 Ga Tàu:</span> <strong>$100</strong></div>
          <div class="rent-row"><span>Sở hữu cả 4 Ga Tàu:</span> <strong>$200</strong></div>
        `;
      } else if (space.type === 'utility') {
        deedRentTable.innerHTML = `
          <div class="rent-row"><span>Sở hữu 1 Tiện Ích:</span> <strong>4x điểm xúc xắc</strong></div>
          <div class="rent-row"><span>Sở hữu cả 2 Tiện Ích:</span> <strong>10x điểm xúc xắc</strong></div>
        `;
      } else {
        deedRentTable.innerHTML = `<p class="special-space-desc">${space.description || ''}</p>`;
      }
    }

    if (deedMortgage) {
      deedMortgage.innerHTML = space.mortgageValue ? `Giá trị thế chấp: <strong>$${space.mortgageValue}</strong> (Chuộc lại: $${Math.round(space.mortgageValue * 1.1)})` : '';
    }

    // Các nút hành động nếu là chủ sở hữu
    if (deedActions) {
      if (isOwner && space.type === 'property') {
        deedActions.innerHTML = `
          <button id="btnDeedBuildHouse" class="btn btn-sm btn-success">➕ Xây Nhà ($${space.houseCost})</button>
          <button id="btnDeedSellHouse" class="btn btn-sm btn-warning">➖ Bán Nhà ($${Math.floor(space.houseCost / 2)})</button>
          ${space.mortgaged ? 
            `<button id="btnDeedUnmortgage" class="btn btn-sm btn-primary">📜 Chuộc ($${Math.round(space.mortgageValue * 1.1)})</button>` : 
            `<button id="btnDeedMortgage" class="btn btn-sm btn-danger">🏦 Thế chấp ($${space.mortgageValue})</button>`}
        `;

        document.getElementById('btnDeedBuildHouse')?.addEventListener('click', () => {
          this.socket.emit('monopoly:build_house', { spaceIndex: space.index }, (r) => { if (!r.success) alert(r.error); });
        });
        document.getElementById('btnDeedSellHouse')?.addEventListener('click', () => {
          this.socket.emit('monopoly:sell_house', { spaceIndex: space.index }, (r) => { if (!r.success) alert(r.error); });
        });
        document.getElementById('btnDeedMortgage')?.addEventListener('click', () => {
          this.socket.emit('monopoly:mortgage', { spaceIndex: space.index }, (r) => { if (!r.success) alert(r.error); });
        });
        document.getElementById('btnDeedUnmortgage')?.addEventListener('click', () => {
          this.socket.emit('monopoly:unmortgage', { spaceIndex: space.index }, (r) => { if (!r.success) alert(r.error); });
        });
      } else {
        deedActions.innerHTML = '';
      }
    }

    this.modalDeed.classList.remove('hidden');
  }

  // ==========================================
  // AUCTION MODAL (PHIÊN ĐẤU GIÁ)
  // ==========================================
  openAuctionModal(auction, myPlayerId) {
    if (!this.modalAuction) return;

    const propName = document.getElementById('auctionPropName');
    const highestBid = document.getElementById('auctionHighestBid');
    const highestBidder = document.getElementById('auctionHighestBidder');
    const inputBid = document.getElementById('inputAuctionBid');
    const btnBid = document.getElementById('btnAuctionPlaceBid');
    const btnPass = document.getElementById('btnAuctionPass');

    if (propName) propName.textContent = `${auction.spaceName} (${auction.englishName})`;
    if (highestBid) highestBid.textContent = `$${auction.currentBid}`;
    if (highestBidder) highestBidder.textContent = auction.highestBidderName || 'Chưa có ai đặt giá';

    if (inputBid) {
      inputBid.value = auction.currentBid + 10;
      inputBid.min = auction.currentBid + 10;
    }

    const hasPassed = auction.passedBidders.includes(myPlayerId);
    if (btnBid) btnBid.disabled = hasPassed;
    if (btnPass) btnPass.disabled = hasPassed;

    if (btnBid && !btnBid._bound) {
      btnBid._bound = true;
      btnBid.addEventListener('click', () => {
        const val = parseInt(inputBid.value, 10);
        if (isNaN(val)) return;
        this.socket.emit('monopoly:auction_bid', { amount: val }, (res) => {
          if (!res.success && res.error) alert(res.error);
        });
      });
    }

    if (btnPass && !btnPass._bound) {
      btnPass._bound = true;
      btnPass.addEventListener('click', () => {
        this.socket.emit('monopoly:auction_pass', {}, (res) => {
          if (!res.success && res.error) alert(res.error);
        });
      });
    }

    this.modalAuction.classList.remove('hidden');
  }

  // ==========================================
  // CARD POPUP (BÀI CƠ HỘI / KHÍ VẬN)
  // ==========================================
  openCardModal(card) {
    if (!this.modalCard) return;

    const cardIcon = document.getElementById('cardPopupIcon');
    const cardTitle = document.getElementById('cardPopupTitle');
    const cardText = document.getElementById('cardPopupText');
    const cardTypeBadge = document.getElementById('cardPopupType');

    if (cardTypeBadge) {
      cardTypeBadge.textContent = (card.spaceType === 'chance') ? 'CƠ HỘI' : 'KHÍ VẬN';
      cardTypeBadge.className = `card-badge ${card.spaceType}`;
    }

    if (cardIcon) cardIcon.textContent = (card.spaceType === 'chance') ? '❓' : '📦';
    if (cardTitle) cardTitle.textContent = card.title;
    if (cardText) cardText.textContent = card.text;

    this.modalCard.classList.remove('hidden');
  }

  // ==========================================
  // QUẢN LÝ BẤT ĐỘNG SẢN & XÂY NHÀ (BUILD MANAGER)
  // ==========================================
  openBuildManager() {
    if (!this.modalBuild) return;
    const state = this.getGameState();
    const myId = this.socket.data?.playerId;
    const container = document.getElementById('buildManagerList');
    if (!container) return;

    const mySpaces = state.spaces.filter(s => s.owner === myId);
    if (mySpaces.length === 0) {
      container.innerHTML = '<p class="text-center text-gray-400">Bạn chưa sở hữu bất động sản nào.</p>';
      this.modalBuild.classList.remove('hidden');
      return;
    }

    container.innerHTML = mySpaces.map(s => `
      <div class="manager-property-row">
        <div class="prop-info">
          <strong style="color: ${s.ownerColor || '#fff'};">${s.name}</strong>
          <span class="prop-sub">${s.englishName} | ${s.hotel ? '🏨 Khách sạn' : `🏡 ${s.houses} Nhà`}</span>
        </div>
        <div class="prop-quick-actions">
          ${s.type === 'property' ? `
            <button class="btn btn-xs btn-success btn-quick-build" data-idx="${s.index}">+ Xây Nhà ($${s.houseCost})</button>
            <button class="btn btn-xs btn-warning btn-quick-sell" data-idx="${s.index}">- Bán Nhà ($${Math.floor(s.houseCost / 2)})</button>
          ` : ''}
          ${s.mortgaged ? 
            `<button class="btn btn-xs btn-primary btn-quick-unmort" data-idx="${s.index}">Chuộc ($${Math.round(s.mortgageValue * 1.1)})</button>` : 
            `<button class="btn btn-xs btn-danger btn-quick-mort" data-idx="${s.index}">Thế chấp ($${s.mortgageValue})</button>`}
        </div>
      </div>
    `).join('');

    container.querySelectorAll('.btn-quick-build').forEach(b => {
      b.addEventListener('click', () => {
        const idx = parseInt(b.getAttribute('data-idx'), 10);
        this.socket.emit('monopoly:build_house', { spaceIndex: idx }, (r) => { if (!r.success) alert(r.error); else this.openBuildManager(); });
      });
    });

    container.querySelectorAll('.btn-quick-sell').forEach(b => {
      b.addEventListener('click', () => {
        const idx = parseInt(b.getAttribute('data-idx'), 10);
        this.socket.emit('monopoly:sell_house', { spaceIndex: idx }, (r) => { if (!r.success) alert(r.error); else this.openBuildManager(); });
      });
    });

    container.querySelectorAll('.btn-quick-mort').forEach(b => {
      b.addEventListener('click', () => {
        const idx = parseInt(b.getAttribute('data-idx'), 10);
        this.socket.emit('monopoly:mortgage', { spaceIndex: idx }, (r) => { if (!r.success) alert(r.error); else this.openBuildManager(); });
      });
    });

    container.querySelectorAll('.btn-quick-unmort').forEach(b => {
      b.addEventListener('click', () => {
        const idx = parseInt(b.getAttribute('data-idx'), 10);
        this.socket.emit('monopoly:unmortgage', { spaceIndex: idx }, (r) => { if (!r.success) alert(r.error); else this.openBuildManager(); });
      });
    });

    this.modalBuild.classList.remove('hidden');
  }

  // ==========================================
  // TRAO ĐỔI (TRADE) MODAL
  // ==========================================
  openTradeModal() {
    if (!this.modalTrade) return;
    const state = this.getGameState();
    const myId = this.socket.data?.playerId;
    const selectPartner = document.getElementById('tradePartnerSelect');
    const givePropsList = document.getElementById('tradeGivePropsList');
    const receivePropsList = document.getElementById('tradeReceivePropsList');

    if (!selectPartner) return;

    const partners = state.players.filter(p => p.id !== myId && !p.bankrupt);
    selectPartner.innerHTML = partners.map(p => `<option value="${p.id}">${p.name} ($${p.money})</option>`).join('');

    const renderTradeProps = (partnerId) => {
      const myProps = state.spaces.filter(s => s.owner === myId);
      const theirProps = state.spaces.filter(s => s.owner === partnerId);

      if (givePropsList) {
        givePropsList.innerHTML = myProps.map(s => `
          <label class="trade-check-item">
            <input type="checkbox" name="giveProp" value="${s.index}">
            <span>${s.name} ($${s.price})</span>
          </label>
        `).join('') || '<span class="empty-hint">Không có đất</span>';
      }

      if (receivePropsList) {
        receivePropsList.innerHTML = theirProps.map(s => `
          <label class="trade-check-item">
            <input type="checkbox" name="receiveProp" value="${s.index}">
            <span>${s.name} ($${s.price})</span>
          </label>
        `).join('') || '<span class="empty-hint">Không có đất</span>';
      }
    };

    if (partners.length > 0) {
      renderTradeProps(partners[0].id);
      selectPartner.onchange = () => renderTradeProps(selectPartner.value);
    }

    const btnSendTrade = document.getElementById('btnSubmitMonopolyTrade');
    if (btnSendTrade && !btnSendTrade._bound) {
      btnSendTrade._bound = true;
      btnSendTrade.addEventListener('click', () => {
        const partnerId = selectPartner.value;
        const giveCash = parseInt(document.getElementById('tradeGiveCash')?.value || '0', 10) || 0;
        const receiveCash = parseInt(document.getElementById('tradeReceiveCash')?.value || '0', 10) || 0;
        const giveProps = Array.from(document.querySelectorAll('input[name="giveProp"]:checked')).map(cb => parseInt(cb.value, 10));
        const receiveProps = Array.from(document.querySelectorAll('input[name="receiveProp"]:checked')).map(cb => parseInt(cb.value, 10));

        this.socket.emit('monopoly:trade_offer', {
          targetPlayerId: partnerId,
          tradeData: { giveCash, giveProperties: giveProps, receiveCash, receiveProperties: receiveProps }
        }, (res) => {
          if (res.success) {
            alert('Đã gửi đề nghị trao đổi thành công!');
            this.modalTrade.classList.add('hidden');
          } else {
            alert(res.error || 'Lỗi gửi trao đổi.');
          }
        });
      });
    }

    this.modalTrade.classList.remove('hidden');
  }
}
