/**
 * Dữ liệu 40 ô Bàn Cờ Tỷ Phú Chuẩn Quốc Tế (Official International Monopoly Board)
 * 22 Bất động sản (8 nhóm màu), 4 Ga tàu, 2 Tiện ích, 3 Khí vận, 3 Cơ hội, Thuế, và 4 góc.
 */

export const PROPERTY_GROUPS = {
  BROWN: { id: 'brown', name: 'Nâu', color: '#8B4513', total: 2 },
  LIGHT_BLUE: { id: 'light_blue', name: 'Xanh nhạt', color: '#87CEEB', total: 3 },
  PINK: { id: 'pink', name: 'Hồng', color: '#D81B60', total: 3 },
  ORANGE: { id: 'orange', name: 'Cam', color: '#FB8C00', total: 3 },
  RED: { id: 'red', name: 'Đỏ', color: '#E53935', total: 3 },
  YELLOW: { id: 'yellow', name: 'Vàng', color: '#FDD835', total: 3 },
  GREEN: { id: 'green', name: 'Xanh lá', color: '#43A047', total: 3 },
  DARK_BLUE: { id: 'dark_blue', name: 'Xanh đậm', color: '#1E88E5', total: 2 },
  RAILROAD: { id: 'railroad', name: 'Ga Tàu', color: '#37474F', total: 4 },
  UTILITY: { id: 'utility', name: 'Tiện Ích', color: '#FBC02D', total: 2 }
};

export const MONOPOLY_SPACES = [
  // 0: GO
  {
    index: 0,
    id: 'go',
    name: 'Bắt Đầu (GO)',
    englishName: 'GO',
    type: 'go',
    icon: '🚩',
    description: 'Nhận $200 khi đi qua hoặc dừng lại tại đây.'
  },
  // 1: Mediterranean Avenue (Brown 1)
  {
    index: 1,
    id: 'mediterranean_ave',
    name: 'Đại lộ Địa Trung Hải',
    englishName: 'Mediterranean Avenue',
    type: 'property',
    group: 'brown',
    price: 60,
    rent: [2, 10, 30, 90, 160, 250], // [Base, 1H, 2H, 3H, 4H, Hotel]
    houseCost: 50,
    mortgageValue: 30
  },
  // 2: Community Chest
  {
    index: 2,
    id: 'community_chest_1',
    name: 'Khí Vận',
    englishName: 'Community Chest',
    type: 'community_chest',
    icon: '📦',
    description: 'Rút 1 lá bài Khí Vận'
  },
  // 3: Baltic Avenue (Brown 2)
  {
    index: 3,
    id: 'baltic_ave',
    name: 'Đại lộ Baltic',
    englishName: 'Baltic Avenue',
    type: 'property',
    group: 'brown',
    price: 60,
    rent: [4, 20, 60, 180, 320, 450],
    houseCost: 50,
    mortgageValue: 30
  },
  // 4: Income Tax
  {
    index: 4,
    id: 'income_tax',
    name: 'Thuế Thu Nhập',
    englishName: 'Income Tax',
    type: 'tax',
    icon: '💸',
    taxAmount: 200,
    description: 'Nộp phạt $200 cho ngân hàng.'
  },
  // 5: Reading Railroad
  {
    index: 5,
    id: 'reading_railroad',
    name: 'Ga Reading',
    englishName: 'Reading Railroad',
    type: 'railroad',
    group: 'railroad',
    icon: '🚂',
    price: 200,
    rent: [25, 50, 100, 200], // 1, 2, 3, 4 Ga sở hữu
    mortgageValue: 100
  },
  // 6: Oriental Avenue (Light Blue 1)
  {
    index: 6,
    id: 'oriental_ave',
    name: 'Đại lộ Phương Đông',
    englishName: 'Oriental Avenue',
    type: 'property',
    group: 'light_blue',
    price: 100,
    rent: [6, 30, 90, 270, 400, 550],
    houseCost: 50,
    mortgageValue: 50
  },
  // 7: Chance
  {
    index: 7,
    id: 'chance_1',
    name: 'Cơ Hội',
    englishName: 'Chance',
    type: 'chance',
    icon: '❓',
    description: 'Rút 1 lá bài Cơ Hội'
  },
  // 8: Vermont Avenue (Light Blue 2)
  {
    index: 8,
    id: 'vermont_ave',
    name: 'Đại lộ Vermont',
    englishName: 'Vermont Avenue',
    type: 'property',
    group: 'light_blue',
    price: 100,
    rent: [6, 30, 90, 270, 400, 550],
    houseCost: 50,
    mortgageValue: 50
  },
  // 9: Connecticut Avenue (Light Blue 3)
  {
    index: 9,
    id: 'connecticut_ave',
    name: 'Đại lộ Connecticut',
    englishName: 'Connecticut Avenue',
    type: 'property',
    group: 'light_blue',
    price: 120,
    rent: [8, 40, 100, 300, 450, 600],
    houseCost: 50,
    mortgageValue: 60
  },
  // 10: Jail / Just Visiting
  {
    index: 10,
    id: 'jail',
    name: 'Nhà Tù / Thăm Tù',
    englishName: 'In Jail / Just Visiting',
    type: 'jail',
    icon: '⛓️',
    description: 'Thăm tù nếu chỉ ghé qua. Ở tù nếu bị bắt giam.'
  },
  // 11: St. Charles Place (Pink 1)
  {
    index: 11,
    id: 'st_charles_place',
    name: 'Phố St. Charles',
    englishName: 'St. Charles Place',
    type: 'property',
    group: 'pink',
    price: 140,
    rent: [10, 50, 150, 450, 625, 750],
    houseCost: 100,
    mortgageValue: 70
  },
  // 12: Electric Company
  {
    index: 12,
    id: 'electric_company',
    name: 'Công Ty Điện Lực',
    englishName: 'Electric Company',
    type: 'utility',
    group: 'utility',
    icon: '💡',
    price: 150,
    multiplier: [4, 10], // 4x xúc xắc (1 tiện ích), 10x xúc xắc (2 tiện ích)
    mortgageValue: 75
  },
  // 13: States Avenue (Pink 2)
  {
    index: 13,
    id: 'states_ave',
    name: 'Đại lộ States',
    englishName: 'States Avenue',
    type: 'property',
    group: 'pink',
    price: 140,
    rent: [10, 50, 150, 450, 625, 750],
    houseCost: 100,
    mortgageValue: 70
  },
  // 14: Virginia Avenue (Pink 3)
  {
    index: 14,
    id: 'virginia_ave',
    name: 'Đại lộ Virginia',
    englishName: 'Virginia Avenue',
    type: 'property',
    group: 'pink',
    price: 160,
    rent: [12, 60, 180, 500, 700, 900],
    houseCost: 100,
    mortgageValue: 80
  },
  // 15: Pennsylvania Railroad
  {
    index: 15,
    id: 'pennsylvania_railroad',
    name: 'Ga Pennsylvania',
    englishName: 'Pennsylvania Railroad',
    type: 'railroad',
    group: 'railroad',
    icon: '🚂',
    price: 200,
    rent: [25, 50, 100, 200],
    mortgageValue: 100
  },
  // 16: St. James Place (Orange 1)
  {
    index: 16,
    id: 'st_james_place',
    name: 'Phố St. James',
    englishName: 'St. James Place',
    type: 'property',
    group: 'orange',
    price: 180,
    rent: [14, 70, 200, 550, 750, 950],
    houseCost: 100,
    mortgageValue: 90
  },
  // 17: Community Chest
  {
    index: 17,
    id: 'community_chest_2',
    name: 'Khí Vận',
    englishName: 'Community Chest',
    type: 'community_chest',
    icon: '📦',
    description: 'Rút 1 lá bài Khí Vận'
  },
  // 18: Tennessee Avenue (Orange 2)
  {
    index: 18,
    id: 'tennessee_ave',
    name: 'Đại lộ Tennessee',
    englishName: 'Tennessee Avenue',
    type: 'property',
    group: 'orange',
    price: 180,
    rent: [14, 70, 200, 550, 750, 950],
    houseCost: 100,
    mortgageValue: 90
  },
  // 19: New York Avenue (Orange 3)
  {
    index: 19,
    id: 'new_york_ave',
    name: 'Đại lộ New York',
    englishName: 'New York Avenue',
    type: 'property',
    group: 'orange',
    price: 200,
    rent: [16, 80, 220, 600, 800, 1000],
    houseCost: 100,
    mortgageValue: 100
  },
  // 20: Free Parking
  {
    index: 20,
    id: 'free_parking',
    name: 'Bãi Đỗ Xe Miễn Phí',
    englishName: 'Free Parking',
    type: 'free_parking',
    icon: '🅿️',
    description: 'Nghỉ chân an toàn. Không phải trả hay nhận tiền theo luật chuẩn.'
  },
  // 21: Kentucky Avenue (Red 1)
  {
    index: 21,
    id: 'kentucky_ave',
    name: 'Đại lộ Kentucky',
    englishName: 'Kentucky Avenue',
    type: 'property',
    group: 'red',
    price: 220,
    rent: [18, 90, 250, 700, 875, 1050],
    houseCost: 150,
    mortgageValue: 110
  },
  // 22: Chance
  {
    index: 22,
    id: 'chance_2',
    name: 'Cơ Hội',
    englishName: 'Chance',
    type: 'chance',
    icon: '❓',
    description: 'Rút 1 lá bài Cơ Hội'
  },
  // 23: Indiana Avenue (Red 2)
  {
    index: 23,
    id: 'indiana_ave',
    name: 'Đại lộ Indiana',
    englishName: 'Indiana Avenue',
    type: 'property',
    group: 'red',
    price: 220,
    rent: [18, 90, 250, 700, 875, 1050],
    houseCost: 150,
    mortgageValue: 110
  },
  // 24: Illinois Avenue (Red 3)
  {
    index: 24,
    id: 'illinois_ave',
    name: 'Đại lộ Illinois',
    englishName: 'Illinois Avenue',
    type: 'property',
    group: 'red',
    price: 240,
    rent: [20, 100, 300, 750, 925, 1100],
    houseCost: 150,
    mortgageValue: 120
  },
  // 25: B. & O. Railroad
  {
    index: 25,
    id: 'bo_railroad',
    name: 'Ga B. & O.',
    englishName: 'B. & O. Railroad',
    type: 'railroad',
    group: 'railroad',
    icon: '🚂',
    price: 200,
    rent: [25, 50, 100, 200],
    mortgageValue: 100
  },
  // 26: Atlantic Avenue (Yellow 1)
  {
    index: 26,
    id: 'atlantic_ave',
    name: 'Đại lộ Atlantic',
    englishName: 'Atlantic Avenue',
    type: 'property',
    group: 'yellow',
    price: 260,
    rent: [22, 110, 330, 800, 975, 1150],
    houseCost: 150,
    mortgageValue: 130
  },
  // 27: Ventnor Avenue (Yellow 2)
  {
    index: 27,
    id: 'ventnor_ave',
    name: 'Đại lộ Ventnor',
    englishName: 'Ventnor Avenue',
    type: 'property',
    group: 'yellow',
    price: 260,
    rent: [22, 110, 330, 800, 975, 1150],
    houseCost: 150,
    mortgageValue: 130
  },
  // 28: Water Works
  {
    index: 28,
    id: 'water_works',
    name: 'Nhà Máy Cấp Nước',
    englishName: 'Water Works',
    type: 'utility',
    group: 'utility',
    icon: '🚰',
    price: 150,
    multiplier: [4, 10],
    mortgageValue: 75
  },
  // 29: Marvin Gardens (Yellow 3)
  {
    index: 29,
    id: 'marvin_gardens',
    name: 'Vườn Marvin',
    englishName: 'Marvin Gardens',
    type: 'property',
    group: 'yellow',
    price: 280,
    rent: [24, 120, 360, 850, 1025, 1200],
    houseCost: 150,
    mortgageValue: 140
  },
  // 30: Go To Jail
  {
    index: 30,
    id: 'go_to_jail',
    name: 'Vào Tù',
    englishName: 'Go To Jail',
    type: 'go_to_jail',
    icon: '👮',
    description: 'Vào tù ngay lập tức! Không đi qua ô Bắt Đầu, không nhận $200.'
  },
  // 31: Pacific Avenue (Green 1)
  {
    index: 31,
    id: 'pacific_ave',
    name: 'Đại lộ Thái Bình Dương',
    englishName: 'Pacific Avenue',
    type: 'property',
    group: 'green',
    price: 300,
    rent: [26, 130, 390, 900, 1100, 1275],
    houseCost: 200,
    mortgageValue: 150
  },
  // 32: North Carolina Avenue (Green 2)
  {
    index: 32,
    id: 'north_carolina_ave',
    name: 'Đại lộ North Carolina',
    englishName: 'North Carolina Avenue',
    type: 'property',
    group: 'green',
    price: 300,
    rent: [26, 130, 390, 900, 1100, 1275],
    houseCost: 200,
    mortgageValue: 150
  },
  // 33: Community Chest
  {
    index: 33,
    id: 'community_chest_3',
    name: 'Khí Vận',
    englishName: 'Community Chest',
    type: 'community_chest',
    icon: '📦',
    description: 'Rút 1 lá bài Khí Vận'
  },
  // 34: Pennsylvania Avenue (Green 3)
  {
    index: 34,
    id: 'pennsylvania_ave',
    name: 'Đại lộ Pennsylvania',
    englishName: 'Pennsylvania Avenue',
    type: 'property',
    group: 'green',
    price: 320,
    rent: [28, 150, 450, 1000, 1200, 1400],
    houseCost: 200,
    mortgageValue: 160
  },
  // 35: Short Line Railroad
  {
    index: 35,
    id: 'short_line',
    name: 'Ga Tuyến Ngắn',
    englishName: 'Short Line',
    type: 'railroad',
    group: 'railroad',
    icon: '🚂',
    price: 200,
    rent: [25, 50, 100, 200],
    mortgageValue: 100
  },
  // 36: Chance
  {
    index: 36,
    id: 'chance_3',
    name: 'Cơ Hội',
    englishName: 'Chance',
    type: 'chance',
    icon: '❓',
    description: 'Rút 1 lá bài Cơ Hội'
  },
  // 37: Park Place (Dark Blue 1)
  {
    index: 37,
    id: 'park_place',
    name: 'Công Viên Park Place',
    englishName: 'Park Place',
    type: 'property',
    group: 'dark_blue',
    price: 350,
    rent: [35, 175, 500, 1100, 1300, 1500],
    houseCost: 200,
    mortgageValue: 175
  },
  // 38: Luxury Tax
  {
    index: 38,
    id: 'luxury_tax',
    name: 'Thuế Xa Xỉ',
    englishName: 'Luxury Tax',
    type: 'tax',
    icon: '💍',
    taxAmount: 100,
    description: 'Nộp phạt $100 cho ngân hàng.'
  },
  // 39: Boardwalk (Dark Blue 2)
  {
    index: 39,
    id: 'boardwalk',
    name: 'Lối Đi Lát Ván',
    englishName: 'Boardwalk',
    type: 'property',
    group: 'dark_blue',
    price: 400,
    rent: [50, 200, 600, 1400, 1700, 2000],
    houseCost: 200,
    mortgageValue: 200
  }
];

export function getSpace(index) {
  return MONOPOLY_SPACES[index % 40];
}

export function getPropertiesInGroup(groupKey) {
  return MONOPOLY_SPACES.filter(s => s.group === groupKey);
}
