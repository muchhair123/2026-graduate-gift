<template>
  <div class="narrative-card" :class="{ 'narrative-card--glitch': page.popupStyle === 'glass' }" @click.stop="handleTap">
    <div class="narrative-inner" :class="{ 'narrative-inner--glass': page.popupStyle === 'glass' }">
      <div v-for="(item, i) in contentLines" :key="item._idx" class="narrative-item" :class="{ 'narrative-item--visible': item._idx <= currentLineIndex }">

        <div v-if="item.mode === 'alert'" class="system-alert">
          <div class="alert-title">
            <svg v-if="item.icon === 'warning'" class="warning-icon" viewBox="0 0 24 24"><path d="M12 2L1 21h22L12 2z" fill="#FFD700" stroke="#E6A800" stroke-width="0.8"/><rect x="11" y="10" width="2" height="6" rx="1" fill="#000"/><circle cx="12" cy="18" r="1.2" fill="#000"/></svg>
            {{ interpolate(item.texts[0]) }}
          </div>
          <div v-for="(t, j) in item.texts.slice(1)" :key="j" class="alert-line">{{ interpolate(t) }}</div>
        </div>

        <div v-else-if="item.mode === 'progress-bar'" class="progress-bar-wrapper">
          <div class="progress-bar-label-row">
            <span class="progress-bar-title">匹配进度</span>
            <span class="progress-bar-pct">99%</span>
          </div>
          <div class="progress-bar-track">
            <div class="progress-bar-fill" />
            <div class="progress-bar-gap" />
          </div>
        </div>

        <div v-else-if="item.mode === 'terminal'" class="terminal-block">
          <div v-for="(t, j) in item.texts" :key="j" class="terminal-line" :style="{ animationDelay: j * 0.15 + 's' }">{{ t }}</div>
          <span class="terminal-cursor">&#9612;</span>
        </div>

        <div v-else-if="item.mode === 'terminal-line' && item.style === 'title'" class="terminal-title-line">
          <svg v-if="item.icon === 'warning'" class="warning-icon" viewBox="0 0 24 24"><path d="M12 2L1 21h22L12 2z" fill="#FFD700" stroke="#E6A800" stroke-width="0.8"/><rect x="11" y="10" width="2" height="6" rx="1" fill="#000"/><circle cx="12" cy="18" r="1.2" fill="#000"/></svg>
          {{ interpolate(item.text) }}
        </div>

        <div v-else-if="item.mode === 'terminal-line' && item.style === 'amount'" class="terminal-amount-line">
          <div class="terminal-amount-label">{{ item.label }}</div>
          <div class="terminal-amount-value">{{ interpolate(item.text) }}</div>
        </div>

        <div v-else-if="item.mode === 'terminal-line' && item.clickable" class="terminal-action-line" @click.stop="onActionClick">
          <span class="terminal-prefix">&gt; </span>
          <span class="terminal-action-label">{{ interpolate(item.label || '') }}</span>
          <button class="terminal-action-btn">{{ interpolate(item.btnText || item.text) }}</button>
        </div>

        <div v-else-if="item.mode === 'terminal-line'" class="terminal-single-line" :class="{ 'terminal-single-line--danger': item.style === 'danger' }">
          <span class="terminal-prefix">&gt; </span>{{ interpolate(item.text) }}
        </div>

        <div v-else-if="item.mode === 'file'" class="file-reveal-box">
          <div class="file-label">{{ item.label }}</div>
          <div class="file-path">{{ item.filename }}</div>
          <div class="file-timestamp">{{ item.timestamp }}</div>
          <div class="file-status">{{ item.status }}</div>
        </div>

        <div v-else-if="item.mode === 'highlight'" class="highlight-block" :class="[{ 'highlight-block--ripple': item.ripple }, item.style ? `highlight-block--${item.style}` : '']">
          <span
            v-for="(c, ci) in parseDigits(item)"
            :key="ci"
            class="hl-char"
            :class="{
              'hl-char--focused': c.focused,
              'hl-char--dimmed': c.dimmed,
              'hl-char--symbol': c.symbol,
            }"
            :style="{ '--ci': ci }"
          >{{ c.ch }}</span>
        </div>

        <div v-else-if="item.mode === 'receipt'" class="receipt-card">
          <div class="receipt-eyebrow">{{ interpolate(item.eyebrow) }}</div>
          <div class="receipt-title">{{ interpolate(item.title) }}</div>
          <div class="receipt-amount">{{ interpolate(item.amount) }}</div>
          <div class="receipt-body">
            <p v-for="(text, j) in item.body" :key="j">{{ interpolate(text) }}</p>
          </div>
          <div class="receipt-sign">{{ interpolate(item.sign) }}</div>
        </div>

        <div v-else-if="item.mode === 'email-error'" class="email-error-block">
          <div class="email-error-card">
            <div class="email-error-corner email-error-corner--tl" />
            <div class="email-error-corner email-error-corner--tr" />
            <div class="email-error-corner email-error-corner--bl" />
            <div class="email-error-corner email-error-corner--br" />
            <div class="email-error-text">{{ interpolate(item.errorText || '检测到特殊密码') }}</div>
            <div class="email-error-password">{{ interpolate(item.password || '') }}</div>
          </div>
        </div>

        <div v-else-if="item.mode === 'open-button'" class="open-button-block">
          <button class="open-button-btn" @click.stop="onActionClick">
            <span class="open-button-text">{{ interpolate(item.label || 'OPEN') }}</span>
          </button>
        </div>

      </div>
    </div>

    <ContinueButton
      :visible="emailErrorReady"
      @click="onActionClick"
    />

    <SubtitleBar
      :visible="subtitleVisible"
      :speaker="subtitleSpeaker"
      :text="subtitleText"
      :has-more="subtitleHasMore"
      @advance="advanceToNext"
    />
  </div>
</template>

<script setup>
import { ref, watch, onUnmounted, computed } from 'vue'
import { useUserData } from '../stores/userData.js'
import { getCopy } from '../config/copywriting.js'
import SubtitleBar from './SubtitleBar.vue'
import ContinueButton from './ContinueButton.vue'

const props = defineProps({
  page: { type: Object, required: true },
  active: { type: Boolean, default: false },
})

const emit = defineEmits(['page-ready', 'request-advance'])

const userData = useUserData()
const currentLineIndex = ref(-1)
const sentenceIndex = ref(0)
const allShown = ref(false)
const waitingForTap = ref(false)
let timer = null

function interpolate(text) {
  return userData.interpolate(text)
}

function parseDigits(item) {
  const text = interpolate(item.text)
  const focus = item.focusDigits
  if (!focus) {
    return [...text].map(ch => ({ ch, focused: false, dimmed: false, symbol: !/\d/.test(ch) }))
  }
  let dIdx = 0
  return [...text].map(ch => {
    const isDigit = /\d/.test(ch)
    const r = { ch, focused: false, dimmed: false, symbol: !isDigit }
    if (isDigit) {
      if (focus === 4) { r.focused = dIdx < 4; r.dimmed = dIdx >= 4 }
      else if (focus === '56') { r.focused = dIdx === 4 || dIdx === 5; r.dimmed = dIdx < 4 || dIdx > 5 }
      else if (focus === '7') { r.focused = dIdx === 6; r.dimmed = dIdx < 6 }
      dIdx++
    }
    return r
  })
}

const allLines = computed(() => {
  return (props.page.lines || []).map((line, i) => ({ ...line, _idx: i }))
})

const isDialogMode = (line) => line.mode === 'dialog' || line.mode === 'dynamic'

const contentLines = computed(() => allLines.value.filter(l => !isDialogMode(l)))

function splitSentences(text) {
  if (!text) return [text]
  const parts = text.split(/(?<=。)/).map(s => s.trim()).filter(Boolean)
  return parts.length > 0 ? parts : [text]
}

const currentDialogLine = computed(() => {
  const idx = currentLineIndex.value
  if (idx < 0) return null
  const line = allLines.value[idx]
  if (!line || !isDialogMode(line)) return null
  return line
})

const subtitleVisible = computed(() => !!currentDialogLine.value)

const subtitleSpeaker = computed(() => {
  const line = currentDialogLine.value
  if (!line) return ''
  if (line.mode === 'dynamic') return ''
  return interpolate(line.speaker || '')
})

const currentFullText = computed(() => {
  const line = currentDialogLine.value
  if (!line) return ''
  if (line.mode === 'dynamic') return dynamicCopyText(line)
  return interpolate(line.text || '')
})

const currentSentences = computed(() => splitSentences(currentFullText.value))

const subtitleText = computed(() => {
  return currentSentences.value[sentenceIndex.value] || currentFullText.value
})

const subtitleHasMore = computed(() => {
  if (!currentDialogLine.value) return false
  if (sentenceIndex.value < currentSentences.value.length - 1) return true
  const idx = currentLineIndex.value
  const lines = allLines.value
  for (let i = idx + 1; i < lines.length; i++) {
    if (isDialogMode(lines[i])) return true
    break
  }
  return false
})

function dynamicCopyText(item) {
  const copy = getCopy(item.copyField, userData)
  if (!copy) return ''
  if (typeof copy === 'string') return userData.interpolate(copy)
  if (copy.line) return userData.interpolate(copy.line) + '\n' + userData.interpolate(copy.punchline || '')
  if (copy.comment) return userData.interpolate(copy.comment)
  return ''
}

const hasActionLine = computed(() => allLines.value.some(l => l.clickable || l.mode === 'open-button' || l.mode === 'email-error'))

const emailErrorReady = computed(() => {
  return allShown.value && allLines.value.some(l => l.mode === 'email-error')
})

function onActionClick() {
  emit('request-advance')
}

function advanceToNext() {
  clearTimeout(timer)
  waitingForTap.value = false

  if (currentDialogLine.value && sentenceIndex.value < currentSentences.value.length - 1) {
    sentenceIndex.value++
    waitingForTap.value = true
    return
  }

  sentenceIndex.value = 0
  const lines = allLines.value
  const nextIdx = currentLineIndex.value + 1

  if (nextIdx >= lines.length) {
    allShown.value = true
    if (hasActionLine.value) return
    emit('page-ready')
    if (props.page.waitForTap) return
    emit('request-advance')
    return
  }

  currentLineIndex.value = nextIdx
  const line = lines[nextIdx]

  if (isDialogMode(line)) {
    sentenceIndex.value = 0
    waitingForTap.value = true
    return
  }

  timer = setTimeout(() => advanceToNext(), 1200)
}

function showAll() {
  clearTimeout(timer)
  waitingForTap.value = false
  sentenceIndex.value = 0
  currentLineIndex.value = allLines.value.length - 1
  if (!allShown.value) {
    allShown.value = true
    emit('page-ready')
  }
}

function handleTap() {
  if (!props.active) return
  if (hasActionLine.value && allShown.value) return
  if (waitingForTap.value) {
    advanceToNext()
  } else if (allShown.value) {
    emit('request-advance')
  } else {
    showAll()
  }
}

function startSequence() {
  currentLineIndex.value = -1
  sentenceIndex.value = 0
  allShown.value = false
  waitingForTap.value = false
  clearTimeout(timer)

  if (!allLines.value.length) {
    allShown.value = true
    emit('page-ready')
    return
  }

  timer = setTimeout(() => advanceToNext(), 400)
}

watch(() => props.active, (val) => {
  if (val) startSequence()
  else { clearTimeout(timer); waitingForTap.value = false }
}, { immediate: true })

onUnmounted(() => clearTimeout(timer))

defineExpose({ showAll, handleTap })
</script>

<style scoped>
.narrative-card {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 25% 10% 15% 10%;
  position: relative;
  z-index: 2;
}

.narrative-inner {
  width: 100%;
  max-width: 480px;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.narrative-inner--glass {
  background: rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 12px;
  padding: 1.8rem 1.5rem;
  text-align: center;
}

.narrative-card--glitch::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  animation: screen-flicker 3s ease-in-out infinite;
  background: transparent;
}
@keyframes screen-flicker {
  0%, 92%, 100% { opacity: 0; }
  93% { opacity: 0.03; background: #fff; }
  94% { opacity: 0; }
  96% { opacity: 0.02; background: #fff; }
  97% { opacity: 0; }
}

.terminal-title-line {
  font-family: var(--font-pixel);
  font-size: 1.3rem;
  font-weight: 700;
  color: #ff3030;
  text-align: center;
  padding: 0.3rem 0 0.6rem;
  letter-spacing: 0.12em;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  animation: title-pulse 1.5s ease-in-out infinite;
}

.warning-icon {
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  filter: drop-shadow(0 0 6px rgba(255, 215, 0, 0.6));
}
@keyframes title-pulse {
  0%, 100% { text-shadow: 0 0 8px rgba(255,48,48,0.4); }
  50% { text-shadow: 0 0 20px rgba(255,48,48,0.7), 0 0 40px rgba(255,48,48,0.3); }
}

@keyframes popup-glitch {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.85; }
}

.narrative-item {
  opacity: 0;
  transition: opacity 0.3s ease;
}
.narrative-item--visible {
  opacity: 1;
}

.terminal-cursor {
  display: inline-block;
  font-family: var(--font-pixel);
  font-size: 0.85rem;
  color: #ff0000;
  animation: cursor-blink 0.8s step-end infinite;
}

.terminal-single-line {
  font-family: var(--font-pixel);
  font-size: 0.95rem;
  color: rgba(255, 255, 255, 0.9);
  padding: 0.4rem 0;
  line-height: 1.7;
  text-align: center;
}
.terminal-single-line .terminal-prefix { display: none; }
.terminal-single-line--danger {
  color: #ff3030;
  font-weight: 700;
}
.terminal-single-line .terminal-prefix { display: none; }
.terminal-single-line--danger {
  color: #ff0000;
  font-weight: 700;
  font-size: 1rem;
  padding: 0.5rem 0;
}
.terminal-single-line--danger .terminal-prefix { display: none; }
.terminal-prefix { color: #ff0000; opacity: 0.7; }

.terminal-amount-line {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.2rem;
  padding: 0.5rem 0;
}
.terminal-amount-label {
  font-family: var(--font-pixel);
  font-size: 0.85rem;
  color: rgba(255, 255, 255, 0.7);
}
.terminal-amount-value {
  font-family: var(--font-pixel);
  font-size: 1.8rem;
  font-weight: 900;
  color: #ff3030;
}
.terminal-amount-label {
  font-family: var(--font-pixel);
  font-size: 0.8rem;
  color: #ffffff;
}
.terminal-amount-value {
  font-family: var(--font-pixel);
  font-size: 1.6rem;
  font-weight: 900;
  color: #ff0000;
}

.terminal-action-line {
  font-family: var(--font-pixel);
  font-size: 0.95rem;
  color: rgba(255, 255, 255, 0.9);
  padding: 0.8rem 0 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
}
.terminal-action-label { color: #ffffff; }
.terminal-action-btn {
  font-family: var(--font-pixel);
  font-size: 0.95rem;
  color: #ffffff;
  background: #ff0000;
  border: none;
  border-radius: 0;
  padding: 0.5rem 1.2rem;
  cursor: pointer;
  transition: all 0.2s ease;
}
.terminal-action-btn:hover,
.terminal-action-btn:active {
  background: #cc0000;
  box-shadow: 0 0 15px rgba(255, 0, 0, 0.5);
}

.system-alert {
  text-align: center;
}

.alert-title {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  font-family: var(--font-pixel);
  font-size: 1.2rem;
  font-weight: 700;
  color: #ff3030;
  margin-bottom: 0.8rem;
  animation: title-pulse 1.5s ease-in-out infinite;
}

.alert-line {
  font-family: var(--font-pixel);
  font-size: 0.9rem;
  color: rgba(255, 255, 255, 0.8);
  padding: 0.2rem 0;
  animation: alert-flicker 0.15s ease-in-out 3;
}

@keyframes alert-flicker {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

.progress-bar-wrapper {
  padding: 0.8rem 0 0.3rem;
}

.progress-bar-label-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.4rem;
}

.progress-bar-title {
  font-family: var(--font-pixel);
  font-size: 0.72rem;
  color: rgba(255, 255, 255, 0.5);
  letter-spacing: 0.05em;
}

.progress-bar-pct {
  font-family: 'Courier New', monospace;
  font-size: 0.8rem;
  font-weight: 700;
  color: #ff3030;
  opacity: 0;
  animation: pct-appear 0.3s ease-out 4.5s forwards, pct-blink 0.6s step-end 5s infinite;
}

@keyframes pct-appear {
  to { opacity: 1; }
}
@keyframes pct-blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}

.progress-bar-track {
  width: 100%;
  height: 8px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  overflow: hidden;
  position: relative;
}

.progress-bar-fill {
  position: absolute;
  top: 0;
  left: 0;
  height: 100%;
  width: 0%;
  background: repeating-linear-gradient(
    -45deg,
    #ff3030,
    #ff3030 4px,
    #ff5858 4px,
    #ff5858 8px
  );
  background-size: 200% 100%;
  border-radius: 4px;
  animation: pb-load 4.5s cubic-bezier(0.25, 0.1, 0.25, 1) forwards, pb-stripe-move 0.8s linear infinite;
}

@keyframes pb-stripe-move {
  from { background-position: 0 0; }
  to { background-position: 16px 0; }
}

.progress-bar-gap {
  position: absolute;
  top: 0;
  right: 0;
  width: 4%;
  height: 100%;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 0 4px 4px 0;
}

@keyframes pb-load {
  0% { width: 0%; }
  10% { width: 5%; }
  25% { width: 18%; }
  45% { width: 40%; }
  60% { width: 58%; }
  75% { width: 75%; }
  88% { width: 88%; }
  95% { width: 94%; }
  100% { width: 96%; }
}

.highlight-block {
  text-align: center;
  padding: 1rem 0;
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  position: relative;
}

.highlight-block--ripple::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  width: 80px;
  height: 80px;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  border: 2px solid rgba(255, 0, 0, 0.5);
  animation: ripple-out 2s ease-out infinite;
  pointer-events: none;
}
.highlight-block--ripple::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  width: 50px;
  height: 50px;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  border: 2px solid rgba(255, 0, 0, 0.4);
  animation: ripple-out 2s ease-out 0.5s infinite;
  pointer-events: none;
}
@keyframes ripple-out {
  0% { width: 50px; height: 50px; opacity: 1; }
  100% { width: 250px; height: 250px; opacity: 0; }
}

.highlight-block--moments-glow {
  padding: 2rem 0;
  flex-direction: row;
  align-items: baseline;
  gap: 0;
  background: none;
  border: none;
  box-shadow: none;
}

.highlight-block--moments-glow::after {
  display: none;
}

.highlight-block--moments-glow .hl-char {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 3.2rem;
  font-weight: 700;
  color: #fff4c4;
  letter-spacing: 0.02em;
  text-shadow:
    0 0 8px rgba(255, 215, 80, 0.9),
    0 0 24px rgba(255, 190, 60, 0.6),
    0 0 48px rgba(255, 160, 40, 0.3);
  animation: moments-char-pulse 1.8s ease-in-out infinite;
  animation-delay: calc(var(--ci) * 0.1s);
}

.highlight-block--moments-glow .hl-char--symbol {
  display: none;
}

@keyframes moments-char-pulse {
  0%, 100% { transform: translateY(0); text-shadow: 0 0 8px rgba(255, 215, 80, 0.9), 0 0 24px rgba(255, 190, 60, 0.6), 0 0 48px rgba(255, 160, 40, 0.3); }
  50% { transform: translateY(-3px); text-shadow: 0 0 14px rgba(255, 225, 100, 1), 0 0 36px rgba(255, 200, 70, 0.8), 0 0 64px rgba(255, 170, 50, 0.4); }
}

@keyframes moments-label-fade {
  0% { opacity: 0.6; }
  100% { opacity: 1; }
}

.hl-char {
  font-family: 'Courier New', 'SF Mono', monospace;
  font-size: 2.2rem;
  font-weight: 900;
  color: #ff0000;
  letter-spacing: 0.06em;
  text-shadow: 0 0 12px rgba(255, 0, 0, 0.5);
  transition: all 0.3s ease;
  display: inline-block;
}

.hl-char--symbol {
  color: rgba(255, 100, 100, 0.6);
  font-size: 1.6rem;
}

.hl-char--focused {
  color: #ff0000;
  font-size: 2.6rem;
  text-shadow: 0 0 20px rgba(255, 0, 0, 0.8), 0 0 50px rgba(255, 0, 0, 0.3);
  animation: digit-blink 0.8s ease-in-out infinite;
}

.hl-char--dimmed {
  color: rgba(255, 255, 255, 0.3);
  text-shadow: none;
  font-size: 1.8rem;
}

@keyframes digit-blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

.receipt-card {
  width: 100%;
  max-width: 360px;
  margin: 0 auto;
  padding: 1.45rem 1.3rem 1.35rem;
  border: 1px solid rgba(255, 231, 173, 0.44);
  border-radius: 18px;
  background:
    linear-gradient(180deg, rgba(255, 248, 226, 0.2), rgba(64, 31, 10, 0.28)),
    rgba(18, 9, 5, 0.36);
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.34), 0 0 42px rgba(255, 201, 91, 0.22);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  text-align: left;
  position: relative;
  overflow: hidden;
  animation: card-pop 0.7s cubic-bezier(0.22, 1, 0.36, 1);
}

.receipt-card::before {
  content: '';
  position: absolute;
  inset: 8px;
  border: 1px solid rgba(255, 245, 214, 0.22);
  border-radius: 13px;
  pointer-events: none;
}

.receipt-card::after {
  content: '';
  position: absolute;
  left: 20%;
  right: 20%;
  top: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(255, 240, 194, 0.9), transparent);
  pointer-events: none;
}

.receipt-eyebrow {
  font-family: var(--font-pixel);
  font-size: 0.58rem;
  color: rgba(255, 227, 163, 0.74);
  letter-spacing: 0.16em;
  text-transform: uppercase;
  margin-bottom: 0.7rem;
}

.receipt-title {
  font-family: var(--font-body);
  font-size: 1.12rem;
  font-weight: 700;
  color: #fff5d5;
  letter-spacing: 0.08em;
  line-height: 1.45;
  text-shadow: 0 0 18px rgba(255, 205, 91, 0.3);
}

.receipt-amount {
  margin: 0.55rem 0 0.75rem;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: clamp(2.1rem, 13vw, 3rem);
  font-weight: 700;
  color: #fff4c4;
  line-height: 1;
  letter-spacing: -0.02em;
  text-shadow: 0 0 22px rgba(255, 202, 67, 0.62), 0 0 50px rgba(255, 156, 40, 0.24);
}

.receipt-body {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  color: rgba(255, 244, 220, 0.88);
  font-size: 0.78rem;
  line-height: 1.85;
  letter-spacing: 0.02em;
}

.receipt-sign {
  margin-top: 1rem;
  text-align: right;
  color: rgba(255, 226, 166, 0.86);
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 0.82rem;
  letter-spacing: 0.08em;
}

.email-error-block {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 0 1.5rem;
  pointer-events: none;
}

.email-error-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 1.5rem 2rem 1.7rem;
  border-radius: 22px;
  border: 1px solid rgba(255, 225, 155, 0.55);
  background:
    radial-gradient(circle at 50% 18%, rgba(255, 240, 195, 0.18), transparent 62%),
    linear-gradient(180deg, rgba(38, 22, 8, 0.45), rgba(20, 12, 6, 0.7));
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  box-shadow:
    0 0 0 1px rgba(255, 245, 210, 0.16) inset,
    0 0 28px rgba(255, 215, 120, 0.28),
    0 0 64px rgba(255, 175, 60, 0.22),
    0 24px 60px rgba(0, 0, 0, 0.5);
  animation: email-card-breathe 3.6s ease-in-out infinite;
  max-width: min(86vw, 26rem);
}

.email-error-card::after {
  content: '';
  position: absolute;
  inset: 7px;
  border-radius: 16px;
  border: 1px solid rgba(255, 240, 195, 0.22);
  pointer-events: none;
}

.email-error-corner {
  position: absolute;
  width: 14px;
  height: 14px;
  border: 1.5px solid rgba(255, 222, 150, 0.85);
  pointer-events: none;
  filter: drop-shadow(0 0 4px rgba(255, 200, 100, 0.5));
}
.email-error-corner--tl { top: -1px; left: -1px; border-right: 0; border-bottom: 0; border-top-left-radius: 22px; }
.email-error-corner--tr { top: -1px; right: -1px; border-left: 0; border-bottom: 0; border-top-right-radius: 22px; }
.email-error-corner--bl { bottom: -1px; left: -1px; border-right: 0; border-top: 0; border-bottom-left-radius: 22px; }
.email-error-corner--br { bottom: -1px; right: -1px; border-left: 0; border-top: 0; border-bottom-right-radius: 22px; }

@keyframes email-card-breathe {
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

.email-error-text {
  font-family: var(--font-body);
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.32em;
  color: rgba(255, 232, 167, 0.92);
  text-shadow:
    0 0 10px rgba(255, 215, 100, 0.4),
    0 2px 6px rgba(0, 0, 0, 0.7);
  position: relative;
  z-index: 1;
  padding-right: 0.32em;
  text-transform: none;
}

.email-error-password {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 2.6rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  line-height: 1;
  color: #fff7d5;
  background: transparent;
  border: none;
  padding: 0.2rem 0.4rem 0.05rem;
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
  text-shadow:
    0 0 18px rgba(255, 220, 120, 0.85),
    0 0 44px rgba(255, 175, 60, 0.5),
    0 0 80px rgba(255, 140, 40, 0.28),
    0 4px 12px rgba(0, 0, 0, 0.65);
  animation: email-pwd-shine 3.6s ease-in-out infinite;
  position: relative;
  z-index: 1;
}

@keyframes email-pwd-shine {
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
@keyframes email-error-blink {
  0%, 60%, 100% { opacity: 1; }
  70%, 80% { opacity: 0.35; }
}

.open-button-block {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  padding-top: 20vh;
}

.open-button-btn {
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
  animation: open-btn-pulse 2s ease-in-out infinite;
  transition: transform 0.15s ease;
}
.open-button-btn::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.45), transparent);
  animation: open-btn-sweep 2.6s ease-in-out infinite;
}
.open-button-btn:active {
  transform: scale(0.96);
}
.open-button-text {
  font-family: var(--font-pixel);
  font-size: 1.1rem;
  font-weight: 800;
  letter-spacing: 0.4em;
  text-shadow: 0 1px 2px rgba(255, 255, 255, 0.4);
  position: relative;
  z-index: 1;
}
@keyframes open-btn-pulse {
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
@keyframes open-btn-sweep {
  0%, 60% { left: -100%; }
  100% { left: 100%; }
}
</style>
