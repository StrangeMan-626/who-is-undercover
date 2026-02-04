<template>
  <div class="min-h-screen flex items-center justify-center p-4">
    <div class="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md text-center">
      <h2 class="text-2xl font-bold text-purple-600 mb-2">玩家 {{ playerId }}</h2>
      <p class="text-gray-500 mb-6">请将手机交给玩家 {{ playerId }}</p>

      <div class="min-h-[120px] flex items-center justify-center">
        <div v-if="!revealed" @click="reveal" 
          class="w-32 h-32 bg-purple-100 rounded-xl flex items-center justify-center cursor-pointer hover:bg-purple-200 transition">
          <span class="text-purple-600 font-bold">点击查看</span>
        </div>
        <div v-else class="text-center">
          <div v-if="currentPlayer?.role === 'whiteboard'" class="text-3xl font-bold text-orange-500">
            你是白板
          </div>
          <div v-else class="text-3xl font-bold text-purple-600">
            {{ currentPlayer?.word }}
          </div>
          <p class="text-gray-400 text-sm mt-2">请记住你的词语</p>
        </div>
      </div>

      <button v-if="revealed" @click="handleConfirm" 
        class="mt-6 w-full py-3 bg-purple-600 text-white rounded-xl font-bold text-lg hover:bg-purple-700 transition">
        我记住了
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import { useGame } from '../composables/useGame'

const route = useRoute()
const { gameStore, confirmView } = useGame()

const playerId = computed(() => parseInt(route.params.playerId))
const currentPlayer = computed(() => gameStore.players.find(p => p.id === playerId.value))
const revealed = ref(false)

function reveal() {
  revealed.value = true
}

function handleConfirm() {
  revealed.value = false
  confirmView(playerId.value)
}
</script>
