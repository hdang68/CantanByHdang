/**
 * SVG BOARD RENDERER
 * Vẽ toàn bộ bàn cờ Catan Classic bằng đồ họa vector SVG chuẩn.
 */

import Panzoom from '/vendor/panzoom.es.js';
import {
  BOARD_CONFIG,
  BOARD_CONFIG_6P,
  BOARD_CONFIG_SEAFARERS,
  setActiveBoardConfig,
  TERRAIN_THEMES,
  PORT_THEMES,
  toSvgCoords,
  getHexPolygonPoints
} from './coordinates.js?v=20261018f';

const NUMBER_PIPS = {
  2: 1, 3: 2, 4: 3, 5: 4, 6: 5,
  8: 5, 9: 4, 10: 3, 11: 2, 12: 1
};

export class SvgBoardRenderer {
  constructor(containerElement, boardData, options = {}) {
    // Dọn dẹp instance cũ nếu container đã từng gắn renderer
    if (containerElement && containerElement._boardRendererInstance && typeof containerElement._boardRendererInstance.destroy === 'function') {
      containerElement._boardRendererInstance.destroy();
    }
    if (containerElement) {
      containerElement._boardRendererInstance = this;
    }

    this.container = containerElement;
    this.board = boardData;
    this.options = options; // { onVertexClick, onEdgeClick, onHexClick, onPortClick }

    const isSeafarers = Boolean(boardData?.isSeafarers || Object.values(boardData?.hexes || {}).some(h => h.terrain === 'sea' || h.terrain === 'gold_field'));
    this.isSeafarers = isSeafarers;
    this.is56 = !isSeafarers && Boolean(boardData?.is56 || Object.keys(boardData?.hexes || {}).length === 30);
    this.config = this.isSeafarers ? BOARD_CONFIG_SEAFARERS : (this.is56 ? BOARD_CONFIG_6P : BOARD_CONFIG);
    setActiveBoardConfig(this.config);

    this.svg = null;
    this.panzoom = null;
    this._wheelHandler = null;
    this.hasDragged = false;

    this.hexElements = new Map();
    this.vertexElements = new Map();
    this.edgeElements = new Map();
    this.portElements = new Map();
    this.robberElement = null;
    this.pirateElement = null;
    this.isRobberGlowing = false;
    this.isRobberInteractive = false;
    this.isHighlightingRobberTargets = false;
    this.playerContext = { playerId: null, isMyTurn: false, phase: null, shipMovedThisTurn: false };

    // Chụp lại trạng thái bàn cờ ban đầu để phát hiện công trình mới
    this.lastBoardSnapshot = {
      robberHexId: boardData?.robberHexId || null,
      pirateHexId: boardData?.pirateHexId || null,
      vertices: Object.fromEntries(Object.entries(boardData?.vertices || {}).map(([id, v]) => [id, { building: v.building ? { ...v.building } : null }])),
      edges: Object.fromEntries(Object.entries(boardData?.edges || {}).map(([id, e]) => [id, { road: e.road ? { ...e.road } : null, ship: e.ship ? { ...e.ship } : null }]))
    };

    // ViewBox chuẩn của bàn Catan (thích ứng 4P hoặc 5-6P)
    this.viewBox = {
      x: 0,
      y: 0,
      width: this.config.BOARD_WIDTH,
      height: this.config.BOARD_HEIGHT
    };

    this.render();
  }

  /**
   * Khởi tạo và render toàn bộ cấu trúc SVG
   */
  render() {
    setActiveBoardConfig(this.config);
    this.container.innerHTML = '';

    const { BOARD_WIDTH, BOARD_HEIGHT } = this.config;

    // Tạo thẻ SVG chính với viewBox chuẩn (thích ứng 4P hoặc 5-6P)
    this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.svg.setAttribute('viewBox', `0 0 ${BOARD_WIDTH} ${BOARD_HEIGHT}`);
    this.svg.setAttribute('class', 'catan-board-svg');
    this.svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');

    // Thêm các bộ lọc SVG (Drop Shadow, Gradients)
    this.renderSvgDefs();

    // 1. Lớp biển (Ocean background)
    this.renderOceanBackground();

    // 2. Lớp Lục giác (Hex tiles)
    this.renderHexes();

    // 3. Lớp Cảng (Ports & Piers - vẽ trên Hex để không bị che khuất)
    this.renderPorts();

    // 4. Lớp Thẻ số (Number Tokens)
    this.renderNumberTokens();

    // 5. Lớp Tên cướp (Robber)
    this.renderRobber();

    // 5B. Lớp Cướp Biển (Pirate) cho Seafarers
    if (this.isSeafarers) {
      this.renderPirate();
    }

    // 6. Lớp Cạnh (Edges, Roads & Ships)
    this.renderEdges();

    // 7. Lớp Đỉnh (Vertices & Buildings)
    this.renderVertices();

    this.container.appendChild(this.svg);
    this.setupPanAndZoom();
  }

  /**
   * Định nghĩa các filter và gradients
   */
  renderSvgDefs() {
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    defs.innerHTML = `
      <!-- Bóng đổ nhẹ cho Thẻ số -->
      <filter id="shadowToken" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="1.5" stdDeviation="1.5" flood-color="#000000" flood-opacity="0.35"/>
      </filter>
      <!-- Màu nước biển -->
      <radialGradient id="oceanGrad" cx="50%" cy="50%" r="50%">
        <stop offset="60%" stop-color="#1a5276"/>
        <stop offset="100%" stop-color="#0e2f44"/>
      </radialGradient>
      <!-- Vành đai bờ biển Catan -->
      <radialGradient id="coastGrad" cx="50%" cy="50%" r="50%">
        <stop offset="68%" stop-color="#d4ac0d" stop-opacity="0.15"/>
        <stop offset="78%" stop-color="#2980b9" stop-opacity="0.4"/>
        <stop offset="100%" stop-color="#1a5276" stop-opacity="1"/>
      </radialGradient>

      <!-- Bóng đổ bàn cờ xuống mặt bàn gỗ (siêu nhẹ, tối ưu GPU) -->
      <filter id="shadowBoard" x="-10%" y="-10%" width="120%" height="120%">
        <feDropShadow dx="0" dy="8" stdDeviation="6" flood-color="#000000" flood-opacity="0.5"/>
      </filter>

      <!-- Viền khung gỗ đại dương (Catan Ocean Sea Frame) -->
      <linearGradient id="boardWoodFrame" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#4a2c1d"/>
        <stop offset="35%" stop-color="#6a432d"/>
        <stop offset="70%" stop-color="#3d2215"/>
        <stop offset="100%" stop-color="#24140b"/>
      </linearGradient>

      <!-- Chỉ vàng kim loại trang trí khung -->
      <linearGradient id="boardGoldInlay" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fef08a"/>
        <stop offset="50%" stop-color="#d4af37"/>
        <stop offset="100%" stop-color="#8c6206"/>
      </linearGradient>

      <!-- Pattern cho Ảnh nền Biển (Ocean) -->
      <pattern id="pattern-ocean" patternUnits="userSpaceOnUse" width="${this.config.BOARD_WIDTH}" height="${this.config.BOARD_HEIGHT}" x="0" y="0">
        <rect width="${this.config.BOARD_WIDTH}" height="${this.config.BOARD_HEIGHT}" fill="url(#oceanGrad)" />
        <image href="/assets/ocean/ocean_background.svg" width="${this.config.BOARD_WIDTH}" height="${this.config.BOARD_HEIGHT}" preserveAspectRatio="xMidYMid slice" />
      </pattern>

      <!-- Pattern Vector cho Rừng (Forest) -->
      <pattern id="pattern-terrain-forest" patternUnits="objectBoundingBox" width="1" height="1" viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice">
        <radialGradient id="pat_forestBg" cx="50%" cy="50%" r="60%">
          <stop offset="0%" stop-color="#2d6a4f"/>
          <stop offset="70%" stop-color="#1b4332"/>
          <stop offset="100%" stop-color="#081c15"/>
        </radialGradient>
        <linearGradient id="pat_treeGrad1" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#52b788"/>
          <stop offset="100%" stop-color="#2d6a4f"/>
        </linearGradient>
        <linearGradient id="pat_treeGrad2" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#74c69d"/>
          <stop offset="100%" stop-color="#40916c"/>
        </linearGradient>
        <rect width="300" height="300" fill="url(#pat_forestBg)"/>
        <circle cx="60" cy="80" r="45" fill="#2d6a4f" opacity="0.3"/>
        <circle cx="230" cy="70" r="40" fill="#2d6a4f" opacity="0.3"/>
        <circle cx="150" cy="220" r="50" fill="#1b4332" opacity="0.5"/>
        <rect x="144" y="170" width="12" height="30" fill="#582f0e" rx="2"/>
        <rect x="94" y="200" width="10" height="25" fill="#582f0e" rx="2"/>
        <rect x="196" y="195" width="10" height="25" fill="#582f0e" rx="2"/>
        <g transform="translate(10, 30)">
          <polygon points="90,130 65,175 115,175" fill="url(#pat_treeGrad1)"/>
          <polygon points="90,105 70,145 110,145" fill="url(#pat_treeGrad2)"/>
          <polygon points="90,80 75,115 105,115" fill="#95d5b2"/>
        </g>
        <g transform="translate(110, 25)">
          <polygon points="90,130 65,175 115,175" fill="url(#pat_treeGrad1)"/>
          <polygon points="90,105 70,145 110,145" fill="url(#pat_treeGrad2)"/>
          <polygon points="90,80 75,115 105,115" fill="#95d5b2"/>
        </g>
        <g transform="translate(60, -5)">
          <polygon points="90,115 55,170 125,170" fill="url(#pat_treeGrad1)"/>
          <polygon points="90,85 62,135 118,135" fill="url(#pat_treeGrad2)"/>
          <polygon points="90,55 70,100 110,100" fill="#b7e4c7"/>
        </g>
        <circle cx="130" cy="210" r="4" fill="#95d5b2" opacity="0.6"/>
        <circle cx="170" cy="215" r="3" fill="#95d5b2" opacity="0.6"/>
        <path d="M 80 230 Q 150 250 220 230" stroke="#40916c" stroke-width="2" fill="none" opacity="0.4"/>
      </pattern>

      <!-- Pattern Vector cho Đồi (Hills) -->
      <pattern id="pattern-terrain-hills" patternUnits="objectBoundingBox" width="1" height="1" viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice">
        <radialGradient id="pat_hillsBg" cx="50%" cy="50%" r="65%">
          <stop offset="0%" stop-color="#b7410e"/>
          <stop offset="65%" stop-color="#802a00"/>
          <stop offset="100%" stop-color="#4a1500"/>
        </radialGradient>
        <linearGradient id="pat_hillGrad1" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#d95d1e"/>
          <stop offset="100%" stop-color="#933306"/>
        </linearGradient>
        <linearGradient id="pat_hillGrad2" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#e07a3f"/>
          <stop offset="100%" stop-color="#a33d09"/>
        </linearGradient>
        <rect width="300" height="300" fill="url(#pat_hillsBg)"/>
        <path d="M -20 180 Q 70 80 160 130 Q 230 70 320 160 L 320 300 L -20 300 Z" fill="#6d2300" opacity="0.6"/>
        <path d="M -30 220 Q 80 110 190 170 Q 250 140 330 210 L 330 300 L -30 300 Z" fill="url(#pat_hillGrad1)"/>
        <path d="M 20 270 Q 120 140 240 230 Q 280 200 320 260 L 320 300 L 20 300 Z" fill="url(#pat_hillGrad2)"/>
        <g opacity="0.45" fill="#ffd1b3">
          <rect x="90" y="190" width="22" height="10" rx="2"/>
          <rect x="116" y="190" width="22" height="10" rx="2"/>
          <rect x="103" y="204" width="22" height="10" rx="2"/>
          <rect x="160" y="225" width="26" height="11" rx="2"/>
          <rect x="190" y="225" width="26" height="11" rx="2"/>
          <rect x="175" y="240" width="26" height="11" rx="2"/>
        </g>
        <path d="M 60 145 Q 120 130 180 165" stroke="#ffaa75" stroke-width="2.5" fill="none" opacity="0.5"/>
        <path d="M 120 175 Q 160 170 210 205" stroke="#ffaa75" stroke-width="2" fill="none" opacity="0.5"/>
      </pattern>

      <!-- Pattern Vector cho Đồng cỏ (Pasture) -->
      <pattern id="pattern-terrain-pasture" patternUnits="objectBoundingBox" width="1" height="1" viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice">
        <radialGradient id="pat_pastureBg" cx="50%" cy="40%" r="65%">
          <stop offset="0%" stop-color="#95d5b2"/>
          <stop offset="50%" stop-color="#52b788"/>
          <stop offset="100%" stop-color="#2d6a4f"/>
        </radialGradient>
        <linearGradient id="pat_grassGrad1" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#74c69d"/>
          <stop offset="100%" stop-color="#40916c"/>
        </linearGradient>
        <linearGradient id="pat_grassGrad2" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#85d9a9"/>
          <stop offset="100%" stop-color="#52b788"/>
        </linearGradient>
        <rect width="300" height="300" fill="url(#pat_pastureBg)"/>
        <path d="M -20 160 Q 60 90 170 140 Q 240 100 330 150 L 330 300 L -20 300 Z" fill="url(#pat_grassGrad1)"/>
        <path d="M -30 210 Q 90 140 200 190 Q 260 170 330 220 L 330 300 L -30 300 Z" fill="url(#pat_grassGrad2)"/>
        <g transform="translate(130, 160)">
          <ellipse cx="20" cy="15" rx="14" ry="10" fill="#ffffff" filter="drop-shadow(0 2px 2px rgba(0,0,0,0.2))"/>
          <circle cx="10" cy="14" r="7" fill="#ffffff"/>
          <circle cx="28" cy="13" r="6" fill="#ffffff"/>
          <circle cx="20" cy="7" r="7" fill="#ffffff"/>
          <ellipse cx="6" cy="11" rx="5" ry="4" fill="#2d3748"/>
          <line x1="12" y1="22" x2="12" y2="30" stroke="#2d3748" stroke-width="2.5" stroke-linecap="round"/>
          <line x1="25" y1="22" x2="25" y2="30" stroke="#2d3748" stroke-width="2.5" stroke-linecap="round"/>
        </g>
        <g transform="translate(60, 125) scale(0.65)">
          <ellipse cx="20" cy="15" rx="14" ry="10" fill="#ffffff"/>
          <circle cx="10" cy="14" r="7" fill="#ffffff"/>
          <circle cx="20" cy="7" r="7" fill="#ffffff"/>
          <ellipse cx="6" cy="11" rx="5" ry="4" fill="#2d3748"/>
          <line x1="12" y1="22" x2="12" y2="28" stroke="#2d3748" stroke-width="2.5"/>
          <line x1="25" y1="22" x2="25" y2="28" stroke="#2d3748" stroke-width="2.5"/>
        </g>
        <g transform="translate(200, 210) scale(0.85)">
          <ellipse cx="20" cy="15" rx="14" ry="10" fill="#ffffff"/>
          <circle cx="10" cy="14" r="7" fill="#ffffff"/>
          <circle cx="26" cy="14" r="6" fill="#ffffff"/>
          <ellipse cx="32" cy="12" rx="5" ry="4" fill="#2d3748"/>
          <line x1="14" y1="22" x2="14" y2="30" stroke="#2d3748" stroke-width="2.5"/>
          <line x1="24" y1="22" x2="24" y2="30" stroke="#2d3748" stroke-width="2.5"/>
        </g>
      </pattern>

      <!-- Pattern Vector cho Đồng bằng (Fields) -->
      <pattern id="pattern-terrain-fields" patternUnits="objectBoundingBox" width="1" height="1" viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice">
        <radialGradient id="pat_fieldsBg" cx="50%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#fef08a"/>
          <stop offset="40%" stop-color="#eab308"/>
          <stop offset="100%" stop-color="#a16207"/>
        </radialGradient>
        <linearGradient id="pat_wheatGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#fde047"/>
          <stop offset="100%" stop-color="#ca8a04"/>
        </linearGradient>
        <rect width="300" height="300" fill="url(#pat_fieldsBg)"/>
        <path d="M 0 120 Q 150 90 300 120" stroke="#ca8a04" stroke-width="8" fill="none" opacity="0.4"/>
        <path d="M 0 160 Q 150 130 300 160" stroke="#ca8a04" stroke-width="12" fill="none" opacity="0.4"/>
        <path d="M 0 210 Q 150 180 300 210" stroke="#a16207" stroke-width="16" fill="none" opacity="0.45"/>
        <path d="M 0 270 Q 150 240 300 270" stroke="#854d0e" stroke-width="20" fill="none" opacity="0.5"/>
        <g transform="translate(150, 150)">
          <path d="M 0 60 Q -10 10 -25 -40" stroke="#ca8a04" stroke-width="3" fill="none"/>
          <path d="M 0 60 Q 0 0 0 -50" stroke="#ca8a04" stroke-width="3.5" fill="none"/>
          <path d="M 0 60 Q 10 10 25 -40" stroke="#ca8a04" stroke-width="3" fill="none"/>
          <g transform="translate(0, -50)">
            <ellipse cx="0" cy="0" rx="6" ry="12" fill="url(#pat_wheatGrad)"/>
            <ellipse cx="-5" cy="8" rx="5" ry="10" fill="url(#pat_wheatGrad)"/>
            <ellipse cx="5" cy="8" rx="5" ry="10" fill="url(#pat_wheatGrad)"/>
            <ellipse cx="-6" cy="18" rx="5" ry="10" fill="url(#pat_wheatGrad)"/>
            <ellipse cx="6" cy="18" rx="5" ry="10" fill="url(#pat_wheatGrad)"/>
            <line x1="0" y1="-12" x2="0" y2="-25" stroke="#fef08a" stroke-width="2"/>
          </g>
          <g transform="translate(-25, -40) rotate(-22)">
            <ellipse cx="0" cy="0" rx="5" ry="11" fill="url(#pat_wheatGrad)"/>
            <ellipse cx="-4" cy="7" rx="4" ry="9" fill="url(#pat_wheatGrad)"/>
            <ellipse cx="4" cy="7" rx="4" ry="9" fill="url(#pat_wheatGrad)"/>
            <ellipse cx="-5" cy="16" rx="4" ry="9" fill="url(#pat_wheatGrad)"/>
            <ellipse cx="5" cy="16" rx="4" ry="9" fill="url(#pat_wheatGrad)"/>
            <line x1="0" y1="-11" x2="-4" y2="-22" stroke="#fef08a" stroke-width="1.8"/>
          </g>
          <g transform="translate(25, -40) rotate(22)">
            <ellipse cx="0" cy="0" rx="5" ry="11" fill="url(#pat_wheatGrad)"/>
            <ellipse cx="-4" cy="7" rx="4" ry="9" fill="url(#pat_wheatGrad)"/>
            <ellipse cx="4" cy="7" rx="4" ry="9" fill="url(#pat_wheatGrad)"/>
            <ellipse cx="-5" cy="16" rx="4" ry="9" fill="url(#pat_wheatGrad)"/>
            <ellipse cx="5" cy="16" rx="4" ry="9" fill="url(#pat_wheatGrad)"/>
            <line x1="0" y1="-11" x2="4" y2="-22" stroke="#fef08a" stroke-width="1.8"/>
          </g>
        </g>
      </pattern>

      <!-- Pattern Vector cho Núi (Mountains) -->
      <pattern id="pattern-terrain-mountains" patternUnits="objectBoundingBox" width="1" height="1" viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice">
        <radialGradient id="pat_mountainBg" cx="50%" cy="40%" r="65%">
          <stop offset="0%" stop-color="#64748b"/>
          <stop offset="60%" stop-color="#334155"/>
          <stop offset="100%" stop-color="#0f172a"/>
        </radialGradient>
        <linearGradient id="pat_rockGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#94a3b8"/>
          <stop offset="100%" stop-color="#475569"/>
        </linearGradient>
        <linearGradient id="pat_rockGrad2" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#475569"/>
          <stop offset="100%" stop-color="#1e293b"/>
        </linearGradient>
        <rect width="300" height="300" fill="url(#pat_mountainBg)"/>
        <g transform="translate(0, 20)">
          <polygon points="75,90 20,230 75,230" fill="url(#pat_rockGrad1)"/>
          <polygon points="75,90 75,230 135,230" fill="url(#pat_rockGrad2)"/>
          <polygon points="75,90 50,140 75,130 95,145" fill="#f8fafc"/>
        </g>
        <g transform="translate(100, 30)">
          <polygon points="120,80 60,225 120,225" fill="url(#pat_rockGrad1)"/>
          <polygon points="120,80 120,225 180,225" fill="url(#pat_rockGrad2)"/>
          <polygon points="120,80 95,135 120,125 145,140" fill="#f8fafc"/>
        </g>
        <g transform="translate(30, -10)">
          <polygon points="120,55 45,230 120,230" fill="url(#pat_rockGrad1)"/>
          <polygon points="120,55 120,230 195,230" fill="url(#pat_rockGrad2)"/>
          <polygon points="120,55 85,120 120,105 155,125" fill="#ffffff" filter="drop-shadow(0 2px 2px rgba(0,0,0,0.3))"/>
        </g>
        <g fill="#38bdf8" opacity="0.8">
          <polygon points="110,170 114,166 118,170 114,174"/>
          <polygon points="135,185 138,181 141,185 138,189"/>
          <polygon points="75,195 78,192 81,195 78,198"/>
          <polygon points="175,190 178,187 181,190 178,193"/>
        </g>
      </pattern>

      <!-- Pattern Vector cho Sa mạc (Desert) -->
      <pattern id="pattern-terrain-desert" patternUnits="objectBoundingBox" width="1" height="1" viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice">
        <radialGradient id="pat_desertBg" cx="50%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#fed7aa"/>
          <stop offset="40%" stop-color="#fba156"/>
          <stop offset="100%" stop-color="#b45309"/>
        </radialGradient>
        <linearGradient id="pat_duneGrad1" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#fdba74"/>
          <stop offset="100%" stop-color="#c2410c"/>
        </linearGradient>
        <linearGradient id="pat_duneGrad2" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#fed7aa"/>
          <stop offset="100%" stop-color="#ea580c"/>
        </linearGradient>
        <rect width="300" height="300" fill="url(#pat_desertBg)"/>
        <circle cx="150" cy="70" r="28" fill="#ffedd5" opacity="0.6"/>
        <path d="M -20 160 Q 80 110 180 150 Q 250 110 330 160 L 330 300 L -20 300 Z" fill="#9a3412" opacity="0.5"/>
        <path d="M -30 200 Q 70 140 180 180 Q 240 150 330 195 L 330 300 L -30 300 Z" fill="url(#pat_duneGrad1)"/>
        <path d="M 0 240 Q 110 170 220 220 Q 260 200 320 240 L 320 300 L 0 300 Z" fill="url(#pat_duneGrad2)"/>
        <path d="M 40 215 Q 80 205 120 215" stroke="#9a3412" stroke-width="1.8" fill="none" opacity="0.4"/>
        <path d="M 70 230 Q 120 220 170 230" stroke="#9a3412" stroke-width="2" fill="none" opacity="0.4"/>
        <path d="M 160 250 Q 210 240 260 250" stroke="#7c2d12" stroke-width="2" fill="none" opacity="0.4"/>
        <g transform="translate(190, 155) scale(0.75)" fill="#431407">
          <rect x="18" y="0" width="8" height="42" rx="4"/>
          <path d="M 8 16 L 18 16 L 18 22 L 10 22 Q 6 22 6 16 L 6 8 L 12 8 L 12 16 Z"/>
          <path d="M 24 22 L 34 22 L 34 14 L 28 14 L 28 8 L 36 8 L 36 14 Q 36 26 28 26 L 24 26 Z"/>
        </g>
      </pattern>

      <!-- Pattern Vector cho Dòng Sông Vàng (Gold Field) -->
      <pattern id="pattern-terrain-gold_field" patternUnits="objectBoundingBox" width="1" height="1" viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice">
        <radialGradient id="pat_goldBg" cx="50%" cy="35%" r="70%">
          <stop offset="0%" stop-color="#fef08a"/>
          <stop offset="35%" stop-color="#f59e0b"/>
          <stop offset="75%" stop-color="#b45309"/>
          <stop offset="100%" stop-color="#78350f"/>
        </radialGradient>
        <linearGradient id="pat_riverGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#38bdf8"/>
          <stop offset="50%" stop-color="#0284c7"/>
          <stop offset="100%" stop-color="#0369a1"/>
        </linearGradient>
        <linearGradient id="pat_goldShineGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#fffbeb"/>
          <stop offset="40%" stop-color="#fef08a"/>
          <stop offset="75%" stop-color="#facc15"/>
          <stop offset="100%" stop-color="#ca8a04"/>
        </linearGradient>
        <linearGradient id="pat_canyonGrad1" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#d97706"/>
          <stop offset="100%" stop-color="#92400e"/>
        </linearGradient>
        <linearGradient id="pat_canyonGrad2" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#f59e0b"/>
          <stop offset="100%" stop-color="#b45309"/>
        </linearGradient>
        <rect width="300" height="300" fill="url(#pat_goldBg)"/>
        <path d="M -20 130 Q 70 80 160 110 Q 230 75 320 120 L 320 300 L -20 300 Z" fill="#92400e" opacity="0.65"/>
        <path d="M -30 170 Q 60 120 150 150 Q 240 110 330 160 L 330 300 L -30 300 Z" fill="url(#pat_canyonGrad1)"/>
        <path d="M -20 220 Q 90 160 210 200 Q 270 170 320 210 L 320 300 L -20 300 Z" fill="url(#pat_canyonGrad2)"/>
        <path d="M 120 60 Q 155 105 130 145 T 180 210 Q 205 240 190 300 L 125 300 Q 140 245 120 215 T 75 150 Q 100 100 90 60 Z" fill="url(#pat_riverGrad)"/>
        <path d="M 108 75 Q 135 110 118 140 T 160 205 Q 180 235 168 285" stroke="#bae6fd" stroke-width="2.5" fill="none" opacity="0.7" stroke-linecap="round"/>
        <path d="M 100 110 Q 120 135 105 160 T 145 225" stroke="#e0f2fe" stroke-width="2" fill="none" opacity="0.8" stroke-linecap="round"/>
        <path d="M 135 240 Q 155 260 148 295" stroke="#38bdf8" stroke-width="3" fill="none" opacity="0.5"/>
        <path d="M 40 190 Q 75 180 100 195" stroke="#fef08a" stroke-width="3" fill="none" opacity="0.75"/>
        <path d="M 200 175 Q 235 165 270 180" stroke="#fef08a" stroke-width="3.5" fill="none" opacity="0.75"/>
        <path d="M 215 220 Q 250 210 280 230" stroke="#fde047" stroke-width="2.5" fill="none" opacity="0.7"/>
        <ellipse cx="68" cy="182" rx="10" ry="7" fill="url(#pat_goldShineGrad)"/>
        <ellipse cx="80" cy="190" rx="7" ry="5" fill="url(#pat_goldShineGrad)"/>
        <ellipse cx="60" cy="192" rx="6" ry="4" fill="url(#pat_goldShineGrad)"/>
        <ellipse cx="148" cy="175" rx="8" ry="6" fill="url(#pat_goldShineGrad)"/>
        <ellipse cx="158" cy="182" rx="6" ry="4.5" fill="url(#pat_goldShineGrad)"/>
        <ellipse cx="138" cy="185" rx="5" ry="3.5" fill="url(#pat_goldShineGrad)"/>
        <ellipse cx="230" cy="235" rx="13" ry="9" fill="url(#pat_goldShineGrad)"/>
        <ellipse cx="245" cy="245" rx="9" ry="6" fill="url(#pat_goldShineGrad)"/>
        <ellipse cx="215" cy="246" rx="8" ry="5.5" fill="url(#pat_goldShineGrad)"/>
        <g transform="translate(45, 235)">
          <ellipse cx="25" cy="16" rx="22" ry="11" fill="#475569"/>
          <ellipse cx="25" cy="14" rx="19" ry="9" fill="#1e293b"/>
          <ellipse cx="25" cy="15" rx="10" ry="4" fill="url(#pat_goldShineGrad)"/>
          <circle cx="22" cy="15" r="2.5" fill="#ffffff"/>
        </g>
        <g transform="translate(230, 230)">
          <polygon points="0,-12 3,-3 12,0 3,3 0,12 -3,3 -12,0 -3,-3" fill="#ffffff"/>
          <circle cx="0" cy="0" r="2.5" fill="#fef08a"/>
        </g>
        <g transform="translate(148, 172) scale(0.75)">
          <polygon points="0,-12 3,-3 12,0 3,3 0,12 -3,3 -12,0 -3,-3" fill="#ffffff"/>
          <circle cx="0" cy="0" r="2.5" fill="#fef08a"/>
        </g>
        <g transform="translate(68, 180) scale(0.65)">
          <polygon points="0,-12 3,-3 12,0 3,3 0,12 -3,3 -12,0 -3,-3" fill="#ffffff"/>
        </g>
      </pattern>

      <!-- Pattern Vector cho Biển (Sea) -->
      <pattern id="pattern-terrain-sea" patternUnits="objectBoundingBox" width="1" height="1" viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice">
        <radialGradient id="pat_seaBg" cx="50%" cy="50%" r="65%">
          <stop offset="0%" stop-color="#1b4965"/>
          <stop offset="70%" stop-color="#12354c"/>
          <stop offset="100%" stop-color="#0a2233"/>
        </radialGradient>
        <rect width="300" height="300" fill="url(#pat_seaBg)"/>
        <path d="M 30 70 Q 75 55 120 70 T 210 70 T 280 70" stroke="rgba(255,255,255,0.08)" stroke-width="2" fill="none"/>
        <path d="M 10 150 Q 60 135 110 150 T 210 150 T 290 150" stroke="rgba(255,255,255,0.08)" stroke-width="2.5" fill="none"/>
        <path d="M 40 230 Q 85 215 130 230 T 220 230 T 270 230" stroke="rgba(255,255,255,0.08)" stroke-width="2" fill="none"/>
      </pattern>
    `;
    this.svg.appendChild(defs);
  }

  /**
   * Vẽ nền biển bao quanh đảo đúng chuẩn bàn Catan trên mặt bàn gỗ
   */
  renderOceanBackground() {
    const oceanGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    oceanGroup.setAttribute('class', 'board-ocean');

    if (this.isSeafarers) {
      // 1. BẢN ĐỒ SEAFARERS (Khung viền đại dương chữ nhật bo tròn góc chuẩn Catan)
      const frameX = 55;
      const frameY = 40;
      const frameW = 990;
      const frameH = 800;
      const frameR = 44;

      // Bóng đổ bàn cờ xuống mặt bàn gỗ
      const shadowRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      shadowRect.setAttribute('x', frameX);
      shadowRect.setAttribute('y', frameY);
      shadowRect.setAttribute('width', frameW);
      shadowRect.setAttribute('height', frameH);
      shadowRect.setAttribute('rx', frameR);
      shadowRect.setAttribute('ry', frameR);
      shadowRect.setAttribute('fill', '#000000');
      shadowRect.setAttribute('filter', 'url(#shadowBoard)');
      shadowRect.setAttribute('opacity', '0.75');
      oceanGroup.appendChild(shadowRect);

      // Khung viền gỗ bao quanh bàn cờ
      const woodRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      woodRect.setAttribute('x', frameX);
      woodRect.setAttribute('y', frameY);
      woodRect.setAttribute('width', frameW);
      woodRect.setAttribute('height', frameH);
      woodRect.setAttribute('rx', frameR);
      woodRect.setAttribute('ry', frameR);
      woodRect.setAttribute('fill', 'url(#boardWoodFrame)');
      woodRect.setAttribute('stroke', '#1a0e08');
      woodRect.setAttribute('stroke-width', '3');
      oceanGroup.appendChild(woodRect);

      // Chỉ viền vàng kim loại khảm trang trí
      const goldTrim = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      goldTrim.setAttribute('x', frameX + 6);
      goldTrim.setAttribute('y', frameY + 6);
      goldTrim.setAttribute('width', frameW - 12);
      goldTrim.setAttribute('height', frameH - 12);
      goldTrim.setAttribute('rx', frameR - 6);
      goldTrim.setAttribute('ry', frameR - 6);
      goldTrim.setAttribute('fill', 'none');
      goldTrim.setAttribute('stroke', 'url(#boardGoldInlay)');
      goldTrim.setAttribute('stroke-width', '2');
      goldTrim.setAttribute('opacity', '0.85');
      oceanGroup.appendChild(goldTrim);

      // Lớp mặt nước biển đại dương bên trong khung
      const oceanRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      oceanRect.setAttribute('x', frameX + 12);
      oceanRect.setAttribute('y', frameY + 12);
      oceanRect.setAttribute('width', frameW - 24);
      oceanRect.setAttribute('height', frameH - 24);
      oceanRect.setAttribute('rx', frameR - 10);
      oceanRect.setAttribute('ry', frameR - 10);
      oceanRect.setAttribute('fill', 'url(#pattern-ocean)');
      oceanRect.setAttribute('stroke', '#0e2f44');
      oceanRect.setAttribute('stroke-width', '3');
      oceanGroup.appendChild(oceanRect);

      // Ánh sáng ven bờ khung biển
      const coastGlow = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      coastGlow.setAttribute('x', frameX + 12);
      coastGlow.setAttribute('y', frameY + 12);
      coastGlow.setAttribute('width', frameW - 24);
      coastGlow.setAttribute('height', frameH - 24);
      coastGlow.setAttribute('rx', frameR - 10);
      coastGlow.setAttribute('ry', frameR - 10);
      coastGlow.setAttribute('fill', 'none');
      coastGlow.setAttribute('stroke', 'rgba(212, 175, 55, 0.12)');
      coastGlow.setAttribute('stroke-width', '8');
      oceanGroup.appendChild(coastGlow);

      // Đinh tán đồng thau 4 góc khung gỗ
      const rivets = [
        { cx: frameX + 22, cy: frameY + 22 },
        { cx: frameX + frameW - 22, cy: frameY + 22 },
        { cx: frameX + 22, cy: frameY + frameH - 22 },
        { cx: frameX + frameW - 22, cy: frameY + frameH - 22 }
      ];
      rivets.forEach(r => {
        const rivet = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        rivet.setAttribute('cx', r.cx);
        rivet.setAttribute('cy', r.cy);
        rivet.setAttribute('r', '6');
        rivet.setAttribute('fill', 'url(#boardGoldInlay)');
        rivet.setAttribute('stroke', '#24140b');
        rivet.setAttribute('stroke-width', '1.5');
        oceanGroup.appendChild(rivet);
      });

    } else if (this.is56) {
      // 2. BẢN ĐỒ MỞ RỘNG 5-6 NGƯỜI (Khung viền đại dương mở rộng)
      const frameX = 50;
      const frameY = 35;
      const frameW = 840;
      const frameH = 790;
      const frameR = 54;

      const shadowRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      shadowRect.setAttribute('x', frameX);
      shadowRect.setAttribute('y', frameY);
      shadowRect.setAttribute('width', frameW);
      shadowRect.setAttribute('height', frameH);
      shadowRect.setAttribute('rx', frameR);
      shadowRect.setAttribute('ry', frameR);
      shadowRect.setAttribute('fill', '#000000');
      shadowRect.setAttribute('filter', 'url(#shadowBoard)');
      shadowRect.setAttribute('opacity', '0.75');
      oceanGroup.appendChild(shadowRect);

      const woodRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      woodRect.setAttribute('x', frameX);
      woodRect.setAttribute('y', frameY);
      woodRect.setAttribute('width', frameW);
      woodRect.setAttribute('height', frameH);
      woodRect.setAttribute('rx', frameR);
      woodRect.setAttribute('ry', frameR);
      woodRect.setAttribute('fill', 'url(#boardWoodFrame)');
      woodRect.setAttribute('stroke', '#1a0e08');
      woodRect.setAttribute('stroke-width', '3');
      oceanGroup.appendChild(woodRect);

      const goldTrim = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      goldTrim.setAttribute('x', frameX + 6);
      goldTrim.setAttribute('y', frameY + 6);
      goldTrim.setAttribute('width', frameW - 12);
      goldTrim.setAttribute('height', frameH - 12);
      goldTrim.setAttribute('rx', frameR - 6);
      goldTrim.setAttribute('ry', frameR - 6);
      goldTrim.setAttribute('fill', 'none');
      goldTrim.setAttribute('stroke', 'url(#boardGoldInlay)');
      goldTrim.setAttribute('stroke-width', '2');
      goldTrim.setAttribute('opacity', '0.85');
      oceanGroup.appendChild(goldTrim);

      const oceanRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      oceanRect.setAttribute('x', frameX + 12);
      oceanRect.setAttribute('y', frameY + 12);
      oceanRect.setAttribute('width', frameW - 24);
      oceanRect.setAttribute('height', frameH - 24);
      oceanRect.setAttribute('rx', frameR - 10);
      oceanRect.setAttribute('ry', frameR - 10);
      oceanRect.setAttribute('fill', 'url(#pattern-ocean)');
      oceanRect.setAttribute('stroke', '#0e2f44');
      oceanRect.setAttribute('stroke-width', '3');
      oceanGroup.appendChild(oceanRect);

    } else {
      // 3. BẢN ĐỒ CƠ BẢN 4 NGƯỜI (Khung viền đại dương tròn tiêu chuẩn Catan)
      const radius = 345;

      const shadowCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      shadowCircle.setAttribute('cx', this.config.CENTER_X);
      shadowCircle.setAttribute('cy', this.config.CENTER_Y);
      shadowCircle.setAttribute('r', radius);
      shadowCircle.setAttribute('fill', '#000000');
      shadowCircle.setAttribute('filter', 'url(#shadowBoard)');
      shadowCircle.setAttribute('opacity', '0.75');
      oceanGroup.appendChild(shadowCircle);

      const woodCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      woodCircle.setAttribute('cx', this.config.CENTER_X);
      woodCircle.setAttribute('cy', this.config.CENTER_Y);
      woodCircle.setAttribute('r', radius);
      woodCircle.setAttribute('fill', 'url(#boardWoodFrame)');
      woodCircle.setAttribute('stroke', '#1a0e08');
      woodCircle.setAttribute('stroke-width', '3');
      oceanGroup.appendChild(woodCircle);

      const goldCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      goldCircle.setAttribute('cx', this.config.CENTER_X);
      goldCircle.setAttribute('cy', this.config.CENTER_Y);
      goldCircle.setAttribute('r', radius - 6);
      goldCircle.setAttribute('fill', 'none');
      goldCircle.setAttribute('stroke', 'url(#boardGoldInlay)');
      goldCircle.setAttribute('stroke-width', '2');
      goldCircle.setAttribute('opacity', '0.85');
      oceanGroup.appendChild(goldCircle);

      const oceanCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      oceanCircle.setAttribute('cx', this.config.CENTER_X);
      oceanCircle.setAttribute('cy', this.config.CENTER_Y);
      oceanCircle.setAttribute('r', radius - 12);
      oceanCircle.setAttribute('fill', 'url(#pattern-ocean)');
      oceanCircle.setAttribute('stroke', '#0e2f44');
      oceanCircle.setAttribute('stroke-width', '3');
      oceanGroup.appendChild(oceanCircle);
    }

    // Vành sóng nước trang trí
    const waveRing = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    waveRing.setAttribute('cx', this.config.CENTER_X);
    waveRing.setAttribute('cy', this.config.CENTER_Y);
    waveRing.setAttribute('r', this.config.HEX_RADIUS * (this.isSeafarers ? 7.6 : (this.is56 ? 6.0 : 4.6)));
    waveRing.setAttribute('fill', 'none');
    waveRing.setAttribute('stroke', 'rgba(255, 255, 255, 0.15)');
    waveRing.setAttribute('stroke-width', '3');
    waveRing.setAttribute('stroke-dasharray', '12 8');
    oceanGroup.appendChild(waveRing);

    // La bàn hàng hải trang trí ở góc đại dương
    const compassGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    const compX = this.isSeafarers ? 960 : (this.is56 ? 790 : 700);
    const compY = this.isSeafarers ? 120 : (this.is56 ? 125 : 125);
    compassGroup.setAttribute('transform', `translate(${compX}, ${compY}) scale(0.55)`);
    compassGroup.setAttribute('opacity', '0.22');
    compassGroup.setAttribute('pointer-events', 'none');
    compassGroup.innerHTML = `
      <circle cx="0" cy="0" r="80" stroke="#ffffff" stroke-width="2" fill="none"/>
      <circle cx="0" cy="0" r="66" stroke="#ffffff" stroke-width="1" fill="none" stroke-dasharray="4 3"/>
      <polygon points="0,-80 12,-20 0,0" fill="#ffffff"/>
      <polygon points="0,-80 -12,-20 0,0" fill="rgba(255,255,255,0.4)"/>
      <polygon points="0,80 -12,20 0,0" fill="#ffffff"/>
      <polygon points="0,80 12,20 0,0" fill="rgba(255,255,255,0.4)"/>
      <polygon points="80,0 20,12 0,0" fill="#ffffff"/>
      <polygon points="80,0 20,-12 0,0" fill="rgba(255,255,255,0.4)"/>
      <polygon points="-80,0 -20,-12 0,0" fill="#ffffff"/>
      <polygon points="-80,0 -20,12 0,0" fill="rgba(255,255,255,0.4)"/>
      <text x="0" y="-88" text-anchor="middle" font-family="Cinzel, serif" font-size="18" fill="#ffffff" font-weight="bold">N</text>
    `;
    oceanGroup.appendChild(compassGroup);

    this.svg.appendChild(oceanGroup);
  }

  /**
   * Vẽ Cảng trên các đỉnh ven biển
   */
  renderPorts() {
    const portsGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    portsGroup.setAttribute('class', 'board-ports');

    this.board.ports.forEach(port => {
      const v1 = this.board.vertices[port.vertexIds[0]];
      const v2 = this.board.vertices[port.vertexIds[1]];
      const p1 = toSvgCoords(v1.x, v1.y);
      const p2 = toSvgCoords(v2.x, v2.y);

      // Điểm trung tâm giữa 2 đỉnh
      const midX = (p1.x + p2.x) / 2;
      const midY = (p1.y + p2.y) / 2;

      // Tìm hex đất kề với cạnh cảng để xác định hướng vuông góc ra biển
      const edge = this.board.edges[port.edgeId] || Object.values(this.board.edges).find(e => 
        (e.vertexIds[0] === port.vertexIds[0] && e.vertexIds[1] === port.vertexIds[1]) ||
        (e.vertexIds[0] === port.vertexIds[1] && e.vertexIds[1] === port.vertexIds[0])
      );
      let landHex = null;
      if (edge && edge.adjacentHexIds) {
        const adjHexes = edge.adjacentHexIds.map(hId => this.board.hexes[hId]).filter(Boolean);
        landHex = adjHexes.find(h => h.terrain !== 'sea') || adjHexes[0];
      }
      if (!landHex) {
        const v1Hexes = (v1?.adjacentHexIds || []).map(hId => this.board.hexes[hId]).filter(Boolean);
        landHex = v1Hexes.find(h => h.terrain !== 'sea') || v1Hexes[0];
      }

      let dx = 0;
      let dy = 0;
      if (landHex && landHex.center) {
        const landCenter = toSvgCoords(landHex.center.x, landHex.center.y);
        dx = midX - landCenter.x;
        dy = midY - landCenter.y;
      }
      let dist = Math.sqrt(dx * dx + dy * dy);
      if (dist === 0) {
        const fallbackCenterX = this.isSeafarers ? toSvgCoords(-303.11, -150).x : this.config.CENTER_X;
        const fallbackCenterY = this.isSeafarers ? toSvgCoords(-303.11, -150).y : this.config.CENTER_Y;
        dx = midX - fallbackCenterX;
        dy = midY - fallbackCenterY;
        dist = Math.sqrt(dx * dx + dy * dy) || 1;
      }

      const offset = this.isSeafarers ? 32 : 38;
      const portX = midX + (dx / dist) * offset;
      const portY = midY + (dy / dist) * offset;

      const theme = PORT_THEMES[port.type] || PORT_THEMES.generic;

      const portItem = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      portItem.setAttribute('class', `port-item port-${port.type}`);
      portItem.setAttribute('data-port-id', port.id);
      portItem.setAttribute('data-port-type', port.type);
      portItem.style.cursor = 'pointer';
      portItem.style.pointerEvents = 'all';

      // 2 cầu tàu nối từ 2 đỉnh ra biểu tượng cảng
      const pier1 = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      pier1.setAttribute('x1', p1.x);
      pier1.setAttribute('y1', p1.y);
      pier1.setAttribute('x2', portX);
      pier1.setAttribute('y2', portY);
      pier1.setAttribute('stroke', '#a0522d');
      pier1.setAttribute('stroke-width', '4');
      pier1.setAttribute('stroke-linecap', 'round');
      portItem.appendChild(pier1);

      const pier2 = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      pier2.setAttribute('x1', p2.x);
      pier2.setAttribute('y1', p2.y);
      pier2.setAttribute('x2', portX);
      pier2.setAttribute('y2', portY);
      pier2.setAttribute('stroke', '#a0522d');
      pier2.setAttribute('stroke-width', '4');
      pier2.setAttribute('stroke-linecap', 'round');
      portItem.appendChild(pier2);

      // Vòng tròn biểu tượng cảng
      const badge = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      badge.setAttribute('cx', portX);
      badge.setAttribute('cy', portY);
      badge.setAttribute('r', this.isSeafarers ? '16' : '18');
      badge.setAttribute('fill', theme.fill);
      badge.setAttribute('stroke', '#ffffff');
      badge.setAttribute('stroke-width', '2');
      badge.setAttribute('filter', 'url(#shadowToken)');
      badge.setAttribute('pointer-events', 'all');
      portItem.appendChild(badge);

      // Chữ hiển thị tỉ lệ cảng (3:1 hoặc 2:1)
      const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      text.setAttribute('x', portX);
      text.setAttribute('y', portY - 2);
      text.setAttribute('text-anchor', 'middle');
      text.setAttribute('dominant-baseline', 'central');
      text.setAttribute('font-size', '11');
      text.setAttribute('font-weight', '800');
      text.setAttribute('fill', theme.text);
      text.setAttribute('pointer-events', 'none');
      text.textContent = theme.label;
      portItem.appendChild(text);

      // Icon tài nguyên nhỏ phía dưới tỉ lệ
      const subIcon = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      subIcon.setAttribute('x', portX);
      subIcon.setAttribute('y', portY + 9);
      subIcon.setAttribute('text-anchor', 'middle');
      subIcon.setAttribute('font-size', '9');
      subIcon.setAttribute('pointer-events', 'none');
      subIcon.textContent = theme.icon;
      portItem.appendChild(subIcon);

      portItem.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.hasDragged) return;
        if (this.options.onPortClick) {
          this.options.onPortClick(port);
        }
      });

      portsGroup.appendChild(portItem);
      this.portElements.set(port.id, portItem);
    });

    this.svg.appendChild(portsGroup);
  }

  /**
   * Vẽ 19 Ô địa hình Lục giác
   */
  renderHexes() {
    const hexGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    hexGroup.setAttribute('class', 'board-hexes');

    Object.values(this.board.hexes).forEach(hex => {
      const center = toSvgCoords(hex.center.x, hex.center.y);
      const theme = TERRAIN_THEMES[hex.terrain] || TERRAIN_THEMES.desert;
      const points = getHexPolygonPoints(center.x, center.y, this.config.HEX_RADIUS);

      const hexElem = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      hexElem.setAttribute('class', `hex-tile hex-${hex.terrain}`);
      hexElem.setAttribute('data-hex-id', hex.id);

      // 1. Thẻ <polygon> màu nền tiêu chuẩn (Fallback Base)
      const basePolygon = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
      basePolygon.setAttribute('points', points);
      basePolygon.setAttribute('fill', theme.fill);
      const hexStroke = hex.terrain === 'sea' ? '#1a4e70' : '#2c3e50';
      basePolygon.setAttribute('stroke', hexStroke);
      basePolygon.setAttribute('stroke-width', hex.terrain === 'sea' ? '2' : '4');
      hexElem.appendChild(basePolygon);

      // 2. Thẻ <polygon> phủ Texture / Ảnh địa hình từ assets
      const texturePolygon = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
      texturePolygon.setAttribute('points', points);
      texturePolygon.setAttribute('fill', `url(#pattern-terrain-${hex.terrain})`);
      texturePolygon.setAttribute('stroke', hexStroke);
      texturePolygon.setAttribute('stroke-width', hex.terrain === 'sea' ? '2' : '4');
      texturePolygon.style.cursor = 'pointer';

      const handleHexClick = (e) => {
        if (this.hasDragged) return;
        if (this.options.onHexClick) this.options.onHexClick(hex.id);
      };

      texturePolygon.addEventListener('click', handleHexClick);
      hexElem.addEventListener('click', handleHexClick);

      hexElem.appendChild(texturePolygon);

      // Icon hoặc huy hiệu sương mù trang trí
      if (hex.terrain === 'fog' || (hex.isFog && !hex.revealed)) {
        const fogBadge = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        fogBadge.setAttribute('class', 'fog-token-badge');
        fogBadge.setAttribute('pointer-events', 'none');

        const fogCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        fogCircle.setAttribute('cx', center.x);
        fogCircle.setAttribute('cy', center.y);
        fogCircle.setAttribute('r', '18');
        fogCircle.setAttribute('fill', '#2c3e50');
        fogCircle.setAttribute('stroke', '#f39c12');
        fogCircle.setAttribute('stroke-width', '2');
        fogBadge.appendChild(fogCircle);

        const qText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        qText.setAttribute('x', center.x);
        qText.setAttribute('y', center.y + 7);
        qText.setAttribute('text-anchor', 'middle');
        qText.setAttribute('font-size', '20');
        qText.setAttribute('font-weight', 'bold');
        qText.setAttribute('fill', '#f1c40f');
        qText.textContent = '?';
        fogBadge.appendChild(qText);

        hexElem.appendChild(fogBadge);
      } else if (hex.terrain !== 'sea') {
        const icon = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        icon.setAttribute('x', center.x);
        icon.setAttribute('y', center.y - 22);
        icon.setAttribute('text-anchor', 'middle');
        icon.setAttribute('font-size', '16');
        icon.setAttribute('opacity', '0.7');
        icon.setAttribute('pointer-events', 'none');
        icon.textContent = theme.icon;
        hexElem.appendChild(icon);
      }

      hexGroup.appendChild(hexElem);
      this.hexElements.set(hex.id, hexElem);
    });

    this.svg.appendChild(hexGroup);
  }

  /**
   * Vẽ 18 Thẻ số (Number Tokens) với pips xác suất
   */
  renderNumberTokens() {
    const tokensGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    tokensGroup.setAttribute('class', 'board-number-tokens');

    Object.values(this.board.hexes).forEach(hex => {
      if (hex.diceNumber === null) return; // Sa mạc không có số

      const center = toSvgCoords(hex.center.x, hex.center.y);
      const isRed = (hex.diceNumber === 6 || hex.diceNumber === 8);
      const pipCount = NUMBER_PIPS[hex.diceNumber] || 1;

      const tokenGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      tokenGroup.setAttribute('class', 'number-token');
      tokenGroup.setAttribute('data-dice-number', String(hex.diceNumber));
      tokenGroup.setAttribute('data-hex-id', hex.id);
      tokenGroup.style.cursor = 'pointer';

      // Chuyển tiếp click từ Thẻ số vào ô Lục giác chứa nó
      tokenGroup.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.hasDragged) return;
        if (this.options.onHexClick) this.options.onHexClick(hex.id);
      });

      // Vòng tròn parchment
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('cx', center.x);
      circle.setAttribute('cy', center.y);
      circle.setAttribute('r', '19');
      circle.setAttribute('fill', '#fdfefe');
      circle.setAttribute('stroke', '#bdc3c7');
      circle.setAttribute('stroke-width', '1.5');
      circle.setAttribute('filter', 'url(#shadowToken)');
      tokenGroup.appendChild(circle);

      // Chữ số
      const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      text.setAttribute('x', center.x);
      text.setAttribute('y', center.y + 2);
      text.setAttribute('text-anchor', 'middle');
      text.setAttribute('dominant-baseline', 'central');
      text.setAttribute('font-family', 'Cinzel, serif');
      text.setAttribute('font-size', isRed ? '19' : '17');
      text.setAttribute('font-weight', '800');
      text.setAttribute('fill', isRed ? '#e74c3c' : '#2c3e50');
      text.textContent = hex.diceNumber;
      tokenGroup.appendChild(text);

      // Các dấu chấm xác suất (Probability Dots)
      const pipsGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      const pipSpacing = 4.5;
      const startX = center.x - ((pipCount - 1) * pipSpacing) / 2;
      const pipY = center.y + 12;

      for (let p = 0; p < pipCount; p++) {
        const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        dot.setAttribute('cx', startX + p * pipSpacing);
        dot.setAttribute('cy', pipY);
        dot.setAttribute('r', '1.6');
        dot.setAttribute('fill', isRed ? '#e74c3c' : '#2c3e50');
        pipsGroup.appendChild(dot);
      }
      tokenGroup.appendChild(pipsGroup);

      tokensGroup.appendChild(tokenGroup);
    });

    this.svg.appendChild(tokensGroup);
  }

  /**
   * Vẽ Tên cướp (Robber)
   */
  renderRobber() {
    const robberGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    robberGroup.setAttribute('id', 'robberPiece');
    robberGroup.setAttribute('class', `robber-piece ${this.isRobberGlowing ? 'robber-glowing' : ''} ${this.isRobberInteractive ? 'robber-interactive' : ''}`);

    // Tìm hex đang chứa Robber
    const robberHex = Object.values(this.board.hexes).find(h => h.hasRobber);
    const center = robberHex ? toSvgCoords(robberHex.center.x, robberHex.center.y) : { x: 425, y: 375 };

    robberGroup.innerHTML = `
      <!-- Vòng hào quang phát sáng nhẹ khi roll 7 hoặc cướp kích hoạt -->
      <circle class="robber-aura-halo" cx="${center.x}" cy="${center.y}" r="22" fill="none" stroke="#f39c12" stroke-width="2.5" opacity="0"/>
      <!-- Bóng chân quân cướp -->
      <circle class="robber-shadow-base" cx="${center.x}" cy="${center.y + 14}" r="11" fill="rgba(0,0,0,0.35)"/>
      <!-- Thân quân cướp -->
      <path class="robber-body-shape" d="
        M ${center.x - 7} ${center.y + 14}
        L ${center.x - 5} ${center.y - 2}
        C ${center.x - 9} ${center.y - 7}, ${center.x - 5} ${center.y - 14}, ${center.x} ${center.y - 14}
        C ${center.x + 5} ${center.y - 14}, ${center.x + 9} ${center.y - 7}, ${center.x + 5} ${center.y - 2}
        L ${center.x + 7} ${center.y + 14}
        Z
      " fill="#2c3e50" stroke="#17202a" stroke-width="2"/>
      <!-- Đầu quân cướp -->
      <circle class="robber-head-shape" cx="${center.x}" cy="${center.y - 9}" r="5" fill="#34495e"/>
    `;
    robberGroup.style.pointerEvents = this.isRobberInteractive ? 'auto' : 'none';

    // Cài đặt tương tác Pointer (Drag & Drop hoặc Click vào Tên cướp)
    let isDragging = false;
    let dragStart = { x: 0, y: 0 };
    let hasMoved = false;

    robberGroup.addEventListener('pointerdown', (e) => {
      if (!this.isRobberInteractive) return;
      e.stopPropagation();
      e.preventDefault();
      isDragging = true;
      hasMoved = false;
      dragStart = { x: e.clientX, y: e.clientY };
      this.setRobberTargetHighlight(true);

      const onPointerMove = (moveEvt) => {
        if (!isDragging) return;
        const dist = Math.hypot(moveEvt.clientX - dragStart.x, moveEvt.clientY - dragStart.y);
        if (dist > 6) hasMoved = true;

        const svgPt = this.screenToSvg(moveEvt.clientX, moveEvt.clientY);
        const dx = svgPt.x - center.x;
        const dy = svgPt.y - center.y;
        robberGroup.setAttribute('transform', `translate(${dx}, ${dy})`);
      };

      const onPointerUp = (upEvt) => {
        if (!isDragging) return;
        isDragging = false;
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        robberGroup.removeAttribute('transform');
        this.setRobberTargetHighlight(this.isRobberInteractive);

        if (hasMoved) {
          const svgPt = this.screenToSvg(upEvt.clientX, upEvt.clientY);
          const targetHexId = this.findClosestHex(svgPt.x, svgPt.y);
          if (targetHexId && this.options.onHexClick) {
            this.options.onHexClick(targetHexId);
          }
        } else {
          this.shakeRobber();
          if (this.options.onRobberClicked) {
            this.options.onRobberClicked();
          }
        }
      };

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
    });

    this.svg.appendChild(robberGroup);
    this.robberElement = robberGroup;
  }

  /**
   * Cập nhật vị trí Tên cướp sang Hex mới
   */
  updateRobberPosition(targetHexId) {
    const targetHex = this.board.hexes[targetHexId];
    if (!targetHex) return;

    // Cập nhật dữ liệu
    Object.values(this.board.hexes).forEach(h => { h.hasRobber = false; });
    targetHex.hasRobber = true;
    this.board.robberHexId = targetHexId;

    // Cập nhật vị trí SVG
    const center = toSvgCoords(targetHex.center.x, targetHex.center.y);
    if (this.robberElement) {
      this.robberElement.remove();
    }
    this.renderRobber();
  }

  /**
   * Vẽ Cướp Biển (Pirate) trên biển trong Seafarers
   */
  renderPirate() {
    if (!this.isSeafarers || !this.board.pirateHexId) return;
    const pirateHex = this.board.hexes[this.board.pirateHexId];
    if (!pirateHex) return;

    const pirateGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    pirateGroup.setAttribute('id', 'piratePiece');
    pirateGroup.setAttribute('class', `pirate-piece ${this.isRobberGlowing ? 'pirate-glowing' : ''} ${this.isRobberInteractive ? 'pirate-interactive' : ''}`);

    const center = toSvgCoords(pirateHex.center.x, pirateHex.center.y);

    pirateGroup.innerHTML = `
      <!-- Hào quang cướp biển -->
      <circle class="pirate-aura-halo" cx="${center.x}" cy="${center.y}" r="28" fill="none" stroke="#e74c3c" stroke-width="2.5" opacity="0"/>
      <!-- Bóng tàu cướp biển trên mặt biển -->
      <ellipse cx="${center.x}" cy="${center.y + 14}" rx="18" ry="7" fill="rgba(0,0,0,0.45)"/>
      <!-- Thân thuyền đen (Pirate Ship Black Hull) -->
      <path class="pirate-hull" d="
        M ${center.x - 18} ${center.y + 6}
        Q ${center.x} ${center.y + 19} ${center.x + 18} ${center.y + 6}
        L ${center.x + 14} ${center.y + 1}
        L ${center.x - 14} ${center.y + 1}
        Z
      " fill="#1c1c1c" stroke="#000000" stroke-width="1.8"/>
      <!-- Cột buồm chính -->
      <line x1="${center.x - 2}" y1="${center.y + 4}" x2="${center.x - 2}" y2="${center.y - 18}" stroke="#5a3d28" stroke-width="2.5"/>
      <!-- Cánh buồm cướp biển -->
      <path d="
        M ${center.x - 2} ${center.y - 17}
        Q ${center.x + 10} ${center.y - 9} ${center.x - 2} ${center.y - 2}
        L ${center.x - 2} ${center.y - 17}
        Z
      " fill="#2d3436" stroke="#111111" stroke-width="1"/>
      <!-- Cờ đầu lâu xương chéo (Jolly Roger) trên đỉnh cột buồm -->
      <rect x="${center.x - 14}" y="${center.y - 21}" width="12" height="7" fill="#000000" rx="1"/>
      <text x="${center.x - 8}" y="${center.y - 16}" font-size="6" text-anchor="middle" dominant-baseline="central" fill="#ffffff">☠️</text>
    `;
    pirateGroup.style.cursor = 'pointer';
    pirateGroup.style.pointerEvents = this.isRobberInteractive ? 'auto' : 'none';

    pirateGroup.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.hasDragged) return;
      if (this.options.onHexClick) this.options.onHexClick(this.board.pirateHexId);
    });

    this.svg.appendChild(pirateGroup);
    this.pirateElement = pirateGroup;
  }

  /**
   * Cập nhật vị trí Cướp Biển sang Hex biển mới
   */
  updatePiratePosition(targetHexId) {
    const targetHex = this.board.hexes[targetHexId];
    if (!targetHex) return;

    Object.values(this.board.hexes).forEach(h => { h.hasPirate = false; });
    targetHex.hasPirate = true;
    this.board.pirateHexId = targetHexId;

    if (this.pirateElement) {
      this.pirateElement.remove();
    }
    this.renderPirate();
  }

  /**
   * Phân giải mã màu hợp lệ từ chuỗi, đối tượng color { hex } hoặc ID người chơi
   */
  resolveColor(colorInput, playerId = null) {
    if (typeof colorInput === 'string' && (colorInput.startsWith('#') || colorInput.startsWith('rgb'))) {
      return colorInput;
    }
    if (colorInput && typeof colorInput === 'object' && colorInput.hex) {
      return colorInput.hex;
    }
    if (playerId && this.board?.players?.[playerId]) {
      const p = this.board.players[playerId];
      if (p.color?.hex) return p.color.hex;
      if (typeof p.color === 'string') return p.color;
    }
    return '#e74c3c';
  }

  /**
   * Vẽ con đường (Road) dạng thanh gỗ 3D Catan chuẩn có viền bóng và gân sáng
   */
  renderRoadContent(container, roadData, p1, p2) {
    container.innerHTML = '';
    if (!roadData) return;

    const color = this.resolveColor(roadData.color || roadData, roadData.playerId);

    // 1. Viền ngoài / Đổ bóng 3D gỗ (Outer Border / Bevel)
    const roadBorder = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    roadBorder.setAttribute('class', 'road-border');
    roadBorder.setAttribute('x1', p1.x);
    roadBorder.setAttribute('y1', p1.y);
    roadBorder.setAttribute('x2', p2.x);
    roadBorder.setAttribute('y2', p2.y);
    roadBorder.setAttribute('stroke', '#16222f');
    roadBorder.setAttribute('stroke-width', '11');
    roadBorder.setAttribute('stroke-linecap', 'round');
    roadBorder.setAttribute('pointer-events', 'none');
    container.appendChild(roadBorder);

    // 2. Thân đường chính mang màu sắc của người chơi (Main Road Body)
    const roadBody = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    roadBody.setAttribute('class', 'road-body');
    roadBody.setAttribute('x1', p1.x);
    roadBody.setAttribute('y1', p1.y);
    roadBody.setAttribute('x2', p2.x);
    roadBody.setAttribute('y2', p2.y);
    roadBody.setAttribute('stroke', color);
    roadBody.setAttribute('stroke-width', '7.5');
    roadBody.setAttribute('stroke-linecap', 'round');
    roadBody.setAttribute('pointer-events', 'none');
    container.appendChild(roadBody);

    // 3. Đường gân sáng phản quang tạo chiều sâu (Highlight Ridge)
    const roadHighlight = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    roadHighlight.setAttribute('class', 'road-highlight');
    roadHighlight.setAttribute('x1', p1.x);
    roadHighlight.setAttribute('y1', p1.y);
    roadHighlight.setAttribute('x2', p2.x);
    roadHighlight.setAttribute('y2', p2.y);
    roadHighlight.setAttribute('stroke', 'rgba(255, 255, 255, 0.45)');
    roadHighlight.setAttribute('stroke-width', '2');
    roadHighlight.setAttribute('stroke-linecap', 'round');
    roadHighlight.setAttribute('pointer-events', 'none');
    container.appendChild(roadHighlight);
  }

  /**
   * Vẽ con thuyền (Ship) mang màu người chơi, có thân thuyền, cột buồm và cánh buồm trắng
   */
  renderShipContent(container, shipData, p1, p2) {
    container.innerHTML = '';
    if (!shipData) return;

    const color = this.resolveColor(shipData.color || shipData, shipData.playerId);

    const midX = (p1.x + p2.x) / 2;
    const midY = (p1.y + p2.y) / 2;
    const angleRad = Math.atan2(p2.y - p1.y, p2.x - p1.x);
    const angleDeg = (angleRad * 180) / Math.PI;

    const shipGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    shipGroup.setAttribute('transform', `translate(${midX}, ${midY}) rotate(${angleDeg})`);
    shipGroup.setAttribute('class', 'ship-model');
    shipGroup.setAttribute('pointer-events', 'none');

    // 1. Bóng đổ của thân thuyền trên mặt nước
    const shadow = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
    shadow.setAttribute('cx', '0');
    shadow.setAttribute('cy', '4');
    shadow.setAttribute('rx', '18');
    shadow.setAttribute('ry', '6');
    shadow.setAttribute('fill', 'rgba(0, 0, 0, 0.35)');
    shipGroup.appendChild(shadow);

    // 2. Thân thuyền (Hull) có màu của người chơi
    const hull = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    hull.setAttribute('d', 'M -16 -2 Q 0 -5 16 -2 L 13 5 Q 0 9 -13 5 Z');
    hull.setAttribute('fill', color);
    hull.setAttribute('stroke', '#1a252f');
    hull.setAttribute('stroke-width', '1.8');
    shipGroup.appendChild(hull);

    // 3. Cột buồm (Mast)
    const mast = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    mast.setAttribute('x1', '0');
    mast.setAttribute('y1', '1');
    mast.setAttribute('x2', '0');
    mast.setAttribute('y2', '-14');
    mast.setAttribute('stroke', '#2c3e50');
    mast.setAttribute('stroke-width', '2');
    mast.setAttribute('stroke-linecap', 'round');
    shipGroup.appendChild(mast);

    // 4. Cánh buồm (White Triangle Sail)
    const sail = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    sail.setAttribute('d', 'M 0 -13 Q 8 -7 0 -2 Z');
    sail.setAttribute('fill', '#fdfefe');
    sail.setAttribute('stroke', '#7f8c8d');
    sail.setAttribute('stroke-width', '1');
    shipGroup.appendChild(sail);

    container.appendChild(shipGroup);
  }

  /**
   * Vẽ các Cạnh (Edges) tương tác (Đường & Tàu)
   */
  renderEdges() {
    const edgesGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    edgesGroup.setAttribute('class', 'board-edges');

    Object.values(this.board.edges).forEach(edge => {
      const v1 = this.board.vertices[edge.vertexIds[0]];
      const v2 = this.board.vertices[edge.vertexIds[1]];
      const p1 = toSvgCoords(v1.x, v1.y);
      const p2 = toSvgCoords(v2.x, v2.y);

      const edgeItem = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      edgeItem.setAttribute('class', 'edge-slot');
      edgeItem.setAttribute('data-edge-id', edge.id);

      // 1. Nhóm hiển thị con đường / con tàu (Road / Ship Visual Container)
      const roadNode = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      roadNode.setAttribute('class', 'road-node');
      if (edge.ship) {
        this.renderShipContent(roadNode, edge.ship, p1, p2);
      } else if (edge.road) {
        this.renderRoadContent(roadNode, edge.road, p1, p2);
      }
      edgeItem.appendChild(roadNode);

      // 2. Nhóm hiển thị hover preview nét đứt khi rê chuột
      const previewNode = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      previewNode.setAttribute('class', 'road-preview-node');
      edgeItem.appendChild(previewNode);

      // 3. Vùng bắt sự kiện chuột rộng (Hit area 24px)
      const hitArea = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      hitArea.setAttribute('class', 'edge-hit-area');
      hitArea.setAttribute('x1', p1.x);
      hitArea.setAttribute('y1', p1.y);
      hitArea.setAttribute('x2', p2.x);
      hitArea.setAttribute('y2', p2.y);
      hitArea.setAttribute('stroke', 'transparent');
      hitArea.setAttribute('stroke-width', '24');
      hitArea.setAttribute('stroke-linecap', 'round');
      hitArea.style.cursor = 'pointer';

      // Hover effect: Kiểm tra động đường/tàu trên cạnh từ board state hiện tại
      hitArea.addEventListener('mouseenter', () => {
        const currentEdge = this.board?.edges?.[edge.id];
        if (!currentEdge?.road && !currentEdge?.ship) {
          const hoverLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
          hoverLine.setAttribute('x1', p1.x);
          hoverLine.setAttribute('y1', p1.y);
          hoverLine.setAttribute('x2', p2.x);
          hoverLine.setAttribute('y2', p2.y);
          hoverLine.setAttribute('stroke', 'rgba(255, 255, 255, 0.65)');
          hoverLine.setAttribute('stroke-width', '6');
          hoverLine.setAttribute('stroke-linecap', 'round');
          hoverLine.setAttribute('stroke-dasharray', '4 4');
          hoverLine.setAttribute('pointer-events', 'none');
          previewNode.innerHTML = '';
          previewNode.appendChild(hoverLine);
        }
      });
      hitArea.addEventListener('mouseleave', () => {
        previewNode.innerHTML = '';
      });

      // Kéo thả trực tiếp con tàu hợp lệ (Direct Drag & Drop Eligible Ship)
      hitArea.addEventListener('pointerdown', (e) => {
        const currentEdge = this.board?.edges?.[edge.id];
        if (!currentEdge?.ship) return;
        if (!this.isShipEligibleToMove(edge.id, currentEdge.ship)) return;

        e.stopPropagation();
        e.preventDefault();
        const elemObj = this.edgeElements.get(edge.id);
        if (elemObj) {
          this.startShipDrag(edge.id, currentEdge.ship, elemObj, e);
        }
      });

      hitArea.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.hasDragged) return;
        if (this.options.onEdgeClick) this.options.onEdgeClick(edge.id);
      });

      edgeItem.appendChild(hitArea);
      edgesGroup.appendChild(edgeItem);
      this.edgeElements.set(edge.id, { item: edgeItem, roadNode, previewNode, hitArea, p1, p2 });
    });

    this.svg.appendChild(edgesGroup);
  }

  /**
   * Cập nhật đường trên cạnh (Road)
   */
  updateRoad(edgeId, playerColor, playerId = null) {
    const edge = this.board?.edges?.[edgeId];
    const elemObj = this.edgeElements.get(edgeId);
    if (!edge || !elemObj) return;

    if (playerColor || playerId) {
      const color = this.resolveColor(playerColor, playerId || edge.road?.playerId);
      const roadObj = {
        color,
        playerId: playerId || edge.road?.playerId || null
      };
      edge.road = roadObj;
      edge.ship = null;
      this.renderRoadContent(elemObj.roadNode, roadObj, elemObj.p1, elemObj.p2);
    } else {
      edge.road = null;
      if (!edge.ship) {
        elemObj.roadNode.innerHTML = '';
      }
    }
  }

  /**
   * Cập nhật tàu trên cạnh (Ship)
   */
  updateShip(edgeId, playerColor, playerId = null) {
    const edge = this.board?.edges?.[edgeId];
    const elemObj = this.edgeElements.get(edgeId);
    if (!edge || !elemObj) return;

    if (playerColor || playerId) {
      const color = this.resolveColor(playerColor, playerId || edge.ship?.playerId);
      const shipObj = {
        color,
        playerId: playerId || edge.ship?.playerId || null
      };
      edge.ship = shipObj;
      edge.road = null;
      this.renderShipContent(elemObj.roadNode, shipObj, elemObj.p1, elemObj.p2);
    } else {
      edge.ship = null;
      if (!edge.road) {
        elemObj.roadNode.innerHTML = '';
      }
    }
    this.refreshDraggableShips();
  }

  /**
   * Đồng bộ toàn diện dữ liệu bàn cờ (Board Data) từ Game State
   */
  syncBoard(boardData) {
    if (!boardData) return;

    const prevSnapshot = this.lastBoardSnapshot;

    // 1. Cập nhật vị trí Tên cướp
    if (boardData.robberHexId) {
      if (prevSnapshot && prevSnapshot.robberHexId && prevSnapshot.robberHexId !== boardData.robberHexId) {
        if (this.options.onRobberMoved) {
          this.options.onRobberMoved(boardData.robberHexId);
        }
      }
      this.updateRobberPosition(boardData.robberHexId);
    }

    // 2. Cập nhật các công trình trên đỉnh (Settlement / City)
    if (boardData.vertices) {
      Object.values(boardData.vertices).forEach(v => {
        if (v.building) {
          if (prevSnapshot?.vertices) {
            const oldBuilding = prevSnapshot.vertices[v.id]?.building;
            if (!oldBuilding && v.building) {
              if (this.options.onBuildingPlaced) {
                this.options.onBuildingPlaced(v.building.type || 'settlement', v.id, v.building);
              }
            } else if (oldBuilding && oldBuilding.type === 'settlement' && v.building.type === 'city') {
              if (this.options.onBuildingPlaced) {
                this.options.onBuildingPlaced('city', v.id, v.building);
              }
            }
          }
          this.updateBuilding(v.id, v.building);
        }
      });
    }

    // 3. Cập nhật tất cả các con đường hoặc con tàu trên cạnh
    if (boardData.edges) {
      Object.values(boardData.edges).forEach(e => {
        if (e.ship) {
          if (prevSnapshot?.edges) {
            const oldShip = prevSnapshot.edges[e.id]?.ship;
            if (!oldShip && e.ship) {
              if (this.options.onShipPlaced) {
                this.options.onShipPlaced(e.id, e.ship);
              }
            }
          }
          const color = e.ship.color || boardData.players?.[e.ship.playerId]?.color || '#e74c3c';
          this.updateShip(e.id, color, e.ship.playerId);
        } else if (e.road) {
          if (prevSnapshot?.edges) {
            const oldRoad = prevSnapshot.edges[e.id]?.road;
            if (!oldRoad && e.road) {
              if (this.options.onRoadPlaced) {
                this.options.onRoadPlaced(e.id, e.road);
              }
            }
          }
          const color = e.road.color || boardData.players?.[e.road.playerId]?.color || '#e74c3c';
          this.updateRoad(e.id, color, e.road.playerId);
        } else {
          this.updateRoad(e.id, null);
          this.updateShip(e.id, null);
        }
      });
    }

    // 4. Cập nhật vị trí Cướp Biển (Seafarers)
    if (boardData.pirateHexId) {
      this.updatePiratePosition(boardData.pirateHexId);
    }

    // Lưu snapshot mới
    this.lastBoardSnapshot = {
      robberHexId: boardData.robberHexId,
      pirateHexId: boardData.pirateHexId,
      vertices: Object.fromEntries(Object.entries(boardData.vertices || {}).map(([id, v]) => [id, { building: v.building ? { ...v.building } : null }])),
      edges: Object.fromEntries(Object.entries(boardData.edges || {}).map(([id, e]) => [id, { road: e.road ? { ...e.road } : null, ship: e.ship ? { ...e.ship } : null }]))
    };
    this.board = boardData;
    this.refreshDraggableShips();
  }

  /**
   * Vẽ 54 Đỉnh (Vertices) tương tác
   */
  renderVertices() {
    const verticesGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    verticesGroup.setAttribute('class', 'board-vertices');

    Object.values(this.board.vertices).forEach(vertex => {
      const p = toSvgCoords(vertex.x, vertex.y);

      const vertexItem = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      vertexItem.setAttribute('class', 'vertex-slot');
      vertexItem.setAttribute('data-vertex-id', vertex.id);

      // Điểm hiển thị công trình (Building Node)
      const buildingNode = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      this.renderBuildingContent(buildingNode, vertex.building, p, vertex.id);
      vertexItem.appendChild(buildingNode);

      // Vùng tương tác chuột (Hit area bán kính 16px)
      const hitArea = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      hitArea.setAttribute('cx', p.x);
      hitArea.setAttribute('cy', p.y);
      hitArea.setAttribute('r', '16');
      hitArea.setAttribute('fill', 'transparent');
      hitArea.style.cursor = 'pointer';

      // Hover effect khi chưa có công trình
      hitArea.addEventListener('mouseenter', () => {
        if (!vertex.building) {
          const hoverDot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          hoverDot.setAttribute('class', 'hover-preview-dot');
          hoverDot.setAttribute('cx', p.x);
          hoverDot.setAttribute('cy', p.y);
          hoverDot.setAttribute('r', '6');
          hoverDot.setAttribute('fill', 'rgba(255, 255, 255, 0.7)');
          hoverDot.setAttribute('stroke', '#2c3e50');
          hoverDot.setAttribute('stroke-width', '2');
          hoverDot.setAttribute('pointer-events', 'none');
          vertexItem.appendChild(hoverDot);
        }
      });
      hitArea.addEventListener('mouseleave', () => {
        const dot = vertexItem.querySelector('.hover-preview-dot');
        if (dot) dot.remove();
      });

      hitArea.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.hasDragged) return;
        if (this.options.onVertexClick) this.options.onVertexClick(vertex.id);
      });

      vertexItem.appendChild(hitArea);
      verticesGroup.appendChild(vertexItem);
      this.vertexElements.set(vertex.id, { item: vertexItem, buildingNode, point: p });
    });

    this.svg.appendChild(verticesGroup);
  }

  /**
   * Vẽ hình dạng Settlement hoặc City
   */
  renderBuildingContent(container, building, point, vertexId = null) {
    container.innerHTML = '';
    if (!building) return;

    const color = building.color || '#e74c3c';

    // Nếu là công trình trên đảo mới trong Seafarers -> Vẽ token khám phá (+2 VP)
    if (this.isSeafarers && vertexId) {
      const v = this.board.vertices[vertexId];
      const isForeign = v?.adjacentHexIds?.some(hId => {
        const h = this.board.hexes[hId];
        return h && h.islandId && h.islandId !== 'main';
      });
      if (isForeign) {
        const chit = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        chit.setAttribute('cx', point.x);
        chit.setAttribute('cy', point.y + 7);
        chit.setAttribute('r', '10.5');
        chit.setAttribute('fill', '#f1c40f');
        chit.setAttribute('stroke', '#d35400');
        chit.setAttribute('stroke-width', '1.5');
        chit.setAttribute('filter', 'url(#shadowToken)');
        container.appendChild(chit);

        const chitText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        chitText.setAttribute('x', point.x);
        chitText.setAttribute('y', point.y + 7);
        chitText.setAttribute('text-anchor', 'middle');
        chitText.setAttribute('dominant-baseline', 'central');
        chitText.setAttribute('font-size', '8');
        chitText.setAttribute('font-weight', '900');
        chitText.setAttribute('fill', '#962d00');
        chitText.textContent = '+2';
        container.appendChild(chitText);
      }
    }

    if (building.type === 'settlement') {
      // Hình ngôi nhà (Settlement)
      const house = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      house.setAttribute('d', `
        M ${point.x - 7} ${point.y + 6}
        L ${point.x + 7} ${point.y + 6}
        L ${point.x + 7} ${point.y - 2}
        L ${point.x}     ${point.y - 8}
        L ${point.x - 7} ${point.y - 2}
        Z
      `);
      house.setAttribute('fill', color);
      house.setAttribute('stroke', '#ffffff');
      house.setAttribute('stroke-width', '1.5');
      house.setAttribute('filter', 'url(#shadowToken)');
      container.appendChild(house);
    } else if (building.type === 'city') {
      // Hình tòa thành / pháo đài (City)
      const castle = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      castle.setAttribute('d', `
        M ${point.x - 10} ${point.y + 7}
        L ${point.x + 10} ${point.y + 7}
        L ${point.x + 10} ${point.y - 3}
        L ${point.x + 3}  ${point.y - 3}
        L ${point.x + 3}  ${point.y - 6}
        L ${point.x - 3}  ${point.y - 11}
        L ${point.x - 10} ${point.y - 6}
        Z
      `);
      castle.setAttribute('fill', color);
      castle.setAttribute('stroke', '#ffffff');
      castle.setAttribute('stroke-width', '1.5');
      castle.setAttribute('filter', 'url(#shadowToken)');
      container.appendChild(castle);
    }
  }

  /**
   * Cập nhật công trình tại một đỉnh (Building)
   */
  updateBuilding(vertexId, buildingData) {
    const vertex = this.board.vertices[vertexId];
    const elemObj = this.vertexElements.get(vertexId);
    if (!vertex || !elemObj) return;

    vertex.building = buildingData; // { type: 'settlement' | 'city', color: string }
    this.renderBuildingContent(elemObj.buildingNode, buildingData, elemObj.point, vertexId);
  }

  /**
   * Cài đặt tương tác Thu phóng (Wheel Zoom) và Kéo bàn (Pan) siêu mượt 60-120fps bằng @panzoom/panzoom (GPU CSS Transform)
   */
  setupPanAndZoom() {
    this.panzoom = Panzoom(this.svg, {
      canvas: true,
      minScale: 0.35,
      maxScale: 2.8,
      step: 0.15,
      cursor: 'grab',
      handleStartEvent: () => {}
    });

    // Theo dõi trạng thái kéo bàn để tránh kích hoạt nhầm onHexClick/onEdgeClick/onVertexClick khi vừa drag xong
    this.hasDragged = false;
    let startPoint = { x: 0, y: 0 };

    this.svg.addEventListener('panzoomstart', (e) => {
      const orig = e.detail?.originalEvent;
      if (orig) {
        startPoint = { x: orig.clientX || 0, y: orig.clientY || 0 };
      }
      this.hasDragged = false;
      this.svg.style.willChange = 'transform';
      this.container.style.cursor = 'grabbing';
    });

    this.svg.addEventListener('panzoompan', (e) => {
      const orig = e.detail?.originalEvent;
      if (orig) {
        const dist = Math.hypot((orig.clientX || 0) - startPoint.x, (orig.clientY || 0) - startPoint.y);
        if (dist > 5) {
          this.hasDragged = true;
        }
      } else {
        this.hasDragged = true;
      }
    });

    this.svg.addEventListener('panzoomend', () => {
      this.container.style.cursor = 'grab';
      // Reset will-change so that vector text and sharp lines remain crisp when stationary
      requestAnimationFrame(() => {
        this.svg.style.willChange = 'auto';
      });
      setTimeout(() => {
        this.hasDragged = false;
      }, 80);
    });

    // Lăn chuột phóng to / thu nhỏ mượt mà theo vị trí con trỏ chuột (Focal point)
    this._wheelHandler = (e) => {
      e.preventDefault();
      this.panzoom.zoomWithWheel(e);
    };
    this.container.addEventListener('wheel', this._wheelHandler, { passive: false });
  }

  zoomIn() {
    if (this.panzoom) {
      this.panzoom.zoomIn({ animate: true });
    }
  }

  zoomOut() {
    if (this.panzoom) {
      this.panzoom.zoomOut({ animate: true });
    }
  }

  resetZoom() {
    if (this.panzoom) {
      this.panzoom.reset({ animate: true });
    }
  }

  destroy() {
    if (this._wheelHandler && this.container) {
      this.container.removeEventListener('wheel', this._wheelHandler);
      this._wheelHandler = null;
    }
    if (this.panzoom) {
      this.panzoom.destroy();
      this.panzoom = null;
    }
  }

  /**
   * Lấy tọa độ màn hình thực tế (Viewport Client Pixels) của tâm ô lục giác (chuẩn xác 100% với CSS GPU Transform)
   */
  getHexScreenCenter(hexId) {
    const hex = this.board?.hexes?.[hexId];
    if (!hex) return null;

    const hexElem = this.hexElements.get(hexId);
    if (hexElem) {
      const rect = hexElem.getBoundingClientRect();
      if (rect && rect.width > 0 && rect.height > 0) {
        return {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2
        };
      }
    }

    // Fallback qua SVG point & matrix transform
    if (this.svg && this.svg.createSVGPoint) {
      const svgCoords = toSvgCoords(hex.center.x, hex.center.y);
      const pt = this.svg.createSVGPoint();
      pt.x = svgCoords.x;
      pt.y = svgCoords.y;

      const ctm = this.svg.getScreenCTM();
      if (ctm) {
        const screenPt = pt.matrixTransform(ctm);
        return { x: screenPt.x, y: screenPt.y };
      }
    }

    return null;
  }

  /**
   * Bật nhẹ thẻ số trên bàn cờ khi xúc xắc trúng số đó
   */
  bounceNumberTokens(diceNumber) {
    if (!diceNumber) return;
    const tokens = this.svg.querySelectorAll(`.number-token[data-dice-number="${diceNumber}"]`);
    tokens.forEach(tok => {
      const hexId = tok.getAttribute('data-hex-id');
      const hex = this.board.hexes[hexId];
      // Chỉ bounce các ô không bị tên cướp chặn
      if (hex && !hex.hasRobber) {
        tok.classList.remove('token-bounce-active');
        void tok.offsetWidth;
        tok.classList.add('token-bounce-active');
        setTimeout(() => tok.classList.remove('token-bounce-active'), 650);
      }
    });
  }

  /**
   * Bật/tắt hiệu ứng phát sáng nhẹ cho Tên cướp (khi roll 7 hoặc di chuyển cướp)
   */
  setRobberGlowing(enable = true) {
    this.isRobberGlowing = Boolean(enable);
    if (!this.robberElement) return;

    if (this.isRobberGlowing) {
      this.robberElement.classList.add('robber-glowing');
    } else {
      this.robberElement.classList.remove('robber-glowing');
      this.robberElement.classList.remove('robber-awaken');
    }
  }

  /**
   * Hiệu ứng thức tỉnh / rung nhẹ Tên cướp khi xúc xắc ra số 7
   */
  shakeRobber() {
    this.setRobberGlowing(true);
    if (!this.robberElement) return;
    this.robberElement.classList.remove('robber-awaken');
    void this.robberElement.offsetWidth;
    this.robberElement.classList.add('robber-awaken');
  }

  /**
   * Chuyển đổi tọa độ màn hình (Client Pointer) sang tọa độ viewBox SVG
   */
  screenToSvg(clientX, clientY) {
    if (!this.svg || !this.svg.createSVGPoint) return { x: clientX, y: clientY };
    const pt = this.svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const ctm = this.svg.getScreenCTM();
    if (ctm) {
      const svgPt = pt.matrixTransform(ctm.inverse());
      return { x: svgPt.x, y: svgPt.y };
    }
    return { x: clientX, y: clientY };
  }

  /**
   * Tìm ô Lục giác gần nhất với tọa độ SVG (khoảng cách tối đa 75px)
   */
  findClosestHex(svgX, svgY) {
    let closestId = null;
    let minDistance = Infinity;
    Object.values(this.board.hexes).forEach(hex => {
      const center = toSvgCoords(hex.center.x, hex.center.y);
      const dist = Math.hypot(center.x - svgX, center.y - svgY);
      if (dist < minDistance) {
        minDistance = dist;
        closestId = hex.id;
      }
    });
    if (minDistance <= 75) return closestId;
    return null;
  }

  /**
   * Bật/tắt chế độ cho phép kéo thả hoặc tương tác trực tiếp trên Tên cướp
   */
  setRobberInteractive(enable = true) {
    this.isRobberInteractive = Boolean(enable);
    if (!this.robberElement) return;

    if (this.isRobberInteractive) {
      this.robberElement.style.pointerEvents = 'auto';
      this.robberElement.classList.add('robber-interactive');
      this.setRobberGlowing(true);
    } else {
      this.robberElement.style.pointerEvents = 'none';
      this.robberElement.classList.remove('robber-interactive');
    }
  }

  /**
   * Bật/tắt hiệu ứng nổi bật (Golden Aura) cho tất cả ô lục giác có thể đặt Tên cướp
   */
  setRobberTargetHighlight(enable = true) {
    this.isHighlightingRobberTargets = Boolean(enable);
    const hexElems = this.svg.querySelectorAll('.hex-item');
    hexElems.forEach(el => {
      const hexId = el.getAttribute('data-hex-id');
      const hex = this.board.hexes[hexId];
      if (enable && hex && !hex.hasRobber) {
        el.classList.add('hex-robber-target');
      } else {
        el.classList.remove('hex-robber-target');
      }
    });
  }

  /**
   * Hiển thị chấm / đường xanh lá hoặc đỏ trong suốt ở điểm ĐƯỢC và KHÔNG ĐƯỢC đặt
   */
  highlightDropTargets(type, options = {}) {
    this.clearDropTargetHighlights();
    const playerId = options.playerId;
    const isSetupPhase = options.isSetupPhase || false;

    if (type === 'settlement') {
      this.vertexElements.forEach((elem, vId) => {
        const v = this.board.vertices[vId];
        if (!v) return;

        let isValid = true;

        // 1. Phải chưa có công trình nào (không vẽ đè preview lên công trình đã có)
        if (v.building !== null) {
          return;
        }

        // 2. Quy tắc khoảng cách (Distance Rule)
        for (const neighborId of v.adjacentVertexIds) {
          if (this.board.vertices[neighborId]?.building !== null) {
            isValid = false;
            break;
          }
        }

        // 3. Quy tắc kết nối đường hoặc tàu (chỉ áp dụng ở lượt thường, không áp dụng ở Setup)
        if (isValid && !isSetupPhase) {
          const hasMyRoadOrShip = v.adjacentEdgeIds.some(eId => {
            const edge = this.board.edges[eId];
            return edge && (
              (edge.road && edge.road.playerId === playerId) ||
              (edge.ship && edge.ship.playerId === playerId)
            );
          });
          if (!hasMyRoadOrShip) {
            isValid = false;
          }
        }

        const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        dot.setAttribute('cx', elem.point.x);
        dot.setAttribute('cy', elem.point.y);
        dot.setAttribute('pointer-events', 'none');

        if (isValid) {
          dot.setAttribute('class', 'drop-preview-dot valid');
          dot.setAttribute('r', '9');
          dot.setAttribute('fill', 'rgba(46, 204, 113, 0.78)');
          dot.setAttribute('stroke', '#27ae60');
          dot.setAttribute('stroke-width', '2');
        } else {
          dot.setAttribute('class', 'drop-preview-dot invalid');
          dot.setAttribute('r', '6');
          dot.setAttribute('fill', 'rgba(231, 76, 60, 0.5)');
          dot.setAttribute('stroke', '#c0392b');
          dot.setAttribute('stroke-width', '1.5');
        }

        elem.item.appendChild(dot);
      });
    } else if (type === 'city') {
      this.vertexElements.forEach((elem, vId) => {
        const v = this.board.vertices[vId];
        if (!v) return;

        const isValid = Boolean(
          v.building &&
          v.building.type === 'settlement' &&
          (!playerId || v.building.playerId === playerId)
        );

        const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        dot.setAttribute('cx', elem.point.x);
        dot.setAttribute('cy', elem.point.y);
        dot.setAttribute('pointer-events', 'none');

        if (isValid) {
          dot.setAttribute('class', 'drop-preview-dot valid');
          dot.setAttribute('r', '11');
          dot.setAttribute('fill', 'rgba(46, 204, 113, 0.8)');
          dot.setAttribute('stroke', '#27ae60');
          dot.setAttribute('stroke-width', '2.5');
        } else {
          dot.setAttribute('class', 'drop-preview-dot invalid');
          dot.setAttribute('r', '6');
          dot.setAttribute('fill', 'rgba(231, 76, 60, 0.45)');
          dot.setAttribute('stroke', '#c0392b');
          dot.setAttribute('stroke-width', '1.5');
        }

        elem.item.appendChild(dot);
      });
    } else if (type === 'road') {
      this.edgeElements.forEach((elem, eId) => {
        const edge = this.board.edges[eId];
        if (!edge) return;

        const v1 = this.board.vertices[edge.vertexIds[0]];
        const v2 = this.board.vertices[edge.vertexIds[1]];
        if (!v1 || !v2) return;

        const p1 = toSvgCoords(v1.x, v1.y);
        const p2 = toSvgCoords(v2.x, v2.y);

        let isValid = true;

        // Đã có đường hoặc tàu xây rồi
        if (edge.road !== null || edge.ship !== null) {
          return;
        }

        // Trong Seafarers: Đường bộ không được xây giữa 2 ô biển thuần túy
        if (this.isSeafarers) {
          const isSeaEdge = edge.adjacentHexIds && edge.adjacentHexIds.length > 0 &&
            edge.adjacentHexIds.every(hId => this.board.hexes[hId]?.terrain === 'sea');
          if (isSeaEdge) {
            isValid = false;
          }
        }

        if (isValid) {
          if (isSetupPhase) {
            if (options.setupSettlementVertexId) {
              isValid = edge.vertexIds.includes(options.setupSettlementVertexId);
            } else {
              isValid = edge.vertexIds.some(vId => this.board.vertices[vId]?.building?.playerId === playerId);
            }
          } else {
            let isConnected = false;
            for (const vId of edge.vertexIds) {
              const v = this.board.vertices[vId];
              if (!v) continue;
              if (v.building && v.building.playerId === playerId) {
                isConnected = true;
                break;
              }
              if (v.building && v.building.playerId !== playerId) {
                continue; // Bị công trình đối thủ chặn
              }
              const hasAdjRoad = v.adjacentEdgeIds.some(adjEId => {
                if (adjEId === eId) return false;
                return this.board.edges[adjEId]?.road?.playerId === playerId;
              });
              if (hasAdjRoad) {
                isConnected = true;
                break;
              }
            }
            isValid = isConnected;
          }
        }

        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', p1.x);
        line.setAttribute('y1', p1.y);
        line.setAttribute('x2', p2.x);
        line.setAttribute('y2', p2.y);
        line.setAttribute('pointer-events', 'none');

        if (isValid) {
          line.setAttribute('class', 'drop-preview-line valid');
          line.setAttribute('stroke', 'rgba(46, 204, 113, 0.82)');
          line.setAttribute('stroke-width', '8.5');
          line.setAttribute('stroke-linecap', 'round');
        } else {
          line.setAttribute('class', 'drop-preview-line invalid');
          line.setAttribute('stroke', 'rgba(231, 76, 60, 0.45)');
          line.setAttribute('stroke-width', '4.5');
          line.setAttribute('stroke-linecap', 'round');
          line.setAttribute('stroke-dasharray', '4 4');
        }

        elem.item.appendChild(line);
      });
    } else if (type === 'ship') {
      this.edgeElements.forEach((elem, eId) => {
        const edge = this.board.edges[eId];
        if (!edge) return;

        const v1 = this.board.vertices[edge.vertexIds[0]];
        const v2 = this.board.vertices[edge.vertexIds[1]];
        if (!v1 || !v2) return;

        const p1 = toSvgCoords(v1.x, v1.y);
        const p2 = toSvgCoords(v2.x, v2.y);

        let isValid = true;

        // Đã có đường hoặc tàu xây rồi
        if (edge.road !== null || edge.ship !== null) {
          return;
        }

        // Chỉ được đóng trên cạnh biển hoặc ven biển
        const touchesSea = edge.adjacentHexIds && edge.adjacentHexIds.some(hId => this.board.hexes[hId]?.terrain === 'sea');
        if (!touchesSea) {
          isValid = false;
        }

        // Không bị Cướp Biển phong tỏa
        if (isValid && this.board.pirateHexId && edge.adjacentHexIds.includes(this.board.pirateHexId)) {
          isValid = false;
        }

        if (isValid) {
          if (isSetupPhase) {
            if (options.setupSettlementVertexId) {
              isValid = edge.vertexIds.includes(options.setupSettlementVertexId);
            } else {
              isValid = edge.vertexIds.some(vId => this.board.vertices[vId]?.building?.playerId === playerId);
            }
          } else {
            let isConnected = false;
            for (const vId of edge.vertexIds) {
              const v = this.board.vertices[vId];
              if (!v) continue;
              if (v.building && v.building.playerId === playerId) {
                isConnected = true;
                break;
              }
              if (v.building && v.building.playerId !== playerId) {
                continue;
              }
              const hasAdjShip = v.adjacentEdgeIds.some(adjEId => {
                if (adjEId === eId) return false;
                return this.board.edges[adjEId]?.ship?.playerId === playerId;
              });
              if (hasAdjShip) {
                isConnected = true;
                break;
              }
            }
            isValid = isConnected;
          }
        }

        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', p1.x);
        line.setAttribute('y1', p1.y);
        line.setAttribute('x2', p2.x);
        line.setAttribute('y2', p2.y);
        line.setAttribute('pointer-events', 'none');

        if (isValid) {
          line.setAttribute('class', 'drop-preview-line valid');
          line.setAttribute('stroke', 'rgba(46, 204, 113, 0.82)');
          line.setAttribute('stroke-width', '8.5');
          line.setAttribute('stroke-linecap', 'round');
        } else {
          line.setAttribute('class', 'drop-preview-line invalid');
          line.setAttribute('stroke', 'rgba(231, 76, 60, 0.45)');
          line.setAttribute('stroke-width', '4.5');
          line.setAttribute('stroke-linecap', 'round');
          line.setAttribute('stroke-dasharray', '4 4');
        }

        elem.item.appendChild(line);
      });
    }
  }

  clearDropTargetHighlights() {
    this.svg.querySelectorAll('.drop-preview-dot, .drop-preview-line, .drop-target-active').forEach(el => {
      if (el.classList.contains('drop-preview-dot') || el.classList.contains('drop-preview-line')) {
        el.remove();
      } else {
        el.classList.remove('drop-target-active');
      }
    });
  }

  // ========================================================
  // KÉO THẢ TÀU HỢP LỆ TRỰC TIẾP (SEAFARERS DIRECT SHIP DRAG)
  // ========================================================

  /**
   * Cập nhật ngữ cảnh người chơi cục bộ để xác định tàu hợp lệ được phép kéo thả
   */
  updatePlayerContext(ctx = {}) {
    this.playerContext = { ...this.playerContext, ...ctx };
    this.refreshDraggableShips();
  }

  /**
   * Kiểm tra cạnh có tiếp giáp với ít nhất 1 ô biển
   */
  isSeaEdge(edgeId) {
    const edge = this.board?.edges?.[edgeId];
    if (!edge || !edge.adjacentHexIds || edge.adjacentHexIds.length === 0) return false;
    return edge.adjacentHexIds.some(hId => {
      const h = this.board.hexes[hId];
      return h?.terrain === 'sea' || h?.terrain === 'fog' || h?.isFog;
    });
  }

  /**
   * Kiểm tra cạnh có đang bị Cướp Biển phong tỏa
   */
  isEdgeBlockedByPirate(edgeId) {
    if (!this.board?.pirateHexId) return false;
    const edge = this.board?.edges?.[edgeId];
    if (!edge || !edge.adjacentHexIds) return false;
    return edge.adjacentHexIds.includes(this.board.pirateHexId);
  }

  /**
   * Kiểm tra con tàu có nằm ở đầu cuối của tuyến hàng hải mở (Open Ship)
   */
  isOpenShip(edgeId, playerId) {
    const edge = this.board?.edges?.[edgeId];
    if (!edge || !edge.ship || edge.ship.playerId !== playerId) return false;

    for (const vId of edge.vertexIds) {
      const vertex = this.board.vertices[vId];
      if (!vertex) continue;

      const hasPlayerBuilding = vertex.building && vertex.building.playerId === playerId;
      if (hasPlayerBuilding) continue;

      const hasOtherPlayerShip = vertex.adjacentEdgeIds.some(adjId => {
        if (adjId === edgeId) return false;
        const adjEdge = this.board.edges[adjId];
        return adjEdge && adjEdge.ship && adjEdge.ship.playerId === playerId;
      });

      if (!hasOtherPlayerShip) {
        return true;
      }
    }

    return false;
  }

  /**
   * Kiểm tra tính hợp lệ toàn diện để một con tàu có thể được cầm kéo thả
   */
  isShipEligibleToMove(edgeId, ship) {
    if (!this.isSeafarers || !ship) return false;
    const { playerId, isMyTurn, phase, shipMovedThisTurn } = this.playerContext || {};
    if (!isMyTurn || phase !== 'TURN_MAIN' || shipMovedThisTurn) return false;
    if (ship.playerId !== playerId) return false;
    if (ship.builtThisTurn) return false;
    if (this.isEdgeBlockedByPirate(edgeId)) return false;
    if (!this.isOpenShip(edgeId, playerId)) return false;

    const validDests = this.getValidShipMoveDestinations(edgeId, playerId);
    return validDests.length > 0;
  }

  /**
   * Lấy danh sách tất cả các cạnh đích hợp lệ khi di chuyển con tàu từ fromEdgeId
   */
  getValidShipMoveDestinations(fromEdgeId, playerId) {
    const fromEdge = this.board?.edges?.[fromEdgeId];
    if (!fromEdge || !fromEdge.ship) return [];

    const tempShip = fromEdge.ship;
    fromEdge.ship = null;

    const validEdgeIds = [];

    Object.values(this.board.edges).forEach(edge => {
      const toEdgeId = edge.id;
      if (toEdgeId === fromEdgeId) return;
      if (edge.road !== null || edge.ship !== null) return;
      if (!this.isSeaEdge(toEdgeId)) return;
      if (this.isEdgeBlockedByPirate(toEdgeId)) return;

      let isConnected = false;
      for (const vId of edge.vertexIds) {
        const vertex = this.board.vertices[vId];
        if (!vertex) continue;

        if (vertex.building && vertex.building.playerId === playerId) {
          isConnected = true;
          break;
        }

        if (vertex.building && vertex.building.playerId !== playerId) {
          continue;
        }

        const hasAdjShip = vertex.adjacentEdgeIds.some(adjEdgeId => {
          if (adjEdgeId === toEdgeId) return false;
          const adjEdge = this.board.edges[adjEdgeId];
          return adjEdge && adjEdge.ship && adjEdge.ship.playerId === playerId;
        });

        if (hasAdjShip) {
          isConnected = true;
          break;
        }
      }

      if (isConnected) {
        validEdgeIds.push(toEdgeId);
      }
    });

    fromEdge.ship = tempShip;
    return validEdgeIds;
  }

  /**
   * Khoảng cách từ một điểm tới đoạn thẳng
   */
  pointToSegmentDistance(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lengthSq = dx * dx + dy * dy;
    if (lengthSq === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / lengthSq;
    t = Math.max(0, Math.min(1, t));
    const projX = x1 + t * dx;
    const projY = y1 + t * dy;
    return Math.hypot(px - projX, py - projY);
  }

  /**
   * Tìm cạnh hợp lệ gần con trỏ nhất trong bán kính tối đa
   */
  findClosestTargetEdge(svgX, svgY, validTargetEdgeIds, maxDistance = 35) {
    if (!validTargetEdgeIds || validTargetEdgeIds.length === 0) return null;
    let closestId = null;
    let minDistance = maxDistance;

    for (const edgeId of validTargetEdgeIds) {
      const elemObj = this.edgeElements.get(edgeId);
      if (!elemObj) continue;
      const { p1, p2 } = elemObj;
      const dist = this.pointToSegmentDistance(svgX, svgY, p1.x, p1.y, p2.x, p2.y);
      if (dist < minDistance) {
        minDistance = dist;
        closestId = edgeId;
      }
    }

    return closestId;
  }

  /**
   * Tạo mô hình tàu đang bay theo chuột khi kéo
   */
  createFloatingShip(color) {
    const shipGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    shipGroup.setAttribute('class', 'floating-drag-ship');
    shipGroup.setAttribute('pointer-events', 'none');

    const shadow = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
    shadow.setAttribute('cx', '0');
    shadow.setAttribute('cy', '6');
    shadow.setAttribute('rx', '20');
    shadow.setAttribute('ry', '7');
    shadow.setAttribute('fill', 'rgba(0, 0, 0, 0.45)');
    shipGroup.appendChild(shadow);

    const hull = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    hull.setAttribute('d', 'M -16 -2 Q 0 -5 16 -2 L 13 5 Q 0 9 -13 5 Z');
    hull.setAttribute('fill', color);
    hull.setAttribute('stroke', '#1a252f');
    hull.setAttribute('stroke-width', '2');
    shipGroup.appendChild(hull);

    const mast = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    mast.setAttribute('x1', '0');
    mast.setAttribute('y1', '1');
    mast.setAttribute('x2', '0');
    mast.setAttribute('y2', '-15');
    mast.setAttribute('stroke', '#2c3e50');
    mast.setAttribute('stroke-width', '2.2');
    mast.setAttribute('stroke-linecap', 'round');
    shipGroup.appendChild(mast);

    const sail = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    sail.setAttribute('d', 'M 0 -14 Q 9 -7 0 -2 Z');
    sail.setAttribute('fill', '#fdfefe');
    sail.setAttribute('stroke', '#7f8c8d');
    sail.setAttribute('stroke-width', '1');
    shipGroup.appendChild(sail);

    return shipGroup;
  }

  /**
   * Bắt đầu kéo một con tàu hợp lệ
   */
  startShipDrag(fromEdgeId, shipData, elemObj, startEvt) {
    const playerId = this.playerContext?.playerId;
    const validTargetEdgeIds = this.getValidShipMoveDestinations(fromEdgeId, playerId);
    if (validTargetEdgeIds.length === 0) return;

    let hasMoved = false;
    const startX = startEvt.clientX;
    const startY = startEvt.clientY;

    let dragLayer = this.svg.querySelector('#dragShipLayer');
    if (!dragLayer) {
      dragLayer = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      dragLayer.setAttribute('id', 'dragShipLayer');
      this.svg.appendChild(dragLayer);
    }
    dragLayer.innerHTML = '';

    elemObj.roadNode.style.opacity = '0.35';

    const color = this.resolveColor(shipData.color, shipData.playerId);
    const floatingShip = this.createFloatingShip(color);
    dragLayer.appendChild(floatingShip);

    const initialPt = this.screenToSvg(startX, startY);
    floatingShip.setAttribute('transform', `translate(${initialPt.x}, ${initialPt.y})`);

    this.highlightShipTargets(validTargetEdgeIds);
    document.body.style.cursor = 'grabbing';
    let currentHoverTargetId = null;

    const onPointerMove = (moveEvt) => {
      const dist = Math.hypot(moveEvt.clientX - startX, moveEvt.clientY - startY);
      if (dist > 6) {
        hasMoved = true;
      }

      const svgPt = this.screenToSvg(moveEvt.clientX, moveEvt.clientY);
      const closestTargetId = this.findClosestTargetEdge(svgPt.x, svgPt.y, validTargetEdgeIds, 35);

      if (closestTargetId !== currentHoverTargetId) {
        currentHoverTargetId = closestTargetId;
        this.updateActiveShipTarget(closestTargetId);
      }

      if (closestTargetId) {
        const targetElem = this.edgeElements.get(closestTargetId);
        if (targetElem) {
          const midX = (targetElem.p1.x + targetElem.p2.x) / 2;
          const midY = (targetElem.p1.y + targetElem.p2.y) / 2;
          const angleDeg = (Math.atan2(targetElem.p2.y - targetElem.p1.y, targetElem.p2.x - targetElem.p1.x) * 180) / Math.PI;
          floatingShip.setAttribute('transform', `translate(${midX}, ${midY}) rotate(${angleDeg}) scale(1.15)`);
          return;
        }
      }

      floatingShip.setAttribute('transform', `translate(${svgPt.x}, ${svgPt.y}) scale(1.05)`);
    };

    const onPointerUp = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      document.body.style.cursor = '';

      dragLayer.innerHTML = '';
      elemObj.roadNode.style.opacity = '';
      this.clearDropTargetHighlights();

      this.hasDragged = true;
      setTimeout(() => {
        this.hasDragged = false;
      }, 80);

      if (hasMoved && currentHoverTargetId) {
        if (this.options.onShipMove) {
          this.options.onShipMove(fromEdgeId, currentHoverTargetId);
        }
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  }

  /**
   * Hiển thị đường highlight nét đứt xanh lá trên các cạnh đích hợp lệ
   */
  highlightShipTargets(validEdgeIds) {
    this.clearDropTargetHighlights();

    validEdgeIds.forEach(eId => {
      const elemObj = this.edgeElements.get(eId);
      if (!elemObj) return;

      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', elemObj.p1.x);
      line.setAttribute('y1', elemObj.p1.y);
      line.setAttribute('x2', elemObj.p2.x);
      line.setAttribute('y2', elemObj.p2.y);
      line.setAttribute('class', 'drop-preview-line valid ship-target-line');
      line.setAttribute('stroke', 'rgba(46, 204, 113, 0.85)');
      line.setAttribute('stroke-width', '8.5');
      line.setAttribute('stroke-linecap', 'round');
      line.setAttribute('pointer-events', 'none');
      elemObj.previewNode.appendChild(line);
    });
  }

  /**
   * Làm sáng rực cạnh đang được trỏ tới khi kéo tàu
   */
  updateActiveShipTarget(activeEdgeId) {
    this.edgeElements.forEach((elemObj, eId) => {
      const line = elemObj.previewNode.querySelector('.ship-target-line');
      if (!line) return;
      if (eId === activeEdgeId) {
        line.setAttribute('stroke', '#2ecc71');
        line.setAttribute('stroke-width', '13');
        line.classList.add('active-target-glow');
      } else {
        line.setAttribute('stroke', 'rgba(46, 204, 113, 0.85)');
        line.setAttribute('stroke-width', '8.5');
        line.classList.remove('active-target-glow');
      }
    });
  }

  /**
   * Quét và cập nhật trạng thái có thể kéo thả cho các con tàu trên bàn cờ
   */
  refreshDraggableShips() {
    if (!this.isSeafarers) return;
    const { playerId, isMyTurn, phase, shipMovedThisTurn } = this.playerContext || {};
    const canMoveAnyShip = Boolean(isMyTurn && phase === 'TURN_MAIN' && !shipMovedThisTurn);

    this.edgeElements.forEach((elemObj, edgeId) => {
      const edge = this.board.edges[edgeId];
      const hasShip = Boolean(edge && edge.ship);
      const isEligible = hasShip && canMoveAnyShip && this.isShipEligibleToMove(edgeId, edge.ship);

      const shipModel = elemObj.roadNode.querySelector('.ship-model');
      let halo = elemObj.roadNode.querySelector('.ship-eligible-halo');

      if (isEligible) {
        elemObj.item.classList.add('ship-draggable');
        if (shipModel) {
          shipModel.classList.add('ship-draggable');
        }
        elemObj.hitArea.style.cursor = 'grab';
        elemObj.hitArea.setAttribute('title', '⚓ Cầm con tàu này kéo thả sang cạnh biển hợp lệ');

        if (!halo) {
          halo = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          halo.setAttribute('class', 'ship-eligible-halo');
          halo.setAttribute('cx', (elemObj.p1.x + elemObj.p2.x) / 2);
          halo.setAttribute('cy', (elemObj.p1.y + elemObj.p2.y) / 2);
          halo.setAttribute('r', '17');
          halo.setAttribute('fill', 'none');
          halo.setAttribute('stroke', '#2ecc71');
          halo.setAttribute('stroke-width', '2.5');
          halo.setAttribute('pointer-events', 'none');
          elemObj.roadNode.insertBefore(halo, elemObj.roadNode.firstChild);
        }
      } else {
        elemObj.item.classList.remove('ship-draggable');
        if (shipModel) {
          shipModel.classList.remove('ship-draggable');
        }
        elemObj.hitArea.style.cursor = 'pointer';
        elemObj.hitArea.removeAttribute('title');
        if (halo) halo.remove();
      }
    });
  }
}
