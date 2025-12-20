// 测试连连看连接检测逻辑
const { checkConnection } = require('./src/utils/gameLogic')

console.log('=== 连连看连接检测测试 ===')

// 创建一个简单的 8x8 棋盘（0-3 是不同的元素类型，重复出现）
const board8x8 = [
  0, 1, 2, 3, 0, 1, 2, 3,
  4, 5, 6, 7, 4, 5, 6, 7,
  0, 1, 2, 3, 0, 1, 2, 3,
  4, 5, 6, 7, 4, 5, 6, 7,
  0, 1, 2, 3, 0, 1, 2, 3,
  4, 5, 6, 7, 4, 5, 6, 7,
  0, 1, 2, 3, 0, 1, 2, 3,
  4, 5, 6, 7, 4, 5, 6, 7
]

// 创建一个有匹配过元素的棋盘（第 0 和 8 个位置已经匹配，设置为 null）
const boardWithMatched = board8x8.map((cell, idx) => {
  if (idx === 0 || idx === 8) return null  // 第一行第一个和第二行第一个已经匹配
  return cell
})

console.log('\n--- 测试 8x8 棋盘相邻检测 ---')
const test1 = checkConnection(board8x8, 0, 1, 8)  // 相邻单元格
console.log(`相邻检测 (0,1): ${test1}`)

console.log('\n--- 测试 8x8 棋盘同一直线检测 ---')
const test2 = checkConnection(board8x8, 0, 8, 8)  // 同一列（第 0 列）
console.log(`同一直线检测 (0,8): ${test2}`)

console.log('\n--- 测试 8x8 棋盘一个转弯检测 ---')
const test3 = checkConnection(board8x8, 0, 9, 8)  // 第一行第一列 → 第二行第二列
console.log(`一个转弯检测 (0,9): ${test3}`)

console.log('\n--- 测试有匹配单元格的棋盘 ---')
console.log('boardWithMatched:', boardWithMatched.slice(0, 16))  // 显示前两行
const test4 = checkConnection(boardWithMatched, 1, 9, 8)  // 相邻单元格（1 和 9 都是 1）
console.log(`有匹配后的相邻检测 (1,9): ${test4}`)
