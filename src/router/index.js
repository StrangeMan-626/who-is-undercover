import { createRouter, createWebHashHistory } from 'vue-router'
import { useGameStore } from '../stores/game'

const routes = [
  { path: '/', name: 'Home', component: () => import('../views/Home.vue') },
  { path: '/view/:playerId', name: 'PlayerView', component: () => import('../views/PlayerView.vue') },
  { path: '/board', name: 'GameBoard', component: () => import('../views/GameBoard.vue') },
  { path: '/:pathMatch(.*)*', redirect: '/' }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

router.beforeEach((to) => {
  const gameStore = useGameStore()
  
  if (to.path.startsWith('/view')) {
    if (gameStore.gamePhase !== 'viewing') return '/'
    const id = parseInt(to.params.playerId)
    if (id !== gameStore.currentViewIndex + 1) {
      return `/view/${gameStore.currentViewIndex + 1}`
    }
  }
  
  if (to.path === '/board' && gameStore.gamePhase === 'config') {
    return '/'
  }
})

export default router
