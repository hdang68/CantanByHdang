/**
 * Bộ bài Cơ Hội (Chance) và Khí Vận (Community Chest) Chuẩn Quốc Tế
 */

export const CHANCE_CARDS = [
  {
    id: 'ch_go',
    title: 'Tiến về ô Bắt Đầu',
    text: 'Tiến thẳng đến ô Bắt Đầu (GO). Nhận $200.',
    action: 'move_to',
    destination: 0
  },
  {
    id: 'ch_illinois',
    title: 'Đi đến Đại lộ Illinois',
    text: 'Đi thẳng đến Đại lộ Illinois. Nếu bạn đi qua ô Bắt Đầu, nhận $200.',
    action: 'move_to',
    destination: 24
  },
  {
    id: 'ch_st_charles',
    title: 'Đi đến Phố St. Charles',
    text: 'Đi thẳng đến Phố St. Charles. Nếu bạn đi qua ô Bắt Đầu, nhận $200.',
    action: 'move_to',
    destination: 11
  },
  {
    id: 'ch_utility',
    title: 'Đi đến Tiện ích gần nhất',
    text: 'Tiến đến Tiện ích gần nhất (Điện hoặc Nước). Nếu chưa có chủ, bạn có thể mua. Nếu đã có chủ, trả gấp 10 lần số điểm xúc xắc!',
    action: 'nearest_utility'
  },
  {
    id: 'ch_railroad',
    title: 'Đi đến Ga Tàu gần nhất',
    text: 'Tiến đến Ga Tàu gần nhất. Nếu chưa có chủ, bạn có thể mua. Nếu đã có chủ, trả tiền thuê gấp đôi mức thông thường!',
    action: 'nearest_railroad'
  },
  {
    id: 'ch_dividend',
    title: 'Cổ tức ngân hàng',
    text: 'Ngân hàng chi trả cổ tức cho bạn. Nhận $50.',
    action: 'collect',
    amount: 50
  },
  {
    id: 'ch_jail_free',
    title: 'Thẻ Ra Tù Miễn Phí',
    text: 'Thẻ Ra Tù Miễn Phí. Thẻ này có thể giữ lại để dùng khi cần hoặc đem bán/trao đổi.',
    action: 'get_out_of_jail'
  },
  {
    id: 'ch_back_3',
    title: 'Lùi lại 3 ô',
    text: 'Lùi lại 3 ô và thực hiện hiệu ứng tại ô vừa đáp xuống.',
    action: 'move_relative',
    steps: -3
  },
  {
    id: 'ch_go_to_jail',
    title: 'Vào tù ngay lập tức',
    text: 'Vào tù ngay lập tức! Đi thẳng vào tù, không đi qua ô Bắt Đầu, không nhận $200.',
    action: 'go_to_jail'
  },
  {
    id: 'ch_repairs',
    title: 'Sửa chữa nhà cửa',
    text: 'Đại tu toàn bộ bất động sản của bạn: Nộp phạt $25 cho mỗi Nhà và $100 cho mỗi Khách sạn.',
    action: 'property_repairs',
    houseCost: 25,
    hotelCost: 100
  },
  {
    id: 'ch_speeding',
    title: 'Phạt vượt quá tốc độ',
    text: 'Bị phạt vì chạy quá tốc độ: Nộp phạt $15 cho ngân hàng.',
    action: 'pay',
    amount: 15
  },
  {
    id: 'ch_reading',
    title: 'Đi đến Ga Reading',
    text: 'Tiến thẳng đến Ga Reading. Nếu bạn đi qua ô Bắt Đầu, nhận $200.',
    action: 'move_to',
    destination: 5
  },
  {
    id: 'ch_boardwalk',
    title: 'Đi dạo ở Boardwalk',
    text: 'Tiến thẳng đến Lối đi lát ván (Boardwalk).',
    action: 'move_to',
    destination: 39
  },
  {
    id: 'ch_chairman',
    title: 'Bầu làm Chủ tịch hội đồng',
    text: 'Bạn được bầu làm Chủ tịch hội đồng quản trị: Trả $50 cho mỗi người chơi khác.',
    action: 'pay_each_player',
    amount: 50
  },
  {
    id: 'ch_loan',
    title: 'Khoản vay đáo hạn',
    text: 'Khoản vay xây dựng của bạn đã đáo hạn. Nhận $150 từ ngân hàng.',
    action: 'collect',
    amount: 150
  },
  {
    id: 'ch_crossword',
    title: 'Giải thưởng ô chữ',
    text: 'Bạn thắng giải nhì trong cuộc thi ô chữ. Nhận $100 từ ngân hàng.',
    action: 'collect',
    amount: 100
  }
];

export const COMMUNITY_CHEST_CARDS = [
  {
    id: 'cc_go',
    title: 'Tiến về ô Bắt Đầu',
    text: 'Tiến thẳng đến ô Bắt Đầu (GO). Nhận $200.',
    action: 'move_to',
    destination: 0
  },
  {
    id: 'cc_bank_error',
    title: 'Ngân hàng nhầm lẫn',
    text: 'Ngân hàng tính toán nhầm có lợi cho bạn. Nhận $200.',
    action: 'collect',
    amount: 200
  },
  {
    id: 'cc_doctor',
    title: 'Phí khám bác sĩ',
    text: 'Chi trả viện phí bác sĩ. Nộp phạt $50 cho ngân hàng.',
    action: 'pay',
    amount: 50
  },
  {
    id: 'cc_stock_sale',
    title: 'Bán cổ phiếu',
    text: 'Thu được tiền từ đợt bán cổ phiếu. Nhận $50.',
    action: 'collect',
    amount: 50
  },
  {
    id: 'cc_jail_free',
    title: 'Thẻ Ra Tù Miễn Phí',
    text: 'Thẻ Ra Tù Miễn Phí. Thẻ này có thể giữ lại để dùng khi cần hoặc đem bán/trao đổi.',
    action: 'get_out_of_jail'
  },
  {
    id: 'cc_go_to_jail',
    title: 'Vào tù ngay lập tức',
    text: 'Vào tù ngay lập tức! Đi thẳng vào tù, không đi qua ô Bắt Đầu, không nhận $200.',
    action: 'go_to_jail'
  },
  {
    id: 'cc_holiday_fund',
    title: 'Quỹ nghỉ dưỡng đáo hạn',
    text: 'Quỹ tiết kiệm nghỉ dưỡng của bạn đến kỳ đáo hạn. Nhận $100.',
    action: 'collect',
    amount: 100
  },
  {
    id: 'cc_tax_refund',
    title: 'Hoàn thuế thu nhập',
    text: 'Nhận hoàn thuế thu nhập cá nhân. Nhận $20.',
    action: 'collect',
    amount: 20
  },
  {
    id: 'cc_birthday',
    title: 'Sinh nhật của bạn!',
    text: 'Hôm nay là sinh nhật của bạn! Mỗi người chơi khác tặng bạn $10.',
    action: 'collect_from_each_player',
    amount: 10
  },
  {
    id: 'cc_insurance',
    title: 'Bảo hiểm nhân thọ đáo hạn',
    text: 'Bảo hiểm nhân thọ của bạn đáo hạn. Nhận $100 từ ngân hàng.',
    action: 'collect',
    amount: 100
  },
  {
    id: 'cc_hospital',
    title: 'Chi phí bệnh viện',
    text: 'Nộp viện phí điều trị tại bệnh viện. Trả $100 cho ngân hàng.',
    action: 'pay',
    amount: 100
  },
  {
    id: 'cc_school',
    title: 'Học phí trường học',
    text: 'Thanh toán tiền học phí. Nộp $50 cho ngân hàng.',
    action: 'pay',
    amount: 50
  },
  {
    id: 'cc_consultancy',
    title: 'Thù lao tư vấn',
    text: 'Nhận thù lao làm việc tư vấn chuyên gia. Nhận $25.',
    action: 'collect',
    amount: 25
  },
  {
    id: 'cc_street_repairs',
    title: 'Tu sửa đường phố',
    text: 'Bị ấn định chi phí tu sửa đường phố theo số nhà: $40 cho mỗi Nhà và $115 cho mỗi Khách sạn.',
    action: 'property_repairs',
    houseCost: 40,
    hotelCost: 115
  },
  {
    id: 'cc_beauty_contest',
    title: 'Giải nhì người đẹp',
    text: 'Bạn đoạt giải nhì trong cuộc thi sắc đẹp. Nhận $10.',
    action: 'collect',
    amount: 10
  },
  {
    id: 'cc_inherit',
    title: 'Thừa kế tài sản',
    text: 'Bạn được thừa kế tài sản từ người thân. Nhận $100.',
    action: 'collect',
    amount: 100
  }
];

export function shuffleDeck(cards) {
  const deck = [...cards];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
