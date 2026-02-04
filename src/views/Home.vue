<template>
  <div class="min-h-screen flex items-center justify-center p-4">
    <div class="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md">
      <h1 class="text-3xl font-bold text-center text-purple-600 mb-6">谁是卧底</h1>
      
      <div class="space-y-4">
        <div>
          <label class="block text-gray-700 mb-2">玩家人数: {{ config.playerCount }}</label>
          <input type="range" v-model.number="config.playerCount" min="3" max="12" 
            class="w-full h-2 bg-purple-200 rounded-lg appearance-none cursor-pointer" />
          <div class="flex justify-between text-xs text-gray-500 mt-1">
            <span>3</span><span>12</span>
          </div>
        </div>

        <div>
          <label class="block text-gray-700 mb-2">卧底人数</label>
          <div class="flex gap-2">
            <button v-for="n in 3" :key="n" @click="config.undercoverCount = n"
              :class="['flex-1 py-2 rounded-lg transition', config.undercoverCount === n ? 'bg-purple-600 text-white' : 'bg-gray-200']">
              {{ n }}
            </button>
          </div>
        </div>

        <div>
          <label class="block text-gray-700 mb-2">词库类型</label>
          <select v-model="config.category" class="w-full p-2 border rounded-lg">
            <option v-for="cat in categories" :key="cat.value" :value="cat.value">{{ cat.label }}</option>
          </select>
        </div>

        <div>
          <label class="block text-gray-700 mb-2">白板概率</label>
          <div class="flex gap-2">
            <button v-for="rate in whiteboardRates" :key="rate.value" @click="config.whiteboardRate = rate.value"
              :class="['flex-1 py-2 rounded-lg text-sm transition', config.whiteboardRate === rate.value ? 'bg-purple-600 text-white' : 'bg-gray-200']">
              {{ rate.label }}
            </button>
          </div>
          <p v-if="config.playerCount < 5 && config.whiteboardRate > 0" class="text-orange-500 text-xs mt-1">
            人数少于5人时不会生成白板
          </p>
        </div>
      </div>

      <div class="mt-6 space-y-3">
        <button @click="handleStart" class="w-full py-3 bg-purple-600 text-white rounded-xl font-bold text-lg hover:bg-purple-700 transition">
          开始游戏
        </button>
        <button v-if="gameStore.hasUnfinishedGame" @click="handleContinue" 
          class="w-full py-3 bg-green-500 text-white rounded-xl font-bold hover:bg-green-600 transition">
          继续上局
        </button>
      </div>

      <p v-if="errorMsg" class="mt-4 text-red-500 text-center">{{ errorMsg }}</p>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useGame } from '../composables/useGame'
import { categories } from '../data/words'

const { gameStore, startGame, continueGame } = useGame()

const config = reactive({
  playerCount: gameStore.config.playerCount,
  undercoverCount: gameStore.config.undercoverCount,
  whiteboardRate: gameStore.config.whiteboardRate,
  category: gameStore.config.category
})

const whiteboardRates = [
  { value: 0, label: '无' },
  { value: 0.1, label: '10%' },
  { value: 0.2, label: '20%' },
  { value: 0.5, label: '50%' }
]

const errorMsg = ref('')

function handleStart() {
  errorMsg.value = ''
  try {
    startGame(config)
  } catch (e) {
    errorMsg.value = e.message
  }
}

function handleContinue() {
  continueGame()
}
</script>
