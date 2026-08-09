<template>
  <div class="ending-card" @click.stop>
    <img :src="assetUrl('/images/ECNU_logo.webp')" class="ecnu-logo" alt="ECNU" decoding="async" />

    <video
      ref="videoRef"
      class="ending-video"
      :src="endingVideoSrc"
      playsinline
      preload="auto"
      @ended="onVideoEnded"
      @error="onVideoError"
      @timeupdate="onVideoTime"
    />

    <transition name="ending-bg-fade">
      <img
        v-if="phase >= 1"
        :src="assetUrl('/images/end1.png')"
        class="ending-bg-img"
        alt=""
        loading="lazy"
        decoding="async"
      />
    </transition>

    <transition name="ending-count-fade">
      <div v-if="phase >= 1 && !showPoster" class="ending-bottom-row">
        <img :src="eatIconSrc" class="ending-eat-icon" alt="" loading="lazy" decoding="async" />
        <div class="ending-count-stack">
          <div class="ending-count">
            <span class="ending-count-num">{{ canteenSpendCount }}</span>
            <span class="ending-count-divider">/</span>
            <span class="ending-count-inf">∞</span>
          </div>
          <transition name="ending-text-fade" mode="out-in">
            <div v-if="phase === 3" key="guess" class="ending-question">猜猜这是什么数字？</div>
            <div v-else-if="phase >= 4" key="answer" class="ending-answer">
              <div class="ending-answer-row">你在食堂一共</div>
              <div class="ending-answer-row">吃了<span class="ending-answer-num">{{ canteenSpendCount }}</span>顿饭<span class="ending-rice">🍚</span></div>
            </div>
          </transition>
        </div>
      </div>
    </transition>

    <transition name="ending-text-fade">
      <div v-if="phase >= 4 && !showPoster" class="ending-ai-tag">本剧本素材由 AI 生成</div>
    </transition>

    <transition name="btn-fade">
      <div v-if="phase >= 4 && !showPoster" class="ending-actions">
        <button class="ending-btn ending-btn--gold" @click.stop="openPoster">
          <span>我的专属海报</span>
        </button>
        <div class="ending-actions-row">
          <button class="ending-btn ending-btn--secondary" @click.stop="goCredits">
            <span>关于我们</span>
          </button>
          <a class="ending-btn ending-btn--secondary" href="#" target="_blank" rel="noopener" @click.stop>
            <span>案外留言</span>
          </a>
        </div>
      </div>
    </transition>

    <transition name="poster-rise">
      <div v-if="showPoster" class="poster-overlay" :style="shareBgStyle" @click.stop>
        <img :src="assetUrl('/images/ECNU_logo.webp')" class="ecnu-logo" alt="ECNU" loading="lazy" decoding="async" />
        <div class="poster-scroll">

          <div class="poster" ref="posterRef">

            <div class="poster-head">
              <div class="poster-agency">
                <span class="agency-icon">✦</span>
                <span class="agency-text">ECNU 2026 GRADUATION GIFT</span>
              </div>
              <div class="poster-case-id">DATA DETECTIVE · CASE CLOSED</div>
            </div>

            <div class="poster-rule"></div>

            <div class="poster-hero">
              <div class="poster-hero-label">来自 2046 年的一串神秘数字</div>
              <div class="poster-amount-wrap">
              <div class="poster-amount" :aria-label="` ${userData.getField('donationAmount')}`">
                <!-- <span class="poster-currency">¥</span> -->
                <span class="poster-amount-number" :class="amountSizeClass">{{ userData.getField('donationAmount') }}</span>
              </div>
              </div>
              <div class="poster-hero-note">这串数字，破译的是你在华师大留下的光。</div>
            </div>

            <div class="poster-decode">
              <div class="poster-decode-rows">
                <div class="decode-row">
                  <span class="decode-value">{{ userData.formatNumber('enrollDays') }}</span>
                  <span class="decode-label">天，在校园里成为今天的你</span>
                </div>
                <div class="decode-row">
                  <span class="decode-value">{{ userData.secondGroupDigits }}</span>
                  <span class="decode-label">{{ secondGroupCopy }}</span>
                </div>
                <div class="decode-row">
                  <span class="decode-value">{{ userData.mostFrequentDigit }}</span>
                  <span class="decode-label">{{ thirdGroupCopy }}</span>
                </div>
              </div>
            </div>

            <div class="poster-rule poster-rule--thin"></div>

            <div class="poster-recipient">
              <div class="poster-recipient-label">TO THE GRADUATE</div>
              <div class="poster-recipient-name">{{ userData.name }}</div>
              <div class="poster-recipient-school">华东师范大学 · 2026 届毕业生</div>
            </div>

            <div class="poster-message">
              <div class="poster-msg-line">谢谢你，{{ userData.name }}。</div>
              <div class="poster-msg-line">在未来的某一天，你把今天的自己重新照亮。</div>
              <div class="poster-msg-line poster-msg-line--gold">毕业快乐，常回家看看。</div>
            </div>

            <div class="poster-blessing">愿你前程似锦，也永远热烈。</div>

            <div class="poster-share">
              <div class="poster-share-title">扫码破译你的校园高光</div>
              <img :src="qrCodeImage" class="poster-qr" alt="扫码破译你的校园高光" :title="shareReportUrl" decoding="async" />
            </div>
          </div>

          <div class="poster-actions">
            <button class="poster-btn poster-btn--gold" :class="{ 'poster-btn--hint': wechatHint }" @click.stop="savePoster">
              {{ saveBtnLabel }}
            </button>
            <button class="poster-btn poster-btn--dim" @click.stop="closePoster">
              返回
            </button>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { ref, computed, watch, onUnmounted, onMounted, nextTick } from 'vue'
import { useUserData } from '../stores/userData.js'
import { useStoryState } from '../stores/storyState.js'
import { assetUrl } from '../config/assets.js'
import QRCode from 'qrcode'
import shareBgFinaleUrl from '../assets/bg-share-finale.png'

const props = defineProps({
  page: { type: Object, required: true },
  active: { type: Boolean, default: false },
})

const emit = defineEmits(['page-ready'])

const userData = useUserData()
const store = useStoryState()

const phase = ref(0)
const showPoster = ref(false)
const isSaving = ref(false)
const posterRef = ref(null)
const wechatHint = ref(false)
const videoRef = ref(null)
const videoEnded = ref(false)
const qrDataUrl = ref('')

const isWeChat = computed(() => /MicroMessenger/i.test(navigator.userAgent))

// ── 预加载缓存：背景 dataURL ──
let cachedBgDataUrl = null

async function preloadPosterAssets() {
  if (!cachedBgDataUrl) {
    cachedBgDataUrl = await fetchImageAsDataUrl(shareBgFinaleUrl)
  }
}

const shareBgStyle = computed(() => ({
  '--share-bg': `url("${shareBgFinaleUrl}")`,
}))

const qrCodeImage = computed(() => qrDataUrl.value || assetUrl('/images/share-qrcode.png'))
// Replace with your own share page URL when deploying
const shareReportUrl = 'https://example.com/app/graduate/report2026'

const secondGroupCopy = computed(() =>
  userData.activeScenario ? '这个数字见证了你的高光时刻' : '是属于你的两位数密码'
)

const saveBtnLabel = computed(() => {
  if (isSaving.value) return '生成中…'
  if (wechatHint.value) return '长按上方图片保存'
  return '保存为图片'
})

const thirdGroupCopy = computed(() => {
  const d = userData.mostFrequentDigit
  return `这个数字，出现在你校园生活的每一处`
})

const endingVideoSrc = computed(() => {
  return userData.gender === 'male'
    ? assetUrl('/video/08-男.mp4')
    : assetUrl('/video/08-女.mp4')
})

const eatIconSrc = computed(() => {
  return userData.gender === 'male'
    ? assetUrl('/images/Eatboy.png')
    : assetUrl('/images/EatGril.jpg')
})

const canteenSpendCount = computed(() => userData.canteenSpendCount || 0)

const amountSizeClass = computed(() => {
  const len = String(userData.getField('donationAmount') || '').length
  if (len <= 7) return 'poster-amount-number--lg'
  if (len <= 9) return 'poster-amount-number--md'
  return 'poster-amount-number--sm'
})

let timers = []
let revealTriggered = false
function clearTimers() { timers.forEach(t => clearTimeout(t)); timers = [] }
function schedule(ms, fn) { timers.push(setTimeout(fn, ms)) }

function onVideoEnded() {
  videoEnded.value = true
  store.setVideoProgress(1)
  const v = videoRef.value
  if (v) {
    v.pause()
    try { v.currentTime = Math.max(0, v.duration - 0.05) } catch (_) {}
  }
  if (!revealTriggered) startRevealSequence()
}

function onVideoError() {
  videoEnded.value = true
  store.setVideoProgress(1)
  if (!revealTriggered) startRevealSequence()
}

function onVideoTime() {
  const v = videoRef.value
  if (!v) return
  if (v.duration && Number.isFinite(v.duration)) {
    store.setVideoProgress(v.currentTime / v.duration)
  }
}

function startRevealSequence() {
  revealTriggered = true
  clearTimers()
  phase.value = 1
  schedule(800, () => { phase.value = 3; emit('page-ready') })
  schedule(3800, () => { phase.value = 4 })
}

function startVideo() {
  phase.value = 0
  videoEnded.value = false
  revealTriggered = false
  store.setVideoProgress(0)
  clearTimers()
  nextTick(() => {
    const v = videoRef.value
    if (!v) return
    v.currentTime = 0
    v.muted = store.userMuted || !store.hasInteracted
    const tryPlay = () => {
      v.play().catch(() => {
        v.muted = true
        v.play().catch(() => {})
      })
    }
    if (v.readyState >= 2) tryPlay()
    else v.addEventListener('canplay', tryPlay, { once: true })
  })
}

watch(() => props.active, (val) => {
  if (val) {
    if (revealTriggered) {
      // returning from credits: keep video paused at last frame, jump to final phase
      phase.value = 4
      store.setVideoProgress(1)
      const v = videoRef.value
      if (v) v.pause()
    } else {
      startVideo()
    }
  } else {
    clearTimers()
    const v = videoRef.value
    if (v) v.pause()
  }
}, { immediate: true })

onMounted(() => {
  QRCode.toDataURL(shareReportUrl, {
    margin: 1,
    width: 256,
    color: { dark: '#0a0a0a', light: '#fffdf5' },
  }).then(url => { qrDataUrl.value = url }).catch(() => {})
})

onUnmounted(() => {
  clearTimers()
  const v = videoRef.value
  if (v) v.pause()
})

function openPoster() {
  showPoster.value = true
  // 用户打开海报面板时触发预加载，保存时直接用缓存
  preloadPosterAssets()
}
function closePoster() { showPoster.value = false; wechatHint.value = false }
function goCredits() { store.goToCredits() }

async function savePoster() {
  if (isSaving.value) return
  isSaving.value = true
  try {
    // 1. 等待资源稳定
    await document.fonts?.ready
    await waitForPosterImages(posterRef.value)
    await nextDoubleFrame()

    let dataUrl = null

    // 2. 尝试 html-to-image（快，SVG foreignObject）
    try {
      const { toPng } = await import('html-to-image')
      const opts = {
        pixelRatio: 2,
        cacheBust: false,
        skipAutoScale: true,
        backgroundColor: '#0A0A0A',
      }
      // Safari/iOS 首次渲染常空白，预热一次
      await toPng(posterRef.value, opts).catch(() => {})
      dataUrl = await toPng(posterRef.value, opts)

      // 空白图检测：正常海报 PNG dataURL 至少 30KB，空白图只有几KB
      if (!dataUrl || dataUrl.length < 30000) {
        console.warn('html-to-image 输出疑似空白，fallback 到 html2canvas')
        dataUrl = null
      }
    } catch (e) {
      console.warn('html-to-image 失败，fallback 到 html2canvas', e)
    }

    // 3. Fallback: html2canvas（慢但兼容性强）
    if (!dataUrl) {
      const html2canvas = (await import('html2canvas')).default
      const el = posterRef.value
      const { width, height } = el.getBoundingClientRect()
      const canvas = await html2canvas(el, {
        backgroundColor: '#0A0A0A',
        scale: 2,
        useCORS: true,
        allowTaint: true,
        logging: false,
        width: Math.ceil(width),
        height: Math.ceil(height),
        scrollX: 0,
        scrollY: 0,
        windowWidth: Math.ceil(width),
        windowHeight: Math.ceil(height),
      })
      dataUrl = canvas.toDataURL('image/jpeg', 0.92)
    }

    if (isWeChat.value) {
      const img = posterRef.value.querySelector('.poster-saved-preview')
      if (img) img.remove()
      const preview = document.createElement('img')
      preview.src = dataUrl
      preview.className = 'poster-saved-preview'
      preview.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:contain;z-index:50;border-radius:14px;'
      posterRef.value.appendChild(preview)
      wechatHint.value = true
    } else {
      const link = document.createElement('a')
      link.download = `华师大毕业-${userData.name}.png`
      link.href = dataUrl
      link.click()
    }
  } catch (err) {
    console.error('海报生成失败', err)
    alert('海报生成失败，请重试')
  } finally {
    isSaving.value = false
  }
}

async function fetchImageAsDataUrl(url) {
  try {
    const res = await fetch(url, { mode: 'cors' })
    if (!res.ok) return null
    const blob = await res.blob()
    return await new Promise((resolve, reject) => {
      const r = new FileReader()
      r.onload = () => resolve(r.result)
      r.onerror = reject
      r.readAsDataURL(blob)
    })
  } catch (e) {
    console.warn('Pre-fetch poster bg failed, falling back to URL:', e)
    return null
  }
}

function waitForPosterImages(root) {
  if (!root) return Promise.resolve()
  const images = Array.from(root.querySelectorAll('img'))
  return Promise.all(images.map(img => {
    if (img.complete && img.naturalWidth > 0) return Promise.resolve()
    return new Promise(resolve => {
      img.addEventListener('load', resolve, { once: true })
      img.addEventListener('error', resolve, { once: true })
    })
  }))
}

function nextDoubleFrame() {
  return new Promise(resolve => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
  })
}
</script>

<style scoped>
.ending-card {
  width: 100%;
  height: 100%;
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: #000;
  overflow: hidden;
}

.ending-video {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  z-index: 0;
  background: #000;
}

.ending-bg-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  z-index: 1;
  background: #000;
}
.ending-bg-fade-enter-active { transition: opacity 0.6s ease-out; }
.ending-bg-fade-leave-active { transition: opacity 0.3s ease-in; }
.ending-bg-fade-enter-from { opacity: 0; }
.ending-bg-fade-leave-to { opacity: 0; }

.ending-bottom-row {
  position: absolute;
  bottom: 30%;
  left: 6%;
  right: 6%;
  z-index: 6;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 5%;
  pointer-events: none;
}
.ending-eat-icon {
  flex-shrink: 0;
  width: 100px;
  height: 100px;
  margin-left:15%;
  object-fit: contain;
  transform-origin: 50% 100%;
  animation: eat-bounce 1.4s cubic-bezier(.5,0,.5,1) infinite;
}
@keyframes eat-bounce {
  0%, 100% { transform: translateY(0) scaleY(1); }
  30%      { transform: translateY(-8px) scaleY(1.04); }
  50%      { transform: translateY(0) scaleY(0.96); }
  70%      { transform: translateY(-3px) scaleY(1.02); }
}
.poster--capturing .ending-eat-icon {
  animation: none;
  transform: none;
}
.ending-count-stack {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.45rem;
  text-align: right;
  max-width: 60%;
  margin-right: 10%;
}

.ending-count {
  display: flex;
  align-items: baseline;
  gap: 0.04rem;
  color: #ffffff;
  font-family: var(--font-pixel);
  text-shadow:
    0 2px 10px rgba(0, 0, 0, 0.85),
    0 0 18px rgba(0, 0, 0, 0.7);
  white-space: nowrap;
}
.ending-count-num {
  font-size: 1.7rem;
  font-weight: 800;
  letter-spacing: 0.02em;
}
.ending-count-divider {
  font-size: 1.3rem;
  font-weight: 400;
  color: rgba(255, 255, 255, 0.78);
  margin: 0 0.1rem;
}
.ending-count-inf {
  font-size: 2rem;
  font-weight: 800;
  color: rgba(255, 255, 255, 0.95);
  line-height: 1;
}

.ending-question {
  font-family: var(--font-body);
  font-size: 0.85rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: rgba(255, 255, 255, 0.95);
  text-shadow:
    0 2px 8px rgba(0, 0, 0, 0.85),
    0 0 14px rgba(0, 0, 0, 0.65);
  line-height: 1.55;
  text-align: right;
}

.ending-answer {
  font-family: var(--font-body);
  font-size: 0.78rem;
  font-weight: 500;
  letter-spacing: 0.05em;
  color: rgba(255, 255, 255, 0.96);
  text-shadow:
    0 2px 8px rgba(0, 0, 0, 0.85),
    0 0 14px rgba(0, 0, 0, 0.65);
  line-height: 1.55;
  text-align: right;
}
.ending-answer-row {
  display: block;
  white-space: nowrap;
}
.ending-answer-num {
  display: inline-block;
  margin: 0 0.18rem;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1rem;
  font-weight: 700;
  color: #fff5b8;
  text-shadow:
    0 0 12px rgba(255, 220, 120, 0.7),
    0 0 28px rgba(255, 178, 60, 0.35),
    0 2px 6px rgba(0, 0, 0, 0.8);
  vertical-align: baseline;
}
.ending-rice {
  margin-left: 0.12rem;
  font-size: 0.7rem;
}

.ending-ai-tag {
  position: absolute;
  bottom: 0.55rem;
  left: 50%;
  transform: translateX(-50%);
  z-index: 6;
  font-family: var(--font-body);
  font-size: 0.58rem;
  letter-spacing: 0.08em;
  color: rgba(255, 255, 255, 0.62);
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.8);
  pointer-events: none;
  white-space: nowrap;
}

.ending-count-fade-enter-active { transition: opacity 0.6s ease-out; }
.ending-count-fade-leave-active { transition: opacity 0.3s ease-in; }
.ending-count-fade-enter-from { opacity: 0; }
.ending-count-fade-leave-to { opacity: 0; }

.ending-text-fade-enter-active { transition: opacity 0.6s ease-out, transform 0.6s cubic-bezier(0.22,1,0.36,1); }
.ending-text-fade-leave-active { transition: opacity 0.4s ease-in; }
.ending-text-fade-enter-from { opacity: 0; transform: translateY(8px); }
.ending-text-fade-leave-to { opacity: 0; }

.ending-actions {
  position: absolute;
  bottom: 2.5rem;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 0.75rem;
  z-index: 10;
  width: calc(100% - 3rem);
  max-width: 380px;
  padding: 0 0.5rem;
}

.ending-actions-row {
  display: flex;
  gap: 0.6rem;
  width: 100%;
}

.ending-btn {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  padding: 0.85rem 0;
  border-radius: 10px;
  font-family: var(--font-pixel);
  font-size: 0.78rem;
  letter-spacing: 0.06em;
  cursor: pointer;
  text-decoration: none;
  transition: all 0.25s ease;
  -webkit-tap-highlight-color: transparent;
  position: relative;
  overflow: hidden;
}
.ending-btn::before {
  content: '';
  position: absolute;
  top: 0; left: -100%;
  width: 100%; height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.1), transparent);
  animation: btn-sweep 3.5s ease-in-out infinite;
}
@keyframes btn-sweep { 0%,65%{left:-100%} 100%{left:100%} }
.ending-btn span { position: relative; z-index: 1; }

.ending-btn--gold {
  background: linear-gradient(135deg, rgba(255, 230, 164, 0.9), rgba(255, 178, 66, 0.82));
  border: 1px solid rgba(255, 250, 220, 0.55);
  color: #3b2206;
  box-shadow: 0 12px 30px rgba(117, 56, 0, 0.28);
}
.ending-btn--gold:hover { opacity: 0.85; box-shadow: 0 0 14px rgba(212, 175, 55, 0.3); }
.ending-btn--gold:active { transform: scale(0.97); opacity: 0.7; }

.ending-btn--secondary {
  background: rgba(255,255,255,0.12);
  border: 1.5px solid rgba(255,255,255,0.35);
  color: rgba(255,255,255,0.85);
  box-shadow: 0 0 12px rgba(255,255,255,0.06);
}
.ending-btn--secondary:hover { background: rgba(255,255,255,0.2); box-shadow: 0 0 20px rgba(255,255,255,0.12); }
.ending-btn--secondary:active { transform: scale(0.97); }

.btn-fade-enter-active { transition: opacity 0.6s ease-out, transform 0.6s cubic-bezier(0.22,1,0.36,1); }
.btn-fade-leave-active { transition: opacity 0.2s ease-in; }
.btn-fade-enter-from { opacity: 0; transform: translateX(-50%) translateY(16px); }
.btn-fade-leave-to { opacity: 0; }

/* ── Poster overlay ── */
.poster-overlay {
  position: absolute;
  inset: 0;
  z-index: 20;
  background:
    linear-gradient(180deg, rgba(20, 12, 2, 0.18) 0%, rgba(28, 16, 4, 0.42) 44%, rgba(8, 5, 3, 0.82) 100%),
    var(--share-bg);
  background-size: cover;
  background-position: center;
  display: flex;
  flex-direction: column;
}

.poster-overlay::before {
  content: '';
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at 50% 14%, rgba(255, 255, 235, 0.3), transparent 28%),
    linear-gradient(90deg, rgba(0, 0, 0, 0.28), transparent 24%, transparent 76%, rgba(0, 0, 0, 0.28));
  pointer-events: none;
}

.poster-scroll {
  width: 100%;
  height: 100%;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  padding: 4.8rem 1rem 2.2rem;
  gap: 1rem;
  position: relative;
  z-index: 1;
}

.poster-rise-enter-active { transition: opacity 0.35s ease-out, transform 0.4s cubic-bezier(0.22,1,0.36,1); }
.poster-rise-leave-active { transition: opacity 0.25s ease-in, transform 0.25s ease-in; }
.poster-rise-enter-from { opacity: 0; transform: translateY(30px); }
.poster-rise-leave-to { opacity: 0; transform: translateY(20px); }

/* ── Classified dossier ── */
.poster {
  position: relative;
  width: 360px;
  max-width: 360px;
  min-height: 560px;
  font-size: 16px;
  background:
    linear-gradient(180deg, rgba(38, 20, 5, 0.3), rgba(29, 12, 5, 0.78) 38%, rgba(13, 8, 6, 0.88)),
    var(--share-bg);
  background-size: cover;
  background-position: center;
  border: 1px solid rgba(255, 225, 155, 0.64);
  outline: 1px solid rgba(255, 245, 210, 0.18);
  outline-offset: -7px;
  border-radius: 22px;
  padding: 19px 18px 18px;
  display: flex;
  flex-direction: column;
  align-items: center;
  flex-shrink: 0;
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.46), 0 0 42px rgba(255, 208, 100, 0.22);
  overflow: hidden;
  animation: poster-pulse 4s ease-in-out infinite;
}

.poster--capturing {
  animation: none;
  width: 360px;
  max-width: 360px;
  outline: none;
  box-shadow: 0 24px 80px rgba(0,0,0,0.46), 0 0 42px rgba(255,208,100,0.22);
}
.poster--capturing::before,
.poster--capturing::after {
  display: none !important;
}
@keyframes poster-pulse {
  0%, 100% { box-shadow: 0 24px 80px rgba(0,0,0,0.46), 0 0 42px rgba(255,208,100,0.2); }
  50% { box-shadow: 0 24px 90px rgba(0,0,0,0.5), 0 0 62px rgba(255,208,100,0.32); }
}

.poster::before {
  content: '';
  position: absolute;
  inset: 0;
  background:
    linear-gradient(180deg, rgba(255,255,255,0.22), transparent 24%),
    radial-gradient(circle at 50% 7%, rgba(255,255,255,0.44), transparent 18%),
    linear-gradient(0deg, rgba(10,7,4,0.54), transparent 46%);
  pointer-events: none;
  z-index: 0;
}
.poster::after {
  content: '';
  position: absolute;
  inset: 10px;
  border: 1px solid rgba(255, 241, 199, 0.25);
  border-radius: 16px;
  pointer-events: none;
  z-index: 2;
}

.poster > * {
  position: relative;
  z-index: 1;
}

/* ── Header ── */
.poster-head {
  width: 100%;
  text-align: left;
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 7px;
  padding: 2px 2px 0;
}

.poster-agency {
  font-family: var(--font-pixel);
  font-size: 9px;
  font-weight: 700;
  color: rgba(255, 238, 188, 0.95);
  letter-spacing: 0.16em;
  display: flex;
  align-items: center;
  gap: 5px;
  text-transform: uppercase;
}

.agency-icon {
  font-style: normal;
  font-size: 9px;
  color: #d4af37;
  text-shadow: 0 0 6px rgba(212, 175, 55, 0.4);
}

.agency-text {
  font-weight: 600;
}

.poster-case-id {
  font-family: 'Courier New', Courier, monospace;
  font-size: 8px;
  font-weight: 400;
  color: rgba(255, 237, 190, 0.58);
  letter-spacing: 0.15em;
  text-transform: uppercase;
}

/* ── Separator ── */
.poster-rule {
  width: 64%;
  height: 1px;
  margin: 4px 0;
  background: linear-gradient(90deg, transparent, rgba(255, 236, 172, 0.78), transparent);
}

.poster-rule--thin {
  background: rgba(212, 175, 55, 0.25);
}

/* ── Hero section ── */
.poster-hero {
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  margin: 10px 0 7px;
  position: relative;
}

.poster-hero-label {
  font-family: var(--font-body);
  font-size: 11px;
  font-weight: 400;
  color: rgba(45, 26, 8, 0.78);
  letter-spacing: 0.08em;
  padding: 4px 12px;
  border-radius: 999px;
  background: rgba(255, 250, 229, 0.54);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.poster-amount-wrap {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  max-width: 100%;
  margin-top: 1px;
}

.poster-amount {
  font-family: Georgia, 'Times New Roman', serif;
  font-weight: 700;
  color: #fff7d5;
  line-height: 1.15;
  text-shadow: 0 0 18px rgba(255, 215, 0, 0.7), 0 0 52px rgba(255, 175, 45, 0.38);
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 4px;
  white-space: nowrap;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  padding: 0.15em 0;
}

.poster-currency {
  flex: 0 0 auto;
  font-size: 26px;
  line-height: 0.95;
  transform: translateY(-2px);
}

.poster-amount-number {
  flex: 0 1 auto;
  min-width: 0;
  max-width: 100%;
  letter-spacing: 0;
}
.poster-amount-number--lg { font-size: 42px; }
.poster-amount-number--md { font-size: 33px; }
.poster-amount-number--sm { font-size: 26px; }

.poster--capturing .poster-amount-number--lg { font-size: 42px; }
.poster--capturing .poster-amount-number--md { font-size: 33px; }
.poster--capturing .poster-amount-number--sm { font-size: 26px; }

.poster-hero-note {
  max-width: 264px;
  margin-top: 1px;
  font-size: 11px;
  line-height: 1.62;
  color: rgba(255, 248, 226, 0.9);
  text-shadow: 0 1px 10px rgba(70, 30, 0, 0.34);
  white-space: nowrap;
}

/* ── Decode card ── */
.poster-decode {
  width: 100%;
  margin: 7px 0 5px;
  background: rgba(23, 12, 8, 0.42);
  border-radius: 16px;
  padding: 11px 14px;
  border: 1px solid rgba(255, 231, 167, 0.28);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

.poster-decode-title {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin-bottom: 8px;
}

.decode-title-line {
  flex: 1;
  max-width: 24px;
  height: 1px;
  background: rgba(212, 175, 55, 0.25);
}

.decode-title-text {
  font-family: var(--font-pixel);
  font-size: 9px;
  font-weight: 500;
  color: #ffe8a7;
  letter-spacing: 0.24em;
  text-transform: uppercase;
}

.poster-decode-rows {
  display: flex;
  flex-direction: column;
  gap: 6px;
  align-items: center;
}

.decode-row {
  display: flex;
  align-items: baseline;
  gap: 10px;
  justify-content: flex-start;
  width: 100%;
}

.decode-value {
  font-family: 'Courier New', Courier, monospace;
  font-size: 17px;
  font-weight: 700;
  color: #fff0ba;
  min-width: 4.6em;
  text-align: right;
  letter-spacing: -0.01em;
}

.decode-arrow {
  font-family: -apple-system, system-ui, sans-serif;
  font-size: 10px;
  color: rgba(212, 175, 55, 0.4);
}

.decode-label {
  font-family: var(--font-body);
  font-size: 11px;
  font-weight: 400;
  color: rgba(255, 245, 220, 0.82);
  letter-spacing: 0.02em;
  line-height: 1.5;
  white-space: nowrap;
}

/* ── Recipient ── */
.poster-recipient {
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  margin: 8px 0 5px;
}

.poster-recipient-label {
  font-family: var(--font-pixel);
  font-size: 8px;
  font-weight: 400;
  color: rgba(255, 229, 159, 0.72);
  letter-spacing: 0.25em;
  text-transform: uppercase;
}

.poster-recipient-name {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 23px;
  font-weight: 700;
  color: #fff8dc;
  letter-spacing: 0.16em;
  text-shadow: 0 0 20px rgba(255, 210, 102, 0.45);
}

.poster-recipient-school {
  font-family: var(--font-body);
  font-size: 10px;
  font-weight: 400;
  color: rgba(255, 239, 204, 0.72);
  letter-spacing: 0.1em;
}

/* ── Message card ── */
.poster-message {
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: 8px 0 0;
  padding: 11px 14px;
  background: rgba(255, 248, 226, 0.1);
  border-radius: 14px;
  border: 1px solid rgba(255, 236, 179, 0.24);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}

.poster-msg-line {
  font-family: var(--font-body);
  font-size: 11px;
  font-weight: 400;
  color: rgba(255, 245, 221, 0.86);
  line-height: 1.68;
  white-space: nowrap;
}

.poster-msg-line--gold {
  color: #ffe7a1;
  font-weight: 600;
  font-size: 12px;
}

.poster-share {
  width: 100%;
  margin-top: 9px;
  padding: 12px 10px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 9px;
  border-radius: 12px;
  border: 1px solid rgba(255, 236, 179, 0.28);
  background: rgba(255, 250, 229, 0.13);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}

.poster-share-copy {
  text-align: left;
  min-width: 0;
}

.poster-share-title {
  font-family: var(--font-body);
  font-size: 15px;
  font-weight: 700;
  color: #fff2bd;
  line-height: 1.4;
  letter-spacing: 0.06em;
  text-align: center;
}

.poster-share-sub {
  margin-top: 2px;
  font-family: var(--font-body);
  font-size: 9px;
  color: rgba(255, 244, 219, 0.72);
  line-height: 1.5;
}

.poster-qr {
  width: 80px;
  height: 80px;
  padding: 5px;
  border-radius: 9px;
  background: #fffdf5;
  box-shadow: 0 0 18px rgba(255, 225, 144, 0.24);
}

.poster-msg-dim {
  font-family: -apple-system, system-ui, sans-serif;
  font-size: 9px;
  font-weight: 400;
  color: #8B7E6A;
  margin-top: 3px;
  line-height: 1.85;
}

.poster-msg-sender {
  font-family: -apple-system, system-ui, sans-serif;
  font-size: 8px;
  font-weight: 400;
  color: #c4a055;
  letter-spacing: 0.1em;
  margin-top: 7px;
}

/* ── Blessing ── */
.poster-blessing {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 12px;
  font-weight: 400;
  font-style: italic;
  color: #fff9de;
  letter-spacing: 0.06em;
  padding: 10px 0 0;
  text-align: center;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  white-space: nowrap;
}

.poster-blessing::before,
.poster-blessing::after {
  content: '';
  display: block;
  width: 40px;
  height: 1px;
  background: rgba(212, 175, 55, 0.35);
}

/* ── Poster action buttons ── */
.poster-actions {
  width: 100%;
  max-width: 360px;
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  padding-bottom: 2.5rem;
}

.poster-wechat-hint {
  display: none;
}

.poster-btn {
  width: 100%;
  padding: 0.85rem 0;
  border-radius: 12px;
  font-family: var(--font-body);
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  letter-spacing: 0.08em;
  transition: opacity 0.25s ease;
  -webkit-tap-highlight-color: transparent;
  text-align: center;
  position: relative;
  overflow: hidden;
}

.poster-btn--gold {
  background: linear-gradient(135deg, rgba(255, 230, 164, 0.9), rgba(255, 178, 66, 0.82));
  border: 1px solid rgba(255, 250, 220, 0.55);
  color: #3b2206;
  box-shadow: 0 12px 30px rgba(117, 56, 0, 0.28);
}
.poster-btn--gold:hover { opacity: 0.85; box-shadow: 0 0 14px rgba(212, 175, 55, 0.3); }
.poster-btn--gold:active { transform: scale(0.97); opacity: 0.7; }

.poster-btn--hint {
  animation: poster-btn-hint-pulse 1.6s ease-in-out infinite;
}
@keyframes poster-btn-hint-pulse {
  0%, 100% { box-shadow: 0 12px 30px rgba(117, 56, 0, 0.28), 0 0 0 0 rgba(255, 220, 130, 0.55); }
  50%      { box-shadow: 0 12px 34px rgba(117, 56, 0, 0.36), 0 0 0 8px rgba(255, 220, 130, 0); }
}

.poster-btn--dim {
  background: rgba(20, 10, 4, 0.42);
  border: 1px solid rgba(255, 236, 179, 0.18);
  color: rgba(255, 244, 219, 0.72);
}
.poster-btn--dim:hover { opacity: 0.7; }
.poster-btn--dim:active { transform: scale(0.97); }
</style>
