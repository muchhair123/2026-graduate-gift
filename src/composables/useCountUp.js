/**
 * useCountUp - 数字滚动动画 composable
 * 从 0 滚动到目标值，使用 easeOutQuart 缓动
 */
import { ref } from 'vue'

export function useCountUp(target, duration = 2000) {
  const current = ref(0)
  const isComplete = ref(false)
  let rafId = null

  function start() {
    // 如果目标不是数字，直接完成
    const numTarget = typeof target === 'number' ? target : parseInt(target)
    if (isNaN(numTarget)) {
      current.value = 0
      isComplete.value = true
      return
    }

    current.value = 0
    isComplete.value = false
    const startTime = performance.now()

    const tick = (now) => {
      const progress = Math.min((now - startTime) / duration, 1)
      // easeOutQuart 缓动
      const ease = 1 - Math.pow(1 - progress, 4)
      current.value = Math.floor(ease * numTarget)

      if (progress < 1) {
        rafId = requestAnimationFrame(tick)
      } else {
        current.value = numTarget
        isComplete.value = true
      }
    }

    rafId = requestAnimationFrame(tick)
  }

  function stop() {
    if (rafId) {
      cancelAnimationFrame(rafId)
      rafId = null
    }
  }

  function reset() {
    stop()
    current.value = 0
    isComplete.value = false
  }

  return { current, isComplete, start, stop, reset }
}
