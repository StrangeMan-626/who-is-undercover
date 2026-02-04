<template>
  <div class="min-h-screen flex items-center justify-center p-4">
    <div class="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md">
      <h2 class="text-2xl font-bold text-center text-purple-600 mb-4">
        {{ gameStore.gamePhase === 'ended' ? '游戏结束' : '游戏进行中' }}
      </h2>

      <div v-if="gameStore.gameResult" class="text-center mb-4 p-4 bg-yellow-100 rounded-xl">
        <p class="text-2xl font-bold text-yellow-600">{{ gameStore.gameResult }}</p>
        <p class="text-sm text-gray-500 mt-2">平民词: {{ gameStore.wordPair?.normal }} | 卧底词: {{ gameStore.wordPair?.undercover }}</p>
      </div>

      <div class="space-y-2 max-h-[400px] overflow-y-auto">
        <div v-for="player in gameStore.players" :key="player.id"
          :class="['p-3 rounded-xl flex items-center justify-between', player.eliminated ? 'bg-gray-100' : 'bg-purple-50']">
          <div class="flex items-center gap-2">
            <span class="font-bold text-purple-600">玩家{{ player.id }}</span>
            <span v-if="player.eliminated" class="text-xs px-2 py-1 rounded-full"
              :class="player.role === 'undercover' ? 'bg-red-200 text-red-600' : player.role === 'whiteboard' ? 'bg-orange-200 text-orange-600' : 'bg-gray-200 text-gray-600'">
              {{ player.role === 'undercover' ? '卧底' : player.role === 'whiteboard' ? '白板' : '平民' }}
            </span>
          </div>
          <div v-if="!player.eliminated && gameStore.gamePhase === 'playing'" class="flex gap-2">
            <button @click="handleCheck(player.id)" class="px-3 py-1 bg-red-500 text-white rounded-lg text-sm hover:bg-red-600">
              查看
            </button>
            <button @click="handleReview(player.id)" class="px-3 py-1 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600">
              忘词
            </button>
          </div>
        </div>
      </div>

      <button @click="handleEnd" class="mt-6 w-full py-3 bg-gray-500 text-white rounded-xl font-bold hover:bg-gray-600 transition">
        {{ gameStore.gamePhase === 'ended' ? '返回首页' : '结束游戏' }}
      </button>
    </div>

    <div v-if="showReviewModal" class="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" @click.self="closeReview">
      <div class="bg-white rounded-2xl p-6 w-full max-w-sm text-center">
        <p class="text-gray-500 mb-2">玩家{{ reviewingPlayer?.id }}的词语</p>
        <p v-if="reviewingPlayer?.role === 'whiteboard'" class="text-2xl font-bold text-orange-500">你是白板</p>
        <p v-else class="text-2xl font-bold text-purple-600">{{ reviewingPlayer?.word }}</p>
        <button @click="closeReview" class="mt-4 px-6 py-2 bg-purple-600 text-white rounded-lg">关闭</button>
      </div>
    </div>

    <div v-if="showCheckModal" class="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div class="bg-white rounded-2xl p-6 w-full max-w-sm text-center">
        <p v-if="checkResult?.isUndercover" class="text-2xl font-bold text-red-500">是卧底！</p>
        <p v-else class="text-2xl font-bold text-green-500">
          {{ checkResult?.role === 'whiteboard' ? '是白板' : '是平民' }}
        </p>
        <p v-if="checkResult?.gameOver" class="mt-2 text-lg text-yellow-600">{{ checkResult?.result }}</p>
        <button @click="closeCheck" class="mt-4 px-6 py-2 bg-purple-600 text-white rounded-lg">确定</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useGame } from '../composables/useGame'

const { gameStore, checkPlayer, reviewWord, endGame } = useGame()

const showReviewModal = ref(false)
const reviewingPlayer = ref(null)
const showCheckModal = ref(false)
const checkResult = ref(null)

function handleReview(playerId) {
  const result = reviewWord(playerId)
  if (!result.error) {
    reviewingPlayer.value = gameStore.players.find(p => p.id === playerId)
    showReviewModal.value = true
  }
}

function closeReview() {
  showReviewModal.value = false
  reviewingPlayer.value = null
}

function handleCheck(playerId) {
  const result = checkPlayer(playerId)
  if (!result.error) {
    checkResult.value = result
    showCheckModal.value = true
  }
}

function closeCheck() {
  showCheckModal.value = false
  checkResult.value = null
}

function handleEnd() {
  endGame()
}
</script>
