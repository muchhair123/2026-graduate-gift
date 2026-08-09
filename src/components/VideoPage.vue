<template>
  <div class="video-page" @click.stop="handleTap">
    <video
      ref="videoRef"
      class="video-full"
      :src="resolvedSrc"
      playsinline
      preload="auto"
      @ended="onEnded"
      @error="onError"
      @timeupdate="onTimeUpdate"
    />

    <transition name="hint-fade">
      <div v-if="showMuteHint" class="video-mute-hint" @click.stop="handleTap">
        <span class="mute-hint-icon">🔇</span>
        <span class="mute-hint-text">点击开启声音</span>
      </div>
    </transition>

    <transition name="hint-fade">
      <div v-if="showEndHint" class="video-end-hint">
        <span class="video-end-hint-text">点击继续</span>
      </div>
    </transition>

    <transition name="hint-fade">
      <button v-if="showReturnBtn" class="video-return-btn" @click.stop="handleReturn">
        返回
      </button>
    </transition>

    <transition name="pause-overlay-fade">
      <div v-if="showPauseOverlay && pausePhase === 1 && !page.pauseAction" class="video-pause-overlay" @click.stop="resumeFromPause">
        <div class="pause-overlay-card">
          <div class="pause-overlay-kicker">{{ pauseOverlayData.kicker }}</div>
          <div class="pause-overlay-title">{{ pauseOverlayData.title }}</div>
          <div class="pause-overlay-number">
            <span class="pause-overlay-value">{{ pauseOverlayData.value }}</span>
            <span v-if="pauseOverlayData.unit" class="pause-overlay-unit">{{ pauseOverlayData.unit }}</span>
          </div>
          <div v-if="pauseOverlayData.voiceover" class="pause-overlay-voice">{{ pauseOverlayData.voiceover }}</div>
          <div class="pause-overlay-hint">▶ 点击继续</div>
        </div>
      </div>
    </transition>

    <transition name="pause-overlay-fade">
      <div v-if="showOpenButton" class="video-open-overlay" @click.stop>
        <button class="video-open-btn" @click.stop="resumeFromPause">
          <span class="video-open-btn-text">OPEN</span>
        </button>
      </div>
    </transition>

    <transition name="window-overlay-fade">
      <div
        v-if="activeWindowOverlay && activeWindowOverlay.kind !== 'digit-hit-inline'"
        :key="activeWindowOverlayKey"
        class="video-window-overlay"
        :class="{ 'video-window-overlay--up10': isUp10Overlay }"
      >
        <div class="video-window-card">
          <div class="video-window-corner video-window-corner--tl" />
          <div class="video-window-corner video-window-corner--tr" />
          <div class="video-window-corner video-window-corner--bl" />
          <div class="video-window-corner video-window-corner--br" />
          <template v-for="(line, i) in activeWindowOverlay.lines" :key="i">
            <div
              v-if="line.style === 'progress'"
              class="video-window-progress"
            >
              <div class="vw-progress-bar">
                <div class="vw-progress-fill" :style="{ width: progressPercent + '%' }"></div>
                <div class="vw-progress-marker" :style="{ left: progressPercent + '%' }"></div>
              </div>
              <div class="vw-progress-dates">
                <span class="vw-progress-date">{{ formatDateShort(userData.enrollDate) }}</span>
                <span class="vw-progress-date vw-progress-date--end">{{ formatDateShort('2026-06-16') }}</span>
              </div>
            </div>
            <div
              v-else
              class="video-window-line"
              :class="[`video-window-line--${normalizeStyle(line.style) || (i === 0 ? 'label' : 'value')}`]"
            >{{ userData.interpolate(line.text || '') }}</div>
          </template>
        </div>
      </div>
    </transition>

    <transition name="window-overlay-fade">
      <div
        v-if="showInlineDigitHit"
        class="video-digit-hit-overlay"
      >
        <div class="vdh-list">
          <div
            v-for="(item, idx) in digitHitItems.slice(0, inlineDigitHitVisible)"
            :key="`${item.label}-${idx}`"
            class="vdh-card"
          >
            <div class="vdh-orb"><span>{{ item.digit }}</span></div>
            <div class="vdh-body">
              <div class="vdh-label">{{ item.label }}</div>
              <div class="vdh-value" v-html="renderDigitHl(item.value, item.digit)" />
            </div>
          </div>
        </div>
      </div>
    </transition>

    <ContinueButton :visible="overlayWaitTapIdx >= 0" @click="resumeFromOverlayPause" />

    <transition name="end-overlay-fade">
      <div v-if="showEndOverlay" class="video-end-overlay-layer" @click.stop>
        <template v-if="currentEndOverlay && currentEndOverlay.kind === 'scenario-hero'">
          <div class="end-scenario-hero">
            <div class="esh-corner esh-corner--tl" />
            <div class="esh-corner esh-corner--tr" />
            <div class="esh-corner esh-corner--bl" />
            <div class="esh-corner esh-corner--br" />
            <div class="esh-kicker">第二组密码 · 来源</div>
            <div v-if="heroCard" class="esh-tag" :class="[`esh-tag--${categoryColor(heroCard.category)}`]">{{ heroCard.category }}</div>
            <div v-if="heroCard" class="esh-headline">{{ heroCard.card.headline }}</div>
            <div v-if="heroCard && heroCard.card.highlight" class="esh-highlight">{{ heroCard.card.highlight }}</div>
            <div v-if="heroCard" class="esh-pill">{{ heroCard.digits }}<span v-if="heroCard.isRank" class="esh-pct-suffix">%</span></div>
          </div>
        </template>

        <template v-else-if="currentEndOverlay && currentEndOverlay.kind === 'scenario-others'">
          <div class="end-scenario-others">
            <div class="eso-divider">
              <span class="eso-divider-line" />
              <span class="eso-divider-text">还有这些高光时刻</span>
              <span class="eso-divider-line" />
            </div>
            <div class="eso-list">
              <div
                v-for="(item, idx) in othersList.slice(0, endOthersVisible)"
                :key="item.id || idx"
                class="eso-card"
              >
                <div class="eso-tag" :class="[`esh-tag--${categoryColor(item.category)}`]">{{ item.category }}</div>
                <div class="eso-body">
                  <div class="eso-headline">{{ item.card.headline }}</div>
                  <div v-if="item.card.highlight" class="eso-highlight">{{ item.card.highlight }}</div>
                </div>
                <div class="eso-pill">{{ item.digits }}<span v-if="item.isRank" class="eso-pct-suffix">%</span></div>
              </div>
            </div>
          </div>
        </template>

        <template v-else-if="currentEndOverlay && currentEndOverlay.kind === 'digit-hit-hold'">
          <div class="end-digit-hit" ref="endDigitHitRef" @scroll="onUserScrollDigitHit" @touchstart="onUserScrollDigitHit" @wheel="onUserScrollDigitHit">
            <div class="vdh-list end-vdh-list">
              <div
                v-for="(item, idx) in digitHitItems.slice(0, endDigitHitVisible)"
                :key="`hold-${item.label}-${idx}`"
                class="vdh-card"
              >
                <div class="vdh-orb"><span>{{ item.digit }}</span></div>
                <div class="vdh-body">
                  <div class="vdh-label">{{ item.label }}</div>
                  <div class="vdh-value" v-html="renderDigitHl(item.value, item.digit)" />
                </div>
              </div>
            </div>
          </div>
        </template>
      </div>
    </transition>

    <ContinueButton :visible="endOverlayContinueReady" @click="advanceEndOverlay" />

    <transition name="pause-overlay-fade">
      <div v-if="showGenderSelect" class="gender-select-overlay" @click.stop>
        <div class="gender-select-title-area">
          <div class="gender-select-decorator"></div>
          <h2 class="gender-select-title">{{ page.genderSelectTitle || '请选择你的身份' }}</h2>
          <div class="gender-select-decorator"></div>
        </div>
        <div class="gender-select-options">
          <button class="gender-select-btn gender-select-btn--male" @click.stop="onGenderPick('male')">
            <span class="gender-select-btn-label">男生</span>
          </button>
          <button class="gender-select-btn gender-select-btn--female" @click.stop="onGenderPick('female')">
            <span class="gender-select-btn-label">女生</span>
          </button>
        </div>
      </div>
    </transition>

    <SubtitleBar
      :visible="showEndDialog"
      :speaker="endDialogData?.speaker || ''"
      :text="endDialogData?.text || ''"
      :has-more="false"
      @advance="onEndDialogAdvance"
    />

    <transition name="alert-enter">
      <div v-if="showOverlay" class="video-overlay">
        <div class="alert-panel" @click.stop>
          <div class="alert-corner alert-corner--tl" />
          <div class="alert-corner alert-corner--tr" />
          <div class="alert-corner alert-corner--bl" />
          <div class="alert-corner alert-corner--br" />
          <div class="alert-scanline" />

          <div class="alert-header">
            <span class="alert-icon">⚠</span>
            <span class="alert-title" :data-text="page.overlayTitle">{{ page.overlayTitle }}</span>
          </div>

          <div class="alert-divider" />

          <p v-if="page.overlaySubtitle" class="alert-body">{{ page.overlaySubtitle }}</p>

          <button class="alert-cta" @click.stop="handleOverlayClick">
            <span class="alert-cta-text">{{ page.overlayCta || '开始追踪' }}</span>
            <span class="alert-cta-arrow">▶</span>
          </button>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { ref, watch, computed, onUnmounted, nextTick } from 'vue'
import { useStoryState } from '../stores/storyState.js'
import { useUserData } from '../stores/userData.js'
import { getCopy } from '../config/copywriting.js'
import SubtitleBar from './SubtitleBar.vue'
import ContinueButton from './ContinueButton.vue'

const props = defineProps({
  page: { type: Object, required: true },
  active: { type: Boolean, default: false },
})

const emit = defineEmits(['page-ready', 'request-advance'])

const storyStore = useStoryState()
const userData = useUserData()
const videoRef = ref(null)
const videoEnded = ref(false)
const showOverlay = ref(false)
const overlayClicked = ref(false)
const showPauseOverlay = ref(false)
const pausePhase = ref(0)
let pauseTriggered = false
let safetyTimer = null
let overlayPauseTimer = null
const overlayPauseConsumed = new Set()
const overlayDismissed = new Set()

const endOverlayIndex = ref(-1)
const endOverlayContinueReady = ref(false)
const endOthersVisible = ref(0)
const endDigitHitVisible = ref(0)
const endDigitHitRef = ref(null)
const overlayWaitTapIdx = ref(-1)
let endOverlayTimers = []
let userScrolledDigitHit = false
let userScrolledTimer = null

function onUserScrollDigitHit() {
  userScrolledDigitHit = true
  if (userScrolledTimer) clearTimeout(userScrolledTimer)
  userScrolledTimer = setTimeout(() => { userScrolledDigitHit = false }, 1500)
}

function clearEndOverlayTimers() {
  endOverlayTimers.forEach(t => clearTimeout(t))
  endOverlayTimers = []
}

const resolvedSrc = computed(() => props.page.src || '')

const shouldMute = computed(() => {
  if (props.page.muted === true) return true
  if (props.page.muted === false) return false
  if (storyStore.userMuted) return true
  return !storyStore.hasInteracted
})

const showEndHint = computed(() => {
  if (props.page.autoAdvance) return false
  if (props.page.returnToEnding) return false
  if (props.page.pauseAtEnd) return false
  return videoEnded.value && !showOverlay.value && !overlayClicked.value && !props.page.overlayTitle
})

const showGenderSelect = computed(() => {
  return videoEnded.value && props.page.pauseAtEnd === 'gender-select'
})

const showOpenButton = computed(() => {
  return showPauseOverlay.value && pausePhase.value === 1 && props.page.pauseAction === 'open-button'
})

function onGenderPick(g) {
  storyStore.makeGenderChoice(g)
}

const showMuteHint = computed(() => {
  if (props.page.autoAdvance) return false
  return !storyStore.hasInteracted && !storyStore.userMuted && !videoEnded.value && !showOverlay.value
})

const showReturnBtn = computed(() => {
  return videoEnded.value && props.page.returnToEnding
})

function handleReturn() {
  storyStore.goToEndingScene()
}

const pauseOverlayData = computed(() => {
  const po = props.page.pauseOverlay
  if (!po) return {}
  return {
    kicker: userData.interpolate(po.kicker || ''),
    title: userData.interpolate(po.title || ''),
    value: userData.interpolate(po.value || ''),
    unit: po.unit || '',
    voiceover: userData.interpolate(po.voiceover || ''),
  }
})

const endDialogData = computed(() => {
  const ed = props.page.endDialog
  if (!ed) return null
  const copy = getCopy(ed.copyField, userData)
  if (!copy) return null
  const punchline = typeof copy === 'string' ? copy : (copy.punchline || copy.comment || '')
  return {
    speaker: ed.speaker || '',
    text: userData.interpolate(punchline),
  }
})

const showEndDialog = computed(() => {
  return videoEnded.value && endDialogData.value && !showPauseOverlay.value
})

const activeWindowIdx = ref(-1)

const windowOverlaysList = computed(() => {
  const w = props.page.windowOverlays
  if (Array.isArray(w)) return w.map(normalizeWindowSegment)
  if (props.page.windowOverlay) return [normalizeWindowSegment(props.page.windowOverlay)]
  return []
})

function normalizeWindowSegment(seg) {
  if (!seg) return null
  if (Array.isArray(seg.lines)) return seg
  if (seg.kind === 'digit-hit-inline') return seg
  const lines = []
  if (seg.label) lines.push({ text: seg.label, style: 'label' })
  if (seg.value) lines.push({ text: seg.value, style: 'value' })
  return { ...seg, lines }
}

function normalizeStyle(s) {
  if (!s) return ''
  if (s === 'title-up10') return 'title'
  if (s === 'big-up10') return 'big'
  return s
}

const activeWindowOverlay = computed(() => {
  const i = activeWindowIdx.value
  return i >= 0 ? windowOverlaysList.value[i] : null
})

const activeWindowOverlayKey = computed(() => activeWindowIdx.value)

const isUp10Overlay = computed(() => {
  const seg = activeWindowOverlay.value
  if (!seg || !Array.isArray(seg.lines)) return false
  return seg.lines.some(l => l && (l.style === 'title-up10' || l.style === 'big-up10'))
})

const showInlineDigitHit = computed(() => {
  if (showEndOverlay.value) return false
  const seg = activeWindowOverlay.value
  return !!(seg && seg.kind === 'digit-hit-inline')
})

const inlineDigitHitVisible = ref(0)
let digitHitInlineTimers = []
function clearDigitHitInlineTimers() {
  digitHitInlineTimers.forEach(t => clearTimeout(t))
  digitHitInlineTimers = []
}

const digitHitItems = computed(() => userData.digitHitRecords || [])

function startInlineDigitHitReveal() {
  clearDigitHitInlineTimers()
  inlineDigitHitVisible.value = 0
  const total = digitHitItems.value.length
  const stepMs = 500
  for (let i = 0; i < total; i++) {
    digitHitInlineTimers.push(setTimeout(() => {
      inlineDigitHitVisible.value = i + 1
    }, 250 + i * stepMs))
  }
}

function renderDigitHl(text, digit) {
  if (!text) return ''
  const safe = String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
  if (!digit) return safe
  const re = new RegExp(`(${digit})`, 'g')
  return safe.replace(re, '<span class="vdh-hl">$1</span>')
}

const heroCard = computed(() => {
  const all = userData.matchedScenarios || []
  const target = String(userData.secondGroupDigits || '')
  return all.find(s => String(s.digits) === target) || all[0] || null
})

const othersList = computed(() => {
  const all = userData.matchedScenarios || []
  const heroId = heroCard.value?.id
  return all.filter(s => s.id !== heroId)
})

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

const endOverlaysList = computed(() => Array.isArray(props.page.endOverlays) ? props.page.endOverlays : [])
const showEndOverlay = computed(() => endOverlayIndex.value >= 0 && endOverlayIndex.value < endOverlaysList.value.length)
const currentEndOverlay = computed(() => showEndOverlay.value ? endOverlaysList.value[endOverlayIndex.value] : null)

function startEndOverlay(idx) {
  clearEndOverlayTimers()

  while (idx < endOverlaysList.value.length) {
    const peek = endOverlaysList.value[idx]
    if (peek && peek.kind === 'scenario-others' && othersList.value.length === 0) {
      idx++
      continue
    }
    break
  }

  if (idx >= endOverlaysList.value.length) {
    endOverlayIndex.value = -1
    emit('request-advance')
    return
  }

  endOverlayIndex.value = idx
  endOverlayContinueReady.value = false
  endOthersVisible.value = 0
  endDigitHitVisible.value = 0
  userScrolledDigitHit = false

  const seg = endOverlaysList.value[idx]
  if (!seg) return

  if (seg.kind === 'scenario-others') {
    const total = othersList.value.length
    const stepMs = 350
    for (let i = 0; i < total; i++) {
      endOverlayTimers.push(setTimeout(() => { endOthersVisible.value = i + 1 }, 200 + i * stepMs))
    }
    endOverlayTimers.push(setTimeout(() => { endOverlayContinueReady.value = true }, 200 + total * stepMs + 250))
  } else if (seg.kind === 'scenario-hero') {
    endOverlayTimers.push(setTimeout(() => { endOverlayContinueReady.value = true }, 800))
  } else if (seg.kind === 'digit-hit-hold') {
    const total = digitHitItems.value.length
    if (inlineDigitHitVisible.value >= total && total > 0) {
      endDigitHitVisible.value = total
      nextTick(() => autoScrollDigitHit())
      endOverlayTimers.push(setTimeout(() => { endOverlayContinueReady.value = true }, 200))
    } else {
      const stepMs = 420
      const startFrom = Math.max(0, inlineDigitHitVisible.value)
      endDigitHitVisible.value = startFrom
      for (let i = startFrom; i < total; i++) {
        endOverlayTimers.push(setTimeout(() => {
          endDigitHitVisible.value = i + 1
          nextTick(() => autoScrollDigitHit())
        }, 250 + (i - startFrom) * stepMs))
      }
      endOverlayTimers.push(setTimeout(() => { endOverlayContinueReady.value = true }, 250 + (total - startFrom) * stepMs + 250))
    }
  } else {
    endOverlayContinueReady.value = true
  }
}

function autoScrollDigitHit() {
  if (userScrolledDigitHit) return
  const el = endDigitHitRef.value
  if (!el) return
  el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
}

function advanceEndOverlay() {
  const next = endOverlayIndex.value + 1
  if (next < endOverlaysList.value.length) {
    startEndOverlay(next)
  } else {
    clearEndOverlayTimers()
    endOverlayIndex.value = -1
    emit('request-advance')
  }
}

const GRADUATION_DATE_STR = '2026-06-16'

const progressPercent = computed(() => {
  const enroll = userData.enrollDate ? new Date(userData.enrollDate) : null
  const grad = new Date(GRADUATION_DATE_STR)
  const now = new Date()
  if (!enroll || isNaN(enroll.getTime()) || isNaN(grad.getTime())) return 100
  const total = grad.getTime() - enroll.getTime()
  if (total <= 0) return 100
  const elapsed = Math.min(now.getTime(), grad.getTime()) - enroll.getTime()
  const pct = Math.max(0, Math.min(100, (elapsed / total) * 100))
  return Math.round(pct * 10) / 10
})

function formatDateShort(s) {
  if (!s) return ''
  const d = new Date(s)
  if (isNaN(d.getTime())) return s
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}.${m}.${day}`
}

function onTimeUpdate() {
  const v = videoRef.value
  if (!v) return

  if (v.duration && Number.isFinite(v.duration)) {
    storyStore.setVideoProgress(v.currentTime / v.duration)
  }

  const list = windowOverlaysList.value
  if (list.length) {
    const t = v.currentTime
    let nextIdx = -1
    for (let i = 0; i < list.length; i++) {
      if (overlayDismissed.has(i)) continue
      const s = list[i]
      if (t >= s.start && t <= s.end) { nextIdx = i; break }
    }
    if (nextIdx !== activeWindowIdx.value) {
      activeWindowIdx.value = nextIdx
      const seg = nextIdx >= 0 ? list[nextIdx] : null
      if (seg && seg.kind === 'digit-hit-inline') {
        startInlineDigitHitReveal()
      } else {
        clearDigitHitInlineTimers()
        inlineDigitHitVisible.value = 0
      }
    }

    for (let i = 0; i < list.length; i++) {
      const seg = list[i]
      if (!seg) continue
      if (overlayPauseConsumed.has(i)) continue
      if (!seg.pauseForMs && !seg.pauseUntilTap) continue
      const triggerAt = typeof seg.pauseAt === 'number' ? seg.pauseAt : seg.start
      if (t < triggerAt) continue
      if (t > triggerAt + 1.0) continue
      overlayPauseConsumed.add(i)
      v.pause()
      if (seg.pauseUntilTap) {
        overlayWaitTapIdx.value = i
      } else {
        if (overlayPauseTimer) clearTimeout(overlayPauseTimer)
        overlayPauseTimer = setTimeout(() => {
          overlayPauseTimer = null
          const vv = videoRef.value
          if (vv && !vv.ended) vv.play().catch(() => {})
        }, seg.pauseForMs)
      }
      break
    }
  }

  if (!props.page.pauseAt || pauseTriggered) return
  if (v.currentTime >= props.page.pauseAt) {
    pauseTriggered = true
    v.pause()
    pausePhase.value = 1
    showPauseOverlay.value = true
  }
}

function resumeFromPause() {
  showPauseOverlay.value = false
  pausePhase.value = 0
  const v = videoRef.value
  if (v) {
    v.play().catch(() => {})
  }
}

function resumeFromOverlayPause() {
  const dismissedIdx = overlayWaitTapIdx.value
  if (dismissedIdx >= 0) {
    overlayDismissed.add(dismissedIdx)
    if (activeWindowIdx.value === dismissedIdx) {
      activeWindowIdx.value = -1
    }
  }
  overlayWaitTapIdx.value = -1
  const v = videoRef.value
  if (v && !v.ended) {
    v.play().catch(() => {})
  }
}

function onEndDialogAdvance() {
  emit('request-advance')
}

function onEnded() {
  videoEnded.value = true
  storyStore.setVideoProgress(1)
  if (props.page.returnToEnding) return
  if (props.page.pauseAtEnd === 'end-overlays') {
    const v = videoRef.value
    if (v) {
      v.pause()
      try { v.currentTime = Math.max(0, v.duration - 0.05) } catch (_) {}
    }
    if (endOverlaysList.value.length > 0) {
      startEndOverlay(0)
    } else {
      emit('request-advance')
    }
    return
  }
  if (props.page.pauseAtEnd) {
    const v = videoRef.value
    if (v) {
      v.pause()
      try { v.currentTime = Math.max(0, v.duration - 0.05) } catch (_) {}
    }
    return
  }
  if (props.page.endDialog) return
  if (props.page.overlayTitle) {
    setTimeout(() => { showOverlay.value = true }, 300)
  } else {
    emit('request-advance')
  }
}

function onError() {
  videoEnded.value = true
  emit('page-ready')
}

function handleOverlayClick() {
  if (!overlayClicked.value) {
    overlayClicked.value = true
    showOverlay.value = false
    emit('request-advance')
  }
}

function handleTap() {
  if (!props.active) return

  if (showEndOverlay.value) return

  if (showPauseOverlay.value) {
    resumeFromPause()
    return
  }

  const v = videoRef.value
  if (v && v.muted && !v.ended && !v.paused && !storyStore.userMuted) {
    v.pause()
    v.muted = false
    v.play().catch(() => {
      v.muted = true
      v.play().catch(() => {})
    })
    storyStore.hasInteracted = true
    return
  }

  if (showOverlay.value) return
  if (showGenderSelect.value) return
  if (videoEnded.value) {
    if (props.page.returnToEnding) return
    if (props.page.pauseAtEnd) return
    emit('request-advance')
  }
}

function captureLastFrame() {
  const v = videoRef.value
  if (!v) return
  if (!v.videoWidth || !v.videoHeight) return
  try {
    const w = Math.min(v.videoWidth, 720)
    const h = Math.round(v.videoHeight * (w / v.videoWidth))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    ctx.drawImage(v, 0, 0, w, h)
    const dataUrl = canvas.toDataURL('image/jpeg', 0.78)
    storyStore.setTransitionFrame(dataUrl)
  } catch (_) {
    // canvas tainted on cross-origin OSS without CORS — black gap remains, nothing breaks
  }
}

watch(() => props.active, (val) => {
  if (val) {
    videoEnded.value = false
    showOverlay.value = false
    overlayClicked.value = false
    showPauseOverlay.value = false
    pausePhase.value = 0
    pauseTriggered = false
    activeWindowIdx.value = -1
    overlayPauseConsumed.clear()
    overlayDismissed.clear()
    endOverlayIndex.value = -1
    endOverlayContinueReady.value = false
    endOthersVisible.value = 0
    endDigitHitVisible.value = 0
    inlineDigitHitVisible.value = 0
    overlayWaitTapIdx.value = -1
    userScrolledDigitHit = false
    if (userScrolledTimer) { clearTimeout(userScrolledTimer); userScrolledTimer = null }
    clearEndOverlayTimers()
    clearDigitHitInlineTimers()
    if (overlayPauseTimer) { clearTimeout(overlayPauseTimer); overlayPauseTimer = null }
    clearTimeout(safetyTimer)
    safetyTimer = setTimeout(() => {
      if (!videoEnded.value) {
        videoEnded.value = true
        emit('page-ready')
      }
    }, 60000)

    nextTick(() => {
      nextTick(() => {
        const v = videoRef.value
        if (!v || !resolvedSrc.value) return

        if (!v.src || v.src !== resolvedSrc.value) {
          v.src = resolvedSrc.value
        }

        v.muted = shouldMute.value
        v.currentTime = 0

        const onReady = () => {
          storyStore.clearTransitionFrame()
        }
        v.addEventListener('canplay', onReady, { once: true })
        v.addEventListener('playing', onReady, { once: true })

        const tryPlay = () => {
          v.muted = shouldMute.value
          v.play().catch(() => {
            v.muted = true
            v.play().catch(() => {})
          })
        }

        if (v.readyState >= 2) {
          tryPlay()
          storyStore.clearTransitionFrame()
        } else {
          v.addEventListener('canplay', tryPlay, { once: true })
          v.load()
        }
      })
    })
  } else {
    clearTimeout(safetyTimer)
    clearEndOverlayTimers()
    clearDigitHitInlineTimers()
    if (overlayPauseTimer) { clearTimeout(overlayPauseTimer); overlayPauseTimer = null }
    captureLastFrame()
    const v = videoRef.value
    if (v) v.pause()
  }
}, { immediate: true })

watch(() => storyStore.hasInteracted, (interacted) => {
  const v = videoRef.value
  if (v && !v.paused && !v.ended) {
    v.muted = storyStore.userMuted || !interacted
  }
})

watch(() => storyStore.userMuted, (muted) => {
  const v = videoRef.value
  if (v && !v.paused && !v.ended) {
    v.muted = muted || !storyStore.hasInteracted
  }
})

onUnmounted(() => {
  clearTimeout(safetyTimer)
  clearEndOverlayTimers()
  clearDigitHitInlineTimers()
  if (overlayPauseTimer) { clearTimeout(overlayPauseTimer); overlayPauseTimer = null }
  const v = videoRef.value
  if (v) v.pause()
})
</script>

<style scoped>
.video-page {
  width: 100%;
  height: 100%;
  position: relative;
  z-index: 2;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #000;
}

.video-full {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.video-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.75);
  z-index: 10;
}

.alert-panel {
  width: min(88vw, 340px);
  background: rgba(12, 10, 18, 0.96);
  border: 1px solid rgba(255, 60, 40, 0.4);
  padding: 28px 24px 24px;
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 0;
}

.alert-corner {
  position: absolute;
  width: 14px;
  height: 14px;
  pointer-events: none;
}
.alert-corner--tl { top: -2px; left: -2px; border-top: 2px solid #ff4040; border-left: 2px solid #ff4040; }
.alert-corner--tr { top: -2px; right: -2px; border-top: 2px solid #ff4040; border-right: 2px solid #ff4040; }
.alert-corner--bl { bottom: -2px; left: -2px; border-bottom: 2px solid #ff4040; border-left: 2px solid #ff4040; }
.alert-corner--br { bottom: -2px; right: -2px; border-bottom: 2px solid #ff4040; border-right: 2px solid #ff4040; }

.alert-scanline {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, transparent, rgba(255, 60, 40, 0.6), transparent);
  opacity: 0.5;
  animation: scanline-move 3s linear infinite;
  pointer-events: none;
}
@keyframes scanline-move {
  from { top: 0; }
  to { top: 100%; }
}

.alert-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
}

.alert-icon {
  font-size: 1.3rem;
  color: #ff4040;
  animation: icon-pulse 2s ease-in-out infinite;
  flex-shrink: 0;
}
@keyframes icon-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

.alert-title {
  font-family: var(--font-pixel);
  font-size: 1.15rem;
  font-weight: 700;
  color: #ffffff;
  letter-spacing: 0.12em;
  position: relative;
}
.alert-title::after {
  content: attr(data-text);
  position: absolute;
  top: 0;
  left: 2px;
  color: #ff0040;
  clip-path: inset(0 0 100% 0);
  animation: title-glitch 5s infinite steps(2);
  pointer-events: none;
}
@keyframes title-glitch {
  0%, 93% { clip-path: inset(0 0 100% 0); }
  94% { clip-path: inset(15% 0 55% 0); left: 2px; }
  96% { clip-path: inset(55% 0 15% 0); left: -1px; }
  98% { clip-path: inset(0 0 100% 0); }
}

.alert-divider {
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(255, 60, 40, 0.35), transparent);
  margin-bottom: 16px;
}

.alert-body {
  font-family: var(--font-body);
  font-size: 0.88rem;
  line-height: 1.7;
  color: rgba(255, 255, 255, 0.75);
  margin: 0 0 24px 0;
}

.alert-cta {
  width: 100%;
  height: 52px;
  background: linear-gradient(135deg, #e03020 0%, #cc2010 100%);
  border: 1px solid rgba(255, 100, 80, 0.4);
  border-radius: 0;
  color: #ffffff;
  font-family: var(--font-pixel);
  font-size: 0.95rem;
  font-weight: 700;
  letter-spacing: 0.15em;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  position: relative;
  overflow: hidden;
  transition: transform 0.15s, box-shadow 0.15s;
  -webkit-tap-highlight-color: transparent;
  box-shadow: 0 0 20px rgba(220, 40, 20, 0.3);
}

.alert-cta:active {
  transform: scale(0.97);
  box-shadow: 0 0 30px rgba(220, 40, 20, 0.6);
}

.alert-cta::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.15), transparent);
  animation: btn-sweep 3s ease-in-out infinite;
}
@keyframes btn-sweep {
  0%, 65% { left: -100%; }
  100% { left: 100%; }
}

.alert-cta-text {
  position: relative;
  z-index: 1;
}

.alert-cta-arrow {
  font-size: 0.7rem;
  position: relative;
  z-index: 1;
  animation: arrow-nudge 1.5s ease-in-out infinite;
}
@keyframes arrow-nudge {
  0%, 100% { transform: translateX(0); }
  50% { transform: translateX(4px); }
}

.alert-enter-enter-active {
  transition: opacity 0.3s ease-out;
}
.alert-enter-enter-active .alert-panel {
  animation: panel-in 0.35s cubic-bezier(0.16, 1, 0.3, 1);
}
.alert-enter-leave-active {
  transition: opacity 0.2s ease-in;
}
.alert-enter-enter-from,
.alert-enter-leave-to {
  opacity: 0;
}

@keyframes panel-in {
  from { opacity: 0; transform: scale(0.92) translateY(12px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
}

.video-end-hint {
  position: absolute;
  bottom: 28px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 5;
  pointer-events: none;
}
.video-end-hint-text {
  font-family: var(--font-pixel);
  font-size: 0.78rem;
  font-weight: 700;
  color: #ffe7a1;
  letter-spacing: 0.16em;
  padding: 0.6rem 1.5rem;
  border: 1.5px solid rgba(255, 215, 130, 0.6);
  border-radius: 24px;
  background: linear-gradient(135deg, #1a1a2e 0%, #0d0d18 100%);
  box-shadow:
    0 6px 24px rgba(0, 0, 0, 0.6),
    0 0 0 1px rgba(0, 0, 0, 0.4),
    0 0 18px rgba(255, 215, 130, 0.22),
    inset 0 1px 0 rgba(255, 255, 255, 0.08);
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.7);
  animation: video-hint-pulse 1.6s ease-in-out infinite;
}
@keyframes video-hint-pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.04); }
}

.hint-fade-enter-active { transition: opacity 0.4s ease-out; }
.hint-fade-leave-active { transition: opacity 0.2s ease-in; }
.hint-fade-enter-from, .hint-fade-leave-to { opacity: 0; }

.video-return-btn {
  position: absolute;
  bottom: 28px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 5;
  padding: 0.5rem 1.4rem;
  background: rgba(20, 10, 4, 0.42);
  border: 1px solid rgba(255, 236, 179, 0.18);
  border-radius: 999px;
  color: rgba(255, 244, 219, 0.72);
  font-family: var(--font-body);
  font-size: 0.7rem;
  letter-spacing: 0.08em;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: opacity 0.25s ease;
}
.video-return-btn:active { opacity: 0.6; transform: translateX(-50%) scale(0.96); }

.video-pause-overlay {
  position: absolute;
  inset: 0;
  z-index: 12;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
  cursor: pointer;
}

.pause-overlay-card {
  width: min(88%, 360px);
  padding: 1.4rem 1.2rem;
  border-radius: 16px;
  border: 1px solid rgba(255, 222, 154, 0.32);
  background: rgba(12, 8, 6, 0.72);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  box-shadow: 0 0 42px rgba(0, 229, 255, 0.08), 0 18px 60px rgba(0, 0, 0, 0.4);
  text-align: center;
  animation: pause-card-in 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.pause-overlay-kicker {
  font-family: 'Courier New', Courier, monospace;
  font-size: 0.54rem;
  color: rgba(143, 247, 255, 0.86);
  letter-spacing: 0.3em;
  text-transform: uppercase;
}

.pause-overlay-title {
  margin-top: 0.6rem;
  font-size: 1rem;
  font-weight: 700;
  color: rgba(255, 242, 210, 0.92);
  letter-spacing: 0.1em;
}

.pause-overlay-number {
  margin: 0.8rem 0 0.4rem;
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 0.2rem;
}

.pause-overlay-value {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 3.6rem;
  font-weight: 700;
  color: #fff2b4;
  line-height: 1;
  text-shadow: 0 0 12px rgba(255, 225, 132, 0.8), 0 0 36px rgba(255, 189, 82, 0.3);
}

.pause-overlay-unit {
  font-size: 1.1rem;
  font-weight: 700;
  color: rgba(255, 239, 198, 0.86);
}

.pause-overlay-voice {
  margin-top: 0.5rem;
  font-size: 0.85rem;
  color: rgba(246, 245, 230, 0.82);
  line-height: 1.7;
}

.pause-overlay-hint {
  margin-top: 1rem;
  font-family: 'Courier New', monospace;
  font-size: 0.65rem;
  color: rgba(255, 255, 255, 0.45);
  letter-spacing: 0.1em;
  animation: video-hint-pulse 1.5s ease-in-out infinite;
}

@keyframes pause-card-in {
  from { opacity: 0; transform: translateY(12px) scale(0.95); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

.pause-overlay-fade-enter-active { transition: opacity 0.35s ease-out; }
.pause-overlay-fade-leave-active { transition: opacity 0.25s ease-in; }
.pause-overlay-fade-enter-from, .pause-overlay-fade-leave-to { opacity: 0; }

.video-mute-hint {
  position: absolute;
  top: 20px;
  right: 16px;
  z-index: 5;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  background: rgba(0, 0, 0, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 20px;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.mute-hint-icon {
  font-size: 0.9rem;
}
.mute-hint-text {
  font-family: var(--font-body);
  font-size: 0.65rem;
  color: rgba(255, 255, 255, 0.7);
  letter-spacing: 0.05em;
}

.gender-select-overlay {
  position: absolute;
  inset: 0;
  z-index: 14;
  pointer-events: none;
}
.gender-select-overlay > * { pointer-events: auto; }

.gender-select-title-area {
  position: absolute;
  top: 6%;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.6rem;
  padding: 0 1.5rem;
}
.gender-select-title {
  font-family: -apple-system, 'PingFang SC', 'Hiragino Sans GB', sans-serif;
  font-size: 1.8rem;
  font-weight: 800;
  letter-spacing: 0.22em;
  color: #fff7d5;
  -webkit-text-stroke: 1px rgba(60, 30, 0, 0.85);
  text-shadow:
    0 2px 6px rgba(0, 0, 0, 0.85),
    0 0 12px rgba(0, 0, 0, 0.7),
    0 0 20px rgba(255, 215, 100, 0.65),
    0 0 38px rgba(255, 175, 60, 0.4);
  white-space: nowrap;
  margin: 0;
  padding: 0.3rem 0;
  animation: gender-title-shine 3.6s ease-in-out infinite;
}
.gender-select-decorator {
  width: 36px;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(255, 215, 100, 0.7), transparent);
  flex-shrink: 0;
  box-shadow: 0 0 8px rgba(255, 200, 90, 0.4);
}

@keyframes gender-title-shine {
  0%, 100% {
    text-shadow:
      0 2px 6px rgba(0, 0, 0, 0.85),
      0 0 12px rgba(0, 0, 0, 0.7),
      0 0 20px rgba(255, 215, 100, 0.65),
      0 0 38px rgba(255, 175, 60, 0.4);
  }
  50% {
    text-shadow:
      0 2px 6px rgba(0, 0, 0, 0.85),
      0 0 14px rgba(0, 0, 0, 0.75),
      0 0 28px rgba(255, 230, 145, 0.95),
      0 0 56px rgba(255, 195, 80, 0.6);
  }
}

.gender-select-options {
  position: absolute;
  top: 50%;
  left: 0;
  right: 0;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 3rem;
  padding: 0 2rem;
}

.gender-select-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 138px;
  height: 58px;
  border-radius: 22px;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  border: 1px solid rgba(255, 225, 155, 0.65);
  background:
    radial-gradient(circle at 50% 18%, rgba(255, 240, 195, 0.22), transparent 65%),
    linear-gradient(180deg, rgba(38, 22, 8, 0.5), rgba(20, 12, 6, 0.74));
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  box-shadow:
    0 0 0 1px rgba(255, 245, 210, 0.22) inset,
    0 0 22px rgba(255, 215, 120, 0.32),
    0 0 48px rgba(255, 175, 60, 0.22),
    0 10px 28px rgba(0, 0, 0, 0.45);
  transition: transform 0.2s ease, filter 0.2s ease;
  -webkit-tap-highlight-color: transparent;
  animation: gender-btn-breathe 3.6s ease-in-out infinite;
}
.gender-select-btn::after {
  content: '';
  position: absolute;
  inset: 5px;
  border-radius: 17px;
  border: 1px solid rgba(255, 240, 195, 0.28);
  pointer-events: none;
}
.gender-select-btn::before {
  content: '';
  position: absolute;
  top: 0;
  left: -120%;
  width: 50%;
  height: 100%;
  background: linear-gradient(120deg, transparent, rgba(255, 240, 195, 0.45), transparent);
  transform: skewX(-18deg);
  pointer-events: none;
  animation: gender-btn-sweep 3.6s ease-in-out infinite;
}

.gender-select-btn:active {
  transform: scale(0.96);
  filter: brightness(1.12);
}

.gender-select-btn-label {
  font-family: var(--font-body);
  font-size: 1.18rem;
  font-weight: 700;
  letter-spacing: 0.32em;
  color: #fff7d5;
  -webkit-text-stroke: 0;
  text-shadow:
    0 0 10px rgba(255, 220, 120, 0.85),
    0 0 22px rgba(255, 175, 60, 0.5),
    0 2px 6px rgba(0, 0, 0, 0.7);
  position: relative;
  z-index: 2;
  padding-left: 0.32em;
  animation: gender-label-shine 3.6s ease-in-out infinite;
}

@keyframes gender-btn-breathe {
  0%, 100% {
    box-shadow:
      0 0 0 1px rgba(255, 245, 210, 0.22) inset,
      0 0 22px rgba(255, 215, 120, 0.32),
      0 0 48px rgba(255, 175, 60, 0.22),
      0 10px 28px rgba(0, 0, 0, 0.45);
  }
  50% {
    box-shadow:
      0 0 0 1px rgba(255, 245, 210, 0.32) inset,
      0 0 32px rgba(255, 215, 120, 0.55),
      0 0 70px rgba(255, 175, 60, 0.4),
      0 10px 28px rgba(0, 0, 0, 0.45);
  }
}
@keyframes gender-btn-sweep {
  0%, 70% { left: -120%; }
  100% { left: 220%; }
}
@keyframes gender-label-shine {
  0%, 100% {
    text-shadow:
      0 0 10px rgba(255, 220, 120, 0.85),
      0 0 22px rgba(255, 175, 60, 0.5),
      0 2px 6px rgba(0, 0, 0, 0.7);
  }
  50% {
    text-shadow:
      0 0 14px rgba(255, 230, 145, 1),
      0 0 30px rgba(255, 195, 80, 0.7),
      0 2px 6px rgba(0, 0, 0, 0.7);
  }
}

.video-window-overlay {
  position: absolute;
  inset: 0;
  z-index: 11;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  padding: 0 1.5rem;
  transform: translateY(10%);
}

.video-window-overlay:has(.video-window-line--note),
.video-window-overlay:has(.video-window-line--quote) {
  transform: translateY(5%);
}

.video-window-overlay--up10 {
  transform: translateY(0%);
}

.video-window-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.65rem;
  padding: 1.4rem 2rem 1.6rem;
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
  animation: vw-card-breathe 3.6s ease-in-out infinite;
  max-width: min(86vw, 26rem);
}

.video-window-card::after {
  content: '';
  position: absolute;
  inset: 7px;
  border-radius: 16px;
  border: 1px solid rgba(255, 240, 195, 0.22);
  pointer-events: none;
}

.video-window-corner {
  position: absolute;
  width: 14px;
  height: 14px;
  border: 1.5px solid rgba(255, 222, 150, 0.85);
  pointer-events: none;
  filter: drop-shadow(0 0 4px rgba(255, 200, 100, 0.5));
}
.video-window-corner--tl { top: -1px; left: -1px; border-right: 0; border-bottom: 0; border-top-left-radius: 22px; }
.video-window-corner--tr { top: -1px; right: -1px; border-left: 0; border-bottom: 0; border-top-right-radius: 22px; }
.video-window-corner--bl { bottom: -1px; left: -1px; border-right: 0; border-top: 0; border-bottom-left-radius: 22px; }
.video-window-corner--br { bottom: -1px; right: -1px; border-left: 0; border-top: 0; border-bottom-right-radius: 22px; }

@keyframes vw-card-breathe {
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

.video-window-line {
  text-align: center;
  position: relative;
  z-index: 1;
}

.video-window-line--label {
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

.video-window-line--value {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 2.85rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  line-height: 1;
  color: #fff7d5;
  padding: 0.2rem 0.4rem 0.05rem;
  background: transparent;
  border: none;
  box-shadow: none;
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
  text-shadow:
    0 0 18px rgba(255, 220, 120, 0.85),
    0 0 44px rgba(255, 175, 60, 0.5),
    0 0 80px rgba(255, 140, 40, 0.28),
    0 4px 12px rgba(0, 0, 0, 0.65);
  animation: vw-big-shine 3.6s ease-in-out infinite;
}

.video-window-line--title {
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

.video-window-line--big {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 3rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  line-height: 1;
  color: #fff7d5;
  padding: 0.2rem 0.4rem 0.05rem;
  background: transparent;
  border: none;
  box-shadow: none;
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
  text-shadow:
    0 0 18px rgba(255, 220, 120, 0.85),
    0 0 44px rgba(255, 175, 60, 0.5),
    0 0 80px rgba(255, 140, 40, 0.28),
    0 4px 12px rgba(0, 0, 0, 0.65);
  animation: vw-big-shine 3.6s ease-in-out infinite;
}

.video-window-line--note {
  font-family: var(--font-body);
  font-size: 0.78rem;
  font-weight: 600;
  letter-spacing: 0.18em;
  color: rgba(255, 232, 180, 0.75);
  margin-top: 0.15rem;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.7);
}

.video-window-line--quote {
  font-family: var(--font-body);
  font-size: 0.92rem;
  font-weight: 500;
  letter-spacing: 0.04em;
  color: rgba(255, 245, 220, 0.92);
  margin-top: 0.3rem;
  line-height: 1.6;
  max-width: 18rem;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.7);
}

.video-window-progress {
  width: 100%;
  max-width: 18rem;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  padding: 0.15rem 0.2rem 0;
  position: relative;
  z-index: 1;
}

.vw-progress-bar {
  position: relative;
  width: 100%;
  height: 4px;
  border-radius: 999px;
  background:
    linear-gradient(90deg, rgba(255, 232, 180, 0.18), rgba(255, 232, 180, 0.28));
  border: 1px solid rgba(255, 232, 180, 0.32);
  box-shadow:
    0 0 6px rgba(255, 200, 100, 0.18),
    inset 0 1px 0 rgba(0, 0, 0, 0.4);
  overflow: visible;
}

.vw-progress-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg,
    rgba(255, 220, 130, 0.95),
    rgba(255, 240, 195, 1) 50%,
    rgba(255, 195, 90, 0.95));
  box-shadow:
    0 0 10px rgba(255, 220, 120, 0.85),
    0 0 22px rgba(255, 175, 60, 0.45);
  animation: vw-progress-shine 3s ease-in-out infinite;
  transition: width 0.6s cubic-bezier(0.22, 1, 0.36, 1);
}

.vw-progress-marker {
  position: absolute;
  top: 50%;
  transform: translate(-50%, -50%);
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #fff8df, #ffd97a 60%, #ff9a32);
  box-shadow:
    0 0 8px rgba(255, 220, 120, 0.95),
    0 0 22px rgba(255, 175, 60, 0.55),
    0 0 0 1.5px rgba(255, 250, 220, 0.7);
  animation: vw-progress-pulse 2s ease-in-out infinite;
}

@keyframes vw-progress-shine {
  0%, 100% { filter: brightness(1); }
  50% { filter: brightness(1.18); }
}
@keyframes vw-progress-pulse {
  0%, 100% { transform: translate(-50%, -50%) scale(1); }
  50% { transform: translate(-50%, -50%) scale(1.18); }
}

.vw-progress-dates {
  display: flex;
  justify-content: space-between;
  font-family: 'Courier New', Courier, monospace;
  font-size: 0.58rem;
  font-weight: 600;
  letter-spacing: 0.18em;
  color: rgba(255, 232, 175, 0.72);
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.7);
}

.vw-progress-date--end {
  color: rgba(255, 245, 200, 0.95);
}

@keyframes vw-big-shine {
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

.window-overlay-fade-enter-active { transition: opacity 0.5s ease-out, transform 0.5s cubic-bezier(0.22, 1, 0.36, 1); }
.window-overlay-fade-leave-active { transition: opacity 0.4s ease-in; }
.window-overlay-fade-enter-from { opacity: 0; transform: translateY(8px) scale(0.96); }
.window-overlay-fade-leave-to { opacity: 0; }

.video-open-overlay {
  position: absolute;
  inset: 0;
  z-index: 13;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.35);
  backdrop-filter: blur(2px);
  -webkit-backdrop-filter: blur(2px);
}

.video-open-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 140px;
  padding: 0.95rem 2.4rem;
  border-radius: 6px;
  cursor: pointer;
  background: linear-gradient(135deg, #7ec9ff 0%, #4ea8e0 100%);
  border: 1px solid rgba(220, 240, 255, 0.7);
  color: #0a2540;
  box-shadow:
    0 0 22px rgba(126, 201, 255, 0.55),
    0 0 56px rgba(126, 201, 255, 0.22),
    0 8px 24px rgba(0, 0, 0, 0.45),
    inset 0 1px 0 rgba(255, 255, 255, 0.5);
  -webkit-tap-highlight-color: transparent;
  position: relative;
  overflow: hidden;
  animation: vp-open-pulse 2s ease-in-out infinite;
  transition: transform 0.15s ease;
}
.video-open-btn::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.45), transparent);
  animation: vp-open-sweep 2.6s ease-in-out infinite;
}
.video-open-btn:active {
  transform: scale(0.96);
  box-shadow:
    0 0 30px rgba(126, 201, 255, 0.7),
    0 0 64px rgba(126, 201, 255, 0.3),
    0 4px 16px rgba(0, 0, 0, 0.5);
}
.video-open-btn-text {
  font-family: var(--font-pixel);
  font-size: 1.1rem;
  font-weight: 800;
  letter-spacing: 0.4em;
  text-shadow: 0 1px 2px rgba(255, 255, 255, 0.4);
  position: relative;
  z-index: 1;
}
@keyframes vp-open-pulse {
  0%, 100% {
    box-shadow:
      0 0 18px rgba(126, 201, 255, 0.45),
      0 0 44px rgba(126, 201, 255, 0.18),
      0 8px 24px rgba(0, 0, 0, 0.45),
      inset 0 1px 0 rgba(255, 255, 255, 0.5);
  }
  50% {
    box-shadow:
      0 0 32px rgba(126, 201, 255, 0.75),
      0 0 70px rgba(126, 201, 255, 0.32),
      0 8px 24px rgba(0, 0, 0, 0.45),
      inset 0 1px 0 rgba(255, 255, 255, 0.55);
  }
}
@keyframes vp-open-sweep {
  0%, 60% { left: -100%; }
  100% { left: 100%; }
}

.video-digit-hit-overlay {
  position: absolute;
  inset: 0;
  z-index: 11;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: flex-start;
  pointer-events: none;
  padding: 8vh 0.85rem 12vh;
  overflow: hidden;
}
.vdh-list {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  width: 100%;
  max-width: 100%;
}
.video-digit-hit-overlay .vdh-list {
  -webkit-mask-image: linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.5) 6%, #000 16%, #000 84%, rgba(0,0,0,0.5) 94%, transparent 100%);
  mask-image: linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.5) 6%, #000 16%, #000 84%, rgba(0,0,0,0.5) 94%, transparent 100%);
}
.vdh-card {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.45rem 0.7rem;
  background: rgba(28, 18, 8, 0.42);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
  border: 1px solid rgba(255, 220, 140, 0.5);
  border-radius: 12px;
  box-shadow:
    0 4px 14px rgba(0, 0, 0, 0.4),
    0 0 12px rgba(255, 200, 90, 0.18);
  animation: vdh-card-in 0.5s cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes vdh-card-in {
  from { opacity: 0; transform: translateY(14px) scale(0.95); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
.vdh-orb {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: radial-gradient(circle at 30% 30%, rgba(255, 235, 160, 0.4), rgba(255, 160, 50, 0.7));
  border: 2px solid rgba(255, 220, 130, 0.95);
  box-shadow:
    0 0 14px rgba(255, 220, 120, 0.7),
    0 0 28px rgba(255, 175, 50, 0.4);
}
.vdh-orb span {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1.1rem;
  font-weight: 900;
  color: #fffbe0;
  text-shadow: 0 0 8px rgba(255, 220, 120, 0.95), 0 1px 3px rgba(0, 0, 0, 0.85);
}
.vdh-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
}
.vdh-label {
  font-family: var(--font-body);
  font-size: 0.74rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: #fff5dc;
  text-shadow: 0 0 4px rgba(0,0,0,0.85), 0 2px 6px rgba(0,0,0,0.8);
  line-height: 1.3;
}
.vdh-value {
  font-family: var(--font-body);
  font-size: 0.88rem;
  font-weight: 800;
  color: #fff8e6;
  text-shadow: 0 0 5px rgba(0,0,0,0.95), 0 2px 8px rgba(0,0,0,0.85);
  letter-spacing: 0.02em;
  word-break: break-all;
  line-height: 1.35;
}
.vdh-value :deep(.vdh-hl) {
  display: inline-block;
  font-family: 'Comic Sans MS', 'Marker Felt', 'PingFang SC', sans-serif;
  font-size: 1.45em;
  font-weight: 900;
  color: #ffa040;
  -webkit-text-stroke: 0.6px #4a1f00;
  text-shadow:
    0 0 6px rgba(255, 180, 90, 0.95),
    0 0 14px rgba(255, 140, 50, 0.7),
    0 0 24px rgba(230, 110, 30, 0.45),
    0 2px 4px rgba(0, 0, 0, 0.85);
  margin: 0 0.06em;
  transform: translateY(-0.04em) rotate(-3deg);
  animation: vdh-hl-bounce 1.6s ease-in-out infinite;
}
@keyframes vdh-hl-bounce {
  0%, 100% { transform: translateY(-0.04em) rotate(-3deg) scale(1); }
  50% { transform: translateY(-0.12em) rotate(2deg) scale(1.08); }
}

.video-end-overlay-layer {
  position: absolute;
  inset: 0;
  z-index: 14;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  pointer-events: auto;
}

.end-overlay-fade-enter-active { transition: opacity 0.4s ease-out, transform 0.45s cubic-bezier(0.22, 1, 0.36, 1); }
.end-overlay-fade-leave-active { transition: opacity 0.25s ease-in; }
.end-overlay-fade-enter-from { opacity: 0; transform: translateY(10px); }
.end-overlay-fade-leave-to { opacity: 0; }

.end-scenario-hero {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.6rem;
  padding: 1.6rem 1.6rem 1.7rem;
  border-radius: 22px;
  border: 1px solid rgba(255, 225, 155, 0.62);
  background:
    radial-gradient(circle at 50% 18%, rgba(255, 240, 195, 0.22), transparent 62%),
    linear-gradient(180deg, rgba(38, 22, 8, 0.55), rgba(20, 12, 6, 0.78));
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  box-shadow:
    0 0 0 1px rgba(255, 245, 210, 0.18) inset,
    0 0 32px rgba(255, 215, 120, 0.32),
    0 0 70px rgba(255, 175, 60, 0.22),
    0 18px 52px rgba(0, 0, 0, 0.5);
  animation: ms-hero-breathe 3.6s ease-in-out infinite;
  max-width: min(86vw, 26rem);
  width: 100%;
  margin: auto;
}
.end-scenario-hero::after {
  content: '';
  position: absolute;
  inset: 7px;
  border-radius: 16px;
  border: 1px solid rgba(255, 240, 195, 0.22);
  pointer-events: none;
}
.esh-corner {
  position: absolute;
  width: 14px;
  height: 14px;
  border: 1.5px solid rgba(255, 222, 150, 0.85);
  pointer-events: none;
  filter: drop-shadow(0 0 4px rgba(255, 200, 100, 0.5));
}
.esh-corner--tl { top: -1px; left: -1px; border-right: 0; border-bottom: 0; border-top-left-radius: 22px; }
.esh-corner--tr { top: -1px; right: -1px; border-left: 0; border-bottom: 0; border-top-right-radius: 22px; }
.esh-corner--bl { bottom: -1px; left: -1px; border-right: 0; border-top: 0; border-bottom-left-radius: 22px; }
.esh-corner--br { bottom: -1px; right: -1px; border-left: 0; border-top: 0; border-bottom-right-radius: 22px; }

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

.esh-kicker {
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
.esh-tag {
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
.esh-tag--cyan      { background: linear-gradient(135deg, rgba(110, 230, 255, 0.32), rgba(60, 180, 230, 0.42)); color: #d8f6ff; border: 1px solid rgba(150, 230, 255, 0.45); }
.esh-tag--amber     { background: linear-gradient(135deg, rgba(255, 200, 100, 0.32), rgba(230, 150, 60, 0.42)); color: #fff0d0; border: 1px solid rgba(255, 220, 140, 0.45); }
.esh-tag--violet    { background: linear-gradient(135deg, rgba(180, 140, 255, 0.32), rgba(140, 100, 220, 0.42)); color: #ece0ff; border: 1px solid rgba(190, 160, 255, 0.45); }
.esh-tag--rose      { background: linear-gradient(135deg, rgba(255, 140, 180, 0.32), rgba(220, 100, 150, 0.42)); color: #ffdcec; border: 1px solid rgba(255, 170, 200, 0.45); }
.esh-tag--tangerine { background: linear-gradient(135deg, rgba(255, 160, 90, 0.32), rgba(230, 120, 60, 0.42)); color: #ffe0c8; border: 1px solid rgba(255, 180, 130, 0.45); }
.esh-tag--mint      { background: linear-gradient(135deg, rgba(120, 220, 180, 0.32), rgba(80, 180, 140, 0.42)); color: #d8f6e6; border: 1px solid rgba(150, 230, 200, 0.45); }
.esh-tag--gold      { background: linear-gradient(135deg, rgba(255, 220, 130, 0.32), rgba(230, 180, 80, 0.42)); color: #fff5d0; border: 1px solid rgba(255, 215, 130, 0.45); }

.esh-headline {
  font-family: var(--font-body);
  font-size: 1.22rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: rgba(255, 248, 230, 0.98);
  line-height: 1.5;
  text-align: center;
  text-shadow: 0 0 14px rgba(255, 215, 100, 0.4), 0 2px 6px rgba(0, 0, 0, 0.7);
  position: relative;
  z-index: 1;
  max-width: 92%;
}
.esh-highlight {
  font-family: var(--font-body);
  font-size: 0.92rem;
  font-weight: 500;
  letter-spacing: 0.04em;
  color: rgba(255, 232, 180, 0.86);
  line-height: 1.55;
  text-align: center;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.6);
  position: relative;
  z-index: 1;
}
.esh-pill {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 3rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  line-height: 1;
  color: #fff7d5;
  padding: 0.1rem 0.4rem 0.05rem;
  margin-top: 0.15rem;
  text-shadow:
    0 0 18px rgba(255, 220, 120, 0.85),
    0 0 44px rgba(255, 175, 60, 0.5),
    0 0 80px rgba(255, 140, 40, 0.28),
    0 4px 12px rgba(0, 0, 0, 0.65);
  animation: vw-big-shine 3.6s ease-in-out infinite;
  position: relative;
  z-index: 1;
}
.esh-pct-suffix {
  font-size: 0.42em;
  font-weight: 700;
  margin-left: 0.06em;
  opacity: 0.88;
  vertical-align: 0.55em;
  letter-spacing: 0;
}

.end-scenario-others {
  width: 100%;
  max-width: min(94vw, 28rem);
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-top: 4vh;
}
.eso-divider {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.7rem;
  margin-bottom: 0.3rem;
}
.eso-divider-line {
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(255, 225, 160, 0.4), transparent);
  max-width: 4rem;
}
.eso-divider-text {
  font-family: var(--font-body);
  font-size: 0.74rem;
  font-weight: 600;
  letter-spacing: 0.18em;
  color: rgba(255, 232, 180, 0.85);
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.7);
  white-space: nowrap;
}
.eso-list {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}
.eso-card {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  padding: 0.7rem 0.85rem;
  border-radius: 14px;
  background: rgba(20, 14, 8, 0.7);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 220, 150, 0.38);
  box-shadow:
    0 8px 24px rgba(0, 0, 0, 0.5),
    inset 0 1px 0 rgba(255, 240, 200, 0.08);
  animation: vdh-card-in 0.5s cubic-bezier(0.22, 1, 0.36, 1);
}
.eso-tag {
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
.eso-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.16rem;
}
.eso-headline {
  font-family: var(--font-body);
  font-size: 0.84rem;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: rgba(255, 248, 230, 0.96);
  line-height: 1.4;
}
.eso-highlight {
  font-family: var(--font-body);
  font-size: 0.7rem;
  font-weight: 500;
  letter-spacing: 0.02em;
  color: rgba(255, 232, 180, 0.72);
  line-height: 1.4;
}
.eso-pill {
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
.eso-pct-suffix {
  font-size: 0.58em;
  font-weight: 700;
  margin-left: 0.05em;
  opacity: 0.9;
  vertical-align: 0.18em;
  letter-spacing: 0;
}

.end-digit-hit {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  padding: 10vh 1rem 10vh;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  box-sizing: border-box;
}
.end-vdh-list {
  width: 100%;
  -webkit-mask-image: none;
  mask-image: none;
}
</style>
