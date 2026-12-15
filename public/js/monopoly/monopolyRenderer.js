/**
 * Monopoly SVG Board Renderer
 * Bản cờ Cờ Tỷ Phú Chuẩn Quốc Tế với độ phân giải cao, phong cách đồng bộ Catan (gỗ & vàng sang trọng)
 */

export class MonopolyRenderer {
  constructor(containerElement, onSpaceClickCallback) {
    this.container = containerElement;
    this.onSpaceClick = onSpaceClickCallback || (() => {});
    this.boardState = null;
    this.spacesCoords = [];
    this.initBoardGeometry();
  }

  initBoardGeometry() {
    // Kích thước chuẩn viewBox 1000x1000
    // 4 góc: 130x130. 9 ô giữa mỗi cạnh: rộng 82px, cao 130px.
    const cornerSize = 130;
    const spaceWidth = 82; // 130 + 9 * 82 + 130 = 998 ~ 1000
    const boardSize = 1000;

    this.coords = [];

    // [0] GO: Bottom-Right corner
    this.coords[0] = { x: boardSize - cornerSize, y: boardSize - cornerSize, w: cornerSize, h: cornerSize, side: 'corner_br' };

    // [1..9] Cạnh đáy (Bottom row, đi từ phải sang trái)
    for (let i = 1; i <= 9; i++) {
      this.coords[i] = {
        x: boardSize - cornerSize - (i * spaceWidth),
        y: boardSize - cornerSize,
        w: spaceWidth,
        h: cornerSize,
        side: 'bottom'
      };
    }

    // [10] JAIL: Bottom-Left corner
    this.coords[10] = { x: 0, y: boardSize - cornerSize, w: cornerSize, h: cornerSize, side: 'corner_bl' };

    // [11..19] Cạnh trái (Left column, đi từ dưới lên trên)
    for (let i = 11; i <= 19; i++) {
      const step = i - 10;
      this.coords[i] = {
        x: 0,
        y: boardSize - cornerSize - (step * spaceWidth),
        w: cornerSize,
        h: spaceWidth,
        side: 'left'
      };
    }

    // [20] FREE PARKING: Top-Left corner
    this.coords[20] = { x: 0, y: 0, w: cornerSize, h: cornerSize, side: 'corner_tl' };

    // [21..29] Cạnh trên (Top row, đi từ trái sang phải)
    for (let i = 21; i <= 29; i++) {
      const step = i - 20;
      this.coords[i] = {
        x: cornerSize + ((step - 1) * spaceWidth),
        y: 0,
        w: spaceWidth,
        h: cornerSize,
        side: 'top'
      };
    }

    // [30] GO TO JAIL: Top-Right corner
    this.coords[30] = { x: boardSize - cornerSize, y: 0, w: cornerSize, h: cornerSize, side: 'corner_tr' };

    // [31..39] Cạnh phải (Right column, đi từ trên xuống dưới)
    for (let i = 31; i <= 39; i++) {
      const step = i - 30;
      this.coords[i] = {
        x: boardSize - cornerSize,
        y: cornerSize + ((step - 1) * spaceWidth),
        w: cornerSize,
        h: spaceWidth,
        side: 'right'
      };
    }
  }

  render(gameState) {
    this.boardState = gameState;
    if (!this.container) return;

    const spaces = gameState.spaces || [];
    const players = gameState.players || [];

    // Nhóm người chơi theo ô hiện tại
    const playersAtSpace = {};
    players.forEach(p => {
      if (!p.bankrupt) {
        if (!playersAtSpace[p.position]) playersAtSpace[p.position] = [];
        playersAtSpace[p.position].push(p);
      }
    });

    let svgHtml = `
      <svg id="monopolySvgBoard" class="monopoly-svg-board" viewBox="0 0 1000 1000" width="100%" height="100%">
        <defs>
          <!-- Bộ đổ bóng & hiệu ứng ánh kim -->
          <filter id="tileShadow" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#000" flood-opacity="0.3"/>
          </filter>
          <filter id="tokenGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#000" flood-opacity="0.6"/>
          </filter>
          <linearGradient id="boardBgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#141E28"/>
            <stop offset="50%" stop-color="#1E2A38"/>
            <stop offset="100%" stop-color="#0F1722"/>
          </linearGradient>
          <linearGradient id="centerPlateGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#243342" stop-opacity="0.9"/>
            <stop offset="100%" stop-color="#18232F" stop-opacity="0.95"/>
          </linearGradient>
          <linearGradient id="goldBorderGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#F9D423"/>
            <stop offset="50%" stop-color="#FF4E50"/>
            <stop offset="100%" stop-color="#F9D423"/>
          </linearGradient>
        </defs>

        <!-- Khung nền viền gỗ sẫm đồng bộ với bàn cờ Catan -->
        <rect x="0" y="0" width="1000" height="1000" rx="12" fill="url(#boardBgGrad)" stroke="#c39d63" stroke-width="4"/>

        <!-- Khu vực trung tâm (Center Stage) -->
        <rect x="130" y="130" width="740" height="740" rx="8" fill="url(#centerPlateGrad)" stroke="#c39d63" stroke-width="2" opacity="0.95"/>

        <!-- Logo & Hoa văn trung tâm -->
        <g class="monopoly-center-branding" transform="translate(500, 500)">
          <!-- Khung logo đỏ nghiêng kinh điển -->
          <g transform="rotate(-35)">
            <rect x="-190" y="-45" width="380" height="90" rx="8" fill="#D32F2F" stroke="#ffffff" stroke-width="4" filter="url(#tileShadow)"/>
            <text x="0" y="18" font-family="'Cinzel', 'Nunito', serif" font-size="44" font-weight="900" fill="#ffffff" text-anchor="middle" letter-spacing="4">MONOPOLY</text>
            <text x="0" y="38" font-family="'Nunito', sans-serif" font-size="14" font-weight="800" fill="#FFE082" text-anchor="middle" letter-spacing="3">CỜ TỶ PHÚ QUỐC TẾ</text>
          </g>

          <!-- Ô chứa bài Khí Vận & Cơ Hội -->
          <g transform="translate(-160, -180)">
            <rect x="0" y="0" width="130" height="90" rx="6" fill="#1A365D" stroke="#FFE082" stroke-width="2" stroke-dasharray="4,4"/>
            <text x="65" y="42" font-family="'Nunito', sans-serif" font-size="28" text-anchor="middle">📦</text>
            <text x="65" y="68" font-family="'Nunito', sans-serif" font-size="12" font-weight="700" fill="#90CDF4" text-anchor="middle">KHÍ VẬN</text>
          </g>
          <g transform="translate(30, 90)">
            <rect x="0" y="0" width="130" height="90" rx="6" fill="#742A2A" stroke="#FFE082" stroke-width="2" stroke-dasharray="4,4"/>
            <text x="65" y="42" font-family="'Nunito', sans-serif" font-size="28" text-anchor="middle">❓</text>
            <text x="65" y="68" font-family="'Nunito', sans-serif" font-size="12" font-weight="700" fill="#FEB2B2" text-anchor="middle">CƠ HỘI</text>
          </g>

          <!-- Huy hiệu luật chuẩn -->
          <g transform="translate(0, -280)">
            <rect x="-120" y="0" width="240" height="28" rx="14" fill="#0D1B2A" stroke="#c39d63" stroke-width="1.5"/>
            <text x="0" y="19" font-family="'Nunito', sans-serif" font-size="12" font-weight="700" fill="#c39d63" text-anchor="middle" letter-spacing="1">LUẬT QUỐC TẾ CHUẨN 40 Ô</text>
          </g>
        </g>

        <!-- Render 40 ô cờ -->
        <g class="monopoly-spaces-layer">
          ${spaces.map(space => this.renderSpace(space)).join('')}
        </g>

        <!-- Render các quân cờ người chơi (Tokens) -->
        <g class="monopoly-tokens-layer">
          ${Object.entries(playersAtSpace).map(([spaceIdx, pList]) => this.renderTokensAtSpace(parseInt(spaceIdx, 10), pList)).join('')}
        </g>
      </svg>
    `;

    this.container.innerHTML = svgHtml;
    this.attachEventListeners();
  }

  renderSpace(space) {
    const geo = this.coords[space.index];
    if (!geo) return '';

    const isProperty = (space.type === 'property');
    const isRailroad = (space.type === 'railroad');
    const isUtility = (space.type === 'utility');
    const isCorner = geo.side.startsWith('corner');

    // Màu dải màu đất
    const groupColors = {
      brown: '#8B4513',
      light_blue: '#29B6F6',
      pink: '#E91E63',
      orange: '#FF9800',
      red: '#F44336',
      yellow: '#FDD835',
      green: '#4CAF50',
      dark_blue: '#1565C0'
    };
    const bandColor = groupColors[space.group] || '#555555';

    // Đường viền chủ sở hữu nếu đã mua
    const ownerStroke = space.ownerColor ? `stroke="${space.ownerColor}" stroke-width="3"` : `stroke="#2c3e50" stroke-width="1.5"`;

    let innerContent = '';

    if (isCorner) {
      innerContent = this.renderCornerSpace(space, geo);
    } else {
      innerContent = this.renderStandardSpace(space, geo, bandColor, isProperty, isRailroad, isUtility);
    }

    // Hiển thị huy hiệu thế chấp nếu đang bị thế chấp
    let mortgagedStamp = '';
    if (space.mortgaged) {
      mortgagedStamp = `
        <g transform="translate(${geo.x + geo.w / 2}, ${geo.y + geo.h / 2}) rotate(-25)">
          <rect x="-42" y="-12" width="84" height="24" rx="4" fill="#B71C1C" stroke="#fff" stroke-width="1.5" opacity="0.9"/>
          <text x="0" y="5" font-family="'Nunito', sans-serif" font-size="10" font-weight="900" fill="#ffffff" text-anchor="middle" letter-spacing="1">THẾ CHẤP</text>
        </g>
      `;
    }

    return `
      <g class="monopoly-space-tile ${space.owner ? 'has-owner' : ''}" data-space-index="${space.index}" style="cursor: pointer;">
        <rect x="${geo.x}" y="${geo.y}" width="${geo.w}" height="${geo.h}" fill="#F4E8C1" ${ownerStroke} rx="3" filter="url(#tileShadow)"/>
        ${innerContent}
        ${mortgagedStamp}
      </g>
    `;
  }

  renderStandardSpace(space, geo, bandColor, isProperty, isRailroad, isUtility) {
    const side = geo.side;
    let colorBand = '';
    let nameX = geo.x + geo.w / 2;
    let nameY = geo.y + 40;
    let priceX = geo.x + geo.w / 2;
    let priceY = geo.y + geo.h - 10;
    let housesHtml = '';

    const bandThickness = 28;

    if (side === 'bottom') {
      if (isProperty) {
        colorBand = `<rect x="${geo.x}" y="${geo.y}" width="${geo.w}" height="${bandThickness}" fill="${bandColor}" stroke="#2c3e50" stroke-width="1"/>`;
        housesHtml = this.renderHouses(space, geo.x, geo.y, geo.w, bandThickness, 'horizontal');
      }
      nameY = geo.y + bandThickness + 22;
      priceY = geo.y + geo.h - 8;
    } else if (side === 'top') {
      if (isProperty) {
        colorBand = `<rect x="${geo.x}" y="${geo.y + geo.h - bandThickness}" width="${geo.w}" height="${bandThickness}" fill="${bandColor}" stroke="#2c3e50" stroke-width="1"/>`;
        housesHtml = this.renderHouses(space, geo.x, geo.y + geo.h - bandThickness, geo.w, bandThickness, 'horizontal');
      }
      nameY = geo.y + 22;
      priceY = geo.y + geo.h - bandThickness - 8;
    } else if (side === 'left') {
      if (isProperty) {
        colorBand = `<rect x="${geo.x + geo.w - bandThickness}" y="${geo.y}" width="${bandThickness}" height="${geo.h}" fill="${bandColor}" stroke="#2c3e50" stroke-width="1"/>`;
        housesHtml = this.renderHouses(space, geo.x + geo.w - bandThickness, geo.y, bandThickness, geo.h, 'vertical');
      }
      nameX = geo.x + 48;
      nameY = geo.y + geo.h / 2 - 4;
      priceX = geo.x + 48;
      priceY = geo.y + geo.h / 2 + 20;
    } else if (side === 'right') {
      if (isProperty) {
        colorBand = `<rect x="${geo.x}" y="${geo.y}" width="${bandThickness}" height="${geo.h}" fill="${bandColor}" stroke="#2c3e50" stroke-width="1"/>`;
        housesHtml = this.renderHouses(space, geo.x, geo.y, bandThickness, geo.h, 'vertical');
      }
      nameX = geo.x + geo.w - 48;
      nameY = geo.y + geo.h / 2 - 4;
      priceX = geo.x + geo.w - 48;
      priceY = geo.y + geo.h / 2 + 20;
    }

    // Icon đặc trưng
    let iconHtml = '';
    if (space.icon) {
      const iconX = (side === 'left') ? geo.x + 48 : ((side === 'right') ? geo.x + geo.w - 48 : geo.x + geo.w / 2);
      const iconY = (side === 'bottom') ? geo.y + 72 : ((side === 'top') ? geo.y + 65 : geo.y + geo.h / 2);
      iconHtml = `<text x="${iconX}" y="${iconY}" font-size="24" text-anchor="middle">${space.icon}</text>`;
    }

    // Tên rút gọn cho vừa ô
    const displayName = space.englishName.length > 15 ? space.name.split(' ').slice(0, 2).join(' ') : space.name;

    const priceText = space.price ? `$${space.price}` : (space.taxAmount ? `Nộp $${space.taxAmount}` : '');

    return `
      ${colorBand}
      ${housesHtml}
      <text x="${nameX}" y="${nameY}" font-family="'Nunito', sans-serif" font-size="10" font-weight="800" fill="#1A202C" text-anchor="middle">${displayName}</text>
      ${iconHtml}
      <text x="${priceX}" y="${priceY}" font-family="'Nunito', sans-serif" font-size="11" font-weight="900" fill="#2D3748" text-anchor="middle">${priceText}</text>
    `;
  }

  renderCornerSpace(space, geo) {
    const cx = geo.x + geo.w / 2;
    const cy = geo.y + geo.h / 2;

    if (space.index === 0) {
      // GO
      return `
        <rect x="${geo.x + 6}" y="${geo.y + 6}" width="${geo.w - 12}" height="${geo.h - 12}" rx="4" fill="#E8F5E9" stroke="#388E3C" stroke-width="2"/>
        <text x="${cx}" y="${cy - 20}" font-family="'Cinzel', sans-serif" font-size="28" font-weight="900" fill="#2E7D32" text-anchor="middle">GO</text>
        <text x="${cx}" y="${cy + 6}" font-family="'Nunito', sans-serif" font-size="13" font-weight="800" fill="#1B5E20" text-anchor="middle">BẮT ĐẦU</text>
        <path d="M ${cx - 35} ${cy + 25} L ${cx + 15} ${cy + 25} L ${cx + 15} ${cy + 20} L ${cx + 35} ${cy + 30} L ${cx + 15} ${cy + 40} L ${cx + 15} ${cy + 35} L ${cx - 35} ${cy + 35} Z" fill="#D32F2F"/>
        <text x="${cx}" y="${cy + 52}" font-family="'Nunito', sans-serif" font-size="11" font-weight="700" fill="#333" text-anchor="middle">Nhận $200</text>
      `;
    }

    if (space.index === 10) {
      // JAIL / JUST VISITING
      return `
        <!-- Khung trong tù màu cam -->
        <rect x="${geo.x + 36}" y="${geo.y + 8}" width="${geo.w - 44}" height="${geo.h - 44}" fill="#FFA726" stroke="#212121" stroke-width="2"/>
        <text x="${geo.x + 80}" y="${geo.y + 40}" font-size="26" text-anchor="middle">⛓️</text>
        <text x="${geo.x + 80}" y="${geo.y + 65}" font-family="'Nunito', sans-serif" font-size="12" font-weight="900" fill="#000" text-anchor="middle">TRONG TÙ</text>
        
        <!-- Khung Thăm tù ở 2 mép ngoài -->
        <text x="${geo.x + 18}" y="${cy + 15}" font-family="'Nunito', sans-serif" font-size="11" font-weight="800" fill="#333" text-anchor="middle" transform="rotate(-90 ${geo.x + 18} ${cy + 15})">THĂM TÙ</text>
        <text x="${cx + 10}" y="${geo.y + geo.h - 10}" font-family="'Nunito', sans-serif" font-size="11" font-weight="800" fill="#333" text-anchor="middle">JUST VISITING</text>
      `;
    }

    if (space.index === 20) {
      // FREE PARKING
      return `
        <rect x="${geo.x + 6}" y="${geo.y + 6}" width="${geo.w - 12}" height="${geo.h - 12}" rx="4" fill="#FFFDE7" stroke="#FBC02D" stroke-width="2"/>
        <text x="${cx}" y="${cy - 15}" font-size="34" text-anchor="middle">🅿️</text>
        <text x="${cx}" y="${cy + 18}" font-family="'Nunito', sans-serif" font-size="13" font-weight="900" fill="#E65100" text-anchor="middle">BÃI ĐỖ XE</text>
        <text x="${cx}" y="${cy + 38}" font-family="'Nunito', sans-serif" font-size="11" font-weight="700" fill="#555" text-anchor="middle">MIỄN PHÍ</text>
      `;
    }

    if (space.index === 30) {
      // GO TO JAIL
      return `
        <rect x="${geo.x + 6}" y="${geo.y + 6}" width="${geo.w - 12}" height="${geo.h - 12}" rx="4" fill="#FFEBEE" stroke="#C62828" stroke-width="2"/>
        <text x="${cx}" y="${cy - 15}" font-size="34" text-anchor="middle">👮</text>
        <text x="${cx}" y="${cy + 18}" font-family="'Nunito', sans-serif" font-size="14" font-weight="900" fill="#B71C1C" text-anchor="middle">VÀO TÙ</text>
        <text x="${cx}" y="${cy + 38}" font-family="'Nunito', sans-serif" font-size="11" font-weight="800" fill="#C62828" text-anchor="middle">GO TO JAIL</text>
      `;
    }

    return '';
  }

  renderHouses(space, x, y, w, h, direction) {
    if (space.hotel) {
      // Khách sạn đỏ (1 Khách sạn to)
      const hx = (direction === 'horizontal') ? x + w / 2 - 12 : x + w / 2 - 12;
      const hy = (direction === 'horizontal') ? y + h / 2 - 8 : y + h / 2 - 8;
      return `
        <rect x="${hx}" y="${hy}" width="24" height="16" rx="2" fill="#E53935" stroke="#FFFFFF" stroke-width="1.5" filter="url(#tileShadow)"/>
        <text x="${hx + 12}" y="${hy + 12}" font-family="'Nunito', sans-serif" font-size="10" font-weight="900" fill="#FFFFFF" text-anchor="middle">H</text>
      `;
    }

    if (space.houses > 0) {
      // 1 đến 4 ngôi nhà xanh lá
      let houses = [];
      const num = space.houses;
      const houseW = 12;
      const houseH = 12;

      if (direction === 'horizontal') {
        const spacing = (w - (num * houseW)) / (num + 1);
        for (let i = 0; i < num; i++) {
          const hx = x + spacing + i * (houseW + spacing);
          const hy = y + (h - houseH) / 2;
          houses.push(`<rect x="${hx}" y="${hy}" width="${houseW}" height="${houseH}" rx="2" fill="#2E7D32" stroke="#FFFFFF" stroke-width="1"/>`);
        }
      } else {
        const spacing = (h - (num * houseH)) / (num + 1);
        for (let i = 0; i < num; i++) {
          const hx = x + (w - houseW) / 2;
          const hy = y + spacing + i * (houseH + spacing);
          houses.push(`<rect x="${hx}" y="${hy}" width="${houseW}" height="${houseH}" rx="2" fill="#2E7D32" stroke="#FFFFFF" stroke-width="1"/>`);
        }
      }
      return houses.join('');
    }

    return '';
  }

  renderTokensAtSpace(spaceIndex, playersList) {
    const geo = this.coords[spaceIndex];
    if (!geo || playersList.length === 0) return '';

    const tokensHtml = [];
    const count = playersList.length;

    // Phân bổ vị trí các token nếu có nhiều người chơi cùng dừng chân ở 1 ô
    const cx = geo.x + geo.w / 2;
    const cy = geo.y + geo.h / 2;

    const offsets = [
      [{ dx: 0, dy: 0 }],
      [{ dx: -14, dy: 0 }, { dx: 14, dy: 0 }],
      [{ dx: -14, dy: -12 }, { dx: 14, dy: -12 }, { dx: 0, dy: 14 }],
      [{ dx: -14, dy: -14 }, { dx: 14, dy: -14 }, { dx: -14, dy: 14 }, { dx: 14, dy: 14 }],
      [{ dx: -16, dy: -14 }, { dx: 16, dy: -14 }, { dx: 0, dy: 0 }, { dx: -16, dy: 14 }, { dx: 16, dy: 14 }],
      [{ dx: -16, dy: -16 }, { dx: 0, dy: -16 }, { dx: 16, dy: -16 }, { dx: -16, dy: 16 }, { dx: 0, dy: 16 }, { dx: 16, dy: 16 }]
    ];

    const currentOffsets = offsets[Math.min(count - 1, 5)] || offsets[0];

    playersList.forEach((player, idx) => {
      const off = currentOffsets[idx] || { dx: 0, dy: 0 };
      const px = cx + off.dx;
      const py = cy + off.dy;
      const initial = (player.name || 'P').charAt(0).toUpperCase();

      tokensHtml.push(`
        <g class="monopoly-player-token animate-token" transform="translate(${px}, ${py})" filter="url(#tokenGlow)">
          <circle cx="0" cy="0" r="14" fill="${player.color}" stroke="#FFFFFF" stroke-width="2.5"/>
          <circle cx="0" cy="0" r="11" fill="none" stroke="rgba(0,0,0,0.25)" stroke-width="1.5"/>
          <text x="0" y="5" font-family="'Nunito', sans-serif" font-size="12" font-weight="900" fill="#FFFFFF" text-anchor="middle">${initial}</text>
        </g>
      `);
    });

    return tokensHtml.join('');
  }

  attachEventListeners() {
    const tiles = this.container.querySelectorAll('.monopoly-space-tile');
    tiles.forEach(tile => {
      tile.addEventListener('click', (e) => {
        const sIdx = parseInt(tile.getAttribute('data-space-index'), 10);
        if (!isNaN(sIdx) && this.boardState?.spaces?.[sIdx]) {
          this.onSpaceClick(this.boardState.spaces[sIdx]);
        }
      });
    });
  }
}
