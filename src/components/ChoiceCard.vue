<template>
  <!-- ═══ Gender selection: frosted glass layout ═══ -->
  <div v-if="page.choiceType === 'gender'" class="gender-card">
    <div class="gender-title-area">
      <div class="gender-title-decorator"></div>
      <h2 class="gender-title">{{ page.question }}</h2>
      <div class="gender-title-decorator"></div>
    </div>

    <div class="gender-options">
      <button
        v-for="(opt, i) in page.options"
        :key="i"
        class="gender-btn"
        @click.stop="handleChoice(opt.next)"
      >
        <span class="gender-btn-label">{{ opt.text }}</span>
      </button>
    </div>
  </div>

  <!-- ═══ Receipt-style choice: warm gold buttons ═══ -->
  <div v-else-if="page.choiceStyle === 'receipt'" class="receipt-choice-card">
    <div class="receipt-choice-inner">
      <div class="receipt-choice-question">{{ page.question }}</div>
      <div class="receipt-choice-options">
        <button
          v-for="(opt, i) in page.options"
          :key="i"
          class="receipt-choice-btn"
          @click.stop="handleChoice(opt.next)"
        >
          <span class="receipt-choice-btn-text">{{ opt.text }}</span>
        </button>
      </div>
    </div>
  </div>

  <!-- ═══ Regular choice: original panel layout ═══ -->
  <div v-else class="choice-card">
    <div class="choice-inner">
      <div class="choice-icon">⚡</div>
      <div class="choice-question">{{ page.question }}</div>
      <div class="choice-options">
        <button
          v-for="(opt, i) in page.options"
          :key="i"
          class="choice-btn"
          @click.stop="handleChoice(opt.next)"
        >
          {{ opt.text }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useStoryState } from '../stores/storyState.js'

const props = defineProps({
  page: { type: Object, required: true },
  active: { type: Boolean, default: false },
})

const store = useStoryState()

function handleChoice(branchId) {
  if (props.page.choiceType === 'gender') {
    store.makeGenderChoice(branchId)
  } else {
    store.makeChoice(branchId)
  }
}
</script>

<style scoped>
/* ============================================================
   Gender Selection — frosted glass on background image
   ============================================================ */
.gender-card {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  position: relative;
  z-index: 2;
}

/* ── Title area: top 12-18% ── */
.gender-title-area {
  position: absolute;
  top: 12%;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  padding: 0 2rem;
}

.gender-title {
  font-family: -apple-system, 'PingFang SC', 'Hiragino Sans GB', sans-serif;
  font-size: 1.5rem;
  font-weight: 600;
  letter-spacing: 0.25em;
  color: rgba(255, 255, 255, 0.95);
  text-shadow:
    0 0 16px rgba(255, 215, 0, 0.35),
    0 2px 6px rgba(0, 0, 0, 0.6);
  white-space: nowrap;
  margin: 0;
}

.gender-title-decorator {
  width: 28px;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(255, 215, 0, 0.4), transparent);
  flex-shrink: 0;
}

/* ── Buttons area: vertical center ~52% ── */
.gender-options {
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

/* ── Stadium-oval frosted glass button ── */
.gender-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 160px;
  height: 52px;
  border-radius: 26px;
  cursor: pointer;

  /* Frosted glass base */
  background: rgba(255, 255, 255, 0.07);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border: 1.5px solid rgba(255, 255, 255, 0.18);

  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.1),
    0 4px 20px rgba(0, 0, 0, 0.35);

  transition: all 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94);
  position: relative;
  overflow: hidden;
}

/* Top edge highlight — adapted for stadium shape */
.gender-btn::before {
  content: '';
  position: absolute;
  top: 0;
  left: 15%;
  right: 15%;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.25), transparent);
  pointer-events: none;
}

/* Scanline texture — adapted for stadium shape */
.gender-btn::after {
  content: '';
  position: absolute;
  inset: 0;
  background: repeating-linear-gradient(
    0deg,
    transparent,
    transparent 2px,
    rgba(255, 255, 255, 0.015) 2px,
    rgba(255, 255, 255, 0.015) 4px
  );
  pointer-events: none;
  border-radius: 26px;
}

/* ── Per-button glow: Female (pink/magenta) ── */
.gender-btn:first-child {
  border-color: rgba(255, 100, 180, 0.35);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.1),
    0 0 12px rgba(255, 100, 180, 0.2),
    0 0 28px rgba(255, 100, 180, 0.08),
    0 4px 20px rgba(0, 0, 0, 0.35);
  animation: gender-glow-pink 2s ease-in-out infinite;
}

/* ── Per-button glow: Male (electric blue) ── */
.gender-btn:last-child {
  border-color: rgba(100, 180, 255, 0.35);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.1),
    0 0 12px rgba(100, 180, 255, 0.2),
    0 0 28px rgba(100, 180, 255, 0.08),
    0 4px 20px rgba(0, 0, 0, 0.35);
  animation: gender-glow-blue 2s ease-in-out infinite;
}

/* ── Pulsing glow keyframes ── */
@keyframes gender-glow-pink {
  0%, 100% {
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.1),
      0 0 10px rgba(255, 100, 180, 0.15),
      0 0 24px rgba(255, 100, 180, 0.06),
      0 4px 20px rgba(0, 0, 0, 0.35);
    border-color: rgba(255, 100, 180, 0.3);
  }
  50% {
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.12),
      0 0 18px rgba(255, 100, 180, 0.4),
      0 0 40px rgba(255, 100, 180, 0.15),
      0 4px 20px rgba(0, 0, 0, 0.35);
    border-color: rgba(255, 100, 180, 0.55);
  }
}

@keyframes gender-glow-blue {
  0%, 100% {
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.1),
      0 0 10px rgba(100, 180, 255, 0.15),
      0 0 24px rgba(100, 180, 255, 0.06),
      0 4px 20px rgba(0, 0, 0, 0.35);
    border-color: rgba(100, 180, 255, 0.3);
  }
  50% {
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.12),
      0 0 18px rgba(100, 180, 255, 0.4),
      0 0 40px rgba(100, 180, 255, 0.15),
      0 4px 20px rgba(0, 0, 0, 0.35);
    border-color: rgba(100, 180, 255, 0.55);
  }
}

.gender-btn-label {
  font-family: var(--font-pixel);
  font-size: 1.2rem;
  font-weight: 600;
  letter-spacing: 0.35em;
  color: rgba(255, 255, 255, 0.9);
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.5);
  position: relative;
  z-index: 1;
}

/* ── Per-button label tint ── */
.gender-btn:first-child .gender-btn-label {
  text-shadow:
    0 0 8px rgba(255, 100, 180, 0.2),
    0 1px 6px rgba(0, 0, 0, 0.5);
}
.gender-btn:last-child .gender-btn-label {
  text-shadow:
    0 0 8px rgba(100, 180, 255, 0.2),
    0 1px 6px rgba(0, 0, 0, 0.5);
}

/* ── Hover states ── */
.gender-btn:first-child:hover {
  background: rgba(255, 100, 180, 0.12);
  border-color: rgba(255, 100, 180, 0.6);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.15),
    0 0 24px rgba(255, 100, 180, 0.45),
    0 0 48px rgba(255, 100, 180, 0.18),
    0 4px 20px rgba(0, 0, 0, 0.35);
  transform: scale(1.06);
  animation: none;
}

.gender-btn:last-child:hover {
  background: rgba(100, 180, 255, 0.12);
  border-color: rgba(100, 180, 255, 0.6);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.15),
    0 0 24px rgba(100, 180, 255, 0.45),
    0 0 48px rgba(100, 180, 255, 0.18),
    0 4px 20px rgba(0, 0, 0, 0.35);
  transform: scale(1.06);
  animation: none;
}

.gender-btn:first-child:hover .gender-btn-label {
  color: #fff;
  text-shadow:
    0 0 14px rgba(255, 100, 180, 0.5),
    0 1px 6px rgba(0, 0, 0, 0.5);
}

.gender-btn:last-child:hover .gender-btn-label {
  color: #fff;
  text-shadow:
    0 0 14px rgba(100, 180, 255, 0.5),
    0 1px 6px rgba(0, 0, 0, 0.5);
}

/* ── Active / tap states ── */
.gender-btn:first-child:active {
  background: rgba(255, 100, 180, 0.2);
  border-color: rgba(255, 100, 180, 0.7);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.08),
    0 0 30px rgba(255, 100, 180, 0.55),
    0 0 60px rgba(255, 100, 180, 0.2),
    0 2px 12px rgba(0, 0, 0, 0.4);
  transform: scale(1.02);
  transition-duration: 0.1s;
  animation: none;
}

.gender-btn:last-child:active {
  background: rgba(100, 180, 255, 0.2);
  border-color: rgba(100, 180, 255, 0.7);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.08),
    0 0 30px rgba(100, 180, 255, 0.55),
    0 0 60px rgba(100, 180, 255, 0.2),
    0 2px 12px rgba(0, 0, 0, 0.4);
  transform: scale(1.02);
  transition-duration: 0.1s;
  animation: none;
}

.gender-btn:active .gender-btn-label {
  color: #fff;
}

/* ============================================================
   Regular Choice Card — original styles (untouched)
   ============================================================ */
.choice-card {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem 1.5rem;
  position: relative;
  z-index: 2;
}

/* Subtle film grain overlay */
.choice-card::before {
  content: '';
  position: absolute;
  inset: 0;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.03'/%3E%3C/svg%3E");
  pointer-events: none;
  z-index: 0;
  opacity: 0.5;
}

/* Moving red scanline — matches alert-panel aesthetic */
.choice-card::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, transparent, rgba(255, 60, 40, 0.6), transparent);
  opacity: 0.4;
  animation: choice-scanline 4s linear infinite;
  pointer-events: none;
  z-index: 3;
}
@keyframes choice-scanline {
  from { top: 0; }
  to { top: 100%; }
}

.choice-inner {
  width: 100%;
  max-width: 400px;
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  align-items: center;
  position: relative;
  padding: 1.5rem;
  background: rgba(12, 10, 18, 0.94);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
  border: 1px solid rgba(255, 60, 40, 0.3);
  border-radius: 4px;
}

/* Corner brackets on choice panel — gold #d4af37 preserved */
.choice-inner::before {
  content: '';
  position: absolute;
  top: -2px;
  left: -2px;
  width: 14px;
  height: 14px;
  border-top: 2px solid #d4af37;
  border-left: 2px solid #d4af37;
  pointer-events: none;
}
.choice-inner::after {
  content: '';
  position: absolute;
  bottom: -2px;
  right: -2px;
  width: 14px;
  height: 14px;
  border-bottom: 2px solid #d4af37;
  border-right: 2px solid #d4af37;
  pointer-events: none;
}

.choice-icon {
  font-size: 2.4rem;
  animation: float 2s ease-in-out infinite;
  width: 3.5rem;
  height: 3.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: rgba(255, 60, 40, 0.08);
  border: 1px solid rgba(255, 60, 40, 0.3);
  box-shadow: 0 0 12px rgba(255, 60, 40, 0.2);
}
@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-8px); }
}

.choice-question {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 0.95rem;
  color: var(--color-gold);
  letter-spacing: 0.06em;
  line-height: 1.6;
}

.choice-options {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.choice-btn {
  width: 100%;
  padding: 1rem 1.5rem;
  background: rgba(255, 60, 40, 0.06);
  border: 1px solid rgba(255, 60, 40, 0.3);
  border-radius: 2px;
  color: rgba(255, 255, 255, 0.85);
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 0.92rem;
  text-align: left;
  cursor: pointer;
  transition: all 0.25s ease;
}
.choice-btn::before {
  content: '▶ ';
  color: #ff4040;
  opacity: 0.7;
}
.choice-btn:hover,
.choice-btn:active {
  background: rgba(255, 60, 40, 0.15);
  border-color: #ff4040;
  box-shadow: 0 0 20px rgba(255, 60, 40, 0.25);
  transform: translateX(6px);
}

/* ============================================================
   Receipt-style Choice Card — warm gold on alumni-receipt bg
   ============================================================ */
.receipt-choice-card {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem 1.5rem;
  position: relative;
  z-index: 2;
}

.receipt-choice-inner {
  width: 100%;
  max-width: 340px;
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: 1.8rem;
  align-items: center;
  padding: 2rem 1.4rem;
  background: rgba(18, 10, 6, 0.42);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border: 1px solid rgba(255, 226, 159, 0.32);
  border-radius: 18px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3), 0 0 30px rgba(255, 208, 100, 0.08);
}

.receipt-choice-question {
  font-family: var(--font-body);
  font-size: 0.95rem;
  color: rgba(255, 245, 220, 0.9);
  letter-spacing: 0.06em;
  line-height: 1.6;
}

.receipt-choice-options {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.receipt-choice-btn {
  width: 100%;
  padding: 1rem 1.5rem;
  background: rgba(255, 230, 164, 0.12);
  border: 1.5px solid rgba(255, 226, 159, 0.45);
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.25s ease;
  -webkit-tap-highlight-color: transparent;
  position: relative;
  overflow: hidden;
}

.receipt-choice-btn::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 230, 164, 0.12), transparent);
  animation: receipt-btn-sweep 3.5s ease-in-out infinite;
}
@keyframes receipt-btn-sweep { 0%,65%{left:-100%} 100%{left:100%} }

.receipt-choice-btn-text {
  position: relative;
  z-index: 1;
  font-family: var(--font-body);
  font-size: 0.92rem;
  font-weight: 600;
  color: #ffe8b8;
  letter-spacing: 0.1em;
}

.receipt-choice-btn:hover,
.receipt-choice-btn:active {
  background: rgba(255, 230, 164, 0.22);
  border-color: rgba(255, 226, 159, 0.7);
  box-shadow: 0 0 20px rgba(255, 208, 100, 0.25);
  transform: scale(1.02);
}
</style>
