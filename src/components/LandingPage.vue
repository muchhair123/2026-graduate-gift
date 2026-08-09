<template>
  <div class="landing">
    <img :src="logoUrl" class="ecnu-logo" alt="ECNU" decoding="async" />
    <!-- Background layer -->
    <div class="landing-bg" />
    <div class="landing-overlay" />
    <div class="landing-scanlines" />

    <!-- Floating data particles -->
    <canvas ref="particleCanvas" class="particle-canvas" />

    <!-- Content -->
    <div class="landing-content">
      <!-- Top badge area -->
      <div class="landing-header" :class="{ visible: phase >= 1 }">
        <div class="badge">
          <span class="badge-dot" />
          <span class="badge-text">ECNU·2026·v{{ APP_VERSION }}</span>
        </div>
      </div>

      <!-- Center title block -->
      <div class="landing-center">
        <h1 class="landing-title" :class="{ visible: phase >= 2 }">
          <span class="title-bracket">&laquo;</span>
          <span
            v-for="(char, i) in titleChars"
            :key="i"
            class="title-char"
            :style="{ animationDelay: `${0.08 * i}s` }"
          >{{ char }}</span>
          <span class="title-bracket">&raquo;</span>
        </h1>

        <p class="landing-subtitle" :class="{ visible: phase >= 3 }">
          华东师范大学 · 2026届 数智毕业漫剧
        </p>

        <div class="landing-divider" :class="{ visible: phase >= 3 }" />
      </div>

      <!-- Bottom CTA area -->
      <div class="landing-footer" :class="{ visible: phase >= 4 }">
        <button
          class="cta-btn"
          :class="{ active: privacyChecked }"
          :disabled="!privacyChecked"
          @click.stop="onStart"
        >
          <span class="cta-icon">&#9654;</span>
          <span class="cta-text">开始调查</span>
          <span class="cta-glitch" aria-hidden="true">开始调查</span>
        </button>

        <label class="privacy-row" :class="{ visible: phase >= 5 }" @click.stop>
          <input
            v-model="privacyChecked"
            type="checkbox"
            class="privacy-checkbox"
          />
          <span class="privacy-label">
            我已阅读并同意<a class="privacy-link" @click.stop="showPrivacy = true">《用户隐私协议》</a>
          </span>
        </label>
      </div>
    </div>

    <!-- Bottom decorative grid line -->
    <div class="landing-grid-accent" :class="{ visible: phase >= 3 }" />

    <!-- Privacy policy modal -->
    <PrivacyModal :visible="showPrivacy" @close="showPrivacy = false" />
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { assetUrl } from '../config/assets.js'
import PrivacyModal from './PrivacyModal.vue'
import { version as APP_VERSION } from '../../package.json'

const logoUrl = assetUrl('/images/ECNU_logo.webp')

const emit = defineEmits(['start'])

const titleChars = '专属毕业密码'.split('')
const privacyChecked = ref(false)
const showPrivacy = ref(false)
const phase = ref(0)
const particleCanvas = ref(null)

let timers = []
let animFrameId = null

function schedule(ms, fn) {
  const t = setTimeout(fn, ms)
  timers.push(t)
}

function onStart() {
  if (!privacyChecked.value) return
  emit('start')
}

// ─── Floating data-particle system ──────────────────────────
const particles = []
const PARTICLE_COUNT = 35
const COLORS = [
  'rgba(245, 211, 152, 0.6)',
  'rgba(245, 211, 152, 0.3)',
  'rgba(0, 184, 204, 0.4)',
  'rgba(255, 215, 0, 0.25)',
  'rgba(168, 85, 247, 0.2)',
]

function initParticle(canvas, p) {
  p.x = Math.random() * canvas.width
  p.y = Math.random() * canvas.height
  p.vx = (Math.random() - 0.5) * 0.4
  p.vy = -0.2 - Math.random() * 0.6
  p.size = 1 + Math.random() * 2.5
  p.color = COLORS[Math.floor(Math.random() * COLORS.length)]
  p.opacity = 0.3 + Math.random() * 0.5
  p.life = 0
  p.maxLife = 200 + Math.random() * 300
}

function initCanvas() {
  const canvas = particleCanvas.value
  if (!canvas) return
  const rect = canvas.parentElement.getBoundingClientRect()
  canvas.width = rect.width * (window.devicePixelRatio > 1 ? 1.5 : 1)
  canvas.height = rect.height * (window.devicePixelRatio > 1 ? 1.5 : 1)
  canvas.style.width = rect.width + 'px'
  canvas.style.height = rect.height + 'px'

  particles.length = 0
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const p = {}
    initParticle(canvas, p)
    p.y = Math.random() * canvas.height // scatter initially
    particles.push(p)
  }
}

function animateParticles() {
  const canvas = particleCanvas.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  const w = canvas.width
  const h = canvas.height

  ctx.clearRect(0, 0, w, h)

  for (const p of particles) {
    p.x += p.vx
    p.y += p.vy
    p.life++

    // Fade in/out over life
    let alpha = p.opacity
    if (p.life < 30) alpha *= p.life / 30
    if (p.life > p.maxLife - 40) alpha *= (p.maxLife - p.life) / 40

    if (p.life >= p.maxLife || p.y < -10) {
      initParticle(canvas, p)
      p.y = h + 5
      continue
    }

    ctx.beginPath()
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
    ctx.fillStyle = p.color
    ctx.globalAlpha = Math.max(0, alpha)
    ctx.fill()

    // Glow for larger particles
    if (p.size > 1.8) {
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.size * 2.5, 0, Math.PI * 2)
      ctx.fillStyle = p.color
      ctx.globalAlpha = Math.max(0, alpha * 0.15)
      ctx.fill()
    }
  }

  ctx.globalAlpha = 1
  animFrameId = requestAnimationFrame(animateParticles)
}

// ─── Phase sequencing ───────────────────────────────────────
onMounted(() => {
  nextTick(() => {
    initCanvas()
    animateParticles()

    // Staggered entrance: header → title → subtitle → CTA → privacy
    schedule(300, () => { phase.value = 1 })   // badge
    schedule(800, () => { phase.value = 2 })   // title chars
    schedule(1800, () => { phase.value = 3 })  // subtitle + divider
    schedule(2400, () => { phase.value = 4 })  // CTA button
    schedule(3000, () => { phase.value = 5 })  // privacy checkbox
  })
})

onUnmounted(() => {
  timers.forEach(t => clearTimeout(t))
  timers = []
  if (animFrameId) {
    cancelAnimationFrame(animFrameId)
    animFrameId = null
  }
})
</script>

<style scoped>
/* ═══════════════════════════════════════════════════════════════
   Landing Page — Cyberpunk Tech-Noir
   ═══════════════════════════════════════════════════════════════ */
.landing {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

/* ─── Background layers ─────────────────────────────────────── */
.landing-bg {
  position: absolute;
  inset: 0;
  background-image: var(--bg-cover-img, url('/images/cover.png'));
  background-size: cover;
  background-position: center center;
  background-repeat: no-repeat;
  z-index: 0;
}

.landing-overlay {
  position: absolute;
  inset: 0;
  background: transparent;
  z-index: 1;
}

.landing-scanlines {
  position: absolute;
  inset: 0;
  background: repeating-linear-gradient(
    0deg,
    transparent,
    transparent 3px,
    rgba(245, 211, 152, 0.015) 3px,
    rgba(245, 211, 152, 0.015) 6px
  );
  pointer-events: none;
  z-index: 2;
  animation: scanline-drift 8s linear infinite;
}

@keyframes scanline-drift {
  0% { transform: translateY(0); }
  100% { transform: translateY(6px); }
}

.particle-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 3;
}

/* ─── Content layout ────────────────────────────────────────── */
.landing-content {
  position: relative;
  z-index: 10;
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: env(safe-area-inset-top, 0) 1.5rem env(safe-area-inset-bottom, 0);
  padding-top: max(2.5rem, env(safe-area-inset-top, 2.5rem));
  padding-bottom: max(2rem, env(safe-area-inset-bottom, 2rem));
}

/* ─── Header badge ──────────────────────────────────────────── */
.landing-header {
  opacity: 0;
  transform: translateY(-12px);
  transition: opacity 0.6s ease-out, transform 0.6s ease-out;
}
.landing-header.visible {
  opacity: 1;
  transform: translateY(0);
}

.badge {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.3rem 0.85rem;
  border: 1px solid rgba(245, 211, 152, 0.25);
  border-radius: 20px;
  background: rgba(245, 211, 152, 0.06);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.badge-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--color-warm);
  box-shadow: 0 0 6px var(--color-warm);
  animation: dot-pulse 2s ease-in-out infinite;
}

@keyframes dot-pulse {
  0%, 100% { opacity: 0.5; box-shadow: 0 0 4px var(--color-warm); }
  50% { opacity: 1; box-shadow: 0 0 10px var(--color-warm), 0 0 20px rgba(245, 211, 152, 0.3); }
}

.badge-text {
  font-family: var(--font-pixel);
  font-size: 0.85rem;
  color: #ffffff;
  text-shadow: 0 0 10px rgba(255, 235, 180, 0.45), 0 1px 4px rgba(0, 0, 0, 0.5);
  letter-spacing: 0.15em;
  text-transform: uppercase;
}

/* ─── Center title block ────────────────────────────────────── */
.landing-center {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.8rem;
}

.landing-title {
  display: flex;
  align-items: center;
  gap: 0;
  font-size: 0;
  line-height: 1;
  margin: 0;
  opacity: 0;
  transition: opacity 0.3s ease;
}
.landing-title.visible {
  opacity: 1;
}

.title-bracket {
  font-family: var(--font-body);
  font-size: 2.5rem;
  font-weight: 300;
  color: rgba(255, 255, 255, 0.85);
  line-height: 1;
  opacity: 0;
  animation: none;
}

.landing-title.visible .title-bracket {
  animation: bracket-in 0.5s ease-out forwards;
}
.landing-title.visible .title-bracket:last-child {
  animation-delay: 0.75s;
}

@keyframes bracket-in {
  0% { opacity: 0; transform: scaleX(0.4); }
  100% { opacity: 1; transform: scaleX(1); }
}

.title-char {
  font-family: var(--font-body);
  font-size: 2.6rem;
  font-weight: 800;
  color: #fff5b8;
  letter-spacing: 0.06em;
  opacity: 0;
  display: inline-block;
  animation: none;
  text-shadow:
    0 0 14px rgba(255, 215, 100, 0.85),
    0 0 32px rgba(255, 175, 45, 0.55),
    0 0 60px rgba(255, 145, 30, 0.32),
    0 3px 10px rgba(0, 0, 0, 0.7);
}

.landing-title.visible .title-char {
  animation: char-glitch-in 0.45s ease-out forwards;
}

@keyframes char-glitch-in {
  0% {
    opacity: 0;
    transform: translateY(8px) scale(0.96);
    text-shadow: 0 0 12px rgba(245, 211, 152, 0.0);
  }
  60% {
    opacity: 0.9;
    transform: translateY(-1px) scale(1.02);
    text-shadow: 0 0 18px rgba(245, 211, 152, 0.6), 0 0 36px rgba(232, 184, 118, 0.3);
  }
  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
    text-shadow:
      0 0 20px rgba(245, 211, 152, 0.4),
      0 0 50px rgba(245, 211, 152, 0.12),
      0 2px 8px rgba(0, 0, 0, 0.6);
  }
}

.landing-subtitle {
  font-family: var(--font-pixel);
  font-size: 0.95rem;
  color: #ffffff;
  text-shadow: 0 0 14px rgba(255, 235, 180, 0.5), 0 2px 8px rgba(0, 0, 0, 0.55);
  text-align: center;
  opacity: 0;
  transform: translateY(6px);
  transition: opacity 0.7s ease-out, transform 0.7s ease-out;
}
.landing-subtitle.visible {
  opacity: 1;
  transform: translateY(0);
}

.landing-divider {
  width: 60px;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--color-warm), transparent);
  opacity: 0;
  transform: scaleX(0);
  transition: opacity 0.8s ease-out, transform 0.8s ease-out;
}
.landing-divider.visible {
  opacity: 0.5;
  transform: scaleX(1);
}

/* ─── CTA footer ────────────────────────────────────────────── */
.landing-footer {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  opacity: 0;
  transform: translateY(20px);
  transition: opacity 0.7s ease-out, transform 0.7s ease-out;
}
.landing-footer.visible {
  opacity: 1;
  transform: translateY(0);
}

/* ─── CTA Button ────────────────────────────────────────────── */
.cta-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-width: 200px;
  padding: 0.9rem 2.2rem;
  border: 1px solid rgba(245, 211, 152, 0.2);
  border-radius: 50px;
  background: rgba(245, 211, 152, 0.06);
  color: rgba(255, 255, 255, 0.85);
  font-family: var(--font-body);
  font-size: 1.2rem;
  font-weight: 600;
  letter-spacing: 0.15em;
  cursor: not-allowed;
  outline: none;
  overflow: hidden;
  transition: all 0.4s ease;
  -webkit-tap-highlight-color: transparent;
}

.cta-btn.active {
  color: var(--color-warm);
  border-color: rgba(245, 211, 152, 0.5);
  background: rgba(245, 211, 152, 0.1);
  cursor: pointer;
  box-shadow:
    0 0 20px rgba(245, 211, 152, 0.15),
    0 0 50px rgba(245, 211, 152, 0.06),
    inset 0 0 20px rgba(245, 211, 152, 0.04);
  animation: cta-breathe 2.5s ease-in-out infinite;
}

.cta-btn.active:active {
  transform: scale(0.97);
  box-shadow:
    0 0 30px rgba(245, 211, 152, 0.3),
    0 0 60px rgba(245, 211, 152, 0.1),
    inset 0 0 30px rgba(245, 211, 152, 0.08);
}

@keyframes cta-breathe {
  0%, 100% {
    box-shadow:
      0 0 20px rgba(245, 211, 152, 0.15),
      0 0 50px rgba(245, 211, 152, 0.06),
      inset 0 0 20px rgba(245, 211, 152, 0.04);
    border-color: rgba(245, 211, 152, 0.4);
  }
  50% {
    box-shadow:
      0 0 30px rgba(245, 211, 152, 0.25),
      0 0 70px rgba(245, 211, 152, 0.1),
      inset 0 0 30px rgba(245, 211, 152, 0.06);
    border-color: rgba(245, 211, 152, 0.6);
  }
}

.cta-icon {
  font-size: 0.85rem;
  transition: transform 0.3s ease;
  animation: icon-nudge 2.5s ease-in-out infinite;
}
@keyframes icon-nudge {
  0%, 100% { transform: translateX(0); }
  50% { transform: translateX(3px); }
}

.cta-text {
  position: relative;
  z-index: 2;
}

.cta-glitch {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-body);
  font-size: 1.05rem;
  font-weight: 600;
  letter-spacing: 0.15em;
  color: var(--color-warm);
  opacity: 0;
  pointer-events: none;
  z-index: 1;
}

.cta-btn.active:hover .cta-glitch {
  animation: glitch-flicker 0.15s ease-in-out;
}

@keyframes glitch-flicker {
  0% { opacity: 0; transform: translate(0); }
  20% { opacity: 0.6; transform: translate(-2px, 1px); clip-path: inset(20% 0 50% 0); }
  40% { opacity: 0; transform: translate(2px, -1px); clip-path: inset(60% 0 10% 0); }
  60% { opacity: 0.4; transform: translate(-1px, 0); clip-path: inset(30% 0 40% 0); }
  80% { opacity: 0; }
  100% { opacity: 0; transform: translate(0); }
}

/* ─── Privacy checkbox ──────────────────────────────────────── */
.privacy-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
  opacity: 0;
  transform: translateY(8px);
  transition: opacity 0.6s ease-out 0.2s, transform 0.6s ease-out 0.2s;
  -webkit-tap-highlight-color: transparent;
}
.privacy-row.visible {
  opacity: 1;
  transform: translateY(0);
}

.privacy-checkbox {
  appearance: none;
  -webkit-appearance: none;
  width: 16px;
  height: 16px;
  border: 1.5px solid rgba(245, 211, 152, 0.3);
  border-radius: 3px;
  background: rgba(245, 211, 152, 0.04);
  cursor: pointer;
  position: relative;
  flex-shrink: 0;
  transition: all 0.25s ease;
}
.privacy-checkbox:checked {
  background: rgba(245, 211, 152, 0.15);
  border-color: var(--color-warm);
  box-shadow: 0 0 8px rgba(245, 211, 152, 0.3);
}
.privacy-checkbox:checked::after {
  content: '';
  position: absolute;
  top: 1px;
  left: 4px;
  width: 5px;
  height: 9px;
  border: solid var(--color-warm);
  border-width: 0 2px 2px 0;
  transform: rotate(45deg);
}

.privacy-label {
  font-family: var(--font-body);
  font-size: 0.82rem;
  color: rgba(232, 232, 240, 0.45);
  line-height: 1.4;
}

.privacy-link {
  color: rgba(255, 255, 255, 0.85);
  text-decoration: none;
  cursor: pointer;
  transition: color 0.2s ease;
}
.privacy-link:active {
  color: var(--color-warm);
}

/* ─── Grid accent line ──────────────────────────────────────── */
.landing-grid-accent {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 1px;
  background: linear-gradient(
    90deg,
    transparent 0%,
    rgba(245, 211, 152, 0.3) 20%,
    rgba(245, 211, 152, 0.5) 50%,
    rgba(245, 211, 152, 0.3) 80%,
    transparent 100%
  );
  z-index: 10;
  opacity: 0;
  transition: opacity 1s ease-out;
}
.landing-grid-accent.visible {
  opacity: 1;
}

/* ─── Responsive ────────────────────────────────────────────── */
@media (min-width: 420px) {
  .title-char {
    font-size: 2.6rem;
  }
  .title-bracket {
    font-size: 2.4rem;
  }
  .landing-subtitle {
    font-size: 0.85rem;
  }
}

@media (min-height: 700px) {
  .landing-center {
    gap: 1.2rem;
  }
}
</style>
