<template>
  <div class="credits-card" :style="creditsBgStyle" @click.stop>
    <img :src="assetUrl('/images/ECNU_logo.webp')" class="ecnu-logo" alt="ECNU" loading="lazy" decoding="async" />

    <div class="credits-content">
      <div class="credits-header">
        <div class="credits-title">
          <span class="credits-title-line credits-title-line--hero">出品</span>
          <span class="credits-title-line">2026届毕业数智漫剧研发小组</span>
        </div>
      </div>

      <div class="credits-divider" />

      <div class="credits-section">
        <div class="credits-section-title">致谢学生</div>
        <div class="credits-members">
          <div v-for="(member, j) in members" :key="j" class="credits-member">
            <span class="member-name">
              {{ member.name }}<span v-if="member.note" class="member-note">（{{ member.note }}）</span>
            </span>
            <span class="member-role">{{ member.role }}</span>
          </div>
        </div>
      </div>

      <div class="credits-divider" />

      <div class="credits-footer">
        <div class="credits-footer-line credits-footer-line--dim">© 2026 ECNU · All Rights Reserved</div>
      </div>
    </div>

    <button class="credits-back" @click.stop="goBack">
      返回
    </button>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useStoryState } from '../stores/storyState.js'
import { assetUrl } from '../config/assets.js'

const store = useStoryState()

const creditsBgStyle = computed(() => ({
  '--credits-bg': `url("${assetUrl('/images/bg-credits-finale.png')}")`,
}))

const members = [
  { name: '陈冰鑫', note: '技术开发', role: '数据科学与工程学院' },
  { name: '陈寒冰', role: '中国语言文学系' },
  { name: '曹颖', role: '中国语言文学系' },
  { name: '季钰', role: '中国语言文学系' },
]

function goBack() {
  store.goToEndingScene()
}
</script>

<style scoped>
.credits-card {
  width: 100%;
  height: 100%;
  position: relative;
  z-index: 2;
  background: var(--credits-bg);
  background-size: cover;
  background-position: center bottom;
  overflow: hidden;
  font-family: -apple-system, system-ui, sans-serif;
  display: flex;
  align-items: center;
  justify-content: center;
}

.credits-card::before {
  content: '';
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at 50% 16%, rgba(255, 214, 128, 0.2), transparent 30%),
    linear-gradient(90deg, rgba(0, 0, 0, 0.36), rgba(0, 0, 0, 0.02) 28%, rgba(0, 0, 0, 0.02) 72%, rgba(0, 0, 0, 0.36)),
    linear-gradient(180deg, rgba(7, 4, 6, 0.1), rgba(7, 4, 6, 0.34) 62%, rgba(5, 3, 4, 0.58));
  pointer-events: none;
  z-index: 0;
}

.credits-card::after {
  content: '';
  position: absolute;
  left: 12%;
  right: 12%;
  top: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(255, 224, 149, 0.72), transparent);
  z-index: 6;
}

.credits-content {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 380px;
  padding: 0 1.4rem;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.credits-header {
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 1.1rem;
  position: relative;
  padding: 1.45rem 1.2rem 1.25rem;
  width: 100%;
}

.credits-label {
  font-family: 'Courier New', Courier, monospace;
  font-size: 0.5rem;
  color: #ffe8a8;
  letter-spacing: 0.5em;
  text-transform: uppercase;
  font-weight: 600;
  text-shadow: 0 0 16px rgba(255, 210, 89, 0.58);
}

.credits-kicker {
  font-family: 'Courier New', Courier, monospace;
  font-size: 0.62rem;
  color: rgba(255, 232, 168, 0.78);
  letter-spacing: 0.55em;
  font-weight: 600;
  text-transform: uppercase;
  text-shadow: 0 0 14px rgba(255, 210, 89, 0.45);
  padding-left: 0.55em;
}

.credits-title {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.65rem;
  padding: 0 0.4rem;
  width: 100%;
}

.credits-title-line {
  font-family: -apple-system, 'PingFang SC', 'Hiragino Sans GB', system-ui, sans-serif;
  font-size: 1.55rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  color: #fff7df;
  text-shadow: 0 0 24px rgba(255, 219, 132, 0.55), 0 0 56px rgba(255, 178, 60, 0.28);
  line-height: 1.5;
  text-align: center;
  max-width: 18ch;
}

.credits-title-line--hero {
  font-size: 3.2rem;
  font-weight: 800;
  letter-spacing: 0.42em;
  text-indent: 0.42em;
  line-height: 1.1;
  text-shadow:
    0 0 28px rgba(255, 219, 132, 0.7),
    0 0 64px rgba(255, 178, 60, 0.4),
    0 4px 14px rgba(0, 0, 0, 0.5);
}

.credits-sub {
  font-family: -apple-system, system-ui, sans-serif;
  font-size: 0.66rem;
  color: rgba(255, 238, 200, 0.74);
  letter-spacing: 0.08em;
}

.credits-note {
  margin-top: 0.3rem;
  font-family: Georgia, 'Times New Roman', serif;
  font-style: italic;
  font-size: 0.76rem;
  color: rgba(255, 232, 177, 0.82);
  letter-spacing: 0.04em;
}

.credits-note--sign {
  margin-top: 0.5rem;
  font-style: normal;
  font-size: 0.68rem;
  color: rgba(255, 232, 177, 0.65);
}

.credits-divider {
  width: 68%;
  max-width: 320px;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(255, 226, 159, 0.72), transparent);
  margin: 0.9rem auto 1.25rem;
}

.credits-section {
  width: 100%;
  background: rgba(14, 8, 10, 0.38);
  border: 1px solid rgba(255, 226, 159, 0.2);
  border-radius: 20px;
  padding: 1.4rem 1.4rem 1.3rem;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.25), inset 0 1px 0 rgba(255, 240, 180, 0.08);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  text-align: center;
  position: relative;
}

.credits-section::before {
  content: '';
  position: absolute;
  top: -1px;
  left: 20%;
  right: 20%;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(255, 224, 149, 0.5), transparent);
}

.credits-section-title {
  font-family: var(--font-body);
  font-size: 1.1rem;
  font-weight: 700;
  color: #fff2c7;
  letter-spacing: 0.12em;
  margin-bottom: 1rem;
  text-align: center;
  text-shadow: 0 0 14px rgba(255, 210, 89, 0.3);
}

.credits-members {
  display: flex;
  flex-direction: column;
  gap: 0;
  align-items: center;
}

.credits-member {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.2rem;
  padding: 0.7rem 0;
  position: relative;
  width: 100%;
}

.credits-member:not(:last-child)::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 25%;
  right: 25%;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(255, 226, 159, 0.2), transparent);
}

.member-name {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1.05rem;
  font-weight: 400;
  color: #fff2c7;
  letter-spacing: 0.18em;
  text-shadow: 0 0 14px rgba(255, 219, 132, 0.2);
}

.member-note {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 0.78rem;
  font-weight: 400;
  color: #fff2c7;
  letter-spacing: 0.06em;
  margin-left: 0.18em;
  vertical-align: 0.08em;
  text-shadow: 0 0 14px rgba(255, 219, 132, 0.2);
}

.member-role {
  font-family: -apple-system, system-ui, sans-serif;
  font-size: 0.62rem;
  font-weight: 400;
  color: rgba(255, 232, 188, 0.52);
  letter-spacing: 0.06em;
}

.credits-footer {
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0;
  padding: 0 0.7rem;
}

.credits-footer::before {
  content: '';
  display: block;
  width: 50px;
  height: 1px;
  background: #ffe09a;
  margin-bottom: 0.5rem;
}

.credits-footer-line {
  font-family: Georgia, 'Times New Roman', serif;
  font-style: italic;
  font-size: 0.74rem;
  color: rgba(255, 236, 199, 0.82);
  letter-spacing: 0.04em;
  line-height: 1.8;
}

.credits-footer-line--dim {
  font-family: 'Courier New', Courier, monospace;
  font-style: normal;
  font-size: 0.5rem;
  color: rgba(255, 215, 122, 0.62);
  letter-spacing: 0.15em;
  text-transform: uppercase;
}

.credits-back {
  position: fixed;
  bottom: 2rem;
  left: 50%;
  transform: translateX(-50%);
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.32rem;
  width: calc(80% - 3.2rem);
  max-width: 272px;
  padding: 0.68rem 0;
  background: rgba(20, 10, 4, 0.42);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 0.8px solid rgba(255, 236, 179, 0.18);
  border-radius: 10px;
  color: rgba(255, 244, 219, 0.72);
  font-family: var(--font-body);
  font-size: 0.62rem;
  font-weight: 600;
  letter-spacing: 0.064em;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: opacity 0.25s ease, transform 0.2s ease;
}

.credits-back:hover {
  opacity: 0.7;
}

.credits-back:active {
  transform: translateX(-50%) scale(0.97);
  opacity: 0.7;
}
</style>
