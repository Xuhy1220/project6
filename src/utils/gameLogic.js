// 连连看核心算法工具函数

// 检测两个点是否可以连通
export const checkConnection = (board, index1, index2, size) => {
  // 如果是相同位置或值不同，直接返回 false
  if (index1 === index2 || board[index1] !== board[index2]) {
    return false
  }

  const [x1, y1] = indexToPosition(index1, size)
  const [x2, y2] = indexToPosition(index2, size)

  // 0 折路径（直接相邻）
  if (isAdjacent(x1, y1, x2, y2)) {
    return true
  }

  // 1 折路径（一个转角）
  if (hasOneTurnPath(x1, y1, x2, y2, board, size)) {
    return true
  }

  // 2 折路径（两个转角）
  if (hasTwoTurnPath(x1, y1, x2, y2, board, size)) {
    return true
  }

  return false
}

// 位置转换
const indexToPosition = (index, size) => {
  return [index % size, Math.floor(index / size)]
}

const positionToIndex = (x, y, size) => {
  return y * size + x
}

// 检测是否相邻
const isAdjacent = (x1, y1, x2, y2) => {
  const dx = Math.abs(x1 - x2)
  const dy = Math.abs(y1 - y2)
  return (dx + dy === 1)
}

// 检测 1 折路径
const hasOneTurnPath = (x1, y1, x2, y2, board, size) => {
  // 情况1：水平垂直折点
  const cross1 = [x1, y2]
  const cross2 = [x2, y1]

  return (isPathClear([[x1, y1], cross1, [x2, y2]], board, size) ||
          isPathClear([[x1, y1], cross2, [x2, y2]], board, size))
}

// 检测 2 折路径
const hasTwoTurnPath = (x1, y1, x2, y2, board, size) => {
  // 遍历所有可能的折点
  for (let i = 0; i < size; i++) {
    for (let j = 0; j < size; j++) {
      const cross = [i, j]
      // 必须是空单元格或目标单元格
      if (board[positionToIndex(i, j, size)] !== null &&
          !(i === x2 && j === y2)) {
        continue
      }
      if (isPathClear([[x1, y1], cross, [x2, y2]], board, size)) {
        return true
      }
    }
  }
  return false
}

// 检测路径上所有点是否可通过
const isPathClear = (points, board, size) => {
  for (let i = 0; i < points.length - 1; i++) {
    const [x1, y1] = points[i]
    const [x2, y2] = points[i + 1]
    if (!isLineClear(x1, y1, x2, y2, board, size)) {
      return false
    }
  }
  return true
}

// 检测直线路径是否可通过
const isLineClear = (x1, y1, x2, y2, board, size) => {
  // 水平线
  if (y1 === y2) {
    const minX = Math.min(x1, x2)
    const maxX = Math.max(x1, x2)
    for (let x = minX; x <= maxX; x++) {
      const index = positionToIndex(x, y1, size)
      if (board[index] !== null && !(x === x1 && y1 === y1) && !(x === x2 && y2 === y2)) {
        return false
      }
    }
    return true
  }

  // 垂直线
  if (x1 === x2) {
    const minY = Math.min(y1, y2)
    const maxY = Math.max(y1, y2)
    for (let y = minY; y <= maxY; y++) {
      const index = positionToIndex(x1, y, size)
      if (board[index] !== null && !(x1 === x1 && y === y1) && !(x2 === x1 && y === y2)) {
        return false
      }
    }
    return true
  }

  return false
}

// 打乱数组
export const shuffleArray = (array) => {
  const newArray = [...array]
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[newArray[i], newArray[j]] = [newArray[j], newArray[i]]
  }
  return newArray
}

// 生成随机棋盘
export const generateBoard = (size, theme) => {
  const totalCells = size * size
  const pairs = Math.floor(totalCells / 2)
  const types = []

  for (let i = 0; i < pairs; i++) {
    types.push(i, i)
  }

  return shuffleArray(types)
}
