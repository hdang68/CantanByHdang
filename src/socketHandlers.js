import {
  createRoom,
  joinRoom,
  leaveRoom,
  getRoom,
  getRoomPublicView,
  startGameInRoom,
  reconnectPlayer,
  randomizeRoomBoard,
  setStandardRoomBoard,
  toggleRoom56Extension,
  setRoomGameMode,
  setRoomScenario,
  setRoomGameType,
  changePlayerColor
} from './rooms.js';
import { executePlayerTrade, createTradeOffer } from './game/trading.js';

/**
 * Phát sóng trạng thái đã lọc bảo mật cho từng người chơi trong phòng
 */
export function broadcastGameState(io, room) {
  if (!room || !room.engine) return;

  try {
    const publicRoom = getRoomPublicView(room);
    io.to(room.id).emit('room:state', publicRoom);

    room.players.forEach(player => {
      if (player.connected && player.socketId) {
        try {
          const filteredView = room.engine.getPlayerView(player.id);
          io.to(player.socketId).emit('game:state', filteredView);
        } catch (playerErr) {
          console.error(`[Broadcast] Lỗi gửi state cho người chơi ${player.id}:`, playerErr);
        }
      }
    });
  } catch (err) {
    console.error('[Broadcast] Lỗi phát sóng trạng thái phòng:', err);
  }
}

function getCallback(arg1, arg2) {
  if (typeof arg1 === 'function') return arg1;
  if (typeof arg2 === 'function') return arg2;
  return () => {};
}

export function setupSocketHandlers(io) {
  io.on('connection', (socket) => {
    console.log(`[Socket] Kết nối mới: ${socket.id}`);

    // Gửi thông báo chào mừng
    socket.emit('server:connected', {
      socketId: socket.id,
      timestamp: Date.now()
    });

    // Ping - Pong kiểm tra độ trễ
    socket.on('client:ping', (data, callback) => {
      const response = {
        clientTime: data?.timestamp || 0,
        serverTime: Date.now()
      };
      if (typeof callback === 'function') callback(response);
      else socket.emit('server:pong', response);
    });

    // 1. Tạo phòng
    socket.on('room:create', ({ playerName, isRandomBoard }, callback) => {
      try {
        const { room, player } = createRoom(playerName || 'Chủ phòng', socket.id, isRandomBoard);
        socket.join(room.id);
        socket.data.roomId = room.id;
        socket.data.playerId = player.id;
        socket.data.sessionToken = player.sessionToken;

        const publicView = getRoomPublicView(room);
        console.log(`[Room] Phòng ${room.id} được tạo bởi ${player.name}`);

        if (typeof callback === 'function') {
          callback({
            success: true,
            room: publicView,
            player: {
              id: player.id,
              name: player.name,
              sessionToken: player.sessionToken,
              color: player.color,
              isHost: player.isHost
            }
          });
        }
      } catch (err) {
        console.error('[Room] Lỗi tạo phòng:', err);
        if (typeof callback === 'function') callback({ success: false, error: 'Không thể tạo phòng lúc này.' });
      }
    });

    // 2. Vào phòng
    socket.on('room:join', ({ roomId, playerName }, callback) => {
      try {
        const result = joinRoom(roomId, playerName || 'Người chơi', socket.id);
        if (result.error) {
          if (typeof callback === 'function') callback({ success: false, error: result.error });
          return;
        }

        const { room, player } = result;
        socket.join(room.id);
        socket.data.roomId = room.id;
        socket.data.playerId = player.id;
        socket.data.sessionToken = player.sessionToken;

        const publicView = getRoomPublicView(room);
        console.log(`[Room] ${player.name} tham gia phòng ${room.id}`);

        io.to(room.id).emit('room:state', publicView);

        if (typeof callback === 'function') {
          callback({
            success: true,
            room: publicView,
            player: {
              id: player.id,
              name: player.name,
              sessionToken: player.sessionToken,
              color: player.color,
              isHost: player.isHost
            }
          });
        }
      } catch (err) {
        console.error('[Room] Lỗi tham gia phòng:', err);
        if (typeof callback === 'function') callback({ success: false, error: 'Lỗi khi tham gia phòng.' });
      }
    });

    // 3. Khôi phục phiên kết nối lại (Reconnect)
    socket.on('player:reconnect', ({ roomId, sessionToken }, callback) => {
      try {
        const result = reconnectPlayer(roomId, sessionToken, socket.id);
        if (!result.success) {
          if (typeof callback === 'function') callback(result);
          return;
        }

        const { room, player } = result;
        socket.join(room.id);
        socket.data.roomId = room.id;
        socket.data.playerId = player.id;
        socket.data.sessionToken = player.sessionToken;

        console.log(`[Reconnect] ${player.name} (${player.id}) đã kết nối lại phòng ${room.id}`);

        const publicView = getRoomPublicView(room);
        socket.emit('room:state', publicView);

        if (room.engine) {
          const filteredView = room.engine.getPlayerView(player.id);
          socket.emit('game:state', filteredView);
        }

        if (typeof callback === 'function') {
          callback({
            success: true,
            room: publicView,
            player: {
              id: player.id,
              name: player.name,
              sessionToken: player.sessionToken,
              color: player.color,
              isHost: player.isHost
            }
          });
        }
      } catch (err) {
        console.error('[Reconnect] Lỗi kết nối lại:', err);
        if (typeof callback === 'function') callback({ success: false, error: 'Lỗi khôi phục phiên.' });
      }
    });
    // 3B. Đổi bản đồ ngẫu nhiên trong sảnh chờ (Chỉ chủ phòng)
    socket.on('room:randomize_board', (data, callback) => {
      const cb = getCallback(data, callback);
      try {
        const roomId = socket.data.roomId;
        if (!roomId) {
          return cb({ success: false, error: 'Bạn chưa vào phòng.' });
        }
        const result = randomizeRoomBoard(roomId, socket.id);
        if (!result.success) {
          return cb(result);
        }
        const publicView = getRoomPublicView(result.room);
        console.log(`[Room] Chủ phòng đã sinh bản đồ ngẫu nhiên cho phòng ${roomId}`);
        io.to(roomId).emit('room:state', publicView);
        cb({ success: true, room: publicView });
      } catch (err) {
        console.error('[Room] Lỗi đổi map ngẫu nhiên:', err);
        cb({ success: false, error: 'Không thể đổi bản đồ lúc này.' });
      }
    });

    // 3C. Đặt về bản đồ tiêu chuẩn trong sảnh chờ (Chỉ chủ phòng)
    socket.on('room:standard_board', (data, callback) => {
      const cb = getCallback(data, callback);
      try {
        const roomId = socket.data.roomId;
        if (!roomId) {
          return cb({ success: false, error: 'Bạn chưa vào phòng.' });
        }
        const result = setStandardRoomBoard(roomId, socket.id);
        if (!result.success) {
          return cb(result);
        }
        const publicView = getRoomPublicView(result.room);
        console.log(`[Room] Chủ phòng đã đặt lại bản đồ tiêu chuẩn cho phòng ${roomId}`);
        io.to(roomId).emit('room:state', publicView);
        cb({ success: true, room: publicView });
      } catch (err) {
        console.error('[Room] Lỗi đặt map tiêu chuẩn:', err);
        cb({ success: false, error: 'Không thể đặt bản đồ lúc này.' });
      }
    });

    // 3C2. Bật / Tắt chế độ bản đồ ngẫu nhiên (Toggle switch cho chủ phòng)
    socket.on('room:toggle_board_mode', (data, callback) => {
      const cb = getCallback(data, callback);
      try {
        const roomId = socket.data.roomId;
        if (!roomId) {
          return cb({ success: false, error: 'Bạn chưa vào phòng.' });
        }
        const room = getRoom(roomId);
        if (!room) return cb({ success: false, error: 'Phòng không tồn tại.' });

        const isCurrentlyRandom = (room.boardMode === 'RANDOM');
        const shouldBeRandom = (data && typeof data.isRandom === 'boolean') ? data.isRandom : !isCurrentlyRandom;

        const result = shouldBeRandom
          ? randomizeRoomBoard(roomId, socket.id)
          : setStandardRoomBoard(roomId, socket.id);

        if (!result.success) {
          return cb(result);
        }

        const publicView = getRoomPublicView(result.room);
        console.log(`[Room] Chủ phòng đã chuyển chế độ bản đồ phòng ${roomId} sang: ${result.room.boardMode}`);
        io.to(roomId).emit('room:state', publicView);
        cb({ success: true, room: publicView, boardMode: result.room.boardMode });
      } catch (err) {
        console.error('[Room] Lỗi đổi chế độ map:', err);
        cb({ success: false, error: 'Không thể đổi chế độ bản đồ lúc này.' });
      }
    });

    // 3C3. Bật / Tắt chế độ mở rộng 5-6 người chơi (Toggle switch cho chủ phòng)
    socket.on('room:toggle_56_extension', (data, callback) => {
      const cb = getCallback(data, callback);
      try {
        const roomId = socket.data.roomId;
        if (!roomId) {
          return cb({ success: false, error: 'Bạn chưa vào phòng.' });
        }
        const is56 = (data && typeof data.is56 === 'boolean') ? data.is56 : true;
        const result = toggleRoom56Extension(roomId, socket.id, is56);
        if (!result.success) {
          return cb(result);
        }

        const publicView = getRoomPublicView(result.room);
        console.log(`[Room] Chủ phòng đã ${is56 ? 'BẬT' : 'TẮT'} chế độ mở rộng 5-6 người chơi phòng ${roomId}`);
        io.to(roomId).emit('room:state', publicView);
        cb({ success: true, room: publicView, is56Extension: result.is56Extension, maxPlayers: result.maxPlayers });
      } catch (err) {
        console.error('[Room] Lỗi đổi chế độ 5-6 người chơi:', err);
        cb({ success: false, error: err.message || 'Không thể đổi chế độ mở rộng lúc này.' });
      }
    });

    // 3C4. Chọn chế độ chơi: Basic (10 điểm) hoặc Seafarers (12 điểm) (Chỉ chủ phòng)
    socket.on('room:set_game_mode', (data, callback) => {
      const cb = getCallback(data, callback);
      try {
        const roomId = socket.data.roomId;
        if (!roomId) {
          return cb({ success: false, error: 'Bạn chưa vào phòng.' });
        }
        const gameMode = data?.gameMode || 'basic';
        const result = setRoomGameMode(roomId, socket.id, gameMode);
        if (!result.success) {
          return cb(result);
        }

        const publicView = getRoomPublicView(result.room);
        const modeLabel = result.gameMode === 'seafarers'
          ? `Thủy thủ / Seafarers (${result.targetVictoryPoints} điểm)`
          : `Cơ bản (${result.targetVictoryPoints} điểm)`;
        console.log(`[Room] Chủ phòng đã chọn chế độ chơi phòng ${roomId}: ${modeLabel}`);
        io.to(roomId).emit('room:state', publicView);
        cb({ success: true, room: publicView, gameMode: result.gameMode, targetVictoryPoints: result.targetVictoryPoints });
      } catch (err) {
        console.error('[Room] Lỗi đổi chế độ chơi:', err);
        cb({ success: false, error: err.message || 'Không thể đổi chế độ chơi lúc này.' });
      }
    });

    // 3C5. Chọn kịch bản Seafarers (Scenario 1 hoặc Scenario 2) (Chỉ chủ phòng)
    socket.on('room:set_scenario', (data, callback) => {
      const cb = getCallback(data, callback);
      try {
        const roomId = socket.data.roomId;
        if (!roomId) {
          return cb({ success: false, error: 'Bạn chưa vào phòng.' });
        }
        const scenario = data?.scenario || 'heading_for_new_shores';
        const result = setRoomScenario(roomId, socket.id, scenario);
        if (!result.success) {
          return cb(result);
        }

        const publicView = getRoomPublicView(result.room);
        const scenarioName = result.scenario === 'the_four_islands'
          ? `Kịch bản 2: Bốn hòn đảo (${result.targetVictoryPoints} điểm)`
          : `Kịch bản 1: Heading for New Shores (${result.targetVictoryPoints} điểm)`;
        console.log(`[Room] Chủ phòng đã chọn kịch bản Seafarers phòng ${roomId}: ${scenarioName}`);
        io.to(roomId).emit('room:state', publicView);
        cb({ success: true, room: publicView, scenario: result.scenario, targetVictoryPoints: result.targetVictoryPoints });
      } catch (err) {
        console.error('[Room] Lỗi đổi kịch bản Seafarers:', err);
        cb({ success: false, error: err.message || 'Không thể đổi kịch bản lúc này.' });
      }
    });

    // 3C6. Chọn trò chơi: Catan hoặc Cờ Tỷ Phú (Chỉ chủ phòng)
    socket.on('room:set_game_type', (data, callback) => {
      const cb = getCallback(data, callback);
      try {
        const roomId = socket.data.roomId;
        if (!roomId) {
          return cb({ success: false, error: 'Bạn chưa vào phòng.' });
        }
        const gameType = data?.gameType || 'catan';
        const result = setRoomGameType(roomId, socket.id, gameType);
        if (!result.success) {
          return cb(result);
        }

        const publicView = getRoomPublicView(result.room);
        const typeLabel = result.gameType === 'monopoly' ? 'Cờ Tỷ Phú (Monopoly)' : 'Catan Classic';
        console.log(`[Room] Chủ phòng đã chọn trò chơi phòng ${roomId}: ${typeLabel}`);
        io.to(roomId).emit('room:state', publicView);
        cb({ success: true, room: publicView, gameType: result.gameType });
      } catch (err) {
        console.error('[Room] Lỗi đổi trò chơi:', err);
        cb({ success: false, error: err.message || 'Không thể đổi trò chơi lúc này.' });
      }
    });

    // 3D. Người chơi đổi màu quân cờ trong sảnh chờ
    socket.on('room:change_color', ({ colorHex }, callback) => {
      try {
        const roomId = socket.data.roomId;
        if (!roomId) {
          if (typeof callback === 'function') callback({ success: false, error: 'Bạn chưa vào phòng.' });
          return;
        }
        const result = changePlayerColor(roomId, socket.id, colorHex);
        if (!result.success) {
          if (typeof callback === 'function') callback(result);
          return;
        }
        const publicView = getRoomPublicView(result.room);
        console.log(`[Room] Người chơi ${result.player.name} (${result.player.id}) đổi sang màu ${result.player.color.name} (${result.player.color.hex}) trong phòng ${roomId}`);
        io.to(roomId).emit('room:state', publicView);
        if (typeof callback === 'function') callback({ success: true, room: publicView, player: result.player });
      } catch (err) {
        console.error('[Room] Lỗi đổi màu người chơi:', err);
        if (typeof callback === 'function') callback({ success: false, error: 'Không thể đổi màu lúc này.' });
      }
    });

    // 4. Bắt đầu ván đấu
    socket.on('game:start', (data, callback) => {
      let options = {};
      let cb = callback;
      if (typeof data === 'function') {
        cb = data;
        options = {};
      } else if (data && typeof data === 'object') {
        options = data;
      }

      const roomId = socket.data.roomId;
      const room = getRoom(roomId);
      if (!room) {
        if (typeof cb === 'function') cb({ success: false, error: 'Không tìm thấy phòng.' });
        return;
      }

      const result = startGameInRoom(roomId, socket.id, options);
      if (!result.success) {
        if (typeof cb === 'function') cb(result);
        return;
      }

      console.log(`[Game] Ván đấu trong phòng ${roomId} chính thức bắt đầu!`);
      broadcastGameState(io, room);

      if (typeof cb === 'function') cb({ success: true });
    });

    // Helper thực thi hành động Game Engine
    function handleEngineAction(actionFn, callback) {
      const roomId = socket.data.roomId;
      const playerId = socket.data.playerId;
      const room = getRoom(roomId);

      if (!room || !room.engine) {
        if (typeof callback === 'function') callback({ success: false, error: 'Ván chơi chưa bắt đầu.' });
        return;
      }

      const result = actionFn(room.engine, playerId);
      if (result.success) {
        broadcastGameState(io, room);
      }
      if (typeof callback === 'function') callback(result);
    }

    // 5. Giai đoạn khởi đầu (Setup Phase)
    socket.on('game:setup_settlement', ({ vertexId }, callback) => {
      handleEngineAction((engine, pId) => engine.setupBuildSettlement(pId, vertexId), callback);
    });

    socket.on('game:setup_road', ({ edgeId }, callback) => {
      handleEngineAction((engine, pId) => engine.setupBuildRoad(pId, edgeId), callback);
    });

    socket.on('game:setup_ship', ({ edgeId }, callback) => {
      handleEngineAction((engine, pId) => engine.setupBuildShip(pId, edgeId), callback);
    });

    // 6. Gieo xúc xắc
    socket.on('game:roll_dice', (data, callback) => {
      handleEngineAction((engine, pId) => engine.rollDice(pId), callback);
    });

    // 7. Bỏ bài khi xúc xắc ra 7
    socket.on('game:discard', ({ resources }, callback) => {
      handleEngineAction((engine, pId) => engine.discardResources(pId, resources), callback);
    });

    // 8. Di chuyển Tên cướp & Cướp Biển & Cướp tài nguyên
    socket.on('game:move_robber', ({ hexId }, callback) => {
      handleEngineAction((engine, pId) => engine.moveRobber(pId, hexId), callback);
    });

    socket.on('game:move_pirate', ({ hexId }, callback) => {
      handleEngineAction((engine, pId) => engine.movePirate(pId, hexId), callback);
    });

    socket.on('game:steal', ({ targetPlayerId }, callback) => {
      handleEngineAction((engine, pId) => engine.stealResource(pId, targetPlayerId), callback);
    });

    // Nhận thưởng tài nguyên Dòng Sông Vàng
    socket.on('game:claim_gold', ({ claimId, resources }, callback) => {
      handleEngineAction((engine, pId) => engine.claimGoldResource(pId, { claimId, resources }), callback);
    });

    // 9. Xây dựng công trình trong lượt chính
    socket.on('game:build_road', ({ edgeId }, callback) => {
      handleEngineAction((engine, pId) => engine.buildRoad(pId, edgeId), callback);
    });

    socket.on('game:build_ship', ({ edgeId }, callback) => {
      handleEngineAction((engine, pId) => engine.buildShip(pId, edgeId), callback);
    });

    socket.on('game:move_ship', ({ fromEdgeId, toEdgeId }, callback) => {
      handleEngineAction((engine, pId) => engine.moveShip(pId, fromEdgeId, toEdgeId), callback);
    });

    socket.on('game:build_settlement', ({ vertexId }, callback) => {
      handleEngineAction((engine, pId) => engine.buildSettlement(pId, vertexId), callback);
    });

    socket.on('game:build_city', ({ vertexId }, callback) => {
      handleEngineAction((engine, pId) => engine.buildCity(pId, vertexId), callback);
    });

    // 10. Thẻ phát triển (Development Cards)
    socket.on('game:buy_dev_card', (data, callback) => {
      handleEngineAction((engine, pId) => engine.buyDevCardAction(pId), callback);
    });

    socket.on('game:play_knight', (data, callback) => {
      handleEngineAction((engine, pId) => engine.playKnight(pId), callback);
    });

    socket.on('game:play_year_of_plenty', ({ res1, res2 }, callback) => {
      handleEngineAction((engine, pId) => engine.playYearOfPlenty(pId, res1, res2), callback);
    });

    socket.on('game:play_monopoly', ({ targetResource }, callback) => {
      handleEngineAction((engine, pId) => engine.playMonopoly(pId, targetResource), callback);
    });

    // 11. Giao dịch qua Cảng / Ngân hàng
    socket.on('game:trade_bank', ({ giveResource, getResource }, callback) => {
      handleEngineAction((engine, pId) => engine.tradeWithBankAction(pId, giveResource, getResource), callback);
    });

    // 12. Giao dịch giữa các người chơi
    socket.on('game:trade_offer', ({ give, receive, targetPlayerId }, callback) => {
      const room = getRoom(socket.data.roomId);
      if (!room || !room.engine) return;

      const player = room.engine.players[socket.data.playerId];
      const result = createTradeOffer(player, { give, receive, targetPlayerId });

      if (result.success) {
        room.activeTrade = result.tradeOffer;
        // Phát thông điệp đề xuất đổi bài tới đối thủ
        io.to(room.id).emit('trade:proposal', result.tradeOffer);
      }
      if (typeof callback === 'function') callback(result);
    });

    socket.on('game:trade_respond', ({ accept }, callback) => {
      const room = getRoom(socket.data.roomId);
      if (!room || !room.activeTrade || !room.engine) return;

      const pId = socket.data.playerId;
      const trade = room.activeTrade;

      if (accept) {
        // NGƯỜI B ĐỒNG Ý -> THỰC HIỆN GIAO DỊCH NGAY LẬP TỨC (KHÔNG CẦN BƯỚC XÁC NHẬN LẦN 2)
        const playerA = room.engine.players[trade.senderId];
        const playerB = room.engine.players[pId];

        if (!playerA || !playerB) {
          if (typeof callback === 'function') callback({ success: false, error: 'Người chơi không hợp lệ.' });
          return;
        }

        const result = executePlayerTrade(playerA, playerB, trade);
        if (result.success) {
          room.engine.lastPlayerTrade = {
            id: `player_trade_${Date.now()}_${Math.random()}`,
            playerAId: playerA.id,
            playerBId: playerB.id,
            give: { ...trade.give },
            receive: { ...trade.receive }
          };
          room.activeTrade = null;
          io.to(room.id).emit('trade:update', {
            status: 'COMPLETED',
            trade: { ...trade, status: 'COMPLETED' },
            partnerId: pId,
            playerAName: playerA.name,
            playerBName: playerB.name
          });
          broadcastGameState(io, room);
          if (typeof callback === 'function') callback({ success: true, completed: true });
        } else {
          if (typeof callback === 'function') callback(result);
        }
      } else {
        // NGƯỜI B TỪ CHỐI
        if (!trade.rejectedPlayerIds.includes(pId)) {
          trade.rejectedPlayerIds.push(pId);
        }

        const playerB = room.engine.players[pId];
        // Nếu là giao dịch nhắm đích danh người chơi này (targetPlayerId)
        if (trade.targetPlayerId === pId) {
          trade.status = 'CANCELLED';
          room.activeTrade = null;
          io.to(room.id).emit('trade:update', {
            status: 'REJECTED',
            trade: { ...trade, status: 'CANCELLED' },
            partnerId: pId,
            playerBName: playerB?.name || 'Đối thủ'
          });
        } else {
          // Giao dịch tới nhiều người: kiểm tra xem tất cả đối thủ đã từ chối hết chưa
          const otherPlayerIds = Object.keys(room.engine.players).filter(id => id !== trade.senderId);
          const allRejected = otherPlayerIds.every(id => trade.rejectedPlayerIds.includes(id));
          if (allRejected) {
            trade.status = 'CANCELLED';
            room.activeTrade = null;
            io.to(room.id).emit('trade:update', {
              status: 'REJECTED',
              trade: { ...trade, status: 'CANCELLED' },
              partnerId: pId,
              playerBName: playerB?.name || 'Đối thủ'
            });
          } else {
            io.to(room.id).emit('trade:update', trade);
          }
        }
        if (typeof callback === 'function') callback({ success: true, rejected: true });
      }
    });

    socket.on('game:trade_confirm', ({ partnerId }, callback) => {
      const room = getRoom(socket.data.roomId);
      if (!room || !room.activeTrade || !room.engine) return;

      const playerA = room.engine.players[socket.data.playerId];
      const playerB = room.engine.players[partnerId];

      if (!playerA || !playerB) {
        if (typeof callback === 'function') callback({ success: false, error: 'Người chơi không hợp lệ.' });
        return;
      }

      const result = executePlayerTrade(playerA, playerB, room.activeTrade);
      if (result.success) {
        room.engine.lastPlayerTrade = {
          id: `player_trade_${Date.now()}_${Math.random()}`,
          playerAId: playerA.id,
          playerBId: playerB.id,
          give: { ...room.activeTrade.give },
          receive: { ...room.activeTrade.receive }
        };
        room.activeTrade = null;
        io.to(room.id).emit('trade:update', {
          status: 'COMPLETED',
          partnerId,
          playerAName: playerA.name,
          playerBName: playerB.name
        });
        broadcastGameState(io, room);
      }
      if (typeof callback === 'function') callback(result);
    });

    socket.on('game:trade_cancel', (data, callback) => {
      const room = getRoom(socket.data.roomId);
      if (room && room.activeTrade) {
        room.activeTrade = null;
        io.to(room.id).emit('trade:update', null);
      }
      if (typeof callback === 'function') callback({ success: true });
    });

    // 13. Kết thúc lượt Catan
    socket.on('game:end_turn', (data, callback) => {
      const room = getRoom(socket.data.roomId);
      if (room && room.activeTrade) {
        room.activeTrade = null;
        io.to(room.id).emit('trade:update', null);
      }
      handleEngineAction((engine, pId) => engine.endTurn(pId), callback);
    });

    // ==========================================
    // CÁC SỰ KIỆN TRÒ CHƠI CỜ TỶ PHÚ (MONOPOLY)
    // ==========================================
    socket.on('monopoly:roll_dice', (data, callback) => {
      handleEngineAction((engine, pId) => engine.rollDice(pId), callback);
    });

    socket.on('monopoly:buy_property', (data, callback) => {
      handleEngineAction((engine, pId) => engine.buyProperty(pId), callback);
    });

    socket.on('monopoly:decline_property', (data, callback) => {
      handleEngineAction((engine, pId) => engine.declineProperty(pId), callback);
    });

    socket.on('monopoly:auction_bid', ({ amount }, callback) => {
      handleEngineAction((engine, pId) => engine.placeBid(pId, amount), callback);
    });

    socket.on('monopoly:auction_pass', (data, callback) => {
      handleEngineAction((engine, pId) => engine.passBid(pId), callback);
    });

    socket.on('monopoly:build_house', ({ spaceIndex }, callback) => {
      handleEngineAction((engine, pId) => engine.buildHouse(pId, spaceIndex), callback);
    });

    socket.on('monopoly:sell_house', ({ spaceIndex }, callback) => {
      handleEngineAction((engine, pId) => engine.sellHouse(pId, spaceIndex), callback);
    });

    socket.on('monopoly:mortgage', ({ spaceIndex }, callback) => {
      handleEngineAction((engine, pId) => engine.mortgageProperty(pId, spaceIndex), callback);
    });

    socket.on('monopoly:unmortgage', ({ spaceIndex }, callback) => {
      handleEngineAction((engine, pId) => engine.unmortgageProperty(pId, spaceIndex), callback);
    });

    socket.on('monopoly:pay_jail_fine', (data, callback) => {
      handleEngineAction((engine, pId) => engine.payJailFine(pId), callback);
    });

    socket.on('monopoly:use_jail_card', (data, callback) => {
      handleEngineAction((engine, pId) => engine.useJailCard(pId), callback);
    });

    socket.on('monopoly:pay_debt', (data, callback) => {
      handleEngineAction((engine, pId) => engine.payDebt(pId), callback);
    });

    socket.on('monopoly:declare_bankruptcy', (data, callback) => {
      handleEngineAction((engine, pId) => engine.declareBankruptcy(pId), callback);
    });

    socket.on('monopoly:trade_offer', ({ targetPlayerId, tradeData }, callback) => {
      handleEngineAction((engine, pId) => engine.createTradeOffer(pId, targetPlayerId, tradeData), callback);
    });

    socket.on('monopoly:trade_respond', ({ accept }, callback) => {
      handleEngineAction((engine, pId) => engine.respondTrade(pId, accept), callback);
    });

    socket.on('monopoly:trade_cancel', (data, callback) => {
      handleEngineAction((engine, pId) => engine.cancelTrade(pId), callback);
    });

    socket.on('monopoly:end_turn', (data, callback) => {
      handleEngineAction((engine, pId) => engine.endTurn(pId), callback);
    });

    // 14. Rời phòng & Ngắt kết nối
    socket.on('room:leave', (data, callback) => {
      const cb = getCallback(data, callback);
      const roomId = socket.data.roomId;
      if (roomId) {
        const result = leaveRoom(roomId, socket.id);
        socket.leave(roomId);
        delete socket.data.roomId;
        delete socket.data.playerId;
        delete socket.data.sessionToken;

        if (result && result.room) {
          io.to(roomId).emit('room:state', getRoomPublicView(result.room));
        }
      }
      cb({ success: true });
    });

    socket.on('disconnect', (reason) => {
      console.log(`[Socket] Ngắt kết nối: ${socket.id} (${reason})`);
      const roomId = socket.data.roomId;
      if (roomId) {
        const result = leaveRoom(roomId, socket.id);
        if (result && result.room) {
          io.to(roomId).emit('room:state', getRoomPublicView(result.room));
          if (result.room.engine) {
            broadcastGameState(io, result.room);
          }
        }
      }
    });
  });
}
