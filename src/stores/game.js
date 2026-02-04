import { defineStore } from 'pinia'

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
    gamePhase: 'config',
    gameResult: null
  }),
  
  getters: {
    alivePlayers: (state) => state.players.filter(p => !p.eliminated),
    aliveUndercoverCount: (state) => state.players.filter(p => !p.eliminated && p.role === 'undercover').length,
    aliveNormalCount: (state) => state.players.filter(p => !p.eliminated && p.role !== 'undercover').length,
    hasUnfinishedGame: (state) => state.gamePhase === 'viewing' || state.gamePhase === 'playing'
  },
  
  actions: {
    resetGame() {
      this.wordPair = null
      this.players = []
      this.currentViewIndex = 0
      this.gamePhase = 'config'
      this.gameResult = null
    },
    
    setPlayers(players) {
      this.players = players
    },
    
    setWordPair(wordPair) {
      this.wordPair = wordPair
    },
    
    nextPlayer() {
      this.currentViewIndex++
    },
    
    setGamePhase(phase) {
      this.gamePhase = phase
    },
    
    eliminatePlayer(playerId) {
      const player = this.players.find(p => p.id === playerId)
      if (player) player.eliminated = true
    },
    
    setGameResult(result) {
      this.gameResult = result
      this.gamePhase = 'ended'
    },
    
    markPlayerViewed(playerId) {
      const player = this.players.find(p => p.id === playerId)
      if (player) player.viewed = true
    }
  },
  
  persist: true
})
