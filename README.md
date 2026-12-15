# Catan Online

Web chơi **Catan Classic**, **Catan: Seafarers** và **Cờ Tỷ Phú (Monopoly)** nhiều người qua mạng thời gian thực. Viết bằng Node.js, Express, Socket.IO và SVG thuần.

## Tính năng

- **Catan Classic (4 người & mở rộng 5–6 người):** Bản đồ 19 hex chuẩn/ngẫu nhiên (không liền kề số `6`/`8`) và bản đồ 30 hex. Đủ luật gốc: setup 2 vòng, ngân hàng hữu hạn, Longest Road tự tính lại khi bị cắt đường, Development Cards, trade người chơi/cảng, Robber + tự động discard khi có người mất mạng.
- **Catan Seafarers (4 kịch bản):** *Heading for New Shores*, *The Four Islands*, *The Fog Islands*, *Through the Desert* (mốc 12/13/14 điểm). Thêm đóng & di chuyển tàu, cướp biển Pirate, ô Sông Vàng và vùng sương mù.
- **Cờ Tỷ Phú (40 ô):** Engine riêng (`src/monopoly/engine.js`) có Cơ hội/Khí vận, nhân đôi tiền thuê khi đủ bộ màu, xây nhà đều tay, thế chấp, ở tù, đấu giá và phá sản.
- **Phòng chơi & Chống gian lận:** Lọc dữ liệu theo từng người (`getPlayerView`) để giấu bài ẩn. Hỗ trợ mã phòng 5 ký tự, đổi màu, tự chuyển host khi chủ phòng thoát và tự nối lại phiên bằng `sessionToken`.

## Cấu trúc thư mục

```text
├── src/
│   ├── server.js            # Express + Socket.IO server
│   ├── rooms.js             # Quản lý phòng, host, reconnect
│   ├── socketHandlers.js    # Định tuyến socket & lọc state
│   ├── game/                # Engine Catan Classic & Seafarers
│   └── monopoly/            # Engine Cờ Tỷ Phú 40 ô
├── public/                  # Giao diện SVG, Panzoom & Web Audio
└── tests/                   # 67 test unit + integration (node:test)
```

## Cài đặt & Chạy

Yêu cầu Node.js `18+`:

```bash
npm install
npm test     # Chạy 67 test tự động
npm start    # Mở tại http://localhost:3000
```

Trên Windows có thể chạy nhanh qua `Chay_Catan_Online.bat` (hỗ trợ mở link online qua `cloudflared`).

## Tác giả

Hai Dang (`Brynden`) — Giấy phép MIT.
