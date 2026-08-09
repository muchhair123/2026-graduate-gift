<template>
  <Teleport to="body">
    <Transition name="privacy-fade">
      <div v-if="visible" class="privacy-modal-mask" @click.self="$emit('close')">
        <div class="privacy-modal">
          <header class="privacy-modal-header">
            <span class="privacy-modal-title">隐私政策</span>
            <button class="privacy-modal-close" @click="$emit('close')">&times;</button>
          </header>
          <div class="privacy-modal-body" v-html="htmlContent" />
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { computed } from 'vue'
import rawMd from '../assets/privacy.md?raw'

defineProps({ visible: Boolean })
defineEmits(['close'])

/** 极简 Markdown → HTML（仅覆盖本文档用到的语法） */
function mdToHtml(md) {
  const lines = md.split('\n')
  let html = ''
  let inList = false

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i]

    // headings
    if (line.startsWith('### ')) {
      if (inList) { html += '</ol>'; inList = false }
      html += `<h3>${inline(line.slice(4))}</h3>`
      continue
    }
    if (line.startsWith('## ')) {
      if (inList) { html += '</ol>'; inList = false }
      html += `<h2>${inline(line.slice(3))}</h2>`
      continue
    }
    if (line.startsWith('# ')) {
      if (inList) { html += '</ol>'; inList = false }
      html += `<h1>${inline(line.slice(2))}</h1>`
      continue
    }

    // ordered list
    const listMatch = line.match(/^(\d+)\.\s+(.*)/)
    if (listMatch) {
      if (!inList) { html += '<ol>'; inList = true }
      html += `<li>${inline(listMatch[2])}</li>`
      continue
    }

    // blank line → close list / paragraph break
    if (line.trim() === '') {
      if (inList) { html += '</ol>'; inList = false }
      continue
    }

    // paragraph
    if (inList) { html += '</ol>'; inList = false }
    html += `<p>${inline(line)}</p>`
  }
  if (inList) html += '</ol>'
  return html
}

/** 行内格式：**bold** */
function inline(text) {
  return text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
}

const htmlContent = computed(() => mdToHtml(rawMd))
</script>

<style scoped>
.privacy-modal-mask {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.75);
  backdrop-filter: blur(4px);
  padding: 24px 16px;
}

.privacy-modal {
  width: 100%;
  max-width: 560px;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
  border-radius: 12px;
  background: #1a1a2e;
  border: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.5);
  overflow: hidden;
}

.privacy-modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  flex-shrink: 0;
}

.privacy-modal-title {
  font-size: 16px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.9);
}

.privacy-modal-close {
  background: none;
  border: none;
  font-size: 24px;
  line-height: 1;
  color: rgba(255, 255, 255, 0.5);
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 6px;
  transition: all 0.2s;
}
.privacy-modal-close:active {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
}

.privacy-modal-body {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
  -webkit-overflow-scrolling: touch;
  color: rgba(255, 255, 255, 0.78);
  font-size: 13px;
  line-height: 1.8;
}

/* 内容排版 */
.privacy-modal-body :deep(h1) {
  font-size: 18px;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.95);
  margin: 0 0 8px;
  text-align: center;
}
.privacy-modal-body :deep(h2) {
  font-size: 15px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.88);
  margin: 16px 0 6px;
}
.privacy-modal-body :deep(h3) {
  font-size: 14px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.88);
  margin: 20px 0 8px;
}
.privacy-modal-body :deep(p) {
  margin: 8px 0;
}
.privacy-modal-body :deep(ol) {
  padding-left: 1.2em;
  margin: 8px 0;
}
.privacy-modal-body :deep(li) {
  margin: 4px 0;
}
.privacy-modal-body :deep(strong) {
  color: rgba(255, 255, 255, 0.95);
}

/* 过渡动画 */
.privacy-fade-enter-active,
.privacy-fade-leave-active {
  transition: opacity 0.25s ease;
}
.privacy-fade-enter-active .privacy-modal,
.privacy-fade-leave-active .privacy-modal {
  transition: transform 0.25s ease;
}
.privacy-fade-enter-from,
.privacy-fade-leave-to {
  opacity: 0;
}
.privacy-fade-enter-from .privacy-modal {
  transform: translateY(20px);
}
.privacy-fade-leave-to .privacy-modal {
  transform: translateY(20px);
}
</style>
