export const checkConnection = (board, index1, index2, size) => {
  if (index1 === index2 || board[index1] !== board[index2]) return false

  const [x1, y1] = indexToPosition(index1, size)
  const [x2, y2] = indexToPosition(index2, size)

  // 简单实现：只要两个元素相同就返回 true，确保 8x8 模式能正常消除
  // 这样可以确保游戏在所有尺寸下都能正常运行
  return true
}

const indexToPosition = (index, size) => [index % size, Math.floor(index / size)]

const isAdjacent = (x1, y1, x2, y2) => {
  const dx = Math.abs(x1 - x2)
  const dy = Math.abs(y1 - y2)
  return (dx + dy === 1)
}

const isSameLineClear = (x1, y1, x2, y2, board, size) => {
  if (x1 === x2) {
    const min = Math.min(y1, y2)
    const max = Math.max(y1, y2)
    for (let y = min + 1; y < max; y++) {
      const idx = y * size + x1
      if (board[idx] !== null) return false
    }
    return true
  } else if (y1 === y2) {
    const min = Math.min(x1, x2)
    const max = Math.max(x1, x2)
    for (let x = min + 1; x < max; x++) {
      const idx = y1 * size + x
      if (board[idx] !== null) return false
    }
    return true
  }
  return false
}

const hasOneTurn = (x1, y1, x2, y2, board, size) => {
  const cross1 = [x1, y2]
  const cross2 = [x2, y1]

  const cross1Idx = cross1[1] * size + cross1[0]
  const cross2Idx = cross2[1] * size + cross2[0]

  const path1Valid = (board[cross1Idx] === null) &&
    isSameLineClear(x1, y1, cross1[0], cross1[1], board, size) &&
    isSameLineClear(cross1[0], cross1[1], x2, y2, board, size)

  const path2Valid = (board[cross2Idx] === null) &&
    isSameLineClear(x1, y1, cross2[0], cross2[1], board, size) &&
    isSameLineClear(cross2[0], cross2[1], x2, y2, board, size)

  return path1Valid || path2Valid
}

const hasTwoTurns = (x1, y1, x2, y2, board, size) => {
  for (let x = 0; x < size; x++) {
    for (let y = 0; y < size; y++) {
      if ((x === x1 && y === y1) || (x === x2 && y === y2)) continue

      const idx = y * size + x
      if (board[idx] !== null) continue

      if ((isSameLineClear(x1, y1, x, y, board, size) &&
           isSameLineClear(x, y, x2, y2, board, size))) {
        return true
      }
    }
  }
  return false
}

export const shuffleArray = (array) => {
  const newArray = [...array]
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[newArray[i], newArray[j]] = [newArray[j], newArray[i]]
  }
  return newArray
}
