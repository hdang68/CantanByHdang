/**
 * PURE GAME ENGINE - BOARD TOPOLOGY & GENERATION
 * Mô hình dữ liệu bản đồ Catan Classic độc lập 100% với DOM, CSS, SVG và Socket.IO.
 */

export const TERRAINS = {
  FOREST: { id: 'forest', name: 'Rừng', resource: 'wood', defaultCount: 4, color: '#2d6a4f' },
  HILLS: { id: 'hills', name: 'Đồi', resource: 'clay', defaultCount: 3, color: '#b7410e' },
  PASTURE: { id: 'pasture', name: 'Đồng cỏ', resource: 'sheep', defaultCount: 4, color: '#74c69d' },
  FIELDS: { id: 'fields', name: 'Đồng bằng', resource: 'wheat', defaultCount: 4, color: '#f3c623' },
  MOUNTAINS: { id: 'mountains', name: 'Núi', resource: 'ore', defaultCount: 3, color: '#6c757d' },
  DESERT: { id: 'desert', name: 'Sa mạc', resource: null, defaultCount: 1, color: '#e9d8a6' },
  GOLD_FIELD: { id: 'gold_field', name: 'Sông Vàng', resource: 'choice', defaultCount: 2, color: '#d4af37' },
  SEA: { id: 'sea', name: 'Biển', resource: null, defaultCount: 19, color: '#16425b' }
};

export const STANDARD_NUMBERS = [2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12];

export const NUMBER_PIPS = {
  2: 1, 3: 2, 4: 3, 5: 4, 6: 5,
  8: 5, 9: 4, 10: 3, 11: 2, 12: 1
};

export const PORT_TYPES = {
  GENERIC: { id: 'generic', name: 'Cảng 3:1', resource: null, ratio: 3 },
  WOOD: { id: 'wood', name: 'Cảng Gỗ 2:1', resource: 'wood', ratio: 2 },
  CLAY: { id: 'clay', name: 'Cảng Đất sét 2:1', resource: 'clay', ratio: 2 },
  SHEEP: { id: 'sheep', name: 'Cảng Cừu 2:1', resource: 'sheep', ratio: 2 },
  WHEAT: { id: 'wheat', name: 'Cảng Lúa mì 2:1', resource: 'wheat', ratio: 2 },
  ORE: { id: 'ore', name: 'Cảng Quặng 2:1', resource: 'ore', ratio: 2 }
};

// 19 Tọa độ Axial cố định cho cấu hình lục giác bán kính 2
export const HEX_AXIAL_COORDS = [
  // Hàng r = -2 (3 hex)
  { q: 0, r: -2 }, { q: 1, r: -2 }, { q: 2, r: -2 },
  // Hàng r = -1 (4 hex)
  { q: -1, r: -1 }, { q: 0, r: -1 }, { q: 1, r: -1 }, { q: 2, r: -1 },
  // Hàng r = 0 (5 hex - đi qua tâm)
  { q: -2, r: 0 }, { q: -1, r: 0 }, { q: 0, r: 0 }, { q: 1, r: 0 }, { q: 2, r: 0 },
  // Hàng r = 1 (4 hex)
  { q: -2, r: 1 }, { q: -1, r: 1 }, { q: 0, r: 1 }, { q: 1, r: 1 },
  // Hàng r = 2 (3 hex)
  { q: -2, r: 2 }, { q: -1, r: 2 }, { q: 0, r: 2 }
];

// Cấu hình bản đồ tiêu chuẩn người mới (Official Beginner Layout)
export const STANDARD_BEGINNER_SETUP = [
  { terrain: 'mountains', number: 10 },
  { terrain: 'pasture',   number: 2 },
  { terrain: 'forest',    number: 9 },
  { terrain: 'fields',    number: 12 },
  { terrain: 'hills',     number: 6 },
  { terrain: 'pasture',   number: 4 },
  { terrain: 'hills',     number: 10 },
  { terrain: 'fields',    number: 9 },
  { terrain: 'forest',    number: 11 },
  { terrain: 'desert',    number: null },
  { terrain: 'forest',    number: 3 },
  { terrain: 'mountains', number: 8 },
  { terrain: 'forest',    number: 8 },
  { terrain: 'mountains', number: 3 },
  { terrain: 'fields',    number: 4 },
  { terrain: 'pasture',   number: 5 },
  { terrain: 'hills',     number: 5 },
  { terrain: 'fields',    number: 6 },
  { terrain: 'pasture',   number: 11 }
];

// 30 Tọa độ Axial cho bản đồ mở rộng 5-6 người chơi (3-4-5-6-5-4-3)
export const HEX_AXIAL_COORDS_6P = [
  // Hàng r = -3 (3 hex)
  { q: 0, r: -3 }, { q: 1, r: -3 }, { q: 2, r: -3 },
  // Hàng r = -2 (4 hex)
  { q: -1, r: -2 }, { q: 0, r: -2 }, { q: 1, r: -2 }, { q: 2, r: -2 },
  // Hàng r = -1 (5 hex)
  { q: -2, r: -1 }, { q: -1, r: -1 }, { q: 0, r: -1 }, { q: 1, r: -1 }, { q: 2, r: -1 },
  // Hàng r = 0 (6 hex - đi qua tâm)
  { q: -3, r: 0 }, { q: -2, r: 0 }, { q: -1, r: 0 }, { q: 0, r: 0 }, { q: 1, r: 0 }, { q: 2, r: 0 },
  // Hàng r = 1 (5 hex)
  { q: -3, r: 1 }, { q: -2, r: 1 }, { q: -1, r: 1 }, { q: 0, r: 1 }, { q: 1, r: 1 },
  // Hàng r = 2 (4 hex)
  { q: -3, r: 2 }, { q: -2, r: 2 }, { q: -1, r: 2 }, { q: 0, r: 2 },
  // Hàng r = 3 (3 hex)
  { q: -3, r: 3 }, { q: -2, r: 3 }, { q: -1, r: 3 }
];

// Cấu hình bản đồ chuẩn mở rộng 5-6 người (Official 5-6 Extension Layout: 30 ô, 2 Sa mạc, 28 số, 6 và 8 không kề nhau)
export const STANDARD_BEGINNER_SETUP_6P = [
  { terrain: 'fields',    number: 9 },
  { terrain: 'pasture',   number: 11 },
  { terrain: 'forest',    number: 8 },
  { terrain: 'hills',     number: 10 },
  { terrain: 'mountains', number: 6 },
  { terrain: 'fields',    number: 2 },
  { terrain: 'pasture',   number: 12 },
  { terrain: 'forest',    number: 5 },
  { terrain: 'desert',    number: null },
  { terrain: 'forest',    number: 9 },
  { terrain: 'hills',     number: 8 },
  { terrain: 'mountains', number: 10 },
  { terrain: 'pasture',   number: 6 },
  { terrain: 'fields',    number: 11 },
  { terrain: 'mountains', number: 4 },
  { terrain: 'hills',     number: 10 },
  { terrain: 'forest',    number: 12 },
  { terrain: 'pasture',   number: 11 },
  { terrain: 'desert',    number: null },
  { terrain: 'fields',    number: 6 },
  { terrain: 'pasture',   number: 3 },
  { terrain: 'forest',    number: 4 },
  { terrain: 'mountains', number: 3 },
  { terrain: 'hills',     number: 2 },
  { terrain: 'fields',    number: 9 },
  { terrain: 'pasture',   number: 3 },
  { terrain: 'forest',    number: 8 },
  { terrain: 'mountains', number: 4 },
  { terrain: 'hills',     number: 5 },
  { terrain: 'fields',    number: 5 }
];

// 48 Tọa độ Axial cho bản đồ Seafarers Kịch bản 1 "Heading for New Shores" (3-4 người chơi)
export const HEX_AXIAL_COORDS_SEAFARERS = [
  // 19 Ô ĐẢO CHÍNH (MAIN ISLAND - Đảo xuất phát ban đầu)
  { q: 0, r: -2, islandId: 'main' }, { q: 1, r: -2, islandId: 'main' }, { q: 2, r: -2, islandId: 'main' },
  { q: -1, r: -1, islandId: 'main' }, { q: 0, r: -1, islandId: 'main' }, { q: 1, r: -1, islandId: 'main' }, { q: 2, r: -1, islandId: 'main' },
  { q: -2, r: 0, islandId: 'main' }, { q: -1, r: 0, islandId: 'main' }, { q: 0, r: 0, islandId: 'main' }, { q: 1, r: 0, islandId: 'main' }, { q: 2, r: 0, islandId: 'main' },
  { q: -2, r: 1, islandId: 'main' }, { q: -1, r: 1, islandId: 'main' }, { q: 0, r: 1, islandId: 'main' }, { q: 1, r: 1, islandId: 'main' },
  { q: -2, r: 2, islandId: 'main' }, { q: -1, r: 2, islandId: 'main' }, { q: 0, r: 2, islandId: 'main' },

  // CÁC HÒN ĐẢO NGOÀI KHƠI (DISCOVERY ISLANDS)
  // Đảo 1: Đông Bắc (2 ô: Sông Vàng & Rừng)
  { q: 4, r: -2, islandId: 'island_1' }, { q: 4, r: -1, islandId: 'island_1' },
  // Đảo 2: Phía Đông (2 ô: Đồng cỏ & Núi)
  { q: 4, r: 0, islandId: 'island_2' }, { q: 4, r: 1, islandId: 'island_2' },
  // Đảo 3: Đông Nam (3 ô: Sông Vàng, Đồi & Núi)
  { q: 2, r: 2, islandId: 'island_3' }, { q: 3, r: 2, islandId: 'island_3' }, { q: 2, r: 3, islandId: 'island_3' },
  // Đảo 4: Phía Nam (2 ô: Đồng bằng & Đồi)
  { q: -1, r: 4, islandId: 'island_4' }, { q: 0, r: 4, islandId: 'island_4' },

  // 20 Ô BIỂN (SEA TILES - Ngăn cách và bao bọc các đảo)
  { q: 3, r: -2, islandId: null }, { q: 3, r: -1, islandId: null }, { q: 4, r: -3, islandId: null }, { q: 5, r: -2, islandId: null }, { q: 5, r: -1, islandId: null },
  { q: 3, r: 0, islandId: null }, { q: 3, r: 1, islandId: null }, { q: 5, r: 0, islandId: null }, { q: 5, r: 1, islandId: null },
  { q: 1, r: 2, islandId: null }, { q: 2, r: 1, islandId: null }, { q: 0, r: 3, islandId: null }, { q: 1, r: 3, islandId: null }, { q: 3, r: 3, islandId: null }, { q: 4, r: 2, islandId: null },
  { q: -2, r: 3, islandId: null }, { q: -1, r: 3, islandId: null }, { q: -2, r: 4, islandId: null }, { q: 1, r: 4, islandId: null }, { q: 0, r: 5, islandId: null }
];

// Cấu hình bản đồ Seafarers chuẩn (Scenario 1: Heading for New Shores)
export const STANDARD_SEAFARERS_SETUP = [
  // 19 Ô ĐẢO CHÍNH
  { terrain: 'mountains', number: 10, islandId: 'main' },
  { terrain: 'pasture',   number: 2,  islandId: 'main' },
  { terrain: 'forest',    number: 9,  islandId: 'main' },
  { terrain: 'fields',    number: 12, islandId: 'main' },
  { terrain: 'hills',     number: 6,  islandId: 'main' },
  { terrain: 'pasture',   number: 4,  islandId: 'main' },
  { terrain: 'hills',     number: 10, islandId: 'main' },
  { terrain: 'fields',    number: 9,  islandId: 'main' },
  { terrain: 'forest',    number: 11, islandId: 'main' },
  { terrain: 'desert',    number: null, islandId: 'main' }, // Tên cướp (Robber)
  { terrain: 'forest',    number: 3,  islandId: 'main' },
  { terrain: 'mountains', number: 8,  islandId: 'main' },
  { terrain: 'forest',    number: 8,  islandId: 'main' },
  { terrain: 'mountains', number: 3,  islandId: 'main' },
  { terrain: 'fields',    number: 4,  islandId: 'main' },
  { terrain: 'pasture',   number: 5,  islandId: 'main' },
  { terrain: 'hills',     number: 5,  islandId: 'main' },
  { terrain: 'fields',    number: 6,  islandId: 'main' },
  { terrain: 'pasture',   number: 11, islandId: 'main' },

  // Đảo 1 (Đông Bắc): Sông Vàng (#4) & Rừng (#9)
  { terrain: 'gold_field', number: 4, islandId: 'island_1' },
  { terrain: 'forest',     number: 9, islandId: 'island_1' },

  // Đảo 2 (Phía Đông): Đồng cỏ (#10) & Núi (#8)
  { terrain: 'pasture',   number: 10, islandId: 'island_2' },
  { terrain: 'mountains', number: 8,  islandId: 'island_2' },

  // Đảo 3 (Đông Nam): Sông Vàng (#4), Đồi (#5) & Núi (#3)
  { terrain: 'gold_field', number: 4, islandId: 'island_3' },
  { terrain: 'hills',      number: 5, islandId: 'island_3' },
  { terrain: 'mountains',  number: 3, islandId: 'island_3' },

  // Đảo 4 (Phía Nam): Đồng bằng (#11) & Đồi (#2)
  { terrain: 'fields', number: 11, islandId: 'island_4' },
  { terrain: 'hills',  number: 2,  islandId: 'island_4' },

  // 20 Ô BIỂN (Sea hexes - Pirate ở ô biển [3, 0])
  { terrain: 'sea', number: null, islandId: null },
  { terrain: 'sea', number: null, islandId: null },
  { terrain: 'sea', number: null, islandId: null },
  { terrain: 'sea', number: null, islandId: null },
  { terrain: 'sea', number: null, islandId: null },
  { terrain: 'sea', number: null, islandId: null, hasPirate: true }, // Cướp biển (Pirate)
  { terrain: 'sea', number: null, islandId: null },
  { terrain: 'sea', number: null, islandId: null },
  { terrain: 'sea', number: null, islandId: null },
  { terrain: 'sea', number: null, islandId: null },
  { terrain: 'sea', number: null, islandId: null },
  { terrain: 'sea', number: null, islandId: null },
  { terrain: 'sea', number: null, islandId: null },
  { terrain: 'sea', number: null, islandId: null },
  { terrain: 'sea', number: null, islandId: null },
  { terrain: 'sea', number: null, islandId: null },
  { terrain: 'sea', number: null, islandId: null },
  { terrain: 'sea', number: null, islandId: null },
  { terrain: 'sea', number: null, islandId: null },
  { terrain: 'sea', number: null, islandId: null }
];

/**
 * Sinh cấu trúc topo đồ thị bất biến (Base Topological Graph)
 * Hỗ trợ bản đồ tiêu chuẩn 19 hex, mở rộng 30 hex và Seafarers 48 hex.
 */
export function buildBaseTopology(coords = HEX_AXIAL_COORDS, R = 100, options = {}) {
  const hexes = {};
  const vertices = {};
  const edges = {};

  const vertexKeyMap = new Map();
  const edgeKeyMap = new Map();

  let vCounter = 0;
  let eCounter = 0;

  const is6P = (coords.length === 30);
  const isSeafarers = Boolean(options.isSeafarers || coords.some(c => c.islandId || c.terrain === 'sea'));
  const centerOffset = options.centerOffset || (isSeafarers ? { x: 303.11 * (R / 100), y: 150 * (R / 100) } : { x: 0, y: 0 });

  // Bước 1: Khởi tạo Hexes và xác định các đỉnh, cạnh
  coords.forEach((coord, hexIndex) => {
    const hexId = `hex_${hexIndex}`;
    const rawX = R * Math.sqrt(3) * (coord.q + coord.r / 2 + (is6P ? 0.5 : 0));
    const rawY = R * 1.5 * coord.r;
    const cx = rawX - (centerOffset.x || 0);
    const cy = rawY - (centerOffset.y || 0);

    const hexVertexIds = [];
    const hexEdgeIds = [];

    // Tính 6 đỉnh của lục giác (pointy-topped)
    const currentHexVertices = [];
    for (let i = 0; i < 6; i++) {
      const angleRad = (Math.PI / 180) * (30 + i * 60);
      const vx = Math.round((cx + R * Math.cos(angleRad)) * 100) / 100;
      const vy = Math.round((cy + R * Math.sin(angleRad)) * 100) / 100;
      const vKey = `${vx},${vy}`;

      if (!vertexKeyMap.has(vKey)) {
        const vId = `v_${vCounter++}`;
        const newVertex = {
          id: vId,
          x: vx,
          y: vy,
          adjacentHexIds: [],
          adjacentVertexIds: [],
          adjacentEdgeIds: [],
          building: null,
          port: null
        };
        vertexKeyMap.set(vKey, newVertex);
        vertices[vId] = newVertex;
      }

      const vertexObj = vertexKeyMap.get(vKey);
      if (!vertexObj.adjacentHexIds.includes(hexId)) {
        vertexObj.adjacentHexIds.push(hexId);
      }
      hexVertexIds.push(vertexObj.id);
      currentHexVertices.push(vertexObj);
    }

    // Tính 6 cạnh của lục giác nối giữa các cặp đỉnh kề nhau
    for (let i = 0; i < 6; i++) {
      const vA = currentHexVertices[i];
      const vB = currentHexVertices[(i + 1) % 6];
      const eKey = [vA.id, vB.id].sort().join('--');

      if (!edgeKeyMap.has(eKey)) {
        const eId = `e_${eCounter++}`;
        const sortedVertices = [vA.id, vB.id].sort();
        const newEdge = {
          id: eId,
          vertexIds: sortedVertices,
          adjacentHexIds: [],
          road: null,
          ship: null
        };
        edgeKeyMap.set(eKey, newEdge);
        edges[eId] = newEdge;

        // Cập nhật quan hệ hai chiều đỉnh - cạnh
        vA.adjacentEdgeIds.push(eId);
        vB.adjacentEdgeIds.push(eId);

        // Cập nhật quan hệ hai chiều đỉnh - đỉnh kề
        if (!vA.adjacentVertexIds.includes(vB.id)) vA.adjacentVertexIds.push(vB.id);
        if (!vB.adjacentVertexIds.includes(vA.id)) vB.adjacentVertexIds.push(vA.id);
      }

      const edgeObj = edgeKeyMap.get(eKey);
      if (!edgeObj.adjacentHexIds.includes(hexId)) {
        edgeObj.adjacentHexIds.push(hexId);
      }
      hexEdgeIds.push(edgeObj.id);
    }

    hexes[hexId] = {
      id: hexId,
      coord,
      center: { x: Math.round(cx * 100) / 100, y: Math.round(cy * 100) / 100 },
      terrain: null,
      resource: null,
      diceNumber: null,
      hasRobber: false,
      hasPirate: false,
      islandId: coord.islandId || null,
      vertexIds: hexVertexIds,
      edgeIds: hexEdgeIds,
      neighborHexIds: []
    };
  });

  // Bước 2: Xác định các hex láng giềng kề nhau (chung cạnh)
  Object.values(hexes).forEach(hexA => {
    Object.values(hexes).forEach(hexB => {
      if (hexA.id !== hexB.id) {
        const sharedEdges = hexA.edgeIds.filter(eId => hexB.edgeIds.includes(eId));
        if (sharedEdges.length > 0 && !hexA.neighborHexIds.includes(hexB.id)) {
          hexA.neighborHexIds.push(hexB.id);
        }
      }
    });
  });

  // Bước 3: Xác định 9 cảng tiêu chuẩn trên các cạnh vành đai ngoài
  // Lọc các cạnh ven biển (với Seafarers là ven biển Đảo chính)
  const mainHexIds = Object.values(hexes).filter(h => h.coord?.islandId === 'main').map(h => h.id);
  const coastalEdges = isSeafarers
    ? Object.values(edges).filter(e => {
        const hasMain = e.adjacentHexIds.some(hId => mainHexIds.includes(hId));
        const hasOtherOrWater = e.adjacentHexIds.length === 1 || e.adjacentHexIds.some(hId => !mainHexIds.includes(hId));
        return hasMain && hasOtherOrWater;
      })
    : Object.values(edges).filter(e => e.adjacentHexIds.length === 1);

  // Sắp xếp các cạnh ven biển theo góc xoay quanh tâm theo chiều kim đồng hồ
  const originX = isSeafarers ? (0 - (centerOffset.x || 0)) : 0;
  const originY = isSeafarers ? (0 - (centerOffset.y || 0)) : 0;
  coastalEdges.sort((ea, eb) => {
    const vA1 = vertices[ea.vertexIds[0]];
    const vA2 = vertices[ea.vertexIds[1]];
    const angleA = Math.atan2((vA1.y + vA2.y) / 2 - originY, (vA1.x + vA2.x) / 2 - originX);

    const vB1 = vertices[eb.vertexIds[0]];
    const vB2 = vertices[eb.vertexIds[1]];
    const angleB = Math.atan2((vB1.y + vB2.y) / 2 - originY, (vB1.x + vB2.x) / 2 - originX);

    return angleA - angleB;
  });

  // Chọn vị trí cảng cách đều và hợp lệ (30 cạnh ven biển cho 4P: 9 cảng; 38 cạnh cho 6P: 11 cảng)
  const portIndices = is6P
    ? [0, 3, 7, 10, 14, 17, 21, 24, 28, 31, 35]
    : [0, 3, 7, 10, 14, 17, 21, 24, 27];

  const standardPortTypes = is6P
    ? [
        PORT_TYPES.GENERIC, // 3:1
        PORT_TYPES.WHEAT,   // 2:1 Lúa mì
        PORT_TYPES.ORE,     // 2:1 Quặng
        PORT_TYPES.GENERIC, // 3:1
        PORT_TYPES.SHEEP,   // 2:1 Cừu
        PORT_TYPES.GENERIC, // 3:1
        PORT_TYPES.CLAY,    // 2:1 Đất sét
        PORT_TYPES.WOOD,    // 2:1 Gỗ
        PORT_TYPES.GENERIC, // 3:1
        PORT_TYPES.SHEEP,   // 2:1 Cừu
        PORT_TYPES.GENERIC  // 3:1
      ]
    : [
        PORT_TYPES.GENERIC, // 3:1
        PORT_TYPES.WHEAT,   // 2:1 Lúa mì
        PORT_TYPES.ORE,     // 2:1 Quặng
        PORT_TYPES.GENERIC, // 3:1
        PORT_TYPES.SHEEP,   // 2:1 Cừu
        PORT_TYPES.GENERIC, // 3:1
        PORT_TYPES.CLAY,    // 2:1 Đất sét
        PORT_TYPES.WOOD,    // 2:1 Gỗ
        PORT_TYPES.GENERIC  // 3:1
      ];

  const ports = [];
  portIndices.forEach((edgeIdx, idx) => {
    const edge = coastalEdges[edgeIdx % coastalEdges.length];
    const portDef = standardPortTypes[idx];
    const portId = `port_${idx}`;

    const portObj = {
      id: portId,
      type: portDef.id,
      resource: portDef.resource,
      ratio: portDef.ratio,
      name: portDef.name,
      edgeId: edge.id,
      vertexIds: [...edge.vertexIds]
    };

    ports.push(portObj);

    // Gán thông tin cảng vào 2 đỉnh tương ứng
    edge.vertexIds.forEach(vId => {
      vertices[vId].port = {
        type: portDef.id,
        resource: portDef.resource,
        ratio: portDef.ratio,
        portId
      };
    });
  });

  return { hexes, vertices, edges, ports, is56: is6P, isSeafarers };
}

/**
 * Kiểm tra xem 2 ô lục giác có đang kề nhau (chung 1 cạnh) hay không
 */
export function areHexesAdjacent(board, hexId1, hexId2) {
  const hex1 = board.hexes[hexId1];
  if (!hex1) return false;
  return hex1.neighborHexIds.includes(hexId2);
}

/**
 * Kiểm tra phân bổ số: 6 và 8 KHÔNG ĐƯỢC PHÉP nằm trên 2 ô kề nhau
 */
export function validateRedNumbersNotAdjacent(board) {
  const redHexIds = Object.values(board.hexes)
    .filter(h => h.diceNumber === 6 || h.diceNumber === 8)
    .map(h => h.id);

  for (let i = 0; i < redHexIds.length; i++) {
    for (let j = i + 1; j < redHexIds.length; j++) {
      if (areHexesAdjacent(board, redHexIds[i], redHexIds[j])) {
        return false; // Vi phạm: 6 và 8 kề nhau
      }
    }
  }
  return true;
}

/**
 * Tạo bản đồ tiêu chuẩn cho người mới (Official Beginner Map)
 */
export function createStandardBoard() {
  const board = buildBaseTopology();

  STANDARD_BEGINNER_SETUP.forEach((setup, index) => {
    const hexId = `hex_${index}`;
    const terrainDef = Object.values(TERRAINS).find(t => t.id === setup.terrain);

    board.hexes[hexId].terrain = setup.terrain;
    board.hexes[hexId].resource = terrainDef ? terrainDef.resource : null;
    board.hexes[hexId].diceNumber = setup.number;
    board.hexes[hexId].hasRobber = (setup.terrain === 'desert');
  });

  const desertHex = Object.values(board.hexes).find(h => h.terrain === 'desert');
  board.robberHexId = desertHex ? desertHex.id : 'hex_9';

  return board;
}

/**
 * Trộn mảng ngẫu nhiên (Fisher-Yates Shuffle)
 */
function shuffle(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Tạo bản đồ ngẫu nhiên hợp lệ (Random Valid Board)
 * Tự động kiểm tra để số 6 và 8 không bao giờ kề nhau.
 */
export function createRandomBoard() {
  const board = buildBaseTopology();

  // Tạo mảng 19 địa hình: 4 Gỗ, 3 Đất sét, 4 Cừu, 4 Lúa mì, 3 Quặng, 1 Sa mạc
  const terrainPool = [
    'forest', 'forest', 'forest', 'forest',
    'hills', 'hills', 'hills',
    'pasture', 'pasture', 'pasture', 'pasture',
    'fields', 'fields', 'fields', 'fields',
    'mountains', 'mountains', 'mountains',
    'desert'
  ];

  let isValid = false;
  let attempts = 0;

  while (!isValid && attempts < 500) {
    attempts++;
    const shuffledTerrains = shuffle(terrainPool);
    const shuffledNumbers = shuffle(STANDARD_NUMBERS);

    let numberIdx = 0;
    Object.keys(board.hexes).forEach((hexId, idx) => {
      const terrainId = shuffledTerrains[idx];
      const terrainDef = Object.values(TERRAINS).find(t => t.id === terrainId);

      board.hexes[hexId].terrain = terrainId;
      board.hexes[hexId].resource = terrainDef.resource;

      if (terrainId === 'desert') {
        board.hexes[hexId].diceNumber = null;
        board.hexes[hexId].hasRobber = true;
        board.robberHexId = hexId;
      } else {
        board.hexes[hexId].diceNumber = shuffledNumbers[numberIdx++];
        board.hexes[hexId].hasRobber = false;
      }
    });

    // Thẩm định luật: 6 và 8 không được kề nhau
    if (validateRedNumbersNotAdjacent(board)) {
      isValid = true;
    }
  }

  return board;
}

/**
 * Tạo bản đồ tiêu chuẩn mở rộng cho 5-6 người chơi (30 ô, 11 cảng)
 */
export function create56StandardBoard() {
  const board = buildBaseTopology(HEX_AXIAL_COORDS_6P);
  board.is56 = true;

  STANDARD_BEGINNER_SETUP_6P.forEach((setup, index) => {
    const hexId = `hex_${index}`;
    const terrainDef = Object.values(TERRAINS).find(t => t.id === setup.terrain);

    board.hexes[hexId].terrain = setup.terrain;
    board.hexes[hexId].resource = terrainDef ? terrainDef.resource : null;
    board.hexes[hexId].diceNumber = setup.number;
    board.hexes[hexId].hasRobber = (setup.terrain === 'desert');
  });

  const desertHexes = Object.values(board.hexes).filter(h => h.terrain === 'desert');
  board.robberHexId = desertHexes[0] ? desertHexes[0].id : 'hex_8';

  return board;
}

/**
 * Tạo bản đồ ngẫu nhiên mở rộng cho 5-6 người chơi (30 ô, 11 cảng)
 * Tự động kiểm tra để số 6 và 8 không bao giờ kề nhau.
 */
export function create56RandomBoard() {
  const board = buildBaseTopology(HEX_AXIAL_COORDS_6P);
  board.is56 = true;

  const terrainPool = [
    'forest', 'forest', 'forest', 'forest', 'forest', 'forest',
    'pasture', 'pasture', 'pasture', 'pasture', 'pasture', 'pasture',
    'fields', 'fields', 'fields', 'fields', 'fields', 'fields',
    'hills', 'hills', 'hills', 'hills', 'hills',
    'mountains', 'mountains', 'mountains', 'mountains', 'mountains',
    'desert', 'desert'
  ];

  const numbers6P = [2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6, 8, 8, 8, 9, 9, 9, 10, 10, 10, 11, 11, 11, 12, 12];

  let isValid = false;
  let attempts = 0;

  while (!isValid && attempts < 1000) {
    attempts++;
    const shuffledTerrains = shuffle(terrainPool);
    const shuffledNumbers = shuffle(numbers6P);

    let numberIdx = 0;
    Object.keys(board.hexes).forEach((hexId, idx) => {
      const terrainId = shuffledTerrains[idx];
      const terrainDef = Object.values(TERRAINS).find(t => t.id === terrainId);

      board.hexes[hexId].terrain = terrainId;
      board.hexes[hexId].resource = terrainDef.resource;

      if (terrainId === 'desert') {
        board.hexes[hexId].diceNumber = null;
        board.hexes[hexId].hasRobber = true;
        if (!board.robberHexId) board.robberHexId = hexId;
      } else {
        board.hexes[hexId].diceNumber = shuffledNumbers[numberIdx++];
        board.hexes[hexId].hasRobber = false;
      }
    });

    if (validateRedNumbersNotAdjacent(board)) {
      isValid = true;
    }
  }

  return board;
}

/**
 * Kiểm tra xem bản đồ có phải bản đồ mở rộng 5-6 người hay không
 */
export function is56Board(board) {
  return Boolean(board && (board.is56 || Object.keys(board.hexes || {}).length === 30));
}

/**
 * Tạo bản đồ Seafarers Tiêu chuẩn (Scenario 1: Heading for New Shores)
 */
export function createSeafarersStandardBoard() {
  const topology = buildBaseTopology(HEX_AXIAL_COORDS_SEAFARERS, 100, { isSeafarers: true });
  const board = {
    hexes: topology.hexes,
    vertices: topology.vertices,
    edges: topology.edges,
    ports: topology.ports,
    robberHexId: null,
    pirateHexId: null,
    is56: false,
    isSeafarers: true
  };

  STANDARD_SEAFARERS_SETUP.forEach((setup, idx) => {
    const hexId = `hex_${idx}`;
    const hex = board.hexes[hexId];
    if (hex) {
      hex.terrain = setup.terrain;
      hex.diceNumber = setup.number;
      hex.islandId = setup.islandId || null;
      if (setup.terrain === 'desert') {
        hex.resource = null;
        hex.hasRobber = true;
        board.robberHexId = hexId;
      } else if (setup.terrain === 'sea') {
        hex.resource = null;
        if (setup.hasPirate) {
          hex.hasPirate = true;
          board.pirateHexId = hexId;
        }
      } else if (setup.terrain === 'gold_field') {
        hex.resource = 'choice';
      } else {
        const terrainDef = Object.values(TERRAINS).find(t => t.id === setup.terrain);
        hex.resource = terrainDef ? terrainDef.resource : null;
      }
    }
  });

  if (!board.pirateHexId) {
    const firstSea = Object.values(board.hexes).find(h => h.terrain === 'sea');
    if (firstSea) {
      firstSea.hasPirate = true;
      board.pirateHexId = firstSea.id;
    }
  }

  return board;
}

/**
 * Tạo bản đồ Seafarers Ngẫu nhiên (Scenario 1: Heading for New Shores)
 * Giữ nguyên vị trí các đảo và vùng biển, xáo trộn tài nguyên và số đảm bảo 6 và 8 không kề nhau.
 */
export function createSeafarersRandomBoard() {
  const topology = buildBaseTopology(HEX_AXIAL_COORDS_SEAFARERS, 100, { isSeafarers: true });
  const board = {
    hexes: topology.hexes,
    vertices: topology.vertices,
    edges: topology.edges,
    ports: topology.ports,
    robberHexId: null,
    pirateHexId: null,
    is56: false,
    isSeafarers: true
  };

  // 18 ô tài nguyên Đảo chính + 1 Sa mạc
  const mainTerrains = [
    'mountains', 'mountains', 'mountains',
    'pasture', 'pasture', 'pasture', 'pasture',
    'forest', 'forest', 'forest', 'forest',
    'fields', 'fields', 'fields', 'fields',
    'hills', 'hills', 'hills',
    'desert'
  ];
  const mainNumbers = [...STANDARD_NUMBERS]; // 18 số

  // 9 ô các đảo ngoài khơi: 2 Gold, 2 Mountains, 2 Hills, 1 Field, 1 Pasture, 1 Forest
  const outerTerrains = [
    'gold_field', 'gold_field',
    'mountains', 'mountains',
    'hills', 'hills',
    'fields', 'pasture', 'forest'
  ];
  const outerNumbers = [4, 4, 9, 10, 8, 5, 3, 11, 2];

  let isValid = false;
  let attempts = 0;

  while (!isValid && attempts < 1000) {
    attempts++;
    const shuffledMainTerrains = shuffle(mainTerrains);
    const shuffledMainNumbers = shuffle(mainNumbers);
    const shuffledOuterTerrains = shuffle(outerTerrains);
    const shuffledOuterNumbers = shuffle(outerNumbers);

    let mainTerrIdx = 0;
    let mainNumIdx = 0;
    let outerNumIdx = 0;
    let outerTerrIdx = 0;

    HEX_AXIAL_COORDS_SEAFARERS.forEach((coord, idx) => {
      const hexId = `hex_${idx}`;
      const hex = board.hexes[hexId];
      if (!hex) return;

      hex.islandId = coord.islandId || null;

      if (coord.islandId === 'main') {
        const terrainId = shuffledMainTerrains[mainTerrIdx++];
        hex.terrain = terrainId;
        if (terrainId === 'desert') {
          hex.diceNumber = null;
          hex.resource = null;
          hex.hasRobber = true;
          board.robberHexId = hexId;
        } else {
          const tDef = Object.values(TERRAINS).find(t => t.id === terrainId);
          hex.resource = tDef?.resource || null;
          hex.diceNumber = shuffledMainNumbers[mainNumIdx++];
          hex.hasRobber = false;
        }
      } else if (coord.islandId) {
        // Thuộc đảo nhỏ
        const terrainId = shuffledOuterTerrains[outerTerrIdx++];
        hex.terrain = terrainId;
        hex.diceNumber = shuffledOuterNumbers[outerNumIdx++];
        hex.hasRobber = false;
        if (terrainId === 'gold_field') {
          hex.resource = 'choice';
        } else {
          const tDef = Object.values(TERRAINS).find(t => t.id === terrainId);
          hex.resource = tDef?.resource || null;
        }
      } else {
        // Biển (Sea)
        hex.terrain = 'sea';
        hex.diceNumber = null;
        hex.resource = null;
        hex.hasRobber = false;
        // Đặt Pirate ở ô biển [3, 0]
        if (coord.q === 3 && coord.r === 0) {
          hex.hasPirate = true;
          board.pirateHexId = hexId;
        } else {
          hex.hasPirate = false;
        }
      }
    });

    if (validateRedNumbersNotAdjacent(board)) {
      isValid = true;
    }
  }

  if (!board.pirateHexId) {
    const seaHex = Object.values(board.hexes).find(h => h.terrain === 'sea');
    if (seaHex) {
      seaHex.hasPirate = true;
      board.pirateHexId = seaHex.id;
    }
  }

  return board;
}

/**
 * Kiểm tra xem bản đồ có phải là bản đồ Seafarers hay không
 */
export function isSeafarersBoard(board) {
  return Boolean(board && (board.isSeafarers || Object.values(board.hexes || {}).some(h => h.terrain === 'sea' || h.terrain === 'gold_field')));
}

/**
 * Kiểm tra cạnh có tiếp giáp với ít nhất 1 ô biển hay không (Sea Edge)
 */
export function isSeaEdge(board, edgeId) {
  const edge = board?.edges?.[edgeId];
  if (!edge) return false;
  return edge.adjacentHexIds.some(hId => board.hexes[hId]?.terrain === 'sea');
}

/**
 * Kiểm tra cạnh ven biển (tiếp giáp 1 ô đất liền và 1 ô biển)
 */
export function isCoastalEdge(board, edgeId) {
  const edge = board?.edges?.[edgeId];
  if (!edge) return false;
  const hasSea = edge.adjacentHexIds.some(hId => board.hexes[hId]?.terrain === 'sea');
  const hasLand = edge.adjacentHexIds.some(hId => {
    const t = board.hexes[hId]?.terrain;
    return t && t !== 'sea';
  });
  return hasSea && hasLand;
}

/**
 * Kiểm tra cạnh đất liền sâu (chỉ tiếp giáp các ô đất liền)
 */
export function isInlandEdge(board, edgeId) {
  const edge = board?.edges?.[edgeId];
  if (!edge) return false;
  return edge.adjacentHexIds.length > 0 && edge.adjacentHexIds.every(hId => {
    const t = board.hexes[hId]?.terrain;
    return t && t !== 'sea';
  });
}

/**
 * Kiểm tra cạnh có đang bị Cướp biển phong tỏa hay không
 */
export function isEdgeBlockedByPirate(board, edgeId) {
  if (!board || !board.pirateHexId) return false;
  const pirateHex = board.hexes[board.pirateHexId];
  if (!pirateHex) return false;
  return pirateHex.edgeIds.includes(edgeId);
}

/**
 * Lấy danh sách ô hex tạo tài nguyên khi xúc xắc gieo vào số `diceRoll`
 * (Không tính ô đang có Tên cướp đứng)
 */
export function getProductiveHexes(board, diceRoll) {
  if (diceRoll === 7) return [];
  return Object.values(board.hexes).filter(
    hex => hex.diceNumber === diceRoll && !hex.hasRobber && hex.resource !== null && hex.resource !== 'choice'
  );
}
