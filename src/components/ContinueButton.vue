<template>
  <transition name="continue-btn-fade">
    <button
      v-if="visible"
      class="continue-btn"
      @click.stop="$emit('click', $event)"
    >
      <span class="continue-btn-text">{{ label }}</span>
    </button>
  </transition>
</template>

<script setup>
defineProps({
  visible: { type: Boolean, default: false },
  label: { type: String, default: '点击继续 >' },
})
defineEmits(['click'])
</script>

<style scoped>
.continue-btn {
  position: absolute;
  right: 5%;
  bottom: 1.5%;
  z-index: 40;
  padding: 0.5rem 0.9rem;
  border: none;
  background: transparent;
  color: #ffe7a1;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: transform 0.15s ease, opacity 0.2s ease;
  animation: continue-btn-pulse 1.6s ease-in-out infinite;
}
.continue-btn:active {
  transform: scale(0.95);
  opacity: 0.7;
}

.continue-btn-text {
  font-family: var(--font-pixel);
  font-size: 0.95rem;
  font-weight: 700;
  letter-spacing: 0.18em;
  color: #ffe7a1;
  -webkit-text-stroke: 0.4px rgba(60, 25, 0, 0.7);
  text-shadow:
    0 0 4px rgba(58, 22, 5, 0.95),
    0 0 12px rgba(120, 40, 10, 0.7),
    0 0 22px rgba(255, 138, 58, 0.55),
    0 0 36px rgba(255, 90, 30, 0.35),
    0 2px 8px rgba(80, 30, 8, 0.75);
}

@keyframes continue-btn-pulse {
  0%, 100% { opacity: 0.85; }
  50% { opacity: 1; }
}

.continue-btn-fade-enter-active { transition: opacity 0.4s ease-out, transform 0.4s cubic-bezier(0.22, 1, 0.36, 1); }
.continue-btn-fade-leave-active { transition: opacity 0.2s ease-in; }
.continue-btn-fade-enter-from { opacity: 0; transform: translateY(8px); }
.continue-btn-fade-leave-to { opacity: 0; }
</style>
