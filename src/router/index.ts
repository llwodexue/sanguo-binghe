import { createRouter, createWebHashHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    redirect: '/recognition'
  },
  {
    path: '/recognition',
    name: 'ScreenshotRecognition',
    component: () => import('@/views/ScreenshotRecognition.vue'),
    meta: { title: '截图识别' }
  }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

export default router
