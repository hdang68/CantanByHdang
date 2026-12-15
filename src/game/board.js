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

  // 20 Ô BIỂN (SEA TILES - Ngăn cách và bao bọc các đảo, không có gai nhọn lồi)
  { q: 3, r: -2, islandId: null }, { q: 3, r: -1, islandId: null },
  { q: 5, r: -2, islandId: null }, { q: 5, r: -1, islandId: null },
  { q: 3, r: 0, islandId: null },  { q: 3, r: 1, islandId: null },
  { q: 5, r: 0, islandId: null },  { q: 5, r: 1, islandId: null },
  { q: 1, r: 2, islandId: null },  { q: 2, r: 1, islandId: null },
  { q: 4, r: 2, islandId: null },  { q: 3, r: 3, islandId: null },
  { q: 0, r: 3, islandId: null },  { q: 1, r: 3, islandId: null },
  { q: -2, r: 3, islandId: null }, { q: -1, r: 3, islandId: null },
  { q: -2, r: 4, islandId: null }, { q: 1, r: 4, islandId: null },
  { q: 2, r: 4, islandId: null },  { q: 3, r: 4, islandId: null }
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

export const SCENARIOS = {
  HEADING_FOR_NEW_SHORES: 'heading_for_new_shores',
  THE_FOUR_ISLANDS: 'the_four_islands',
  THE_FOG_ISLANDS: 'the_fog_islands',
  THROUGH_THE_DESERT: 'through_the_desert'
};

export const SCENARIO_TARGET_VP = {
  [SCENARIOS.HEADING_FOR_NEW_SHORES]: 14,
  [SCENARIOS.THE_FOUR_ISLANDS]: 13,
  [SCENARIOS.THE_FOG_ISLANDS]: 12,
  [SCENARIOS.THROUGH_THE_DESERT]: 14
};

export function getTargetVictoryPoints(gameMode, scenario) {
  if (gameMode === 'seafarers') {
    return SCENARIO_TARGET_VP[scenario] || 14;
  }
  return 10;
}

export const ISLAND_NAMES = {
  main: 'Đảo Chính',
  island_1: 'Đảo Đông Bắc',
  island_2: 'Đảo Phía Đông',
  island_3: 'Đảo Đông Nam',
  island_4: 'Đảo Phía Nam',
  island_nw: 'Đảo Tây Bắc',
  island_ne: 'Đảo Đông Bắc',
  island_sw: 'Đảo Tây Nam',
  island_se: 'Đảo Đông Nam',
  strip_ne: 'Dải đất Đông Bắc (Qua Sa mạc)',
  island_sc: 'Đảo Chính Nam',
  island_fog: 'Khu vực Sương mù'
};

export function getIslandDisplayName(islandId) {
  return ISLAND_NAMES[islandId] || islandId || 'Đảo Mới';
}

// 45 Tọa độ Axial cho bản đồ Seafarers Kịch bản 2 "The Four Islands" (Bốn hòn đảo)
export const HEX_AXIAL_COORDS_FOUR_ISLANDS = [
  // 1. ĐẢO TÂY BẮC (Island NW - 5 hexes)
  { q: -3, r: -2, islandId: 'island_nw' }, { q: -2, r: -2, islandId: 'island_nw' },
  { q: -3, r: -1, islandId: 'island_nw' }, { q: -2, r: -1, islandId: 'island_nw' }, { q: -1, r: -1, islandId: 'island_nw' },

  // 2. ĐẢO ĐÔNG BẮC (Island NE - 5 hexes)
  { q: 1, r: -2, islandId: 'island_ne' }, { q: 2, r: -2, islandId: 'island_ne' },
  { q: 1, r: -1, islandId: 'island_ne' }, { q: 2, r: -1, islandId: 'island_ne' }, { q: 3, r: -1, islandId: 'island_ne' },

  // 3. ĐẢO TÂY NAM (Island SW - 5 hexes)
  { q: -3, r: 1, islandId: 'island_sw' }, { q: -2, r: 1, islandId: 'island_sw' }, { q: -1, r: 1, islandId: 'island_sw' },
  { q: -3, r: 2, islandId: 'island_sw' }, { q: -2, r: 2, islandId: 'island_sw' },

  // 4. ĐẢO ĐÔNG NAM (Island SE - 5 hexes)
  { q: 1, r: 1, islandId: 'island_se' }, { q: 2, r: 1, islandId: 'island_se' }, { q: 3, r: 1, islandId: 'island_se' },
  { q: 1, r: 2, islandId: 'island_se' }, { q: 2, r: 2, islandId: 'island_se' },

  // 25 Ô BIỂN NGĂN CÁCH VÀ BAO BỌC (SEA TILES)
  // Hải đạo ngang phân cách (r = 0, Cướp Biển Pirate ở ngã tư trung tâm [0, 0])
  { q: -3, r: 0, islandId: null }, { q: -2, r: 0, islandId: null }, { q: -1, r: 0, islandId: null },
  { q: 0, r: 0, islandId: null },
  { q: 1, r: 0, islandId: null }, { q: 2, r: 0, islandId: null }, { q: 3, r: 0, islandId: null },

  // Hải đạo dọc phân cách (q = 0)
  { q: 0, r: -2, islandId: null }, { q: 0, r: -1, islandId: null },
  { q: 0, r: 1, islandId: null }, { q: 0, r: 2, islandId: null },

  // Vành đai biển phía Bắc (r = -3)
  { q: -3, r: -3, islandId: null }, { q: -2, r: -3, islandId: null }, { q: -1, r: -3, islandId: null },
  { q: 0, r: -3, islandId: null }, { q: 1, r: -3, islandId: null }, { q: 2, r: -3, islandId: null },

  // Vành đai biển phía Nam (r = 3)
  { q: -3, r: 3, islandId: null }, { q: -2, r: 3, islandId: null }, { q: -1, r: 3, islandId: null },
  { q: 0, r: 3, islandId: null }, { q: 1, r: 3, islandId: null }, { q: 2, r: 3, islandId: null },

  // Vành đai biển cánh trái & cánh phải
  { q: -4, r: -1, islandId: null }, { q: -4, r: 0, islandId: null }, { q: -4, r: 1, islandId: null },
  { q: 4, r: -1, islandId: null }, { q: 4, r: 0, islandId: null }, { q: 4, r: 1, islandId: null }
];

// Cấu hình bản đồ chuẩn Kịch bản 2 "The Four Islands"
export const STANDARD_FOUR_ISLANDS_SETUP = [
  // 1. Đảo Tây Bắc (NW)
  { terrain: 'forest',    number: 8,  islandId: 'island_nw' },
  { terrain: 'pasture',   number: 5,  islandId: 'island_nw' },
  { terrain: 'fields',    number: 9,  islandId: 'island_nw' },
  { terrain: 'hills',     number: 6,  islandId: 'island_nw' },
  { terrain: 'mountains', number: 10, islandId: 'island_nw' },

  // 2. Đảo Đông Bắc (NE - Sa mạc có Robber khởi đầu)
  { terrain: 'desert',    number: null, islandId: 'island_ne' },
  { terrain: 'hills',     number: 8,    islandId: 'island_ne' },
  { terrain: 'fields',    number: 11,   islandId: 'island_ne' },
  { terrain: 'forest',    number: 6,    islandId: 'island_ne' },
  { terrain: 'pasture',   number: 9,    islandId: 'island_ne' },

  // 3. Đảo Tây Nam (SW - Dòng Sông Vàng #9)
  { terrain: 'gold_field', number: 9,  islandId: 'island_sw' },
  { terrain: 'fields',     number: 8,  islandId: 'island_sw' },
  { terrain: 'forest',     number: 4,  islandId: 'island_sw' },
  { terrain: 'pasture',    number: 10, islandId: 'island_sw' },
  { terrain: 'mountains',  number: 3,  islandId: 'island_sw' },

  // 4. Đảo Đông Nam (SE - Dòng Sông Vàng #4)
  { terrain: 'gold_field', number: 4,  islandId: 'island_se' },
  { terrain: 'forest',     number: 5,  islandId: 'island_se' },
  { terrain: 'pasture',    number: 8,  islandId: 'island_se' },
  { terrain: 'hills',      number: 10, islandId: 'island_se' },
  { terrain: 'mountains',  number: 4,  islandId: 'island_se' },

  // 29 Ô BIỂN (Cướp biển ở ô biển trung tâm q=0, r=0, tức index 23)
  { terrain: 'sea', number: null, islandId: null },
  { terrain: 'sea', number: null, islandId: null },
  { terrain: 'sea', number: null, islandId: null },
  { terrain: 'sea', number: null, islandId: null, hasPirate: true }, // [0, 0] ngã tư trung tâm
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

// 58 Tọa độ Axial cho bản đồ Seafarers Kịch bản 4 "Through the Desert" (Xuyên qua sa mạc)
export const HEX_AXIAL_COORDS_THROUGH_THE_DESERT = [
  // 1. ĐẢO CHÍNH (MAIN ISLAND - 17 ô tài nguyên + 3 ô sa mạc = 20 ô)
  { q: 0, r: -3, islandId: 'main' },  // Pasture 3
  { q: 1, r: -3, islandId: 'main' },  // Hills 12

  { q: -1, r: -2, islandId: 'main' }, // Forest 9
  { q: 0, r: -2, islandId: 'main' },  // Pasture 11
  { q: 1, r: -2, islandId: 'main' },  // Hills 6
  { q: 2, r: -2, islandId: 'main' },  // Forest 10
  { q: 3, r: -2, islandId: 'main' },  // Desert 1 (bắc)

  { q: -2, r: -1, islandId: 'main' }, // Mountains 4
  { q: -1, r: -1, islandId: 'main' }, // Fields 5
  { q: 0, r: -1, islandId: 'main' },  // Mountains 8
  { q: 1, r: -1, islandId: 'main' },  // Hills 11
  { q: 2, r: -1, islandId: 'main' },  // Desert 2 (giữa - Robber)
  { q: 3, r: -1, islandId: 'main' },  // Desert 3 (nam)

  { q: -2, r: 0, islandId: 'main' },  // Forest 8
  { q: -1, r: 0, islandId: 'main' },  // Pasture 9
  { q: 0, r: 0, islandId: 'main' },   // Fields 10
  { q: 1, r: 0, islandId: 'main' },   // Hills 3

  { q: -1, r: 1, islandId: 'main' },  // Forest 4
  { q: 0, r: 1, islandId: 'main' },   // Pasture 6
  { q: 1, r: 1, islandId: 'main' },   // Forest 5

  // 2. DẢI ĐẤT NGOẠI VI ĐÔNG BẮC QUA SA MẠC (STRIP NE - 3 ô)
  { q: 3, r: -3, islandId: 'strip_ne' }, // Fields 8
  { q: 4, r: -3, islandId: 'strip_ne' }, // Mountains 11
  { q: 4, r: -2, islandId: 'strip_ne' }, // Gold Field 10

  // 3. ĐẢO TÂY NAM (ISLAND SW - 2 ô)
  { q: -3, r: 2, islandId: 'island_sw' }, // Mountains 6
  { q: -3, r: 3, islandId: 'island_sw' }, // Fields 12

  // 4. ĐẢO CHÍNH NAM (ISLAND SC - 2 ô)
  { q: -1, r: 3, islandId: 'island_sc' }, // Gold Field 5
  { q: -1, r: 4, islandId: 'island_sc' }, // Pasture 3

  // 5. ĐẢO ĐÔNG NAM (ISLAND SE - 3 ô)
  { q: 1, r: 3, islandId: 'island_se' },  // Hills 2
  { q: 2, r: 3, islandId: 'island_se' },  // Fields 4
  { q: 3, r: 2, islandId: 'island_se' },  // Mountains 9

  // 6. 28 Ô BIỂN NGĂN CÁCH VÀ BAO BỌC (SEA TILES)
  { q: -1, r: -3, islandId: null },
  { q: 2, r: -3, islandId: null },
  { q: 4, r: -4, islandId: null },
  { q: 5, r: -3, islandId: null },

  { q: -2, r: -2, islandId: null },
  { q: -3, r: -1, islandId: null },
  { q: -3, r: 0, islandId: null },
  { q: -3, r: 1, islandId: null },
  { q: -4, r: 2, islandId: null },
  { q: -4, r: 3, islandId: null },

  { q: -2, r: 1, islandId: null },
  { q: -2, r: 2, islandId: null },
  { q: -2, r: 3, islandId: null },
  { q: 0, r: 2, islandId: null },
  { q: 0, r: 3, islandId: null },
  { q: -1, r: 2, islandId: null },
  { q: 0, r: 4, islandId: null },
  { q: -2, r: 4, islandId: null },

  { q: 2, r: 0, islandId: null },
  { q: 2, r: 1, islandId: null },
  { q: 2, r: 2, islandId: null },
  { q: 3, r: 1, islandId: null },
  { q: 4, r: 0, islandId: null },
  { q: 4, r: -1, islandId: null },
  { q: 5, r: -2, islandId: null },
  { q: 3, r: 3, islandId: null },
  { q: 1, r: 4, islandId: null }, // Pirate
  { q: 2, r: 4, islandId: null }
];

// Cấu hình bản đồ Seafarers Kịch bản 4 chuẩn (Scenario 4: Through the Desert - 4 người chơi)
export const STANDARD_THROUGH_THE_DESERT_SETUP = [
  // 1. Đảo Chính (17 ô tài nguyên + 3 Sa mạc)
  { terrain: 'pasture',   number: 3,    islandId: 'main' },
  { terrain: 'hills',     number: 12,   islandId: 'main' },
  { terrain: 'forest',    number: 9,    islandId: 'main' },
  { terrain: 'pasture',   number: 11,   islandId: 'main' },
  { terrain: 'hills',     number: 6,    islandId: 'main' },
  { terrain: 'forest',    number: 10,   islandId: 'main' },
  { terrain: 'desert',    number: null, islandId: 'main' },
  { terrain: 'mountains', number: 4,    islandId: 'main' },
  { terrain: 'fields',    number: 5,    islandId: 'main' },
  { terrain: 'mountains', number: 8,    islandId: 'main' },
  { terrain: 'hills',     number: 11,   islandId: 'main' },
  { terrain: 'desert',    number: null, islandId: 'main', hasRobber: true }, // Tên cướp
  { terrain: 'desert',    number: null, islandId: 'main' },
  { terrain: 'forest',    number: 8,    islandId: 'main' },
  { terrain: 'pasture',   number: 9,    islandId: 'main' },
  { terrain: 'fields',    number: 10,   islandId: 'main' },
  { terrain: 'hills',     number: 3,    islandId: 'main' },
  { terrain: 'forest',    number: 4,    islandId: 'main' },
  { terrain: 'pasture',   number: 6,    islandId: 'main' },
  { terrain: 'forest',    number: 5,    islandId: 'main' },

  // 2. Dải đất Đông Bắc qua sa mạc (Strip NE - Sông Vàng #10)
  { terrain: 'fields',     number: 8,  islandId: 'strip_ne' },
  { terrain: 'mountains',  number: 11, islandId: 'strip_ne' },
  { terrain: 'gold_field', number: 10, islandId: 'strip_ne' },

  // 3. Đảo Tây Nam (Island SW)
  { terrain: 'mountains', number: 6,  islandId: 'island_sw' },
  { terrain: 'fields',    number: 12, islandId: 'island_sw' },

  // 4. Đảo Chính Nam (Island SC - Sông Vàng #5)
  { terrain: 'gold_field', number: 5, islandId: 'island_sc' },
  { terrain: 'pasture',    number: 3, islandId: 'island_sc' },

  // 5. Đảo Đông Nam (Island SE)
  { terrain: 'hills',     number: 2, islandId: 'island_se' },
  { terrain: 'fields',    number: 4, islandId: 'island_se' },
  { terrain: 'mountains', number: 9, islandId: 'island_se' },

  // 6. 28 Ô Biển (Cướp biển Pirate ở index 56 [1, 4])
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
  { terrain: 'sea', number: null, islandId: null, hasPirate: true }, // Cướp biển ở biển Nam
  { terrain: 'sea', number: null, islandId: null }
];

// 42 Tọa độ Axial cho bản đồ Seafarers Kịch bản 3 "The Fog Islands" (Đảo sương mù)
export const HEX_AXIAL_COORDS_FOG_ISLANDS = [
  // 1. ĐẢO TÂY BẮC (Island NW - 7 hexes xuất phát)
  { q: -1, r: -3, islandId: 'island_nw' }, { q: 0, r: -3, islandId: 'island_nw' },
  { q: -3, r: -2, islandId: 'island_nw' }, { q: -2, r: -2, islandId: 'island_nw' }, { q: -1, r: -2, islandId: 'island_nw' },
  { q: -4, r: -1, islandId: 'island_nw' }, { q: -3, r: -1, islandId: 'island_nw' },

  // 2. ĐẢO ĐÔNG NAM (Island SE - 10 hexes xuất phát)
  { q: 3, r: 0, islandId: 'island_se' },
  { q: 2, r: 1, islandId: 'island_se' }, { q: 3, r: 1, islandId: 'island_se' },
  { q: 2, r: 2, islandId: 'island_se' }, { q: 3, r: 2, islandId: 'island_se' },
  { q: 1, r: 3, islandId: 'island_se' }, { q: 2, r: 3, islandId: 'island_se' },
  { q: 0, r: 4, islandId: 'island_se' }, { q: 1, r: 4, islandId: 'island_se' }, { q: 2, r: 4, islandId: 'island_se' },

  // 3. 12 Ô SƯƠNG MÙ BÍ ẨN (FOG TILES - Cần khám phá)
  { q: 2, r: -3, islandId: 'island_fog' }, { q: 3, r: -3, islandId: 'island_fog' },
  { q: 2, r: -2, islandId: 'island_fog' }, { q: 3, r: -2, islandId: 'island_fog' },
  { q: 1, r: -1, islandId: 'island_fog' },
  { q: 0, r: 0, islandId: 'island_fog' },
  { q: -1, r: 1, islandId: 'island_fog' },
  { q: -2, r: 2, islandId: 'island_fog' },
  { q: -4, r: 3, islandId: 'island_fog' }, { q: -3, r: 3, islandId: 'island_fog' },
  { q: -4, r: 4, islandId: 'island_fog' }, { q: -3, r: 4, islandId: 'island_fog' },

  // 4. 13 Ô BIỂN NGĂN CÁCH VÀ BAO BỌC (SEA TILES)
  { q: 1, r: -3, islandId: null }, // Cướp biển (Pirate) ở biển phía Bắc
  { q: 0, r: -2, islandId: null }, { q: 1, r: -2, islandId: null },
  { q: -2, r: -1, islandId: null }, { q: -1, r: -1, islandId: null }, { q: 0, r: -1, islandId: null },
  { q: -1, r: 0, islandId: null }, { q: 2, r: 0, islandId: null },
  { q: 1, r: 1, islandId: null },
  { q: 1, r: 2, islandId: null },
  { q: 0, r: 3, islandId: null },
  { q: -1, r: 4, islandId: null },
  { q: -2, r: 5, islandId: null }
];

export const STANDARD_FOG_ISLANDS_SETUP = [
  // 1. Đảo Tây Bắc (NW - 7 hexes)
  { terrain: 'fields',    number: 6, islandId: 'island_nw' },
  { terrain: 'mountains', number: 3, islandId: 'island_nw' },
  { terrain: 'pasture',   number: 2, islandId: 'island_nw' },
  { terrain: 'hills',     number: 9, islandId: 'island_nw' },
  { terrain: 'forest',    number: 4, islandId: 'island_nw' },
  { terrain: 'forest',    number: 5, islandId: 'island_nw' },
  { terrain: 'pasture',   number: 6, islandId: 'island_nw' },

  // 2. Đảo Đông Nam (SE - 10 hexes, Tướng cướp Robber khởi đầu ở Đồi 12)
  { terrain: 'hills',     number: 4,  islandId: 'island_se' },
  { terrain: 'pasture',   number: 9,  islandId: 'island_se' },
  { terrain: 'fields',    number: 6,  islandId: 'island_se' },
  { terrain: 'forest',    number: 8,  islandId: 'island_se' },
  { terrain: 'mountains', number: 11, islandId: 'island_se' },
  { terrain: 'pasture',   number: 10, islandId: 'island_se' },
  { terrain: 'mountains', number: 8,  islandId: 'island_se' },
  { terrain: 'forest',    number: 5,  islandId: 'island_se' },
  { terrain: 'fields',    number: 11, islandId: 'island_se' },
  { terrain: 'hills',     number: 12, islandId: 'island_se', hasRobber: true },

  // 3. 12 Ô Sương Mù (Bắt đầu úp mặt, terrain = 'fog')
  { terrain: 'fog', number: null, islandId: 'island_fog', isFog: true, revealed: false },
  { terrain: 'fog', number: null, islandId: 'island_fog', isFog: true, revealed: false },
  { terrain: 'fog', number: null, islandId: 'island_fog', isFog: true, revealed: false },
  { terrain: 'fog', number: null, islandId: 'island_fog', isFog: true, revealed: false },
  { terrain: 'fog', number: null, islandId: 'island_fog', isFog: true, revealed: false },
  { terrain: 'fog', number: null, islandId: 'island_fog', isFog: true, revealed: false },
  { terrain: 'fog', number: null, islandId: 'island_fog', isFog: true, revealed: false },
  { terrain: 'fog', number: null, islandId: 'island_fog', isFog: true, revealed: false },
  { terrain: 'fog', number: null, islandId: 'island_fog', isFog: true, revealed: false },
  { terrain: 'fog', number: null, islandId: 'island_fog', isFog: true, revealed: false },
  { terrain: 'fog', number: null, islandId: 'island_fog', isFog: true, revealed: false },
  { terrain: 'fog', number: null, islandId: 'island_fog', isFog: true, revealed: false },

  // 4. 13 Ô Biển
  { terrain: 'sea', number: null, islandId: null, hasPirate: true },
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

export const STANDARD_FOG_TILES_STACK = [
  { terrain: 'sea', number: null },
  { terrain: 'sea', number: null },
  { terrain: 'gold_field', number: 6 },
  { terrain: 'gold_field', number: 8 },
  { terrain: 'fields', number: 3 },
  { terrain: 'fields', number: 11 },
  { terrain: 'hills', number: 4 },
  { terrain: 'hills', number: 10 },
  { terrain: 'mountains', number: 5 },
  { terrain: 'mountains', number: 9 },
  { terrain: 'pasture', number: 12 },
  { terrain: 'forest', number: 3 }
];

/**
 * Sinh cấu trúc topo đồ thị bất biến (Base Topological Graph)
 * Hỗ trợ bản đồ tiêu chuẩn 19 hex, mở rộng 30 hex, Seafarers Kịch bản 1 (48 hex), Kịch bản 2 (45 hex), Kịch bản 3 (42 hex) và Kịch bản 4 (58 hex).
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
  const isFogIslands = Boolean(options.scenario === 'the_fog_islands' || options.isFogIslands || coords.some(c => c.islandId === 'island_fog'));
  const isFourIslands = !isFogIslands && Boolean(options.scenario === 'the_four_islands' || options.isFourIslands || coords.some(c => c.islandId === 'island_ne'));
  const isThroughTheDesert = Boolean(options.scenario === 'through_the_desert' || options.isThroughTheDesert || coords.some(c => c.islandId === 'strip_ne'));
  const isSeafarers = Boolean(options.isSeafarers || isFogIslands || isFourIslands || isThroughTheDesert || coords.some(c => c.islandId || c.terrain === 'sea'));
  const centerOffset = options.centerOffset || (isFogIslands ? { x: -22.51 * (R / 52), y: 78 * (R / 52) } : (isFourIslands ? { x: 0, y: 0 } : (isThroughTheDesert ? { x: 51.96 * (R / 60), y: 0 } : (isSeafarers ? { x: 303.11 * (R / 100), y: 150 * (R / 100) } : { x: 0, y: 0 }))));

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

  // Bước 3: Xác định cảng trên các cạnh vành đai ngoài
  const ports = [];

  if (isFourIslands) {
    // 9 Cảng chia đều và cân bằng trên 4 hòn đảo:
    // - Đảo Tây Bắc: 1 Cảng 3:1 + 1 Cảng Lúa mì 2:1
    // - Đảo Đông Bắc: 1 Cảng 3:1 + 1 Cảng Quặng 2:1
    // - Đảo Tây Nam: 1 Cảng 3:1 + 1 Cảng Đất sét 2:1
    // - Đảo Đông Nam: 1 Cảng 3:1 + 1 Cảng Gỗ 2:1 + 1 Cảng Cừu 2:1
    const islandPortPlan = [
      { islandId: 'island_nw', indices: [2, 10], types: [PORT_TYPES.GENERIC, PORT_TYPES.WHEAT] },
      { islandId: 'island_ne', indices: [2, 10], types: [PORT_TYPES.GENERIC, PORT_TYPES.ORE] },
      { islandId: 'island_sw', indices: [2, 10], types: [PORT_TYPES.GENERIC, PORT_TYPES.CLAY] },
      { islandId: 'island_se', indices: [1, 6, 11], types: [PORT_TYPES.GENERIC, PORT_TYPES.WOOD, PORT_TYPES.SHEEP] }
    ];

    let pCounter = 0;
    islandPortPlan.forEach(plan => {
      const iHexIds = Object.values(hexes).filter(h => h.coord?.islandId === plan.islandId).map(h => h.id);
      const cEdges = Object.values(edges).filter(e => {
        const hasI = e.adjacentHexIds.some(hId => iHexIds.includes(hId));
        const hasOtherOrWater = e.adjacentHexIds.length === 1 || e.adjacentHexIds.some(hId => !iHexIds.includes(hId));
        return hasI && hasOtherOrWater;
      });

      let avgX = 0, avgY = 0;
      iHexIds.forEach(hId => { avgX += hexes[hId].center.x; avgY += hexes[hId].center.y; });
      avgX /= iHexIds.length; avgY /= iHexIds.length;

      cEdges.sort((ea, eb) => {
        const vA1 = vertices[ea.vertexIds[0]], vA2 = vertices[ea.vertexIds[1]];
        const angleA = Math.atan2((vA1.y + vA2.y) / 2 - avgY, (vA1.x + vA2.x) / 2 - avgX);
        const vB1 = vertices[eb.vertexIds[0]], vB2 = vertices[eb.vertexIds[1]];
        const angleB = Math.atan2((vB1.y + vB2.y) / 2 - avgY, (vB1.x + vB2.x) / 2 - avgX);
        return angleA - angleB;
      });

      plan.indices.forEach((idx, i) => {
        const edge = cEdges[idx % cEdges.length];
        const portDef = plan.types[i];
        const portId = `port_${pCounter++}`;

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

        edge.vertexIds.forEach(vId => {
          vertices[vId].port = {
            type: portDef.id,
            resource: portDef.resource,
            ratio: portDef.ratio,
            portId
          };
        });
      });
    });

    return { hexes, vertices, edges, ports, is56: is6P, isSeafarers, scenario: 'the_four_islands' };
  }

  if (isFogIslands) {
    // 9 Cảng ven biển chuẩn kịch bản Đảo sương mù (The Fog Islands):
    // - Đảo Tây Bắc: 2 Cảng 3:1 + 1 Cảng Quặng 2:1 + 1 Cảng Gỗ 2:1
    // - Đảo Đông Nam: 2 Cảng 3:1 + 1 Cảng Cừu 2:1 + 1 Cảng Lúa mì 2:1 + 1 Cảng Đất sét 2:1
    const islandPortPlan = [
      { islandId: 'island_nw', indices: [1, 6, 12, 17], types: [PORT_TYPES.GENERIC, PORT_TYPES.GENERIC, PORT_TYPES.ORE, PORT_TYPES.WOOD] },
      { islandId: 'island_se', indices: [1, 6, 11, 16, 21], types: [PORT_TYPES.SHEEP, PORT_TYPES.WHEAT, PORT_TYPES.GENERIC, PORT_TYPES.CLAY, PORT_TYPES.GENERIC] }
    ];

    let pCounter = 0;
    islandPortPlan.forEach(plan => {
      const iHexIds = Object.values(hexes).filter(h => h.coord?.islandId === plan.islandId).map(h => h.id);
      const cEdges = Object.values(edges).filter(e => {
        const hasI = e.adjacentHexIds.some(hId => iHexIds.includes(hId));
        const hasOtherOrWater = e.adjacentHexIds.length === 1 || e.adjacentHexIds.some(hId => !iHexIds.includes(hId));
        return hasI && hasOtherOrWater;
      });

      let avgX = 0, avgY = 0;
      iHexIds.forEach(hId => { avgX += hexes[hId].center.x; avgY += hexes[hId].center.y; });
      avgX /= iHexIds.length; avgY /= iHexIds.length;

      cEdges.sort((ea, eb) => {
        const vA1 = vertices[ea.vertexIds[0]], vA2 = vertices[ea.vertexIds[1]];
        const angleA = Math.atan2((vA1.y + vA2.y) / 2 - avgY, (vA1.x + vA2.x) / 2 - avgX);
        const vB1 = vertices[eb.vertexIds[0]], vB2 = vertices[eb.vertexIds[1]];
        const angleB = Math.atan2((vB1.y + vB2.y) / 2 - avgY, (vB1.x + vB2.x) / 2 - avgX);
        return angleA - angleB;
      });

      plan.indices.forEach((idx, i) => {
        const edge = cEdges[idx % cEdges.length];
        const portDef = plan.types[i];
        const portId = `port_${pCounter++}`;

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

        edge.vertexIds.forEach(vId => {
          vertices[vId].port = {
            type: portDef.id,
            resource: portDef.resource,
            ratio: portDef.ratio,
            portId
          };
        });
      });
    });

    return { hexes, vertices, edges, ports, is56: is6P, isSeafarers, scenario: 'the_fog_islands' };
  }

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

  return {
    hexes,
    vertices,
    edges,
    ports,
    is56: is6P,
    isSeafarers,
    scenario: options.scenario || (isFourIslands ? 'the_four_islands' : (isThroughTheDesert ? 'through_the_desert' : (isSeafarers ? 'heading_for_new_shores' : null)))
  };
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
 * Tạo bản đồ Seafarers Kịch bản 2 "The Four Islands" Tiêu chuẩn
 */
export function createFourIslandsStandardBoard() {
  const topology = buildBaseTopology(HEX_AXIAL_COORDS_FOUR_ISLANDS, 100, {
    isSeafarers: true,
    scenario: 'the_four_islands',
    centerOffset: { x: 0, y: 0 }
  });

  const board = {
    hexes: topology.hexes,
    vertices: topology.vertices,
    edges: topology.edges,
    ports: topology.ports,
    robberHexId: null,
    pirateHexId: null,
    is56: false,
    isSeafarers: true,
    scenario: 'the_four_islands'
  };

  STANDARD_FOUR_ISLANDS_SETUP.forEach((setup, idx) => {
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
    const seaHex = Object.values(board.hexes).find(h => h.terrain === 'sea' && h.coord.q === 0 && h.coord.r === 0);
    if (seaHex) {
      seaHex.hasPirate = true;
      board.pirateHexId = seaHex.id;
    }
  }

  return board;
}

/**
 * Tạo bản đồ Seafarers Kịch bản 2 "The Four Islands" Ngẫu nhiên
 * Xáo trộn ngẫu nhiên tài nguyên và số xúc xắc, đảm bảo 6 và 8 không kề nhau.
 */
export function createFourIslandsRandomBoard() {
  const topology = buildBaseTopology(HEX_AXIAL_COORDS_FOUR_ISLANDS, 100, {
    isSeafarers: true,
    scenario: 'the_four_islands',
    centerOffset: { x: 0, y: 0 }
  });

  const board = {
    hexes: topology.hexes,
    vertices: topology.vertices,
    edges: topology.edges,
    ports: topology.ports,
    robberHexId: null,
    pirateHexId: null,
    is56: false,
    isSeafarers: true,
    scenario: 'the_four_islands'
  };

  // 20 ô đất liền: 1 Sa mạc, 2 Sông vàng, 17 tài nguyên cơ bản
  const landTerrains = [
    'desert',
    'gold_field', 'gold_field',
    'forest', 'forest', 'forest', 'forest',
    'fields', 'fields', 'fields', 'fields',
    'pasture', 'pasture', 'pasture', 'pasture',
    'hills', 'hills', 'hills',
    'mountains', 'mountains'
  ];
  const landNumbers = [2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12]; // 19 số

  let isValid = false;
  let attempts = 0;

  while (!isValid && attempts < 1000) {
    attempts++;
    const shuffledTerrains = shuffle(landTerrains);
    const shuffledNumbers = shuffle(landNumbers);

    let terrIdx = 0;
    let numIdx = 0;

    HEX_AXIAL_COORDS_FOUR_ISLANDS.forEach((coord, idx) => {
      const hexId = `hex_${idx}`;
      const hex = board.hexes[hexId];
      if (!hex) return;

      hex.islandId = coord.islandId || null;

      if (coord.islandId) {
        const terrainId = shuffledTerrains[terrIdx++];
        hex.terrain = terrainId;
        if (terrainId === 'desert') {
          hex.diceNumber = null;
          hex.resource = null;
          hex.hasRobber = true;
          board.robberHexId = hexId;
        } else {
          hex.diceNumber = shuffledNumbers[numIdx++];
          hex.hasRobber = false;
          if (terrainId === 'gold_field') {
            hex.resource = 'choice';
          } else {
            const tDef = Object.values(TERRAINS).find(t => t.id === terrainId);
            hex.resource = tDef?.resource || null;
          }
        }
      } else {
        // Ô Biển (Sea)
        hex.terrain = 'sea';
        hex.diceNumber = null;
        hex.resource = null;
        hex.hasRobber = false;
        if (coord.q === 0 && coord.r === 0) {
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
    const seaHex = Object.values(board.hexes).find(h => h.terrain === 'sea' && h.coord.q === 0 && h.coord.r === 0);
    if (seaHex) {
      seaHex.hasPirate = true;
      board.pirateHexId = seaHex.id;
    }
  }

  return board;
}

/**
 * Tạo bản đồ Seafarers Kịch bản 4 "Through the Desert" Chuẩn (Standard Setup - 4 người chơi)
 */
export function createThroughTheDesertStandardBoard() {
  const topology = buildBaseTopology(HEX_AXIAL_COORDS_THROUGH_THE_DESERT, 100, {
    isSeafarers: true,
    scenario: 'through_the_desert',
    centerOffset: { x: 51.96, y: 0 }
  });

  const board = {
    hexes: topology.hexes,
    vertices: topology.vertices,
    edges: topology.edges,
    ports: topology.ports,
    robberHexId: null,
    pirateHexId: null,
    is56: false,
    isSeafarers: true,
    scenario: 'through_the_desert'
  };

  HEX_AXIAL_COORDS_THROUGH_THE_DESERT.forEach((coord, idx) => {
    const setup = STANDARD_THROUGH_THE_DESERT_SETUP[idx];
    const hexId = `hex_${idx}`;
    const hex = board.hexes[hexId];
    if (!hex) return;

    hex.terrain = setup.terrain;
    hex.diceNumber = setup.number;
    hex.islandId = setup.islandId;

    if (setup.terrain === 'desert') {
      hex.resource = null;
      if (setup.hasRobber) {
        hex.hasRobber = true;
        board.robberHexId = hexId;
      } else {
        hex.hasRobber = false;
      }
    } else if (setup.terrain === 'sea') {
      hex.resource = null;
      hex.hasRobber = false;
      if (setup.hasPirate) {
        hex.hasPirate = true;
        board.pirateHexId = hexId;
      } else {
        hex.hasPirate = false;
      }
    } else if (setup.terrain === 'gold_field') {
      hex.resource = 'choice';
      hex.hasRobber = false;
    } else {
      const terrainDef = Object.values(TERRAINS).find(t => t.id === setup.terrain);
      hex.resource = terrainDef?.resource || null;
      hex.hasRobber = false;
    }
  });

  return board;
}

/**
 * Tạo bản đồ Seafarers Kịch bản 4 "Through the Desert" Ngẫu nhiên (Random Board)
 * Xáo trộn ngẫu nhiên tài nguyên và số xúc xắc, đảm bảo 6 và 8 không kề nhau.
 */
export function createThroughTheDesertRandomBoard() {
  const topology = buildBaseTopology(HEX_AXIAL_COORDS_THROUGH_THE_DESERT, 100, {
    isSeafarers: true,
    scenario: 'through_the_desert',
    centerOffset: { x: 51.96, y: 0 }
  });

  const board = {
    hexes: topology.hexes,
    vertices: topology.vertices,
    edges: topology.edges,
    ports: topology.ports,
    robberHexId: null,
    pirateHexId: null,
    is56: false,
    isSeafarers: true,
    scenario: 'through_the_desert'
  };

  const landTerrains = [
    'gold_field', 'gold_field',
    'forest', 'forest', 'forest', 'forest', 'forest', 'forest',
    'fields', 'fields', 'fields', 'fields', 'fields',
    'pasture', 'pasture', 'pasture', 'pasture', 'pasture',
    'hills', 'hills', 'hills', 'hills', 'hills',
    'mountains', 'mountains', 'mountains', 'mountains'
  ];
  const landNumbers = [
    2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6, 8, 8, 8, 9, 9, 9, 10, 10, 10, 11, 11, 11, 12, 12
  ];

  let isValid = false;
  let attempts = 0;

  while (!isValid && attempts < 1000) {
    attempts++;
    const shuffledTerrains = shuffle(landTerrains);
    const shuffledNumbers = shuffle(landNumbers);

    let terrIdx = 0;
    let numIdx = 0;

    HEX_AXIAL_COORDS_THROUGH_THE_DESERT.forEach((coord, idx) => {
      const hexId = `hex_${idx}`;
      const hex = board.hexes[hexId];
      if (!hex) return;

      hex.islandId = coord.islandId || null;

      if (coord.islandId === 'main' && (idx === 6 || idx === 11 || idx === 12)) {
        hex.terrain = 'desert';
        hex.diceNumber = null;
        hex.resource = null;
        if (idx === 11) {
          hex.hasRobber = true;
          board.robberHexId = hexId;
        } else {
          hex.hasRobber = false;
        }
      } else if (coord.islandId) {
        const terrainId = shuffledTerrains[terrIdx++];
        hex.terrain = terrainId;
        hex.diceNumber = shuffledNumbers[numIdx++];
        hex.hasRobber = false;
        if (terrainId === 'gold_field') {
          hex.resource = 'choice';
        } else {
          const tDef = Object.values(TERRAINS).find(t => t.id === terrainId);
          hex.resource = tDef?.resource || null;
        }
      } else {
        hex.terrain = 'sea';
        hex.diceNumber = null;
        hex.resource = null;
        hex.hasRobber = false;
        if (coord.q === 1 && coord.r === 4) {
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

  return board;
}

/**
 * Tạo bản đồ Seafarers Kịch bản 3 "The Fog Islands" Tiêu chuẩn (Standard Board)
 */
export function createFogIslandsStandardBoard() {
  const topology = buildBaseTopology(HEX_AXIAL_COORDS_FOG_ISLANDS, 100, {
    isSeafarers: true,
    scenario: 'the_fog_islands'
  });

  const board = {
    hexes: topology.hexes,
    vertices: topology.vertices,
    edges: topology.edges,
    ports: topology.ports,
    robberHexId: null,
    pirateHexId: null,
    is56: false,
    isSeafarers: true,
    scenario: 'the_fog_islands',
    fogStack: shuffle([...STANDARD_FOG_TILES_STACK])
  };

  HEX_AXIAL_COORDS_FOG_ISLANDS.forEach((coord, index) => {
    const hexId = `hex_${index}`;
    const hex = board.hexes[hexId];
    if (!hex) return;

    const setup = STANDARD_FOG_ISLANDS_SETUP[index];
    hex.terrain = setup.terrain;
    hex.diceNumber = setup.number;
    hex.islandId = setup.islandId;
    hex.isFog = Boolean(setup.isFog);
    hex.revealed = !setup.isFog;

    if (setup.terrain === 'gold_field') {
      hex.resource = 'choice';
    } else if (setup.terrain === 'sea' || setup.terrain === 'fog') {
      hex.resource = null;
    } else {
      const tDef = Object.values(TERRAINS).find(t => t.id === setup.terrain);
      hex.resource = tDef?.resource || null;
    }

    if (setup.hasRobber) {
      hex.hasRobber = true;
      board.robberHexId = hexId;
    } else {
      hex.hasRobber = false;
    }

    if (setup.hasPirate) {
      hex.hasPirate = true;
      board.pirateHexId = hexId;
    } else {
      hex.hasPirate = false;
    }
  });

  return board;
}

/**
 * Tạo bản đồ Seafarers Kịch bản 3 "The Fog Islands" Ngẫu nhiên (Random Board)
 */
export function createFogIslandsRandomBoard() {
  const topology = buildBaseTopology(HEX_AXIAL_COORDS_FOG_ISLANDS, 100, {
    isSeafarers: true,
    scenario: 'the_fog_islands'
  });

  const board = {
    hexes: topology.hexes,
    vertices: topology.vertices,
    edges: topology.edges,
    ports: topology.ports,
    robberHexId: null,
    pirateHexId: null,
    is56: false,
    isSeafarers: true,
    scenario: 'the_fog_islands'
  };

  const nwNumbers = [6, 3, 2, 9, 4, 5, 6];
  const seNumbers = [4, 9, 6, 8, 11, 10, 8, 5, 11, 12];

  let isValid = false;
  let attempts = 0;
  let shuffledNW = [];
  let shuffledSE = [];

  while (!isValid && attempts < 1000) {
    attempts++;
    shuffledNW = shuffle([...nwNumbers]);
    shuffledSE = shuffle([...seNumbers]);

    let nwI = 0;
    let seI = 0;
    HEX_AXIAL_COORDS_FOG_ISLANDS.forEach((coord, idx) => {
      const hex = board.hexes[`hex_${idx}`];
      if (!hex) return;
      if (coord.islandId === 'island_nw') {
        hex.diceNumber = shuffledNW[nwI++];
      } else if (coord.islandId === 'island_se') {
        hex.diceNumber = shuffledSE[seI++];
      } else {
        hex.diceNumber = null;
      }
    });

    if (validateRedNumbersNotAdjacent(board)) {
      isValid = true;
    }
  }

  // Shuffled Fog Stack
  const fogTerrains = shuffle(['sea', 'sea', 'gold_field', 'gold_field', 'fields', 'fields', 'hills', 'hills', 'mountains', 'mountains', 'pasture', 'forest']);
  const fogNumbers = shuffle([3, 3, 4, 5, 6, 8, 9, 10, 11, 12]);
  const fogStack = [];
  fogTerrains.forEach(t => {
    if (t === 'sea') {
      fogStack.push({ terrain: 'sea', number: null });
    } else {
      fogStack.push({ terrain: t, number: fogNumbers.pop() });
    }
  });
  board.fogStack = shuffle(fogStack);

  HEX_AXIAL_COORDS_FOG_ISLANDS.forEach((coord, index) => {
    const hexId = `hex_${index}`;
    const hex = board.hexes[hexId];
    if (!hex) return;

    const setup = STANDARD_FOG_ISLANDS_SETUP[index];
    hex.terrain = setup.terrain;
    hex.islandId = setup.islandId;
    hex.isFog = Boolean(setup.isFog);
    hex.revealed = !setup.isFog;

    if (setup.terrain === 'gold_field') {
      hex.resource = 'choice';
    } else if (setup.terrain === 'sea' || setup.terrain === 'fog') {
      hex.resource = null;
    } else {
      const tDef = Object.values(TERRAINS).find(t => t.id === setup.terrain);
      hex.resource = tDef?.resource || null;
    }

    if (setup.hasRobber) {
      hex.hasRobber = true;
      board.robberHexId = hexId;
    } else {
      hex.hasRobber = false;
    }

    if (setup.hasPirate) {
      hex.hasPirate = true;
      board.pirateHexId = hexId;
    } else {
      hex.hasPirate = false;
    }
  });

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
  return edge.adjacentHexIds.some(hId => {
    const h = board.hexes[hId];
    return h?.terrain === 'sea' || h?.terrain === 'fog' || h?.isFog;
  }) || edge.adjacentHexIds.length === 1;
}

/**
 * Kiểm tra cạnh ven biển (tiếp giáp 1 ô đất liền và 1 ô biển)
 */
export function isCoastalEdge(board, edgeId) {
  const edge = board?.edges?.[edgeId];
  if (!edge) return false;
  const hasLand = edge.adjacentHexIds.some(hId => {
    const t = board.hexes[hId]?.terrain;
    return t && t !== 'sea';
  });
  const hasWater = edge.adjacentHexIds.length === 1 || edge.adjacentHexIds.some(hId => board.hexes[hId]?.terrain === 'sea');
  return hasSeaOrWater(edge, board) && hasLand;
}

function hasSeaOrWater(edge, board) {
  return edge.adjacentHexIds.length === 1 || edge.adjacentHexIds.some(hId => board.hexes[hId]?.terrain === 'sea');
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
