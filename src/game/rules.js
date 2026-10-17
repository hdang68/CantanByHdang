/**
 * PURE GAME ENGINE - RULES & PLACEMENT VALIDATIONS
 */

import { BUILDING_COSTS, canAfford } from './resources.js';
import { isSeaEdge, isEdgeBlockedByPirate } from './board.js';

export const PIECE_LIMITS = {
  roads: 15,
  settlements: 5,
  cities: 4,
  ships: 15
};

/**
 * Thẩm định tính hợp lệ khi xây Khu định cư (Settlement)
 */
export function validateSettlementPlacement(board, vertexId, playerId, { isSetupPhase = false } = {}) {
  const vertex = board.vertices[vertexId];
  if (!vertex) {
    return { valid: false, error: 'Đỉnh không tồn tại trên bàn cờ.' };
  }

  // 1. Đỉnh phải chưa có công trình nào
  if (vertex.building !== null) {
    return { valid: false, error: 'Đỉnh này đã có công trình.' };
  }

  // 2. Quy tắc khoảng cách (Distance Rule):
  // Không được có bất kỳ công trình nào tại các đỉnh kề trực tiếp (khoảng cách tối thiểu 2 cạnh)
  for (const neighborVId of vertex.adjacentVertexIds) {
    const neighborVertex = board.vertices[neighborVId];
    if (neighborVertex && neighborVertex.building !== null) {
      return { valid: false, error: 'Vi phạm quy tắc khoảng cách: Quá gần một công trình khác (phải cách ít nhất 2 cạnh).' };
    }
  }

  // 3. Quy tắc kết nối đường mạng (Network Connectivity)
  if (!isSetupPhase) {
    // Trong lượt thông thường, khu định cư mới bắt buộc phải nối vào ít nhất 1 con đường hoặc con tàu của chính người chơi
    const hasConnectingRoute = vertex.adjacentEdgeIds.some(edgeId => {
      const edge = board.edges[edgeId];
      return edge && ((edge.road && edge.road.playerId === playerId) || (edge.ship && edge.ship.playerId === playerId));
    });

    if (!hasConnectingRoute) {
      return { valid: false, error: 'Khu định cư mới phải nối liền với ít nhất một con đường hoặc tuyến tàu của bạn.' };
    }
  }

  return { valid: true };
}

/**
 * Thẩm định tính hợp lệ khi nâng cấp Thành phố (City)
 */
export function validateCityPlacement(board, vertexId, playerId) {
  const vertex = board.vertices[vertexId];
  if (!vertex) {
    return { valid: false, error: 'Đỉnh không tồn tại trên bàn cờ.' };
  }

  // Phải nâng cấp từ một khu định cư của chính người chơi
  if (!vertex.building) {
    return { valid: false, error: 'Chỉ có thể nâng cấp Thành phố từ một Khu định cư hiện có.' };
  }

  if (vertex.building.playerId !== playerId) {
    return { valid: false, error: 'Bạn không thể nâng cấp công trình của đối thủ.' };
  }

  if (vertex.building.type !== 'settlement') {
    return { valid: false, error: 'Công trình tại đỉnh này đã là Thành phố rồi.' };
  }

  return { valid: true };
}

/**
 * Thẩm định tính hợp lệ khi xây Đường (Road)
 */
export function validateRoadPlacement(board, edgeId, playerId, { isSetupPhase = false, setupSettlementVertexId = null } = {}) {
  const edge = board.edges[edgeId];
  if (!edge) {
    return { valid: false, error: 'Cạnh không tồn tại trên bàn cờ.' };
  }

  // 1. Cạnh phải chưa có đường hoặc tàu
  if (edge.road !== null || edge.ship !== null) {
    return { valid: false, error: 'Cạnh này đã có người xây đường hoặc tàu.' };
  }

  // 2. Không được xây đường giữa biển (chỉ xây trên đất liền hoặc ven bờ biển)
  const hasLand = edge.adjacentHexIds.some(hId => {
    const t = board.hexes[hId]?.terrain;
    return t && t !== 'sea';
  });
  if (!hasLand) {
    return { valid: false, error: 'Đường bộ không thể xây giữa biển. Hãy đóng tàu thay vì làm đường.' };
  }

  // 3. Trong giai đoạn khởi đầu (Setup Phase)
  if (isSetupPhase) {
    if (!setupSettlementVertexId) {
      return { valid: false, error: 'Không xác định được khu định cư vừa đặt trong giai đoạn khởi đầu.' };
    }
    // Đường khởi đầu bắt buộc phải gắn trực tiếp vào khu định cư vừa đặt
    if (!edge.vertexIds.includes(setupSettlementVertexId)) {
      return { valid: false, error: 'Đường khởi đầu phải nối trực tiếp vào Khu định cư vừa xây.' };
    }
    return { valid: true };
  }

  // 4. Trong lượt chơi thông thường (Main Phase)
  // Đường phải nối vào:
  // a) Công trình của chính người chơi tại một trong 2 đầu đỉnh
  // b) Hoặc một con đường khác của người chơi tại một trong 2 đầu đỉnh,
  //    NHƯNG đỉnh đó KHÔNG ĐƯỢC CÓ CÔNG TRÌNH CỦA ĐỐI THỦ (công trình đối thủ chặn dòng đường).
  let isConnected = false;

  for (const vId of edge.vertexIds) {
    const vertex = board.vertices[vId];
    if (!vertex) continue;

    // Trường hợp a: Đỉnh có công trình của chính mình
    if (vertex.building && vertex.building.playerId === playerId) {
      isConnected = true;
      break;
    }

    // Trường hợp đối thủ có công trình ở đỉnh này -> Bị chặn, không thể nối qua
    if (vertex.building && vertex.building.playerId !== playerId) {
      continue;
    }

    // Trường hợp b: Đỉnh không có công trình đối thủ, kiểm tra các cạnh kề đỉnh đó có đường của mình không
    const hasAdjacentRoad = vertex.adjacentEdgeIds.some(adjEdgeId => {
      if (adjEdgeId === edgeId) return false;
      const adjEdge = board.edges[adjEdgeId];
      return adjEdge && adjEdge.road && adjEdge.road.playerId === playerId;
    });

    if (hasAdjacentRoad) {
      isConnected = true;
      break;
    }
  }

  if (!isConnected) {
    return { valid: false, error: 'Đường mới phải nối liền với mạng lưới đường hoặc công trình hiện có của bạn.' };
  }

  return { valid: true };
}

/**
 * Thẩm định tính hợp lệ khi đóng Tàu (Ship) trong Catan Seafarers
 */
export function validateShipPlacement(board, edgeId, playerId, { isSetupPhase = false, setupSettlementVertexId = null } = {}) {
  const edge = board.edges[edgeId];
  if (!edge) {
    return { valid: false, error: 'Cạnh không tồn tại trên bàn cờ.' };
  }

  // 1. Cạnh phải chưa có đường hoặc tàu
  if (edge.road !== null || edge.ship !== null) {
    return { valid: false, error: 'Cạnh này đã có người xây đường hoặc đóng tàu.' };
  }

  // 2. Tàu chỉ được đặt trên biển hoặc ven biển (không được đặt sâu trong đất liền)
  if (!isSeaEdge(board, edgeId)) {
    return { valid: false, error: 'Tàu thuyền chỉ có thể đặt ở biển hoặc ven biển, không được đặt sâu trong đất liền.' };
  }

  // 3. Không được đóng tàu trên cạnh bị Cướp Biển phong tỏa
  if (isEdgeBlockedByPirate(board, edgeId)) {
    return { valid: false, error: 'Cạnh này đang bị Cướp Biển phong tỏa, không thể đóng tàu.' };
  }

  // 4. Trong giai đoạn khởi đầu (Setup Phase)
  if (isSetupPhase) {
    if (!setupSettlementVertexId) {
      return { valid: false, error: 'Không xác định được khu định cư vừa đặt trong giai đoạn khởi đầu.' };
    }
    // Tàu khởi đầu bắt buộc phải gắn trực tiếp vào khu định cư vừa đặt
    if (!edge.vertexIds.includes(setupSettlementVertexId)) {
      return { valid: false, error: 'Tàu khởi đầu phải nối trực tiếp vào Khu định cư vừa xây.' };
    }
    return { valid: true };
  }

  // 5. Trong lượt chơi thông thường (Main Phase)
  // Tàu phải nối vào:
  // a) Công trình của chính người chơi tại một trong 2 đầu đỉnh
  // b) Hoặc một con tàu khác của người chơi tại một trong 2 đầu đỉnh,
  //    NHƯNG đỉnh đó KHÔNG ĐƯỢC CÓ CÔNG TRÌNH CỦA ĐỐI THỦ (công trình đối thủ chặn dòng tàu).
  // Chú ý: Tàu KHÔNG THỂ nối trực tiếp với đường bộ nếu không qua Khu định cư / Thành phố của người chơi.
  let isConnected = false;

  for (const vId of edge.vertexIds) {
    const vertex = board.vertices[vId];
    if (!vertex) continue;

    // Trường hợp a: Đỉnh có công trình của chính mình
    if (vertex.building && vertex.building.playerId === playerId) {
      isConnected = true;
      break;
    }

    // Trường hợp đối thủ có công trình ở đỉnh này -> Bị chặn
    if (vertex.building && vertex.building.playerId !== playerId) {
      continue;
    }

    // Trường hợp b: Đỉnh không có công trình đối thủ, kiểm tra các cạnh kề đỉnh đó có tàu của mình không
    const hasAdjacentShip = vertex.adjacentEdgeIds.some(adjEdgeId => {
      if (adjEdgeId === edgeId) return false;
      const adjEdge = board.edges[adjEdgeId];
      return adjEdge && adjEdge.ship && adjEdge.ship.playerId === playerId;
    });

    if (hasAdjacentShip) {
      isConnected = true;
      break;
    }
  }

  if (!isConnected) {
    return { valid: false, error: 'Tàu mới phải nối liền với tuyến tàu hoặc khu định cư ven biển của bạn.' };
  }

  return { valid: true };
}

/**
 * Kiểm tra xem một con tàu có phải là "Tàu Mở" (ở đầu cuối của một tuyến hàng hải mở) hay không
 */
export function isOpenShip(board, edgeId, playerId) {
  const edge = board.edges[edgeId];
  if (!edge || !edge.ship || edge.ship.playerId !== playerId) return false;

  // Kiểm tra 2 đầu đỉnh của cạnh
  for (const vId of edge.vertexIds) {
    const vertex = board.vertices[vId];
    if (!vertex) continue;

    // Nếu đầu này có công trình của mình -> Không phải đầu mở tự do
    const hasPlayerBuilding = vertex.building && vertex.building.playerId === playerId;
    if (hasPlayerBuilding) continue;

    // Kiểm tra xem đầu này có con tàu nào khác của mình kề vào không
    const hasOtherPlayerShip = vertex.adjacentEdgeIds.some(adjId => {
      if (adjId === edgeId) return false;
      const adjEdge = board.edges[adjId];
      return adjEdge && adjEdge.ship && adjEdge.ship.playerId === playerId;
    });

    // Nếu đầu này không có công trình của mình và cũng không có con tàu nào khác của mình -> Đây là đầu mở!
    if (!hasOtherPlayerShip) {
      return true;
    }
  }

  return false;
}

/**
 * Thẩm định tính hợp lệ khi di chuyển Tàu (Move Ship)
 */
export function validateShipMovement(board, fromEdgeId, toEdgeId, playerId, { shipMovedThisTurn = false } = {}) {
  if (shipMovedThisTurn) {
    return { valid: false, error: 'Bạn chỉ được di chuyển tối đa 1 chiếc tàu mỗi lượt.' };
  }

  if (fromEdgeId === toEdgeId) {
    return { valid: false, error: 'Vị trí mới phải khác vị trí hiện tại của tàu.' };
  }

  const fromEdge = board.edges[fromEdgeId];
  if (!fromEdge || !fromEdge.ship) {
    return { valid: false, error: 'Không có tàu tại vị trí xuất phát.' };
  }

  if (fromEdge.ship.playerId !== playerId) {
    return { valid: false, error: 'Bạn chỉ có thể di chuyển tàu của chính mình.' };
  }

  if (fromEdge.ship.builtThisTurn) {
    return { valid: false, error: 'Không được di chuyển con tàu vừa mới đóng trong lượt này.' };
  }

  if (isEdgeBlockedByPirate(board, fromEdgeId)) {
    return { valid: false, error: 'Tàu đang ở vị trí bị Cướp Biển phong tỏa, không thể di chuyển.' };
  }

  if (!isOpenShip(board, fromEdgeId, playerId)) {
    return { valid: false, error: 'Chỉ có thể di chuyển con tàu nằm ở ngoài cùng của một tuyến hàng hải mở.' };
  }

  // Tạm thời nhấc con tàu ra để kiểm tra tính hợp lệ tại vị trí đích
  const tempShip = fromEdge.ship;
  fromEdge.ship = null;

  const placementValidation = validateShipPlacement(board, toEdgeId, playerId, { isSetupPhase: false });

  // Đặt lại con tàu về vị trí cũ trước khi trả kết quả
  fromEdge.ship = tempShip;

  if (!placementValidation.valid) {
    return { valid: false, error: placementValidation.error };
  }

  return { valid: true };
}

/**
 * Tính toán tỷ lệ giao dịch tốt nhất (Trade Ratios) của người chơi với Ngân hàng/Cảng
 */
export function getPlayerTradeRatios(board, playerId) {
  // Mặc định tỷ lệ ngân hàng cơ bản là 4:1 cho tất cả 5 loại
  const ratios = {
    wood: 4,
    clay: 4,
    sheep: 4,
    wheat: 4,
    ore: 4
  };

  // Quét các đỉnh có công trình thuộc sở hữu của người chơi
  Object.values(board.vertices).forEach(vertex => {
    if (vertex.building && vertex.building.playerId === playerId && vertex.port) {
      const port = vertex.port;
      if (port.type === 'generic') {
        // Cảng 3:1 tổng quát áp dụng cho mọi tài nguyên có tỷ lệ > 3
        Object.keys(ratios).forEach(res => {
          ratios[res] = Math.min(ratios[res], 3);
        });
      } else if (port.resource && ratios[port.resource] > 2) {
        // Cảng chuyên biệt 2:1 cho đúng loại tài nguyên đó
        ratios[port.resource] = 2;
      }
    }
  });

  return ratios;
}

/**
 * Thẩm định giao dịch với Ngân hàng / Cảng (Maritime Trade)
 */
export function validateBankTrade(board, playerId, playerResources, bank, giveResource, getResource) {
  if (!giveResource || !getResource) {
    return { valid: false, error: 'Vui lòng chọn tài nguyên đưa ra và nhận về.' };
  }

  if (giveResource === getResource) {
    return { valid: false, error: 'Không thể đổi lấy cùng một loại tài nguyên.' };
  }

  if (bank[getResource] <= 0) {
    return { valid: false, error: `Ngân hàng đã hết tài nguyên ${getResource}.` };
  }

  const ratios = getPlayerTradeRatios(board, playerId);
  const requiredAmount = ratios[giveResource];

  if ((playerResources[giveResource] || 0) < requiredAmount) {
    return { valid: false, error: `Bạn cần ${requiredAmount} ${giveResource} để đổi 1 ${getResource}.` };
  }

  return { valid: true, cost: requiredAmount };
}
