<template>
  <teleport to="body">
    <transition name="subtitle-fade">
      <div v-if="visible && text" class="subtitle-bar" @click.stop="$emit('advance')">
        <div class="subtitle-content">
          <span v-if="speaker" class="subtitle-speaker">{{ speaker }}：</span>{{ text }}
        </div>
        <div class="subtitle-hint">
          <template v-if="hasMore">▶ 下一句</template>
          <template v-else>▶ 点击继续</template>
        </div>
      </div>
    </transition>
  </teleport>
</template>

<script setup>
defineProps({
  visible: { type: Boolean, default: false },
  speaker: { type: String, default: '' },
  text: { type: String, default: '' },
  hasMore: { type: Boolean, default: false },
})

defineEmits(['advance'])
</script>

<style>
.subtitle-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 900;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 1rem 1.2rem 2rem;
  background: linear-gradient(0deg, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.55) 75%, transparent 100%);
  cursor: pointer;
}

.subtitle-content {
  max-width: 400px;
  width: 100%;
  text-align: center;
  font-family: -apple-system, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
  font-size: 1.05rem;
  line-height: 1.85;
  color: rgba(255, 255, 255, 0.96);
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.9), 0 0 16px rgba(0, 0, 0, 0.5);
}

.subtitle-speaker {
  color: rgba(255, 210, 100, 0.95);
  font-weight: 600;
}

.subtitle-hint {
  margin-top: 0.5rem;
  font-family: 'Courier New', monospace;
  font-size: 0.7rem;
  color: rgba(255, 255, 255, 0.45);
  letter-spacing: 0.1em;
  animation: hint-pulse 1.5s ease-in-out infinite;
}

@keyframes hint-pulse {
  0%, 100% { opacity: 0.45; }
  50% { opacity: 0.8; }
}

.subtitle-fade-enter-active { transition: opacity 0.3s ease-out; }
.subtitle-fade-leave-active { transition: opacity 0.15s ease-in; }
.subtitle-fade-enter-from,
.subtitle-fade-leave-to { opacity: 0; }
</style>
