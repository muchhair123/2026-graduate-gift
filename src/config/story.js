/* ============================================================
   剧本配置 v7.0 — 合并剪辑版（03+04 / 05+06 / 08-青春不散场）
   ============================================================ */

import { assetUrl } from './assets.js'

export function buildPages(userData) {
  const pages = []
  let pageId = 0
  const pid = () => `p${pageId++}`
  const v = (path) => assetUrl(path)

  function pushGenderVideo(maleSrc, femaleSrc, opts = {}) {
    pages.push({
      id: pid(), type: 'video', background: 'black',
      src: v(maleSrc), genderBranch: 'male', autoAdvance: true, ...opts,
    })
    pages.push({
      id: pid(), type: 'video', background: 'black',
      src: v(femaleSrc), genderBranch: 'female', autoAdvance: true, ...opts,
    })
  }

  /* ════════════════════════════════════════
     ACT 1 · 开场序列（v7.0 合并剪辑版）
     01 → 邮件 → 02(选性别) → 03+04(合并) → 05+06(合并) → 07 → ending(含 08 + 彩蛋)
  ════════════════════════════════════════ */

  const degreeVideoMap = {
    undergrad: '/video/01-本科.mp4',
    master: '/video/01-硕士.mp4',
    phd: '/video/01-博士.mp4',
  }
  const shot01Src = degreeVideoMap[userData.degreeLevel] || degreeVideoMap.undergrad

  pages.push({
    id: pid(),
    type: 'video',
    background: 'black',
    src: v(shot01Src),
    autoAdvance: true,
    weight: 17,
  })

  pages.push({
    id: pid(),
    type: 'narrative',
    background: 'email-error',
    popupStyle: 'none',
    weight: 5,
    lines: [
      { mode: 'email-error', errorText: '检测到特殊密码', password: '{{donationAmountRaw}}' },
    ],
  })

  pages.push({
    id: pid(),
    type: 'video',
    background: 'black',
    src: v('/video/02.mp4'),
    pauseAtEnd: 'gender-select',
    genderSelectTitle: '请选择你的身份',
    weight: 26,
    windowOverlay: {
      start: 13,
      end: 17,
      label: '密码',
      value: '{{donationAmountRaw}}',
    },
  })

  /* ── 03+04 合并剪辑 · 男/女 ──
     timeline:
       11–14s : 第一组密码（{{enrollDays}} 4位数）
       14–18s : 在校总天数解释（progress + 大数字 + 引语，pauseUntilTap @ 14.2s）
       36–40s : 第二组密码（{{secondGroupDigits}}）
       43–end : 视频自然停在最后一帧 →
                 endOverlays[0] 第二组 hero（密码来源单卡 + 点击继续）
                 endOverlays[1] 第二组 others（高光时刻列表 + 点击继续）
  ── */
  pushGenderVideo('/video/03+04-男.mp4', '/video/03+04-女.mp4', {
    pauseAtEnd: 'end-overlays',
    weight: 56,
    windowOverlays: [
      {
        start: 11, end: 14,
        lines: [
          { text: '第一组密码', style: 'title' },
          { text: '{{enrollDays}}', style: 'big' },
        ],
      },
      {
        start: 14, end: 18,
        pauseAt: 14.2,
        pauseUntilTap: true,
        lines: [
          { text: '在校总天数', style: 'title' },
          { text: '{{enrollDays}}天', style: 'big' },
          { style: 'progress' },
          { text: '入学日到今天', style: 'note' },
          { text: '你在校园里，已经这么多天了', style: 'quote' },
        ],
      },
      {
        start: 36, end: 40,
        lines: [
          { text: '第二组密码', style: 'title-up10' },
          { text: '{{secondGroupDigits}}', style: 'big-up10' },
        ],
      },
    ],
    endOverlays: [
      { kind: 'scenario-hero' },
      { kind: 'scenario-others' },
    ],
  })

  /* ── 05+06 合并剪辑 · 男/女 ──
     timeline:
       20–24s : 第三组密码（{{mostFrequentDigit}}）
       33–end : 第三组数据卡 浮层（digit-hit roll，浮在视频上）
                视频自然停在最后一帧 → endOverlays[0] 等用户点击继续
  ── */
  pushGenderVideo('/video/05+06-男.mp4', '/video/05+06-女.mp4', {
    pauseAtEnd: 'end-overlays',
    weight: 42,
    windowOverlays: [
      {
        start: 20, end: 24,
        lines: [
          { text: '第三组密码', style: 'title-up10' },
          { text: '{{mostFrequentDigit}}', style: 'big-up10' },
        ],
      },
      {
        start: 33, end: 9999, // 一直显示到视频末尾
        kind: 'digit-hit-inline',
      },
    ],
    endOverlays: [
      { kind: 'digit-hit-hold' }, // 在视频最后一帧上保持 digit-hit 列表 + 继续按钮
    ],
  })

  pushGenderVideo('/video/07-男.mp4', '/video/07-女.mp4', { weight: 21 })

  pages.push({
    id: pid(),
    type: 'narrative',
    background: 'shot07-08',
    popupStyle: 'none',
    waitForTap: false,
    weight: 4,
    lines: [
      { mode: 'open-button', label: 'OPEN' },
    ],
  })

  /* ── 全剧终 · ending（08 视频完整播放，结束后接食堂彩蛋） ── */
  pages.push({ id: pid(), type: 'ending', background: 'black', weight: 105 })

  return pages
}
