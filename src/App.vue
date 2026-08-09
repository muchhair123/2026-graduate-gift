<template>
  <!-- Non-mobile: show QR code scan page -->
  <QrCodePage v-if="!isMobile" />

  <div v-else id="app-root" @click="handleTap">
    <!-- 访客体验模式提示条：仅 landing（首屏欢迎页）阶段展示，进入剧情后自动消失 -->
    <div v-if="userData.isVisitorMode && store.gamePhase === 'landing'" class="visitor-mode-banner">
      <span class="visitor-mode-icon" aria-hidden="true">i</span>
      当前为访客体验模式，系统将自动加载虚拟演示数据
    </div>

    <!-- Hidden video preloaders: download upcoming videos so scene
         transitions never show a black-loading frame. -->
    <div class="video-preloader" aria-hidden="true">
      <video
        v-for="src in upcomingVideoSrcs"
        :key="src"
        :src="src"
        preload="auto"
        muted
        playsinline
      />
    </div>

    <!-- Story flow (hidden when in credits phase) -->
    <div v-show="store.gamePhase === 'playing'" class="card-flow">
      <!-- Transition freeze-frame: when a video page deactivates, the
           outgoing component snapshots its current frame to a data URL
           and stores it here. Renders behind .card-page until the
           incoming page (next video / image background) is ready, so
           users never see a black gap. -->
      <transition name="transition-frame-fade">
        <img
          v-if="store.transitionFrame"
          :key="store.transitionFrame"
          :src="store.transitionFrame"
          class="transition-frame"
          alt=""
          aria-hidden="true"
        />
      </transition>
      <div
        v-for="(scene, sIdx) in store.scenes"
        :key="sIdx"
        class="card-page"
        :class="[
          `bg-${scene.background || 'terminal'}`,
          sIdx === store.sceneIndex ? 'card-page--active' : 'card-page--inactive'
        ]"
      >
        <div :key="`${sIdx}-${sIdx === store.sceneIndex ? store.stepIndex : 0}`" class="step-content">
          <template v-if="sIdx === store.sceneIndex">
            <component
              :is="componentFor(store.currentStep)"
              :page="store.currentStep"
              :active="store.gamePhase === 'playing'"
              @page-ready="onPageReady"
              @request-advance="onRequestAdvance"
            />
          </template>
        </div>
      </div>
    </div>

    <!-- Landing page overlay -->
    <div v-if="store.gamePhase === 'landing'" class="phase-overlay">
      <LandingPage @start="onLandingStart" />
    </div>

    <!-- Credits page overlay -->
    <div v-if="store.gamePhase === 'credits'" class="phase-overlay">
      <CreditsCard />
    </div>

    <div v-show="store.gamePhase === 'playing'" class="progress-bar">
      <div class="progress-fill" :style="{ width: `${store.progress * 100}%` }" />
    </div>

    <button
      v-show="store.gamePhase === 'playing'"
      class="sound-toggle"
      @click.stop="toggleSound"
    >
      <svg v-if="!store.userMuted && store.hasInteracted" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.8)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 010 14.14M15.54 8.46a5 5 0 010 7.07"/></svg>
      <svg v-else viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.5)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>
    </button>

    <div v-if="showPlayingHint" class="playing-hint">
      <span class="playing-dot" /><span class="playing-dot" /><span class="playing-dot" />
    </div>
  </div>
</template>


<script setup>
import { computed, onMounted, ref } from 'vue'
import { useStoryState } from './stores/storyState.js'
import { useUserData } from './stores/userData.js'
import { assetUrl } from './config/assets.js'
import NarrativeCard from './components/NarrativeCard.vue'
import ChoiceCard from './components/ChoiceCard.vue'
import VideoPage from './components/VideoPage.vue'
import EndingCard from './components/EndingCard.vue'
import CreditsCard from './components/CreditsCard.vue'
import LandingPage from './components/LandingPage.vue'
import QrCodePage from './components/QrCodePage.vue'
import AudioInterludeCard from './components/AudioInterludeCard.vue'
import MatchScenarioCard from './components/MatchScenarioCard.vue'

// ─── Device detection: mobile vs desktop/tablet ───────────────
const isMobile = ref(detectMobile())

function detectMobile() {
  const ua = navigator.userAgent || ''
  // Match phones but NOT tablets (iPad, Android tablets show QR page too)
  const mobileRe = /iPhone|iPod|Android.*Mobile|Windows Phone|webOS|BlackBerry/i
  // Also check screen width: <= 768px is considered phone-like
  const isNarrowScreen = window.innerWidth <= 768
  // Desktop WeChat (Windows/Mac client) identifies itself explicitly — must be
  // treated as desktop so it shows the QR page instead of the story.
  const isDesktopWechat = /WindowsWechat|MacWechat|Windows NT|Macintosh|Mac OS X(?!.*Mobile)/i.test(ua)
    && !mobileRe.test(ua)
  if (isDesktopWechat) return false
  // Mobile WeChat in-app browser still has iPhone/Android Mobile in UA, so
  // it will be picked up by mobileRe below — no special case needed.
  return mobileRe.test(ua) || (isNarrowScreen && /Android/i.test(ua))
}

const store = useStoryState()
const userData = useUserData()

onMounted(() => {
  if (isMobile.value) {
    store.init()
  }
})

// --- Scene transitions disabled (instant cuts) ---

const typeMap = {
  narrative: NarrativeCard,
  choice: ChoiceCard,
  video: VideoPage,
  ending: EndingCard,
  'audio-interlude': AudioInterludeCard,
  'match-scenario': MatchScenarioCard,
}

function componentFor(step) {
  return step ? typeMap[step.type] || NarrativeCard : NarrativeCard
}

const isVideoStep = computed(() => store.currentStep?.type === 'video')

// Smart preload window: only the next 2 upcoming videos are preloaded
// (vs. ALL future videos before). Combined with the gender filter in
// visiblePages this means we never download a video the user won't watch.
// The ending video pair is also gated on genderChoice — only the picked
// gender's 08-*.mp4 (~230 MB each) gets preloaded.
const PRELOAD_WINDOW = 2

const upcomingVideoSrcs = computed(() => {
  const list = []
  const scenes = store.scenes
  let count = 0
  for (let i = store.sceneIndex; i < scenes.length && count < PRELOAD_WINDOW; i++) {
    const startStep = i === store.sceneIndex ? store.stepIndex + 1 : 0
    const pages = scenes[i].pages
    for (let j = startStep; j < pages.length && count < PRELOAD_WINDOW; j++) {
      const p = pages[j]
      if (p.type === 'video' && p.src) {
        list.push(p.src)
        count++
      } else if (p.type === 'ending') {
        // Only preload the ending video for the gender the user picked.
        // If gender hasn't been chosen yet, skip — both 08 videos are
        // ~230 MB each so this saves serious bandwidth on slow networks.
        if (store.genderChoice === 'male') {
          list.push(assetUrl('/video/08-男.mp4'))
          count++
        } else if (store.genderChoice === 'female') {
          list.push(assetUrl('/video/08-女.mp4'))
          count++
        }
      }
    }
  }
  return Array.from(new Set(list))
})

const showPlayingHint = computed(() => {
  if (store.gamePhase !== 'playing') return false
  if (store.isChoiceStep || store.isShareStep || store.isEndingStep || isVideoStep.value) return false
  if (store.currentStep?.type === 'celebration') return false
  return !store.pageReady
})

let lastTap = 0

function onPageReady() {
  store.markPageReady()
  // Once any new page reports ready, the freeze-frame from the previous
  // video has done its job — fade it out.
  store.clearTransitionFrame()
}

function onRequestAdvance() {
  if (store.currentStep?.returnToEnding) {
    store.goToEndingScene()
    return
  }
  store.advanceStep()
}

function onLandingStart() {
  store.startGame()
}

function toggleSound() {
  store.userMuted = !store.userMuted
  // 如果用户主动开启声音，同时标记已交互（满足自动播放策略）
  if (!store.userMuted) store.hasInteracted = true
}

function handleTap(e) {
  if (e.target.closest('button, .choice-card, .ending-actions, .poster-overlay, .credits-back')) return
  if (store.gamePhase !== 'playing') return
  if (store.isShareStep || store.isEndingStep) return

  const now = Date.now()
  if (now - lastTap < 250) return
  lastTap = now

  if (store.pageReady && !store.isAtEnd) {
    store.advanceStep()
  }
}
</script>

<style scoped>
#app-root {
  height: 100%;
  width: 100%;
  overflow: hidden;
  position: relative;
  cursor: pointer;
  user-select: none;
  -webkit-user-select: none;
}

.card-flow {
  width: 100%;
  height: 100%;
  position: relative;
  overflow: hidden;
}

.transition-frame {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  z-index: 5;
  pointer-events: none;
  user-select: none;
  -webkit-user-drag: none;
}

.transition-frame-fade-enter-active { transition: opacity 0.18s ease-out; }
.transition-frame-fade-leave-active { transition: opacity 0.45s ease-in; }
.transition-frame-fade-enter-from { opacity: 0; }
.transition-frame-fade-leave-to { opacity: 0; }

/* Off-screen preloader: forces browsers to download upcoming video
   files in advance so scene transitions stay seamless. */
.video-preloader {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  pointer-events: none;
  opacity: 0;
  z-index: -1;
}
.video-preloader video {
  width: 1px;
  height: 1px;
}

.card-page {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  pointer-events: none;
}

.card-page--active {
  opacity: 1;
  pointer-events: auto;
  z-index: 2;
}

.card-page--inactive {
  opacity: 0;
  z-index: 1;
}

.phase-overlay {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 50;
}

.step-content {
  width: 100%;
  height: 100%;
  position: absolute;
  inset: 0;
  z-index: 2;
}

.progress-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: rgba(255, 255, 255, 0.12);
  z-index: 10000;
}
.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--color-cyan), var(--color-gold));
  transition: width 0.4s ease;
  border-radius: 0 2px 2px 0;
  box-shadow: 0 0 8px rgba(0, 245, 255, 0.3);
}

.sound-toggle {
  position: fixed;
  top: 16px;
  left: 16px;
  z-index: 10001;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.15);
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  color: rgba(255, 255, 255, 0.7);
  font-size: 1rem;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background 0.2s ease, border-color 0.2s ease;
}
.sound-toggle:active {
  background: rgba(0, 0, 0, 0.6);
  border-color: rgba(0, 245, 255, 0.3);
}

.playing-hint {
  position: fixed;
  bottom: 28px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 50;
  pointer-events: none;
  display: flex;
  gap: 6px;
  align-items: center;
}
.playing-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: rgba(232, 232, 240, 0.25);
  animation: dot-bounce 1.2s ease-in-out infinite;
}
.playing-dot:nth-child(2) { animation-delay: 0.2s; }
.playing-dot:nth-child(3) { animation-delay: 0.4s; }

@keyframes dot-bounce {
  0%, 80%, 100% { opacity: 0.2; transform: scale(1); }
  40% { opacity: 0.7; transform: scale(1.4); }
}

/* ===== 访客体验模式顶部提示条 ===== */
.visitor-mode-banner {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 9999;
  padding: 8px 12px;
  padding-left: 36px;          /* 为圆形图标留位 */
  background: rgba(255, 193, 7, 0.88);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  color: #1a1a2e;
  font-size: 12px;
  line-height: 1.4;
  text-align: center;
  font-weight: 500;
  letter-spacing: 0.3px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.18);
  /* 安全区适配（刘海屏） */
  padding-top: calc(8px + env(safe-area-inset-top, 0px));
}
.visitor-mode-icon {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(calc(-50% + env(safe-area-inset-top, 0px) / 2));
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #1a1a2e;
  color: rgba(255, 193, 7, 0.95);
  font-size: 11px;
  font-weight: 700;
  font-style: italic;
  font-family: Georgia, serif;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
}
</style>
