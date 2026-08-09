<template>
  <div class="match-scenario" @click.stop>
    <div class="ms-bg" :style="bgStyle" />
    <div class="ms-content" :class="{ 'ms-content--credits': mode === 'digit-hit' }">
      <!-- Hero card: scenario mode only, sits above the scrollable list so it stays visible. -->
      <transition name="ms-hero-fade">
        <div
          v-if="mode === 'scenario' && heroCard && heroVisible"
          class="ms-hero"
        >
          <div class="ms-hero-corner ms-hero-corner--tl" />
          <div class="ms-hero-corner ms-hero-corner--tr" />
          <div class="ms-hero-corner ms-hero-corner--bl" />
          <div class="ms-hero-corner ms-hero-corner--br" />
          <div class="ms-hero-kicker">第二组密码 · 来源</div>
          <div class="ms-hero-tag" :class="[`ms-card-tag--${categoryColor(heroCard.category)}`]">{{ heroCard.category }}</div>
          <div class="ms-hero-headline">{{ heroCard.card.headline }}</div>
          <div v-if="heroCard.card.highlight" class="ms-hero-highlight">{{ heroCard.card.highlight }}</div>
          <div class="ms-hero-pill">{{ heroCard.digits }}<span v-if="heroCard.isRank" class="ms-pct-suffix">%</span></div>
        </div>
      </transition>

      <transition name="ms-divider-fade">
        <div
          v-if="mode === 'scenario' && heroCard && othersList.length > 0 && dividerVisible"
          class="ms-divider"
        >
          <span class="ms-divider-line" />
          <span class="ms-divider-text">还有这些高光时刻</span>
          <span class="ms-divider-line" />
        </div>
      </transition>

      <div class="ms-list" ref="listRef" @scroll="onUserScroll" @touchstart="onUserTouch" @wheel="onUserTouch">
        <transition-group :name="'ms-card'">
          <div
            v-for="item in renderedItems"
            :key="item.id"
            class="ms-card"
            :class="[`ms-card--${mode}`, 'ms-card--visible']"
          >
            <template v-if="mode === 'scenario'">
              <div class="ms-card-tag" :class="[`ms-card-tag--${categoryColor(item.category)}`]">{{ item.category }}</div>
              <div class="ms-card-body">
                <div class="ms-card-headline">{{ item.card.headline }}</div>
                <div v-if="item.card.highlight" class="ms-card-highlight">{{ item.card.highlight }}</div>
              </div>
              <div class="ms-card-pill">{{ item.digits }}<span v-if="item.isRank" class="ms-pct-suffix">%</span></div>
            </template>
            <template v-else-if="mode === 'digit-hit'">
              <div class="ms-digit-orb">
                <span class="ms-digit-orb-text">{{ item.digit }}</span>
              </div>
              <div class="ms-digit-content">
                <div class="ms-digit-label">{{ item.label }}</div>
                <div class="ms-digit-value" v-html="renderHighlighted(item.value, item.digit)" />
              </div>
            </template>
          </div>
        </transition-group>
      </div>
    </div>

    <ContinueButton :visible="continueReady" @click="onContinue" />

    <audio
      v-if="audioSrc"
      ref="audioRef"
      :src="audioSrc"
      preload="auto"
    />

    <SubtitleOverlay :active="active" :segments="page.subtitles || []" />
  </div>
</template>

<script setup>
import { ref, computed, watch, onUnmounted, nextTick } from 'vue'
import { useUserData } from '../stores/userData.js'
import { assetUrl } from '../config/assets.js'
import SubtitleOverlay from './SubtitleOverlay.vue'
import ContinueButton from './ContinueButton.vue'

const props = defineProps({
  page: { type: Object, required: true },
  active: { type: Boolean, default: false },
})

const emit = defineEmits(['page-ready', 'request-advance'])

const userData = useUserData()
const visibleCount = ref(0)
const heroVisible = ref(false)
const dividerVisible = ref(false)
const continueReady = ref(false)
const listRef = ref(null)
const audioRef = ref(null)

const mode = computed(() => props.page.mode || 'scenario')
const title = computed(() => props.page.title || '多维检索 · 校园数据')

const audioSrc = computed(() => props.page.audio ? assetUrl(props.page.audio) : '')

const bgStyle = computed(() => {
  const bg = props.page.bgImage
  if (!bg) return {}
  return { backgroundImage: `url(${assetUrl(bg)})` }
})

const allItems = computed(() => {
  if (mode.value === 'digit-hit') {
    return (userData.digitHitRecords || []).map((r, i) => ({ id: `dh-${i}`, ...r }))
  }
  return (userData.matchedScenarios || []).map((s, i) => ({ ...s, id: s.id || `sc-${i}` }))
})

// In scenario mode, the password-source card (digits === secondGroupDigits) is split out
// as a "hero" card shown first; remaining cards reveal afterwards in `othersList` order.
const heroCard = computed(() => {
  if (mode.value !== 'scenario') return null
  const target = String(userData.secondGroupDigits || '')
  const all = allItems.value
  return all.find(s => String(s.digits) === target) || all[0] || null
})

const othersList = computed(() => {
  if (mode.value !== 'scenario') return allItems.value
  const heroId = heroCard.value?.id
  return allItems.value.filter(s => s.id !== heroId)
})

const items = computed(() => {
  return mode.value === 'scenario' ? othersList.value : allItems.value
})

const renderedItems = computed(() => items.value.slice(0, visibleCount.value))

function renderHighlighted(text, digit) {
  if (!text) return ''
  const safe = String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
  if (!digit) return safe
  const re = new RegExp(`(${digit})`, 'g')
  return safe.replace(re, '<span class="ms-digit-hl">$1</span>')
}

const CATEGORY_COLOR_MAP = {
  '图书馆': 'cyan',
  '运动': 'amber',
  '学习': 'violet',
  '二课': 'rose',
  '食堂': 'tangerine',
  '教室': 'mint',
}
function categoryColor(cat) {
  return CATEGORY_COLOR_MAP[cat] || 'gold'
}

let timers = []
function clear() { timers.forEach(t => clearTimeout(t)); timers = [] }

function playAudio() {
  if (!audioSrc.value) return
  nextTick(() => {
    const a = audioRef.value
    if (!a) return
    a.currentTime = 0
    const tryPlay = () => a.play().catch(() => {})
    if (a.readyState >= 2) tryPlay()
    else a.addEventListener('canplay', tryPlay, { once: true })
  })
}

// Auto-scroll keeps the latest card centred on screen. When the user
// touches/scrolls manually we pause auto-scroll for 1.5s so they can
// browse older cards; after the idle window the next auto-scroll
// resumes.
const userInteracting = ref(false)
let userIdleTimer = null
function onUserTouch() {
  userInteracting.value = true
  if (userIdleTimer) clearTimeout(userIdleTimer)
  userIdleTimer = setTimeout(() => { userInteracting.value = false }, 1500)
}
function onUserScroll() {
  // touchstart/wheel already mark intent; this catches programmatic-vs-user
  // distinction via a flag set right before our smooth scrollTo calls.
  if (suppressScrollDetection) return
  onUserTouch()
}

let suppressScrollDetection = false
function autoScrollToLatest() {
  if (userInteracting.value) return
  const el = listRef.value
  if (!el) return
  // The newest card sits at the bottom of the rendered list. Because
  // .ms-content--credits .ms-list has `padding-bottom: 50vh`, scrolling
  // to bottom places that card visually at viewport-centre.
  suppressScrollDetection = true
  el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  setTimeout(() => { suppressScrollDetection = false }, 700)
}

function start() {
  clear()
  visibleCount.value = 0
  heroVisible.value = false
  dividerVisible.value = false
  continueReady.value = false
  userInteracting.value = false
  emit('page-ready')

  playAudio()

  const isCredits = mode.value === 'digit-hit'
  const isScenario = mode.value === 'scenario'
  const total = items.value.length
  const startDelay = props.page.startDelay ?? 250
  const stepDelay = props.page.stepDelay ?? 700

  // Scenario mode: show hero card first, then divider + others.
  // Digit-hit mode: no hero, original credits-roll behaviour.
  const heroDelay = isScenario && heroCard.value ? 250 : 0
  const heroHoldMs = isScenario && heroCard.value ? 1500 : 0
  const dividerDelay = heroDelay + heroHoldMs
  const othersStartDelay = dividerDelay + (isScenario && othersList.value.length > 0 ? 350 : 0)

  if (isScenario && heroCard.value) {
    timers.push(setTimeout(() => { heroVisible.value = true }, heroDelay))
    if (othersList.value.length > 0) {
      timers.push(setTimeout(() => { dividerVisible.value = true }, dividerDelay))
    }
  }

  for (let i = 0; i < total; i++) {
    timers.push(setTimeout(() => {
      visibleCount.value = i + 1
      nextTick(() => {
        if (isCredits) autoScrollToLatest()
        else {
          const el = listRef.value
          if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
        }
      })
    }, othersStartDelay + i * stepDelay))
  }
  const continueAt = isScenario && heroCard.value && total === 0
    ? heroDelay + heroHoldMs + 250
    : othersStartDelay + 250 + total * stepDelay
  timers.push(setTimeout(() => { continueReady.value = true }, continueAt))
}

function onContinue() {
  emit('request-advance')
}

watch(() => props.active, (val) => {
  if (val) start()
  else {
    clear()
    visibleCount.value = 0
    heroVisible.value = false
    dividerVisible.value = false
    continueReady.value = false
    const a = audioRef.value
    if (a) a.pause()
  }
}, { immediate: true })

onUnmounted(() => {
  clear()
  const a = audioRef.value
  if (a) a.pause()
})
</script>

<style scoped>
.match-scenario {
  width: 100%;
  height: 100%;
  position: relative;
  z-index: 2;
  overflow: hidden;
}

.ms-bg {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center center;
  background-repeat: no-repeat;
  z-index: 0;
}

.ms-content {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: flex;
  flex-direction: column;
  padding: 8vh 1rem 12vh;
  gap: 0.5rem;
}

/* Credits-roll layout (digit-hit mode):
   - .ms-list is a full-height scrollable container occupying the
     whole screen.
   - `padding-top: 50vh - cardHalfHeight` makes the FIRST card appear
     at viewport vertical centre. We approximate cardHalfHeight using
     `calc()` and a typical card metric (~33px).
   - `padding-bottom: 50vh` allows the LAST card to also be scrolled
     into the centre (otherwise it would sit at the bottom edge).
   - Auto-scroll JS keeps the latest card centred; user can finger-
     scroll up to browse older cards (auto-scroll pauses 1.5s during
     touch then resumes). */
.ms-content--credits {
  padding: 0;
  pointer-events: auto;
}
.ms-content--credits .ms-list {
  position: absolute;
  inset: 0;
  flex: none;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  gap: 0.65rem;
  padding: calc(50vh - 33px) 1rem calc(50vh - 33px);
  /* Soft fade at the top + bottom edges so cards melt into the
     background as they scroll out — the cinematic credits feel. */
  -webkit-mask-image: linear-gradient(180deg, transparent 0%, rgba(0, 0, 0, 0.5) 8%, #000 22%, #000 78%, rgba(0, 0, 0, 0.5) 92%, transparent 100%);
  mask-image: linear-gradient(180deg, transparent 0%, rgba(0, 0, 0, 0.5) 8%, #000 22%, #000 78%, rgba(0, 0, 0, 0.5) 92%, transparent 100%);
}

.ms-list {
  flex: 1;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  padding: 0.4rem 0.1rem 0.5rem;
}

.ms-card {
  position: relative;
  flex-shrink: 0;
  display: flex;
  align-items: stretch;
  padding: 0.7rem 0.85rem;
  border-radius: 14px;
  background: rgba(20, 14, 8, 0.62);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 220, 150, 0.32);
  box-shadow:
    0 8px 24px rgba(0, 0, 0, 0.45),
    inset 0 1px 0 rgba(255, 240, 200, 0.08);
  opacity: 0;
  transform: translateY(14px) scale(0.97);
  transition: opacity 0.5s cubic-bezier(0.22, 1, 0.36, 1), transform 0.5s cubic-bezier(0.22, 1, 0.36, 1);
}
.ms-card--visible {
  opacity: 1;
  transform: translateY(0) scale(1);
}

/* (Credits-roll cards keep the base .ms-card visual; entrance/leave
   motion is handled by the .ms-credit-* transition classes below.) */

/* ============================================================
   Mode: scenario (第二组密码 — 8 方案命中)
   ============================================================ */
.ms-card--scenario {
  align-items: center;
  gap: 0.7rem;
}

.ms-card-tag {
  flex-shrink: 0;
  font-family: var(--font-pixel);
  font-size: 0.62rem;
  font-weight: 800;
  letter-spacing: 0.15em;
  padding: 0.32rem 0.55rem;
  border-radius: 6px;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.5);
  white-space: nowrap;
}
.ms-card-tag--cyan      { background: linear-gradient(135deg, rgba(110, 230, 255, 0.32), rgba(60, 180, 230, 0.42)); color: #d8f6ff; border: 1px solid rgba(150, 230, 255, 0.45); }
.ms-card-tag--amber     { background: linear-gradient(135deg, rgba(255, 200, 100, 0.32), rgba(230, 150, 60, 0.42)); color: #fff0d0; border: 1px solid rgba(255, 220, 140, 0.45); }
.ms-card-tag--violet    { background: linear-gradient(135deg, rgba(180, 140, 255, 0.32), rgba(140, 100, 220, 0.42)); color: #ece0ff; border: 1px solid rgba(190, 160, 255, 0.45); }
.ms-card-tag--rose      { background: linear-gradient(135deg, rgba(255, 140, 180, 0.32), rgba(220, 100, 150, 0.42)); color: #ffdcec; border: 1px solid rgba(255, 170, 200, 0.45); }
.ms-card-tag--tangerine { background: linear-gradient(135deg, rgba(255, 160, 90, 0.32), rgba(230, 120, 60, 0.42)); color: #ffe0c8; border: 1px solid rgba(255, 180, 130, 0.45); }
.ms-card-tag--mint      { background: linear-gradient(135deg, rgba(120, 220, 180, 0.32), rgba(80, 180, 140, 0.42)); color: #d8f6e6; border: 1px solid rgba(150, 230, 200, 0.45); }
.ms-card-tag--gold      { background: linear-gradient(135deg, rgba(255, 220, 130, 0.32), rgba(230, 180, 80, 0.42)); color: #fff5d0; border: 1px solid rgba(255, 215, 130, 0.45); }

.ms-card-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.16rem;
}
.ms-card-headline {
  font-family: var(--font-body);
  font-size: 0.84rem;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: rgba(255, 248, 230, 0.96);
  line-height: 1.4;
}
.ms-card-highlight {
  font-family: var(--font-body);
  font-size: 0.7rem;
  font-weight: 500;
  letter-spacing: 0.02em;
  color: rgba(255, 232, 180, 0.72);
  line-height: 1.4;
}

.ms-card-pill {
  flex-shrink: 0;
  align-self: center;
  min-width: 2.6rem;
  text-align: center;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1.45rem;
  font-weight: 800;
  letter-spacing: 0.02em;
  color: #fff5b8;
  padding: 0.32rem 0.7rem;
  border-radius: 999px;
  background: linear-gradient(135deg, rgba(255, 220, 130, 0.18), rgba(255, 160, 60, 0.22));
  border: 1px solid rgba(255, 215, 130, 0.55);
  box-shadow:
    0 0 14px rgba(255, 220, 120, 0.42),
    inset 0 1px 0 rgba(255, 248, 220, 0.18);
  text-shadow:
    0 0 10px rgba(255, 220, 120, 0.7),
    0 2px 6px rgba(0, 0, 0, 0.7);
}

.ms-pct-suffix {
  font-size: 0.58em;
  font-weight: 700;
  margin-left: 0.05em;
  opacity: 0.9;
  vertical-align: 0.18em;
  letter-spacing: 0;
}

/* ============================================================
   Hero card (scenario mode, password-source 突出展示)
   Sits above .ms-list and stays visible while others reveal.
   ============================================================ */
.ms-hero {
  position: relative;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.45rem;
  padding: 1.1rem 1.2rem 1.2rem;
  margin: 0 0 0.5rem;
  border-radius: 22px;
  border: 1px solid rgba(255, 225, 155, 0.62);
  background:
    radial-gradient(circle at 50% 18%, rgba(255, 240, 195, 0.22), transparent 62%),
    linear-gradient(180deg, rgba(38, 22, 8, 0.5), rgba(20, 12, 6, 0.74));
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  box-shadow:
    0 0 0 1px rgba(255, 245, 210, 0.18) inset,
    0 0 32px rgba(255, 215, 120, 0.32),
    0 0 70px rgba(255, 175, 60, 0.22),
    0 18px 52px rgba(0, 0, 0, 0.5);
  animation: ms-hero-breathe 3.6s ease-in-out infinite;
}
.ms-hero::after {
  content: '';
  position: absolute;
  inset: 7px;
  border-radius: 16px;
  border: 1px solid rgba(255, 240, 195, 0.22);
  pointer-events: none;
}

.ms-hero-fade-enter-active { transition: opacity 0.6s cubic-bezier(0.22, 1, 0.36, 1), transform 0.6s cubic-bezier(0.22, 1, 0.36, 1); }
.ms-hero-fade-leave-active { transition: opacity 0.3s ease-in; }
.ms-hero-fade-enter-from { opacity: 0; transform: translateY(14px) scale(0.96); }
.ms-hero-fade-leave-to { opacity: 0; }

.ms-divider-fade-enter-active { transition: opacity 0.55s cubic-bezier(0.22, 1, 0.36, 1), transform 0.55s cubic-bezier(0.22, 1, 0.36, 1); }
.ms-divider-fade-enter-from { opacity: 0; transform: translateY(8px); }

.ms-hero-corner {
  position: absolute;
  width: 14px;
  height: 14px;
  border: 1.5px solid rgba(255, 222, 150, 0.85);
  pointer-events: none;
  filter: drop-shadow(0 0 4px rgba(255, 200, 100, 0.5));
}
.ms-hero-corner--tl { top: -1px; left: -1px; border-right: 0; border-bottom: 0; border-top-left-radius: 22px; }
.ms-hero-corner--tr { top: -1px; right: -1px; border-left: 0; border-bottom: 0; border-top-right-radius: 22px; }
.ms-hero-corner--bl { bottom: -1px; left: -1px; border-right: 0; border-top: 0; border-bottom-left-radius: 22px; }
.ms-hero-corner--br { bottom: -1px; right: -1px; border-left: 0; border-top: 0; border-bottom-right-radius: 22px; }

@keyframes ms-hero-breathe {
  0%, 100% {
    box-shadow:
      0 0 0 1px rgba(255, 245, 210, 0.18) inset,
      0 0 32px rgba(255, 215, 120, 0.32),
      0 0 70px rgba(255, 175, 60, 0.22),
      0 18px 52px rgba(0, 0, 0, 0.5);
  }
  50% {
    box-shadow:
      0 0 0 1px rgba(255, 245, 210, 0.24) inset,
      0 0 42px rgba(255, 215, 120, 0.5),
      0 0 96px rgba(255, 175, 60, 0.36),
      0 18px 52px rgba(0, 0, 0, 0.5);
  }
}

.ms-hero-kicker {
  font-family: 'Courier New', Courier, monospace;
  font-size: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.32em;
  color: rgba(255, 230, 175, 0.85);
  text-transform: uppercase;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.6);
  padding-right: 0.32em;
  position: relative;
  z-index: 1;
}

.ms-hero-tag {
  font-family: var(--font-pixel);
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.2em;
  padding: 0.32rem 0.7rem;
  border-radius: 999px;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.5);
  position: relative;
  z-index: 1;
}

.ms-hero-headline {
  font-family: var(--font-body);
  font-size: 0.96rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: rgba(255, 248, 230, 0.98);
  line-height: 1.5;
  text-align: center;
  text-shadow: 0 0 12px rgba(255, 215, 100, 0.35), 0 2px 6px rgba(0, 0, 0, 0.7);
  position: relative;
  z-index: 1;
  max-width: 90%;
}

.ms-hero-highlight {
  font-family: var(--font-body);
  font-size: 0.78rem;
  font-weight: 500;
  letter-spacing: 0.04em;
  color: rgba(255, 232, 180, 0.82);
  line-height: 1.5;
  text-align: center;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.6);
  position: relative;
  z-index: 1;
}

.ms-hero-pill {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 3rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  line-height: 1;
  color: #fff7d5;
  padding: 0.15rem 0.4rem 0.05rem;
  margin-top: 0.15rem;
  text-shadow:
    0 0 18px rgba(255, 220, 120, 0.85),
    0 0 44px rgba(255, 175, 60, 0.5),
    0 0 80px rgba(255, 140, 40, 0.28),
    0 4px 12px rgba(0, 0, 0, 0.65);
  animation: ms-hero-shine 3.6s ease-in-out infinite;
  position: relative;
  z-index: 1;
}

@keyframes ms-hero-shine {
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

/* ============================================================
   Section divider (between hero card and other cards)
   ============================================================ */
.ms-divider {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.7rem;
  margin: 0.2rem 0.2rem 0.4rem;
}
.ms-divider-line {
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(255, 225, 160, 0.4), transparent);
  max-width: 4rem;
}
.ms-divider-text {
  font-family: var(--font-body);
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.18em;
  color: rgba(255, 232, 180, 0.78);
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.6);
  white-space: nowrap;
}

/* ============================================================
   Mode: digit-hit (第三组密码命中字段)
   每行单卡有金色细边框 + 半透明暖底，但不遮挡背景图
   ============================================================ */
.ms-card--digit-hit {
  align-items: center;
  gap: 0.85rem;
  padding: 0.6rem 0.85rem;
  background: rgba(28, 18, 8, 0.32);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
  border: 1px solid rgba(255, 220, 140, 0.55);
  border-radius: 14px;
  box-shadow:
    0 6px 18px rgba(0, 0, 0, 0.35),
    0 0 14px rgba(255, 200, 90, 0.18),
    inset 0 1px 0 rgba(255, 245, 210, 0.1);
}

.ms-digit-orb {
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: radial-gradient(circle at 30% 30%, rgba(255, 235, 160, 0.4), rgba(255, 160, 50, 0.7));
  border: 2px solid rgba(255, 220, 130, 0.95);
  box-shadow:
    0 0 18px rgba(255, 220, 120, 0.7),
    0 0 38px rgba(255, 175, 50, 0.4),
    0 4px 14px rgba(0, 0, 0, 0.6),
    inset 0 1px 0 rgba(255, 250, 220, 0.3);
}
.ms-digit-orb-text {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1.35rem;
  font-weight: 900;
  color: #fffbe0;
  -webkit-text-stroke: 0.5px rgba(60, 30, 0, 0.7);
  text-shadow:
    0 0 10px rgba(255, 220, 120, 0.95),
    0 1px 4px rgba(0, 0, 0, 0.85);
}

.ms-digit-content {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.18rem;
}
.ms-digit-label {
  font-family: var(--font-body);
  font-size: 0.82rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: #fff5dc;
  -webkit-text-stroke: 0.3px rgba(20, 10, 0, 0.7);
  text-shadow:
    0 0 4px rgba(0, 0, 0, 0.85),
    0 0 10px rgba(0, 0, 0, 0.6),
    0 2px 6px rgba(0, 0, 0, 0.85);
  line-height: 1.35;
}
.ms-digit-value {
  font-family: var(--font-body);
  font-size: 1.02rem;
  font-weight: 800;
  color: #fff8e6;
  -webkit-text-stroke: 0.4px rgba(20, 10, 0, 0.85);
  text-shadow:
    0 0 5px rgba(0, 0, 0, 0.95),
    0 0 12px rgba(0, 0, 0, 0.65),
    0 2px 8px rgba(0, 0, 0, 0.9);
  letter-spacing: 0.02em;
  word-break: break-all;
  line-height: 1.4;
}
.ms-digit-value :deep(.ms-digit-hl) {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1.05em;
  font-weight: 800;
  color: #fff5b8;
  text-shadow:
    0 0 10px rgba(255, 220, 120, 0.85),
    0 0 22px rgba(255, 178, 60, 0.5);
  margin: 0 0.04em;
}

.ms-card-enter-active {
  transition:
    opacity 0.55s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
}
.ms-card-enter-from {
  opacity: 0;
  transform: translateY(28px) scale(0.95);
}
.ms-card-move {
  transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
}
</style>
