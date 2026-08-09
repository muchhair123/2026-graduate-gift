<template>
  <div class="audio-interlude" @click.stop>
    <div class="ai-bg" />

    <transition name="ai-fade">
      <div v-if="overlayVisible && page.overlay" class="ai-overlay">
        <div class="ai-card">
          <div class="ai-card-corner ai-card-corner--tl" />
          <div class="ai-card-corner ai-card-corner--tr" />
          <div class="ai-card-corner ai-card-corner--bl" />
          <div class="ai-card-corner ai-card-corner--br" />
          <div
            v-for="(line, i) in page.overlay.lines"
            :key="i"
            class="ai-line"
            :class="[`ai-line--${line.style || (i === 0 ? 'title' : 'big')}`]"
          >{{ userData.interpolate(line.text || '') }}</div>
        </div>
      </div>
    </transition>

    <SubtitleOverlay :active="active" :segments="currentSubtitles" />

    <audio
      ref="audioRef"
      :src="currentSrc"
      preload="auto"
      @ended="onAudioEnded"
      @error="onAudioError"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, onUnmounted, nextTick } from 'vue'
import { useUserData } from '../stores/userData.js'
import { assetUrl } from '../config/assets.js'
import SubtitleOverlay from './SubtitleOverlay.vue'

const props = defineProps({
  page: { type: Object, required: true },
  active: { type: Boolean, default: false },
})

const emit = defineEmits(['page-ready', 'request-advance'])

const userData = useUserData()
const audioRef = ref(null)
const audioIdx = ref(0)
const overlayVisible = ref(false)

const currentSrc = computed(() => {
  const list = props.page.audios || []
  const path = list[audioIdx.value]
  return path ? assetUrl(path) : ''
})

const currentSubtitles = computed(() => {
  const list = props.page.subtitlesByAudio || []
  return list[audioIdx.value] || []
})

let safetyTimer = null

function clearSafety() {
  if (safetyTimer) { clearTimeout(safetyTimer); safetyTimer = null }
}

function start() {
  clearSafety()
  audioIdx.value = 0
  overlayVisible.value = false

  nextTick(() => {
    const a = audioRef.value
    if (!a) return
    a.currentTime = 0
    const tryPlay = () => a.play().catch(() => {})
    if (a.readyState >= 2) tryPlay()
    else a.addEventListener('canplay', tryPlay, { once: true })
  })

  setTimeout(() => { overlayVisible.value = true }, 250)
  emit('page-ready')

  safetyTimer = setTimeout(() => {
    emit('request-advance')
  }, 60000)
}

function onAudioEnded() {
  const list = props.page.audios || []
  if (audioIdx.value < list.length - 1) {
    audioIdx.value += 1
    nextTick(() => {
      const a = audioRef.value
      if (!a) return
      a.currentTime = 0
      a.play().catch(() => {})
    })
  } else {
    clearSafety()
    emit('request-advance')
  }
}

function onAudioError() {
  onAudioEnded()
}

watch(() => props.active, (val) => {
  if (val) start()
  else {
    clearSafety()
    overlayVisible.value = false
    const a = audioRef.value
    if (a) a.pause()
  }
}, { immediate: true })

onUnmounted(() => {
  clearSafety()
  const a = audioRef.value
  if (a) a.pause()
})
</script>

<style scoped>
.audio-interlude {
  width: 100%;
  height: 100%;
  position: relative;
  z-index: 2;
  overflow: hidden;
}

.ai-bg {
  position: absolute;
  inset: 0;
  z-index: 0;
}

.ai-overlay {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 10vh 1.5rem 0;
  pointer-events: none;
}

.ai-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.85rem;
  padding: 1.6rem 2.2rem 1.85rem;
  border-radius: 22px;
  border: 1px solid rgba(255, 225, 155, 0.55);
  background:
    radial-gradient(circle at 50% 18%, rgba(255, 240, 195, 0.18), transparent 62%),
    linear-gradient(180deg, rgba(38, 22, 8, 0.42), rgba(20, 12, 6, 0.66));
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  box-shadow:
    0 0 0 1px rgba(255, 245, 210, 0.16) inset,
    0 0 28px rgba(255, 215, 120, 0.28),
    0 0 64px rgba(255, 175, 60, 0.22),
    0 24px 60px rgba(0, 0, 0, 0.5);
  animation: ai-card-breathe 3.6s ease-in-out infinite;
}

.ai-card::after {
  content: '';
  position: absolute;
  inset: 7px;
  border-radius: 16px;
  border: 1px solid rgba(255, 240, 195, 0.22);
  pointer-events: none;
}

.ai-card-corner {
  position: absolute;
  width: 14px;
  height: 14px;
  border: 1.5px solid rgba(255, 222, 150, 0.85);
  pointer-events: none;
  filter: drop-shadow(0 0 4px rgba(255, 200, 100, 0.5));
}
.ai-card-corner--tl { top: -1px; left: -1px; border-right: 0; border-bottom: 0; border-top-left-radius: 22px; }
.ai-card-corner--tr { top: -1px; right: -1px; border-left: 0; border-bottom: 0; border-top-right-radius: 22px; }
.ai-card-corner--bl { bottom: -1px; left: -1px; border-right: 0; border-top: 0; border-bottom-left-radius: 22px; }
.ai-card-corner--br { bottom: -1px; right: -1px; border-left: 0; border-top: 0; border-bottom-right-radius: 22px; }

@keyframes ai-card-breathe {
  0%, 100% {
    box-shadow:
      0 0 0 1px rgba(255, 245, 210, 0.16) inset,
      0 0 28px rgba(255, 215, 120, 0.28),
      0 0 64px rgba(255, 175, 60, 0.22),
      0 24px 60px rgba(0, 0, 0, 0.5);
  }
  50% {
    box-shadow:
      0 0 0 1px rgba(255, 245, 210, 0.22) inset,
      0 0 38px rgba(255, 215, 120, 0.45),
      0 0 88px rgba(255, 175, 60, 0.35),
      0 24px 60px rgba(0, 0, 0, 0.5);
  }
}

.ai-line {
  text-align: center;
  position: relative;
  z-index: 1;
}

.ai-line--title {
  font-family: var(--font-body);
  font-size: 1.05rem;
  font-weight: 700;
  letter-spacing: 0.36em;
  color: rgba(255, 232, 167, 0.95);
  padding-right: 0.36em;
  text-shadow:
    0 0 10px rgba(255, 215, 100, 0.45),
    0 2px 6px rgba(0, 0, 0, 0.7);
}

.ai-card-kicker {
  font-family: 'Courier New', Courier, monospace;
  font-size: 0.55rem;
  font-weight: 600;
  letter-spacing: 0.32em;
  color: rgba(255, 230, 175, 0.7);
  text-transform: uppercase;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.6);
  margin-bottom: 0.05rem;
}

.ai-line--big {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 3.6rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  line-height: 1;
  color: #fff7d5;
  -webkit-text-stroke: 0;
  padding: 0;
  text-shadow:
    0 0 18px rgba(255, 220, 120, 0.85),
    0 0 44px rgba(255, 175, 60, 0.5),
    0 0 80px rgba(255, 140, 40, 0.28),
    0 4px 12px rgba(0, 0, 0, 0.65);
  animation: ai-big-shine 3.6s ease-in-out infinite;
}

@keyframes ai-big-shine {
  0%, 100% {
    text-shadow:
      0 0 18px rgba(255, 220, 120, 0.85),
      0 0 44px rgba(255, 175, 60, 0.5),
      0 0 80px rgba(255, 140, 40, 0.28),
      0 4px 12px rgba(0, 0, 0, 0.65);
  }
  50% {
    text-shadow:
      0 0 24px rgba(255, 230, 145, 1),
      0 0 56px rgba(255, 195, 80, 0.7),
      0 0 100px rgba(255, 150, 50, 0.4),
      0 4px 12px rgba(0, 0, 0, 0.65);
  }
}

.ai-fade-enter-active { transition: opacity 0.5s ease-out, transform 0.5s cubic-bezier(0.22, 1, 0.36, 1); }
.ai-fade-leave-active { transition: opacity 0.4s ease-in; }
.ai-fade-enter-from { opacity: 0; transform: translateY(8px) scale(0.96); }
.ai-fade-leave-to { opacity: 0; }
</style>
