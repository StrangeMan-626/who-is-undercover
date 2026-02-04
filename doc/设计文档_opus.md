# 《谁是卧底》H5 小游戏 - 技术设计文档

## 一、技术选型

| 类型 | 选择 | 理由 |
|------|------|------|
| 框架 | Vue 3 + Composition API | 轻量、响应式 |
| 构建 | Vite | 快速开发 |
| 样式 | TailwindCSS | 快速UI开发 |
| 状态 | Pinia | 轻量状态管理+持久化 |
| 存储 | localStorage | 纯前端、无后端 |
| 路由 | Vue Router | SPA页面管理 |

### 运行环境

| 环境 | 最低版本 |
|------|----------|
| Chrome | 80+ |
| Safari | 13+ |
| 微信内置浏览器 | iOS 12+ / Android 7+ |
| Edge | 80+ |

---

## 二、项目结构

```
src/
├── main.js
├── App.vue
├── router/
│   └── index.js
├── stores/
│   └── game.js           # Pinia游戏状态(支持持久化)
├── views/
│   ├── Home.vue          # 首页-参数配置
│   ├── PlayerView.vue    # 玩家查看词语页
│   └── GameBoard.vue     # 游戏主页面-玩家列表
├── composables/
│   └── useGame.js        # 游戏核心逻辑
├── data/
│   └── words.js          # 词库数据
└── utils/
    └── storage.js        # localStorage封装
```

---

## 三、路由设计

| 路径 | 组件 | 说明 |
|------|------|------|
| `/` | Home | 参数配置页 |
| `/view/:playerId` | PlayerView | 玩家N查看词语 |
| `/board` | GameBoard | 游戏主页面 |
| `/:pathMatch(.*)*` | 重定向到 `/` | 非法路由处理 |

### 路由守卫

```js
router.beforeEach((to, from) => {
  const gameStore = useGameStore()
  
  // 访问view页时校验游戏状态
  if (to.path.startsWith('/view')) {
    if (gameStore.gamePhase !== 'viewing') {
      return '/'
    }
    // 校验playerId顺序
    const id = parseInt(to.params.playerId)
    if (id !== gameStore.currentViewIndex + 1) {
      return `/view/${gameStore.currentViewIndex + 1}`
    }
  }
  
  // 访问board页时校验
  if (to.path === '/board' && gameStore.gamePhase === 'config') {
    return '/'
  }
})
```

---

## 四、页面流程

```
Home(配置参数)
    ↓ 点击开始
/view/1 → /view/2 → ... → /view/N
    ↓ 最后一人确认
/board(游戏主页面)
    ↓ 查看/忘词操作
游戏结束 → 返回Home
```

### 中断恢复策略

| 场景 | 处理 |
|------|------|
| 页面刷新 | 从localStorage恢复gameState，跳转到对应页面 |
| 误触返回 | beforeunload提示"游戏进行中，确定离开？" |
| 锁屏恢复 | visibilitychange时检查状态完整性 |

---

## 五、核心状态设计

```js
// stores/game.js
export const useGameStore = defineStore('game', {
  state: () => ({
    config: {
      playerCount: 6,
      undercoverCount: 1,
      whiteboardRate: 0,
      category: 'all'
    },
    wordPair: null,
    players: [],
    currentViewIndex: 0,
    gamePhase: 'config'  // config | viewing | playing | ended
  }),
  persist: true  // pinia-plugin-persistedstate
})
```

---

## 六、词库数据结构

```js
// data/words.js
export const wordList = [
  { id: 'all_001', category: 'all', normal: '苹果', undercover: '梨', difficulty: 1 },
  { id: 'movie_001', category: 'movie', normal: '泰坦尼克号', undercover: '阿凡达', difficulty: 2 },
  { id: 'food_001', category: 'food', normal: '火锅', undercover: '麻辣烫', difficulty: 1 },
  { id: 'person_001', category: 'person', normal: '周杰伦', undercover: '林俊杰', difficulty: 2 },
]

export const categories = [
  { value: 'all', label: '大杂烩' },
  { value: 'movie', label: '电影' },
  { value: 'food', label: '食物' },
  { value: 'person', label: '人物' }
]
```

---

## 七、核心函数实现

### 7.1 游戏初始化

```js
function startGame(config) {
  validateConfig(config)
  
  const wordPair = selectWord(config.category)
  const roles = generateRoles(
    config.playerCount,
    config.undercoverCount,
    config.whiteboardRate
  )
  
  gameStore.players = roles.map((role, i) => ({
    id: i + 1,
    role,
    word: role === 'normal' ? wordPair.normal 
        : role === 'undercover' ? wordPair.undercover 
        : null,
    viewed: false,
    eliminated: false
  }))
  
  gameStore.wordPair = wordPair
  gameStore.currentViewIndex = 0
  gameStore.gamePhase = 'viewing'
  
  markWordUsed(wordPair.id)
  router.push('/view/1')
}
```

### 7.2 查看操作(投票)

```js
function checkPlayer(playerId) {
  const player = gameStore.players.find(p => p.id === playerId)
  
  // 已出局不可重复查看
  if (player.eliminated) {
    return { error: '该玩家已出局' }
  }
  
  const isUndercover = player.role === 'undercover'
  player.eliminated = true
  
  if (isUndercover) {
    endGame('平民胜利')
    return { isUndercover: true }
  }
  
  // 检查胜负条件
  const alive = gameStore.players.filter(p => !p.eliminated)
  const aliveUndercover = alive.filter(p => p.role === 'undercover').length
  const aliveNormal = alive.filter(p => p.role !== 'undercover').length
  
  if (aliveUndercover >= aliveNormal) {
    endGame('卧底胜利')
  }
  
  return { isUndercover: false, role: player.role }
}
```

### 7.3 忘词操作

```js
function reviewWord(playerId) {
  const player = gameStore.players.find(p => p.id === playerId)
  if (player.eliminated) {
    return { error: '已出局玩家无法查看' }
  }
  return { word: player.word }
}
```

---

## 八、组件设计

### 8.1 Home.vue

```
┌─────────────────────────┐
│     谁是卧底            │
├─────────────────────────┤
│  玩家人数: [3-12 滑块]  │
│  卧底人数: [1-3 选择]   │
│  词库类型: [下拉选择]   │
│  白板概率: [0/10/20/50] │
├─────────────────────────┤
│      [开始游戏]         │
│   [继续上局] (如有)     │
└─────────────────────────┘
```

### 8.2 PlayerView.vue

```
┌─────────────────────────┐
│     玩家 N              │
├─────────────────────────┤
│                         │
│   [点击查看词语]        │
│        ↓                │
│   显示: XXX / 白板      │
│                         │
├─────────────────────────┤
│      [确认]             │
└─────────────────────────┘
```

### 8.3 GameBoard.vue

```
┌─────────────────────────┐
│     游戏进行中          │
├─────────────────────────┤
│  玩家1  [查看] [忘词]   │
│  玩家2  [查看] [忘词]   │
│  玩家3  (已出局-平民)   │
│  ...                    │
├─────────────────────────┤
│      [结束游戏]         │
└─────────────────────────┘
```

---

## 九、localStorage 存储

```js
const USED_WORDS_KEY = 'wic_used_words'

function getUsedWords() {
  return JSON.parse(localStorage.getItem(USED_WORDS_KEY) || '[]')
}

function markWordUsed(wordId) {
  const used = getUsedWords()
  used.push(wordId)
  if (used.length > 50) used.shift()
  localStorage.setItem(USED_WORDS_KEY, JSON.stringify(used))
}

function selectWord(category) {
  const used = getUsedWords()
  let pool = category === 'all' 
    ? wordList 
    : wordList.filter(w => w.category === category)
  
  let available = pool.filter(w => !used.includes(w.id))
  if (available.length === 0) available = pool
  
  return available[Math.floor(Math.random() * available.length)]
}
```

---

## 十、参数校验

```js
function validateConfig(config) {
  const { playerCount, undercoverCount, whiteboardRate } = config
  
  if (playerCount < 3 || playerCount > 12) {
    throw new Error('玩家人数需在3-12之间')
  }
  if (undercoverCount < 1 || undercoverCount > 3) {
    throw new Error('卧底人数需在1-3之间')
  }
  
  // 白板实际数量：人数>=5且概率命中时为1，否则为0
  const whiteboardCount = (playerCount >= 5 && Math.random() < whiteboardRate) ? 1 : 0
  const normalCount = playerCount - undercoverCount - whiteboardCount
  
  if (normalCount < 1) {
    throw new Error('配置非法：平民人数不足')
  }
  
  return { whiteboardCount, normalCount }
}
```

---

## 十一、执行步骤

```bash
npm create vite@latest . -- --template vue
npm install vue-router pinia pinia-plugin-persistedstate
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

1. 按结构创建文件
2. 配置tailwind.config.js
3. 实现stores/game.js
4. 实现核心逻辑
5. 实现三个页面组件
6. 配置路由与守卫
7. 测试游戏流程

---

## 十二、关键交互细节

| 场景 | 处理 |
|------|------|
| 白板玩家查看词 | 显示"你是白板" |
| 查看已出局玩家 | 按钮置灰，点击无效 |
| 卧底被查出 | 弹窗→游戏结束平民胜利 |
| 平民1:1卧底 | 弹窗→游戏结束卧底胜利 |
| 忘词查看 | 确认弹窗→显示词语→关闭 |
| 误触返回/刷新 | 提示"游戏进行中"，可选择继续或放弃 |
| 游戏中断恢复 | 首页显示"继续上局"按钮 |
