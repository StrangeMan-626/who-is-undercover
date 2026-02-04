<template>
  <router-view />
</template>

<script setup>
import { onMounted, onUnmounted } from 'vue'
import { useGameStore } from './stores/game'

const gameStore = useGameStore()

function handleBeforeUnload(e) {
  if (gameStore.gamePhase === 'viewing' || gameStore.gamePhase === 'playing') {
    e.preventDefault()
    e.returnValue = '游戏进行中，确定离开？'
  }
}

function handleVisibilityChange() {
  if (document.visibilityState === 'visible' && gameStore.hasUnfinishedGame) {
    if (!gameStore.players.length || !gameStore.wordPair) {
      gameStore.resetGame()
    }
  }
}

onMounted(() => {
  window.addEventListener('beforeunload', handleBeforeUnload)
  document.addEventListener('visibilitychange', handleVisibilityChange)
})

onUnmounted(() => {
  window.removeEventListener('beforeunload', handleBeforeUnload)
  document.removeEventListener('visibilitychange', handleVisibilityChange)
})
</script>
