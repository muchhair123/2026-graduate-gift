<template>
  <div class="qr-page">
    <!-- Cover background + soft vignette -->
    <div class="bg-gradient" />
    <div class="bg-vignette" />

    <!-- Animated scan line -->
    <div class="scan-line" />

    <!-- CRT scanlines overlay -->
    <div class="crt-lines" />

    <!-- Floating data particles -->
    <canvas ref="particleCanvas" class="particle-canvas" />

    <!-- Code rain (digital data streams) -->
    <div class="code-rain">
      <span
        v-for="(col, i) in codeRainCols"
        :key="i"
        class="code-col"
        :style="col.style"
      >{{ col.chars }}</span>
    </div>

    <!-- Decorative corner brackets -->
    <div class="corner corner-tl" />
    <div class="corner corner-tr" />
    <div class="corner corner-bl" />
    <div class="corner corner-br" />

    <!-- Content -->
    <div class="qr-container">
      <!-- Top status bar -->
      <div class="status-bar" :class="{ visible: phase >= 1 }">
        <span class="status-dot" />
        <span class="status-text">SYSTEM · ONLINE · ECNU/2026</span>
        <span class="status-divider" />
              <span class="status-text status-text--dim">v{{ APP_VERSION }}</span>
      </div>

      <!-- Logo -->
      <div class="logo-wrap" :class="{ visible: phase >= 1 }">
        <img :src="logoUrl" class="qr-logo" alt="ECNU" decoding="async" />
        <div class="logo-ring" />
        <div class="logo-ring logo-ring--2" />
      </div>

      <!-- Title with glitch effect -->
      <h1 class="qr-title" :class="{ visible: phase >= 2 }">
        <span class="title-bracket">«</span>
        <span
          v-for="(char, i) in titleChars"
          :key="i"
          class="title-char"
          :data-text="char"
          :style="{ animationDelay: `${0.08 * i}s` }"
        >{{ char }}</span>
        <span class="title-bracket">»</span>
      </h1>

      <p class="qr-subtitle" :class="{ visible: phase >= 3 }">
        <span class="sub-line" />
        <span class="sub-text">华东师范大学 · 2026届 · 数智毕业漫剧</span>
        <span class="sub-line" />
      </p>

      <!-- QR Card with holographic frame -->
      <div class="qr-card-wrap" :class="{ visible: phase >= 3 }">
        <!-- Rotating outer ring -->
        <div class="qr-ring qr-ring--outer" />
        <div class="qr-ring qr-ring--inner" />

        <!-- Glowing border frame -->
        <div class="qr-card">
          <!-- Inner glow -->
          <div class="qr-card-glow" />

          <!-- Corner accents -->
          <span class="qr-corner qr-corner--tl" />
          <span class="qr-corner qr-corner--tr" />
          <span class="qr-corner qr-corner--bl" />
          <span class="qr-corner qr-corner--br" />

          <!-- The QR canvas itself -->
          <div class="qr-canvas-wrap">
            <canvas ref="qrCanvas" class="qr-canvas" />
            <!-- Animated scan beam over QR -->
            <div class="qr-scan-beam" />
          </div>
        </div>

        <!-- Floating tags around card -->
        <span class="qr-tag qr-tag--tl">[ ENCRYPTED ]</span>
        <span class="qr-tag qr-tag--br">[ READY ]</span>
      </div>

      <!-- Hint text -->
      <div class="qr-hints" :class="{ visible: phase >= 4 }">
        <p class="qr-hint-main">
          <span class="hint-icon">▸</span>
          <span class="hint-text">请使用手机扫描二维码</span>
          <span class="hint-icon">◂</span>
        </p>
        <p class="qr-hint-sub">本体验为移动端专属 · 推荐使用微信扫一扫</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import QRCode from 'qrcode'
import { assetUrl } from '../config/assets.js'
import { version as APP_VERSION } from '../../package.json'

const logoUrl = assetUrl('/images/ECNU_logo.webp')
const qrCanvas = ref(null)
const particleCanvas = ref(null)

// Replace with your own share page URL when deploying
const TARGET_URL = 'https://example.com/app/graduate/report2026'
const titleChars = '专属毕业密码'.split('')

const phase = ref(0)
let timers = []
let animFrameId = null

// ─── Code rain columns ──────────────────────────────────
const CODE_RAIN_COUNT = 14
const codeRainCols = ref([])

function genRainChars() {
  const chars = '0123456789'
  let out = ''
  const len = 30 + Math.floor(Math.random() * 25)
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)] + '\n'
  }
  return out
}

function initCodeRain() {
  codeRainCols.value = Array.from({ length: CODE_RAIN_COUNT }, (_, i) => ({
    chars: genRainChars(),
    style: {
      left: `${(i / CODE_RAIN_COUNT) * 100 + Math.random() * 3}%`,
      animationDelay: `${Math.random() * 8}s`,
      animationDuration: `${10 + Math.random() * 8}s`,
      fontSize: `${10 + Math.random() * 4}px`,
      opacity: 0.15 + Math.random() * 0.25,
    },
  }))
}

// ─── Particle system ────────────────────────────────────
const particles = []
const PARTICLE_COUNT = 60

const COLORS = [
  'rgba(255, 215, 100, 0.7)',
  'rgba(255, 215, 100, 0.4)',
  'rgba(255, 178, 60, 0.5)',
  'rgba(245, 211, 152, 0.4)',
  'rgba(255, 245, 184, 0.35)',
]

function initParticle(canvas, p) {
  p.x = Math.random() * canvas.width
  p.y = Math.random() * canvas.height
  p.vx = (Math.random() - 0.5) * 0.3
  p.vy = -0.15 - Math.random() * 0.5
  p.size = 0.8 + Math.random() * 2.5
  p.color = COLORS[Math.floor(Math.random() * COLORS.length)]
  p.opacity = 0.3 + Math.random() * 0.5
  p.life = 0
  p.maxLife = 250 + Math.random() * 350
  p.pulse = Math.random() * Math.PI * 2
}

function initCanvas() {
  const canvas = particleCanvas.value
  if (!canvas) return
  const rect = canvas.parentElement.getBoundingClientRect()
  const dpr = window.devicePixelRatio > 1 ? 1.5 : 1
  canvas.width = rect.width * dpr
  canvas.height = rect.height * dpr
  canvas.style.width = rect.width + 'px'
  canvas.style.height = rect.height + 'px'

  particles.length = 0
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const p = {}
    initParticle(canvas, p)
    p.y = Math.random() * canvas.height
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

  // Draw connections between nearby particles
  ctx.lineWidth = 0.5
  for (let i = 0; i < particles.length; i++) {
    for (let j = i + 1; j < particles.length; j++) {
      const dx = particles[i].x - particles[j].x
      const dy = particles[i].y - particles[j].y
      const dist = Math.sqrt(dx * dx + dy * dy)
      if (dist < 110) {
        const alpha = (1 - dist / 110) * 0.18
        ctx.strokeStyle = `rgba(255, 215, 100, ${alpha})`
        ctx.beginPath()
        ctx.moveTo(particles[i].x, particles[i].y)
        ctx.lineTo(particles[j].x, particles[j].y)
        ctx.stroke()
      }
    }
  }

  for (const p of particles) {
    p.x += p.vx
    p.y += p.vy
    p.life++
    p.pulse += 0.03

    let alpha = p.opacity * (0.7 + Math.sin(p.pulse) * 0.3)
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

    if (p.size > 1.5) {
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.size * 3, 0, Math.PI * 2)
      ctx.fillStyle = p.color
      ctx.globalAlpha = Math.max(0, alpha * 0.12)
      ctx.fill()
    }
  }

  ctx.globalAlpha = 1
  animFrameId = requestAnimationFrame(animateParticles)
}

function schedule(ms, fn) {
  const t = setTimeout(fn, ms)
  timers.push(t)
}

onMounted(async () => {
  initCodeRain()

  await nextTick()
  initCanvas()
  animateParticles()

  // Render QR code
  if (qrCanvas.value) {
    await QRCode.toCanvas(qrCanvas.value, TARGET_URL, {
      width: 220,
      margin: 1,
      color: {
        dark: '#0a0a1a',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'H',
    })
  }

  // Phase sequencing
  schedule(200, () => { phase.value = 1 })
  schedule(700, () => { phase.value = 2 })
  schedule(1400, () => { phase.value = 3 })
  schedule(2200, () => { phase.value = 4 })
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
.qr-page {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #050510;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: -apple-system, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
}

/* ═══════════════════════════════════════════════════════════════
   BACKGROUND LAYERS
   ═══════════════════════════════════════════════════════════════ */

.bg-gradient {
  position: absolute;
  inset: 0;
  background-image: var(--bg-cover1-img, url('/images/cover1.jpg'));
  background-size: cover;
  background-position: center center;
  background-repeat: no-repeat;
  z-index: 0;
}
.bg-gradient::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(0, 0, 0, 0.05) 0%, rgba(0, 0, 0, 0.4) 100%);
  pointer-events: none;
}

.bg-grid {
  position: absolute;
  inset: -2px;
  background-image:
    linear-gradient(rgba(255, 215, 100, 0.08) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 215, 100, 0.08) 1px, transparent 1px);
  background-size: 50px 50px;
  mask-image: radial-gradient(ellipse at center, rgba(0, 0, 0, 0.9) 0%, transparent 80%);
  -webkit-mask-image: radial-gradient(ellipse at center, rgba(0, 0, 0, 0.9) 0%, transparent 80%);
  animation: grid-pan 20s linear infinite;
  z-index: 1;
}

@keyframes grid-pan {
  0% { transform: translate(0, 0); }
  100% { transform: translate(50px, 50px); }
}

.bg-glow-radial {
  position: absolute;
  inset: 0;
  background: radial-gradient(
    circle at center,
    rgba(255, 215, 100, 0.10) 0%,
    rgba(255, 175, 45, 0.04) 25%,
    transparent 60%
  );
  z-index: 2;
  animation: glow-breathe 4s ease-in-out infinite;
}

@keyframes glow-breathe {
  0%, 100% { opacity: 0.6; transform: scale(1); }
  50% { opacity: 1; transform: scale(1.05); }
}

.bg-vignette {
  position: absolute;
  inset: 0;
  background: radial-gradient(
    ellipse at center,
    transparent 30%,
    rgba(0, 0, 0, 0.6) 100%
  );
  z-index: 3;
}

.scan-line {
  position: absolute;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(
    90deg,
    transparent 0%,
    rgba(255, 215, 100, 0.6) 30%,
    rgba(255, 215, 100, 1) 50%,
    rgba(255, 215, 100, 0.6) 70%,
    transparent 100%
  );
  box-shadow: 0 0 20px rgba(255, 215, 100, 0.6);
  z-index: 4;
  animation: scan-down 6s linear infinite;
  opacity: 0.6;
}

@keyframes scan-down {
  0% { top: -5%; }
  100% { top: 105%; }
}

.crt-lines {
  position: absolute;
  inset: 0;
  background: repeating-linear-gradient(
    0deg,
    transparent,
    transparent 2px,
    rgba(255, 215, 100, 0.02) 2px,
    rgba(255, 215, 100, 0.02) 4px
  );
  pointer-events: none;
  z-index: 5;
}

.particle-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 6;
}

/* ═══════════════════════════════════════════════════════════════
   CODE RAIN
   ═══════════════════════════════════════════════════════════════ */
.code-rain {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 4;
  overflow: hidden;
}

.code-col {
  position: absolute;
  top: -100%;
  font-family: 'Courier New', 'Consolas', monospace;
  color: rgba(255, 215, 100, 0.5);
  white-space: pre;
  line-height: 1.2;
  text-shadow: 0 0 6px rgba(255, 215, 100, 0.6);
  animation: rain-fall linear infinite;
}

@keyframes rain-fall {
  0% { transform: translateY(0); opacity: 0; }
  10% { opacity: 1; }
  90% { opacity: 1; }
  100% { transform: translateY(220vh); opacity: 0; }
}

/* ═══════════════════════════════════════════════════════════════
   CORNER BRACKETS
   ═══════════════════════════════════════════════════════════════ */
.corner {
  position: absolute;
  width: 60px;
  height: 60px;
  border-color: rgba(255, 215, 100, 0.5);
  border-style: solid;
  border-width: 0;
  z-index: 10;
  animation: corner-pulse 3s ease-in-out infinite;
}

.corner-tl { top: 24px; left: 24px; border-top-width: 2px; border-left-width: 2px; }
.corner-tr { top: 24px; right: 24px; border-top-width: 2px; border-right-width: 2px; }
.corner-bl { bottom: 24px; left: 24px; border-bottom-width: 2px; border-left-width: 2px; }
.corner-br { bottom: 24px; right: 24px; border-bottom-width: 2px; border-right-width: 2px; }

@keyframes corner-pulse {
  0%, 100% {
    border-color: rgba(255, 215, 100, 0.4);
    box-shadow: 0 0 6px rgba(255, 215, 100, 0.2);
  }
  50% {
    border-color: rgba(255, 215, 100, 0.8);
    box-shadow: 0 0 18px rgba(255, 215, 100, 0.5);
  }
}

/* ═══════════════════════════════════════════════════════════════
   CONTAINER
   ═══════════════════════════════════════════════════════════════ */
.qr-container {
  position: relative;
  z-index: 20;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.4rem;
  padding: 2rem;
}

/* ─── Status bar ─────────────────────────────────────────── */
.status-bar {
  display: inline-flex;
  align-items: center;
  gap: 0.7rem;
  padding: 0.4rem 1.1rem;
  border: 1px solid rgba(255, 215, 100, 0.25);
  border-radius: 20px;
  background: rgba(255, 215, 100, 0.04);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  font-family: 'Courier New', 'Consolas', monospace;
  font-size: 0.72rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  opacity: 0;
  transform: translateY(-12px);
  transition: opacity 0.6s ease-out, transform 0.6s ease-out;
}
.status-bar.visible {
  opacity: 1;
  transform: translateY(0);
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #ffd76b;
  box-shadow: 0 0 8px #ffd76b, 0 0 14px rgba(255, 215, 100, 0.5);
  animation: dot-pulse 2s ease-in-out infinite;
}

@keyframes dot-pulse {
  0%, 100% { opacity: 0.5; }
  50% { opacity: 1; }
}

.status-text {
  color: rgba(255, 230, 160, 0.85);
}
.status-text--dim { color: rgba(255, 215, 100, 0.4); }

.status-divider {
  width: 1px;
  height: 12px;
  background: rgba(255, 215, 100, 0.3);
}

/* ─── Logo with rings ─────────────────────────────────────── */
.logo-wrap {
  position: relative;
  width: 76px;
  height: 76px;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transform: scale(0.7);
  transition: opacity 0.6s ease-out 0.1s, transform 0.6s ease-out 0.1s;
}
.logo-wrap.visible {
  opacity: 1;
  transform: scale(1);
}

.qr-logo {
  width: 56px;
  height: 56px;
  object-fit: contain;
  filter: drop-shadow(0 0 12px rgba(255, 215, 100, 0.5));
  z-index: 2;
}

.logo-ring {
  position: absolute;
  inset: 0;
  border: 1px solid rgba(255, 215, 100, 0.3);
  border-top-color: rgba(255, 215, 100, 0.9);
  border-radius: 50%;
  animation: ring-rotate 4s linear infinite;
}
.logo-ring--2 {
  inset: -8px;
  border-color: rgba(255, 178, 60, 0.2);
  border-bottom-color: rgba(255, 178, 60, 0.7);
  animation: ring-rotate 6s linear infinite reverse;
}

@keyframes ring-rotate {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* ─── Title ─────────────────────────────────────────────── */
.qr-title {
  display: flex;
  align-items: center;
  gap: 0;
  font-size: 0;
  line-height: 1;
  margin: 0;
  opacity: 0;
  transition: opacity 0.3s ease;
}
.qr-title.visible { opacity: 1; }

.title-bracket {
  font-size: 3.2rem;
  font-weight: 300;
  color: rgba(255, 215, 100, 0.45);
  line-height: 1;
  text-shadow: 0 0 16px rgba(255, 215, 100, 0.4);
  opacity: 0;
}

.qr-title.visible .title-bracket {
  animation: bracket-in 0.5s ease-out forwards;
}
.qr-title.visible .title-bracket:last-child {
  animation-delay: 0.6s;
}

@keyframes bracket-in {
  0% { opacity: 0; transform: scaleX(0.4); }
  100% { opacity: 1; transform: scaleX(1); }
}

.title-char {
  position: relative;
  font-size: 3.4rem;
  font-weight: 800;
  color: #fff5b8;
  letter-spacing: 0.08em;
  opacity: 0;
  display: inline-block;
  text-shadow:
    0 0 14px rgba(255, 215, 100, 0.85),
    0 0 32px rgba(255, 175, 45, 0.55),
    0 0 60px rgba(255, 145, 30, 0.32),
    0 3px 10px rgba(0, 0, 0, 0.7);
}

.qr-title.visible .title-char {
  animation:
    char-glitch-in 0.5s ease-out forwards,
    char-flicker 5s ease-in-out infinite 1.5s;
}

@keyframes char-glitch-in {
  0% {
    opacity: 0;
    transform: translateY(10px) skewX(-6deg);
    text-shadow: 3px 0 #ffd76b, -3px 0 #ff8a3a;
  }
  35% {
    opacity: 0.7;
    transform: translateY(-3px) skewX(3deg);
    text-shadow: -2px 0 #ffd76b, 2px 0 #ffb060;
  }
  70% {
    opacity: 0.95;
    transform: translateY(1px) skewX(0);
  }
  100% {
    opacity: 1;
    transform: translateY(0) skewX(0);
    text-shadow:
      0 0 14px rgba(255, 215, 100, 0.85),
      0 0 32px rgba(255, 175, 45, 0.55),
      0 0 60px rgba(255, 145, 30, 0.32),
      0 3px 10px rgba(0, 0, 0, 0.7);
  }
}

@keyframes char-flicker {
  0%, 92%, 100% { opacity: 1; }
  93% { opacity: 0.85; }
  94% { opacity: 1; }
  95% { opacity: 0.7; }
  96% { opacity: 1; }
}

/* ─── Subtitle ──────────────────────────────────────────── */
.qr-subtitle {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin: 0;
  opacity: 0;
  transform: translateY(8px);
  transition: opacity 0.7s ease-out, transform 0.7s ease-out;
}
.qr-subtitle.visible {
  opacity: 1;
  transform: translateY(0);
}

.sub-line {
  width: 50px;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(255, 215, 100, 0.6), transparent);
}

.sub-text {
  font-family: 'Courier New', 'Consolas', monospace;
  font-size: 0.85rem;
  color: rgba(255, 230, 160, 0.7);
  letter-spacing: 0.18em;
  text-transform: uppercase;
}

/* ═══════════════════════════════════════════════════════════════
   QR CARD with holographic frame
   ═══════════════════════════════════════════════════════════════ */
.qr-card-wrap {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 320px;
  height: 320px;
  opacity: 0;
  transform: scale(0.85);
  transition: opacity 0.8s ease-out 0.1s, transform 0.8s ease-out 0.1s;
}
.qr-card-wrap.visible {
  opacity: 1;
  transform: scale(1);
}

.qr-ring {
  position: absolute;
  inset: -10px;
  border: 1px dashed rgba(255, 215, 100, 0.35);
  border-radius: 16px;
  animation: ring-spin 30s linear infinite;
  pointer-events: none;
}
.qr-ring--inner {
  inset: -22px;
  border-color: rgba(255, 178, 60, 0.25);
  animation: ring-spin 40s linear infinite reverse;
}

@keyframes ring-spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.qr-card {
  position: relative;
  width: 280px;
  height: 280px;
  background: rgba(255, 255, 255, 0.97);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow:
    0 0 0 1px rgba(255, 215, 100, 0.4),
    0 0 30px rgba(255, 215, 100, 0.3),
    0 0 80px rgba(255, 175, 45, 0.15),
    0 20px 60px rgba(0, 0, 0, 0.6);
  animation: card-glow 3s ease-in-out infinite;
}

@keyframes card-glow {
  0%, 100% {
    box-shadow:
      0 0 0 1px rgba(255, 215, 100, 0.4),
      0 0 30px rgba(255, 215, 100, 0.25),
      0 0 70px rgba(255, 175, 45, 0.12),
      0 20px 60px rgba(0, 0, 0, 0.6);
  }
  50% {
    box-shadow:
      0 0 0 1px rgba(255, 215, 100, 0.7),
      0 0 50px rgba(255, 215, 100, 0.4),
      0 0 100px rgba(255, 175, 45, 0.2),
      0 20px 60px rgba(0, 0, 0, 0.6);
  }
}

.qr-card-glow {
  position: absolute;
  inset: -20px;
  background: radial-gradient(circle at center, rgba(255, 215, 100, 0.25) 0%, transparent 70%);
  filter: blur(10px);
  pointer-events: none;
  z-index: -1;
}

.qr-corner {
  position: absolute;
  width: 16px;
  height: 16px;
  border: 2px solid #ffd76b;
  z-index: 2;
}
.qr-corner--tl { top: 8px; left: 8px; border-right: none; border-bottom: none; }
.qr-corner--tr { top: 8px; right: 8px; border-left: none; border-bottom: none; }
.qr-corner--bl { bottom: 8px; left: 8px; border-right: none; border-top: none; }
.qr-corner--br { bottom: 8px; right: 8px; border-left: none; border-top: none; }

.qr-canvas-wrap {
  position: relative;
  width: 220px;
  height: 220px;
  overflow: hidden;
  border-radius: 4px;
}

.qr-canvas {
  display: block;
  width: 220px !important;
  height: 220px !important;
}

.qr-scan-beam {
  position: absolute;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(
    90deg,
    transparent 0%,
    rgba(255, 215, 100, 0.4) 30%,
    rgba(255, 215, 100, 1) 50%,
    rgba(255, 215, 100, 0.4) 70%,
    transparent 100%
  );
  box-shadow: 0 0 12px rgba(255, 215, 100, 0.8);
  animation: qr-scan 2.5s ease-in-out infinite;
  pointer-events: none;
}

@keyframes qr-scan {
  0%, 100% { top: 0%; opacity: 0; }
  10% { opacity: 1; }
  50% { top: calc(100% - 4px); opacity: 1; }
  60% { opacity: 0; }
}

.qr-tag {
  position: absolute;
  font-family: 'Courier New', 'Consolas', monospace;
  font-size: 0.65rem;
  color: rgba(255, 230, 160, 0.75);
  letter-spacing: 0.15em;
  padding: 0.25rem 0.6rem;
  background: rgba(20, 12, 4, 0.8);
  border: 1px solid rgba(255, 215, 100, 0.35);
  border-radius: 4px;
  backdrop-filter: blur(4px);
  animation: tag-float 4s ease-in-out infinite;
  white-space: nowrap;
}
.qr-tag--tl { top: -16px; left: -32px; }
.qr-tag--br { bottom: -16px; right: -32px; animation-delay: 2s; }

@keyframes tag-float {
  0%, 100% { transform: translateY(0); opacity: 0.6; }
  50% { transform: translateY(-4px); opacity: 1; }
}

/* ─── Hints ─────────────────────────────────────────────── */
.qr-hints {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.5rem;
  opacity: 0;
  transform: translateY(12px);
  transition: opacity 0.7s ease-out, transform 0.7s ease-out;
}
.qr-hints.visible {
  opacity: 1;
  transform: translateY(0);
}

.qr-hint-main {
  display: flex;
  align-items: center;
  gap: 0.8rem;
  font-size: 1.05rem;
  font-weight: 500;
  color: #fff5d8;
  letter-spacing: 0.1em;
  margin: 0;
  text-shadow: 0 0 12px rgba(255, 215, 100, 0.4);
}

.hint-icon {
  color: #ffd76b;
  font-size: 0.85rem;
  animation: icon-pulse 1.5s ease-in-out infinite;
}
.hint-icon:last-child { animation-delay: 0.75s; }

@keyframes icon-pulse {
  0%, 100% { opacity: 0.5; transform: scale(1); }
  50% { opacity: 1; transform: scale(1.2); }
}

.hint-text {
  background: linear-gradient(90deg, #ffd76b, #fff8dc, #ffd76b);
  background-size: 200% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: text-shimmer 4s linear infinite;
}

@keyframes text-shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

.qr-hint-sub {
  font-family: 'Courier New', 'Consolas', monospace;
  font-size: 0.78rem;
  color: rgba(232, 232, 240, 0.45);
  letter-spacing: 0.1em;
  margin: 0;
}

/* ═══════════════════════════════════════════════════════════════
   RESPONSIVE
   ═══════════════════════════════════════════════════════════════ */
@media (max-width: 900px) {
  .title-char { font-size: 2.6rem; }
  .title-bracket { font-size: 2.4rem; }
  .corner { width: 40px; height: 40px; }
}
</style>
