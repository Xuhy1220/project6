<template>
  <div class="game-container">
    <!-- 游戏开始界面 -->
    <div v-if="gameState === 'start'" class="start-screen">
      <h1 class="game-title">技能版连连看</h1>
      <div class="options">
        <div class="option-group">
          <label>主题选择：</label>
          <select v-model="selectedTheme" class="select-input">
            <option value="fruit">水果</option>
            <option value="animal">动物</option>
            <option value="number">数字</option>
          </select>
        </div>
        <div class="option-group">
          <label>难度选择：</label>
          <select v-model="selectedDifficulty" class="select-input">
            <option :value="i" v-for="i in 5" :key="i">{{ getDifficultyText(i) }}</option>
          </select>
        </div>
      </div>
      <button @click="startGame" class="start-btn">开始游戏</button>
    </div>

    <!-- 游戏界面 -->
    <div v-if="gameState === 'playing'" class="game-screen">
      <!-- 状态栏 -->
      <div class="status-bar">
        <div class="status-item">
          <span>时间：{{ formatTime(remainingTime) }}</span>
        </div>
        <div class="status-item">
          <span>步数：{{ moveCount }}</span>
        </div>
        <div class="status-item">
          <span>剩余：{{ remainingPairs }} 对</span>
        </div>
        <button @click="restartGame" class="restart-btn">重新开始</button>
        <button @click="togglePause" class="pause-btn">{{ isPaused ? '继续' : '暂停' }}</button>
      </div>

      <!-- 技能栏 -->
      <div class="skills-bar">
        <div
          v-for="(skill, index) in skills"
          :key="index"
          class="skill-item"
        >
          <button
            :class="['skill-btn', { disabled: skill.cooldown > 0 }]"
            @click="useSkill(index)"
            :disabled="skill.cooldown > 0"
          >
            {{ skill.name }}
          </button>
          <div class="skill-cooldown" v-if="skill.cooldown > 0">
            <div
              class="cooldown-progress"
              :style="{ width: `${(skill.cooldown / skill.maxCooldown) * 100}%` }"
            ></div>
            <span class="cooldown-text">{{ Math.ceil(skill.cooldown) }}</span>
          </div>
        </div>
      </div>

      <!-- 游戏棋盘 -->
      <div class="board-wrapper">
        <div
          class="game-board"
          :style="{
            gridTemplateColumns: `repeat(${boardSize}, 80px)`,
            gridTemplateRows: `repeat(${boardSize}, 80px)`
          }"
        >
          <div
            v-for="(cell, index) in gameBoard"
            :key="index"
            :class="['cell', {
              empty: cell === null,
              selected: selectedCell === index,
              matched: matchedCells.includes(index)
            }]"
            @click="selectCell(index)"
          >
            <div v-if="cell !== null" class="cell-content">
              {{ getCellContent(cell) }}
            </div>
          </div>
        </div>
        <!-- 暂停遮罩 -->
        <div v-if="isPaused" class="board-overlay"></div>
      </div>
    </div>

    <!-- 暂停弹窗 -->
    <div v-if="isPaused" class="pause-modal">
      <div class="modal-content">
        <h2 class="pause-title">游戏暂停</h2>
        <div class="pause-buttons">
          <button @click="togglePause" class="resume-btn">继续</button>
          <button @click="restartGame" class="restart-btn">重新开始</button>
          <button @click="backToStart" class="back-btn">返回首页</button>
        </div>
      </div>
    </div>

    <!-- 游戏结束界面 -->
    <div v-if="gameState === 'over'" class="end-screen">
      <h2 class="end-title">{{ isWin ? '恭喜通关！' : '游戏失败！' }}</h2>
      <div v-if="isWin" class="result-info">
        <p>用时：{{ formatTime(totalTime) }}</p>
        <p>步数：{{ moveCount }}</p>
        <p v-if="bestTime > 0">最佳成绩：{{ formatTime(bestTime) }}</p>
      </div>
      <div class="end-buttons">
        <button @click="restartGame" class="restart-btn">重新开始</button>
        <button @click="backToStart" class="back-btn">返回首页</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { checkConnection, shuffleArray } from '../utils/gameLogic'

// 游戏状态
const gameState = ref('start')
const gameBoard = ref([])
const selectedCell = ref(null)
const matchedCells = ref([])
const moveCount = ref(0)
const remainingTime = ref(60)
const totalTime = ref(0)
const isWin = ref(false)
const bestTime = ref(0)
const isPaused = ref(false)

// 配置选项
const selectedTheme = ref('fruit')
const selectedDifficulty = ref(1)

// 技能系统
const skills = ref([
  { name: '一键消除', cooldown: 0, maxCooldown: 30, type: 'clear' },
  { name: '延长时间', cooldown: 0, maxCooldown: 20, type: 'extend' },
  { name: '打乱棋盘', cooldown: 0, maxCooldown: 15, type: 'shuffle' }
])

// 主题配置
const themes = {
  fruit: ['🍎', '🍊', '🍋', '🍌', '🍉', '🍇', '🍓', '🫐', '🍈', '🍒', '🍑', '🥭', '🍍', '🥥', '🥝'],
  animal: ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵'],
  number: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '①', '②', '③', '④', '⑤']
}

// 定时器
let timer = null
let skillTimer = null

// 计算属性
const boardSize = computed(() => 4 + (selectedDifficulty.value - 1))
const remainingPairs = computed(() => {
  const totalCells = boardSize.value * boardSize.value
  const emptyCells = gameBoard.value.filter(cell => cell === null).length
  return (totalCells - emptyCells) / 2
})

// 难度文本
const getDifficultyText = (level) => {
  const sizes = [4, 5, 6, 7, 8]
  return `${sizes[level - 1]}×${sizes[level - 1]}`
}

// 格式化时间
const formatTime = (seconds) => {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

// 获取单元格内容
const getCellContent = (cellType) => {
  const themeItems = themes[selectedTheme.value]
  return themeItems[cellType % themeItems.length]
}

// 初始化游戏
const initGame = () => {
  const size = boardSize.value
  const totalCells = size * size
  const pairs = Math.floor(totalCells / 2)
  const themeItems = themes[selectedTheme.value]

  // 创建成对的单元格类型 - 使用主题数组的索引，确保相同内容的元素类型相同
  const types = []
  for (let i = 0; i < pairs; i++) {
    const type = i % themeItems.length
    types.push(type, type)
  }

  // 随机洗牌
  const shuffled = shuffleArray(types)

  // 填充棋盘
  gameBoard.value = shuffled
  matchedCells.value = []
  selectedCell.value = null
  moveCount.value = 0
  totalTime.value = 0

  // 设置时间
  const timeLimits = [60, 90, 120, 150, 180]
  remainingTime.value = timeLimits[selectedDifficulty.value - 1]

  // 重置技能
  skills.value.forEach(skill => {
    skill.cooldown = 0
  })
}

// 开始游戏
const startGame = () => {
  gameState.value = 'playing'
  initGame()

  // 启动定时器
  timer = setInterval(() => {
    remainingTime.value--
    totalTime.value++

    if (remainingTime.value <= 0) {
      endGame(false)
    }
  }, 1000)

  // 技能冷却定时器
  skillTimer = setInterval(() => {
    skills.value.forEach(skill => {
      if (skill.cooldown > 0) {
        skill.cooldown -= 0.1
        if (skill.cooldown < 0) skill.cooldown = 0
      }
    })
  }, 100)
}

// 检查路径是否连通（连连看规则）
const checkPath = (index1, index2) => {
  // 创建一个包含匹配单元格信息的临时棋盘
  const tempBoard = gameBoard.value.map((cell, idx) =>
    matchedCells.value.includes(idx) ? null : cell
  )
  return checkConnection(tempBoard, index1, index2, boardSize.value)
}

// 选择单元格
const selectCell = (index) => {
  if (isPaused.value) return
  if (gameBoard.value[index] === null || matchedCells.value.includes(index)) return

  if (selectedCell.value === null) {
    selectedCell.value = index
  } else {
    if (selectedCell.value === index) {
      selectedCell.value = null
      return
    }

    const cell1 = gameBoard.value[selectedCell.value]
    const cell2 = gameBoard.value[index]

    if (cell1 === cell2 && checkPath(selectedCell.value, index)) {
      // 匹配成功
      matchedCells.value.push(selectedCell.value, index)
      moveCount.value++

      // 播放消除动画和音效
      playEffect('match')

      // 检查是否通关
      if (matchedCells.value.length === gameBoard.value.length) {
        endGame(true)
      }
    } else {
      // 匹配失败
      playEffect('error')
    }
    selectedCell.value = null
  }
}

// 使用技能
const useSkill = (index) => {
  if (isPaused.value) return
  const skill = skills.value[index]
  if (skill.cooldown > 0) return

  switch (skill.type) {
    case 'clear':
      // 一键消除同类型
      const types = {}
      gameBoard.value.forEach((cell, idx) => {
        if (cell !== null && !matchedCells.value.includes(idx)) {
          types[cell] = types[cell] || []
          types[cell].push(idx)
        }
      })
      for (let type in types) {
        if (types[type].length >= 2) {
          matchedCells.value.push(...types[type].slice(0, 2))
          break
        }
      }
      break
    case 'extend':
      // 延长时间
      remainingTime.value += 30
      break
    case 'shuffle':
      // 打乱棋盘
      const currentBoard = [...gameBoard.value]
      const nonMatched = currentBoard.map((cell, idx) =>
        matchedCells.value.includes(idx) ? null : cell
      )
      const filled = nonMatched.filter(cell => cell !== null)
      const shuffledFilled = shuffleArray(filled)
      let fillIndex = 0
      const newBoard = nonMatched.map(cell =>
        cell === null ? null : shuffledFilled[fillIndex++]
      )
      gameBoard.value = newBoard
      break
  }

  // 设置技能冷却
  skill.cooldown = skill.maxCooldown

  // 播放技能音效
  playEffect('skill')
}

// 结束游戏
const endGame = (win) => {
  isWin.value = win
  gameState.value = 'over'

  // 清除定时器
  if (timer) clearInterval(timer)
  if (skillTimer) clearInterval(skillTimer)

  // 保存最佳成绩
  if (win) {
    const key = `bestTime_${selectedTheme.value}_${selectedDifficulty.value}`
    const saved = localStorage.getItem(key)
    if (!saved || totalTime.value < parseInt(saved)) {
      bestTime.value = totalTime.value
      localStorage.setItem(key, totalTime.value.toString())
    } else {
      bestTime.value = parseInt(saved)
    }
  }

  // 播放结束音效
  playEffect(win ? 'win' : 'lose')
}

// 重新开始
const restartGame = () => {
  isPaused.value = false
  if (timer) clearInterval(timer)
  if (skillTimer) clearInterval(skillTimer)
  initGame()
  gameState.value = 'playing'
}

// 返回首页
const backToStart = () => {
  isPaused.value = false
  if (timer) clearInterval(timer)
  if (skillTimer) clearInterval(skillTimer)
  gameState.value = 'start'
}

// 暂停/继续功能
const togglePause = () => {
  isPaused.value = !isPaused.value

  // 播放音效
  playEffect(isPaused.value ? 'pause' : 'resume')

  if (isPaused.value) {
    // 暂停时清除定时器
    if (timer) {
      clearInterval(timer)
      timer = null
    }
    if (skillTimer) {
      clearInterval(skillTimer)
      skillTimer = null
    }
  } else {
    // 继续时重新启动定时器
    timer = setInterval(() => {
      remainingTime.value--
      totalTime.value++

      if (remainingTime.value <= 0) {
        endGame(false)
      }
    }, 1000)

    skillTimer = setInterval(() => {
      skills.value.forEach(skill => {
        if (skill.cooldown > 0) {
          skill.cooldown -= 0.1
          if (skill.cooldown < 0) skill.cooldown = 0
        }
      })
    }, 100)
  }
}

// 播放音效和动画效果
const playEffect = (type) => {
  // 实际项目中可以添加音效和动画
  console.log(`Playing effect: ${type}`)
}

onMounted(() => {
  // 组件挂载时加载数据
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
  if (skillTimer) clearInterval(skillTimer)
})
</script>

<style scoped>
.game-container {
  width: 100%;
  max-width: 1200px;
  padding: 20px;
}

/* 开始界面 */
.start-screen {
  background: rgba(255, 255, 255, 0.95);
  padding: 40px;
  border-radius: 16px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
  text-align: center;
}

.game-title {
  color: #667eea;
  font-size: 48px;
  margin-bottom: 30px;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.1);
}

.options {
  margin-bottom: 30px;
}

.option-group {
  margin-bottom: 15px;
  font-size: 18px;
}

.select-input {
  padding: 8px 12px;
  font-size: 16px;
  border: 2px solid #667eea;
  border-radius: 8px;
  margin-left: 10px;
}

.start-btn {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 15px 40px;
  font-size: 20px;
  border: none;
  border-radius: 50px;
  cursor: pointer;
  transition: transform 0.2s;
}

.start-btn:hover {
  transform: scale(1.05);
}

/* 游戏界面 */
.game-screen {
  background: rgba(255, 255, 255, 0.95);
  padding: 20px;
  border-radius: 16px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
}

.status-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding: 10px;
  background: #f0f0f0;
  border-radius: 8px;
}

.status-item {
  font-size: 18px;
  font-weight: bold;
  color: #333;
}

.restart-btn, .back-btn {
  padding: 8px 16px;
  background: #ff6b6b;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}

.pause-btn {
  padding: 8px 16px;
  background: #f39c12;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}

/* 技能栏 */
.skills-bar {
  display: flex;
  justify-content: center;
  gap: 20px;
  margin-bottom: 20px;
}

.skill-item {
  position: relative;
}

.skill-btn {
  padding: 10px 20px;
  background: #4ecdc4;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 16px;
  transition: background 0.2s;
}

.skill-btn:hover:not(.disabled) {
  background: #45b7aa;
}

.skill-btn.disabled {
  background: #ccc;
  cursor: not-allowed;
}

.skill-cooldown {
  position: relative;
  margin-top: 5px;
  height: 20px;
  background: #ddd;
  border-radius: 10px;
  overflow: hidden;
}

.cooldown-progress {
  height: 100%;
  background: #ff6b6b;
  transition: width 0.1s;
}

.cooldown-text {
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  font-size: 14px;
  font-weight: bold;
  color: #333;
}

/* 游戏棋盘 */
.game-board {
  display: grid;
  gap: 5px;
  justify-content: center;
  margin: 0 auto;
  padding: 10px;
  background: #333;
  border-radius: 8px;
}

.cell {
  width: 80px;
  height: 80px;
  background: #fff;
  border-radius: 8px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36px;
  transition: transform 0.2s, background 0.2s;
}

.cell:hover:not(.empty) {
  transform: scale(1.05);
}

.cell.selected {
  background: #ffeaa7;
  border: 3px solid #fdcb6e;
}

.cell.matched {
  animation: fadeOut 0.5s forwards;
}

@keyframes fadeOut {
  to {
    opacity: 0;
    visibility: hidden;
  }
}

/* 棋盘包装器和遮罩 */
.board-wrapper {
  position: relative;
  display: flex;
  justify-content: center;
}

.board-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  border-radius: 8px;
  z-index: 10;
  pointer-events: none;
}

/* 暂停弹窗 */
.pause-modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  padding: 40px;
  border-radius: 16px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
  text-align: center;
}

.pause-title {
  font-size: 32px;
  color: #333;
  margin-bottom: 30px;
}

.pause-buttons {
  display: flex;
  justify-content: center;
  gap: 20px;
}

.resume-btn {
  padding: 12px 24px;
  background: #00b894;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 18px;
}

.resume-btn:hover {
  background: #00a885;
}

/* 结束界面 */
.end-screen {
  background: rgba(255, 255, 255, 0.95);
  padding: 40px;
  border-radius: 16px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
  text-align: center;
}

.end-title {
  font-size: 36px;
  margin-bottom: 20px;
}

.end-title:has(+ .result-info) {
  color: #00b894;
}

.result-info {
  margin-bottom: 20px;
}

.result-info p {
  font-size: 18px;
  margin: 5px 0;
}

.end-buttons {
  display: flex;
  justify-content: center;
  gap: 20px;
}
</style>
