<template>
  <transition name="subtitle-fade">
    <div v-if="displayText" class="subtitle-overlay" :class="{ 'subtitle-overlay--lion': displayLion }">
      <!-- 小花狮: framed lion-mascot subtitle (transparent PNG with cut-out frame) -->
      <div v-if="displayLion" class="subtitle-lion" :style="lionBgStyle">
        <div class="subtitle-text subtitle-text--lion" :data-text="displayText">{{ displayText }}</div>
      </div>
      <!-- Default: protagonist subtitle, glowing yellow -->
      <div v-else class="subtitle-text" :data-text="displayText">{{ displayText }}</div>
    </div>
  </transition>
</template>

<script setup>
import { ref, watch, computed, onUnmounted, onMounted } from 'vue'
import { assetUrl } from '../config/assets.js'

const props = defineProps({
  active: { type: Boolean, default: false },
  segments: { type: Array, default: () => [] },
})

const visibleText = ref('')
const isLion = ref(false)

// Dev-only override: when window.__subtitleFreeze = { text, lion } is set
// from the console, every SubtitleOverlay instance freezes on that
// content instead of running its segment timer. Used by goSub_*()
// shortcuts in main.js to inspect each subtitle moment.
const freezeOverride = ref(null)
const displayText = computed(() => freezeOverride.value?.text ?? visibleText.value)
const displayLion = computed(() => freezeOverride.value
  ? !!freezeOverride.value.lion
  : isLion.value)

let pollFreezeId = null
function syncFreeze() {
  freezeOverride.value = (typeof window !== 'undefined' && window.__subtitleFreeze) || null
}

const lionBgStyle = computed(() => ({
  backgroundImage: `url(${assetUrl('/images/lion-subtitle-frame.png')})`,
}))

let timers = []
function clear() { timers.forEach(t => clearTimeout(t)); timers = [] }

function start() {
  clear()
  visibleText.value = ''
  isLion.value = false
  if (!props.segments.length) return
  let cursor = 0
  for (const seg of props.segments) {
    timers.push(setTimeout(() => {
      visibleText.value = seg.text
      isLion.value = !!seg.lion
    }, cursor))
    cursor += Math.max(0, seg.duration ?? 2000)
  }
  timers.push(setTimeout(() => { visibleText.value = ''; isLion.value = false }, cursor))
}

watch(() => [props.active, props.segments], () => {
  if (props.active) start()
  else { clear(); visibleText.value = ''; isLion.value = false }
}, { immediate: true, deep: true })

onMounted(() => {
  syncFreeze()
  pollFreezeId = setInterval(syncFreeze, 250)
})
onUnmounted(() => {
  clear()
  if (pollFreezeId) { clearInterval(pollFreezeId); pollFreezeId = null }
})
</script>

<style scoped>
.subtitle-overlay {
  position: absolute;
  bottom: 9%;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 30;
  pointer-events: none;
  padding: 0 1.2rem;
}

.subtitle-text {
  position: relative;
  font-family: -apple-system, 'PingFang SC', 'Hiragino Sans GB', sans-serif;
  font-size: 1.62rem;
  font-weight: 900;
  letter-spacing: 0.08em;
  color: #f5b51a;
  -webkit-text-stroke: 0.6px #f5b51a;
  text-align: center;
  line-height: 1.3;
  text-shadow:
    0 0 8px rgba(182, 83, 74, 0.95),
    0 0 18px rgba(255, 60, 30, 0.85),
    0 0 36px rgba(255, 80, 40, 0.7),
    0 0 60px rgba(228, 105, 105, 0.55),
    0 0 90px rgba(255, 40, 20, 0.4),
    0 5px 18px rgba(77, 68, 68, 0.85);
  max-width: 92%;
  word-break: break-all;
}

/* ── 小花狮 framed subtitle ── */
/* Frame image is 4606×800 (≈5.76:1). Lion icon occupies ~9% of the
   left edge; the orange text panel occupies the remaining width. */
.subtitle-overlay--lion {
  bottom: 3%;
  margin-left: 10%;
  /* The frame uses transform: scale(1.5) to physically grow 1.5×.
     Wrapper padding is 0 so the frame's pre-scale width equals the
     viewport, then scaling expands beyond the original 5% margin. */
  padding: 0;
}

.subtitle-lion {
  position: relative;
  width: 75%;
  max-width: 620px;
  aspect-ratio: 5000 / 1500;
  background-repeat: no-repeat;
  background-size: 100% 75%;
  background-position: center;
  filter: drop-shadow(0 6px 8px rgba(147, 135, 135, 0.55));
  display: flex;
  align-items: center;
  justify-content: center;
  /* Visual 1.5× scale — pre-scale base width is 60% so post-scale is
     90% viewport (5% effective margin each side). */
  transform: scale(1.5);
  transform-origin: center bottom;
  /* Push text into the orange panel area. Lion icon spans left ~12%,
     panel ends ~95%. */
  padding-left: 4%;
  padding-right: 5%;
  
}

.subtitle-text--lion {
  /* Pre-scale font: parent .subtitle-lion has transform: scale(1.5),
     so 1.08rem here renders visually as 1.62rem on screen — matching
     the protagonist subtitle (.subtitle-text font-size). */
  font-size: 1.08rem;
  letter-spacing: 0.06em;
  word-break: break-word;
  max-width: 100%;
  text-align: center;
  margin-right: 8%;
}

.subtitle-fade-enter-active { transition: opacity 0.32s ease-out, transform 0.32s cubic-bezier(0.22, 1, 0.36, 1); }
.subtitle-fade-leave-active { transition: opacity 0.22s ease-in; }
.subtitle-fade-enter-from { opacity: 0; transform: translateY(5px); }
.subtitle-fade-leave-to { opacity: 0; }
</style>
