import { useRouter } from 'vue-router'
import { useGameStore } from '../stores/game'
import { wordList } from '../data/words'
import { getUsedWords, markWordUsed } from '../utils/storage'

export function useGame() {
  const router = useRouter()
  const gameStore = useGameStore()

  function secureRandom(max) {
    const arr = new Uint32Array(1)
    crypto.getRandomValues(arr)
    return arr[0] % max
  }

  function shuffle(array) {
    const arr = [...array]
    for (let i = arr.length - 1; i > 0; i--) {
      const j = secureRandom(i + 1)
      ;[arr[i], arr[j]] = [arr[j], arr[i]]
    }
    return arr
  }

  function selectWord(category) {
    const used = getUsedWords()
    let pool = category === 'all' ? wordList : wordList.filter(w => w.category === category)
    let available = pool.filter(w => !used.includes(w.id))
    if (available.length === 0) available = pool
    return available[Math.floor(Math.random() * available.length)]
  }

  function generateRoles(playerCount, undercoverCount, whiteboardRate) {
    const hasWhiteboard = playerCount >= 5 && Math.random() < whiteboardRate
    const whiteboardCount = hasWhiteboard ? 1 : 0
    const normalCount = playerCount - undercoverCount - whiteboardCount

    if (normalCount < 1) {
      throw new Error('配置非法：平民人数不足')
    }

    const roles = []
    roles.push(...Array(undercoverCount).fill('undercover'))
    roles.push(...Array(normalCount).fill('normal'))
    if (hasWhiteboard) roles.push('whiteboard')

    return shuffle(roles)
  }

  function validateConfig(config) {
    const { playerCount, undercoverCount } = config
    if (playerCount < 3 || playerCount > 12) {
      throw new Error('玩家人数需在3-12之间')
    }
    if (undercoverCount < 1 || undercoverCount > 3) {
      throw new Error('卧底人数需在1-3之间')
    }
    if (undercoverCount >= playerCount) {
      throw new Error('卧底人数不能大于等于玩家人数')
    }
    return true
  }

  function startGame(config) {
    validateConfig(config)
    gameStore.config = { ...config }

    const wordPair = selectWord(config.category)
    const roles = generateRoles(config.playerCount, config.undercoverCount, config.whiteboardRate)

    const players = roles.map((role, i) => ({
      id: i + 1,
      role,
      word: role === 'normal' ? wordPair.normal : role === 'undercover' ? wordPair.undercover : null,
      viewed: false,
      eliminated: false
    }))

    gameStore.setPlayers(players)
    gameStore.setWordPair({ id: wordPair.id, normal: wordPair.normal, undercover: wordPair.undercover })
    gameStore.currentViewIndex = 0
    gameStore.setGamePhase('viewing')

    markWordUsed(wordPair.id)
    router.push('/view/1')
  }

  function confirmView(playerId) {
    gameStore.markPlayerViewed(playerId)
    gameStore.nextPlayer()

    if (gameStore.currentViewIndex >= gameStore.players.length) {
      gameStore.setGamePhase('playing')
      router.push('/board')
    } else {
      router.push(`/view/${gameStore.currentViewIndex + 1}`)
    }
  }

  function checkPlayer(playerId) {
    const player = gameStore.players.find(p => p.id === playerId)
    if (!player || player.eliminated) {
      return { error: '该玩家已出局' }
    }

    const isUndercover = player.role === 'undercover'
    gameStore.eliminatePlayer(playerId)

    if (isUndercover) {
      const remainingUndercover = gameStore.aliveUndercoverCount
      if (remainingUndercover === 0) {
        gameStore.setGameResult('平民胜利')
        return { isUndercover: true, gameOver: true, result: '平民胜利' }
      }
      return { isUndercover: true, gameOver: false }
    }

    if (gameStore.aliveUndercoverCount >= gameStore.aliveNormalCount) {
      gameStore.setGameResult('卧底胜利')
      return { isUndercover: false, role: player.role, gameOver: true, result: '卧底胜利' }
    }

    return { isUndercover: false, role: player.role, gameOver: false }
  }

  function reviewWord(playerId) {
    const player = gameStore.players.find(p => p.id === playerId)
    if (!player) return { error: '玩家不存在' }
    if (player.eliminated) return { error: '已出局玩家无法查看' }
    return { word: player.word, role: player.role }
  }

  function endGame() {
    gameStore.resetGame()
    router.push('/')
  }

  function continueGame() {
    if (gameStore.gamePhase === 'viewing') {
      router.push(`/view/${gameStore.currentViewIndex + 1}`)
    } else if (gameStore.gamePhase === 'playing') {
      router.push('/board')
    }
  }

  return {
    gameStore,
    startGame,
    confirmView,
    checkPlayer,
    reviewWord,
    endGame,
    continueGame
  }
}
