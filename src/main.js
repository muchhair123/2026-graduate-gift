import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { initCssBgAssets } from './config/assets.js'
import { version as APP_VERSION } from '../package.json'

import '@unocss/reset/tailwind.css'
import 'uno.css'
import './styles/main.css'

// vConsole 移动端调试工具：dev 默认开，生产默认关；URL ?debug=1 强开 / ?debug=0 强关。
// dynamic import 让 vconsole 拆成独立 chunk（281KB），不阻塞首屏。
{
  const urlFlag = new URLSearchParams(window.location.search).get('debug')
  const enabled = urlFlag === '1' ? true
                : urlFlag === '0' ? false
                : !import.meta.env.PROD

  if (enabled) {
    import('vconsole').then(({ default: VConsole }) => {
      window.__vconsole = new VConsole({
        theme: 'dark',
        defaultPlugins: ['system', 'network', 'element', 'storage'],
      })
      console.log('%c🐛 vConsole 已启用 — URL 加 ?debug=0 可临时关闭', 'color:#5cd1d6;font-weight:bold')
    }).catch((err) => {
      console.warn('vConsole 加载失败：', err)
    })
  }
}

initCssBgAssets()

const app = createApp(App)
const pinia = createPinia()
app.use(pinia)
app.mount('#app')

// Dev console debug shortcuts - enabled in BOTH dev and production builds
// (User explicitly requested this for `npm run preview` testing)
{
  const { useStoryState } = await import('./stores/storyState.js')
  const { useUserData } = await import('./stores/userData.js')
  const story = useStoryState()
  const userData = useUserData()

  const ensureGender = () => { story.genderChoice = story.genderChoice || userData.gender || 'female' }

  const findSceneStep = (predicate) => {
    for (let i = 0; i < story.scenes.length; i++) {
      const stepIdx = story.scenes[i].pages.findIndex(predicate)
      if (stepIdx >= 0) return { scene: i, step: stepIdx }
    }
    return null
  }

  const jumpToPredicate = (predicate, label) => {
    ensureGender()
    story.gamePhase = 'playing'
    story.hasInteracted = true
    const pos = findSceneStep(predicate)
    if (!pos) {
      console.warn(`✘ 未找到 ${label}`)
      return
    }
    story.sceneIndex = pos.scene
    story.stepIndex = pos.step
    story.pageReady = false
    story.setVideoProgress(0)
    const s = story.scenes[pos.scene]
    const p = s.pages[pos.step]
    console.log(
      `%c⏩ ${label}  scene=${pos.scene}/${story.totalScenes - 1} step=${pos.step}  bg=${s.background}  type=${p.type}`,
      'color:#f5d398;font-weight:bold'
    )
  }

  // ─── 视频快捷 ───
  window.go01 = () => jumpToPredicate(p => p.type === 'video' && /01-(本科|硕士|博士)/.test(p.src || ''), '01 学位视频')
  window.go02 = () => jumpToPredicate(p => p.type === 'video' && /02\.mp4/.test(p.src || ''), '02 选性别视频')
  window.go0304 = () => jumpToPredicate(p => p.type === 'video' && /03(?:\+|%2B)04-(男|女)/.test(p.src || ''), '03+04 合并剪辑（含一/二组密码 + 数据卡）')
  window.go0506 = () => jumpToPredicate(p => p.type === 'video' && /05(?:\+|%2B)06-(男|女)/.test(p.src || ''), '05+06 合并剪辑（含三组密码 + 数据卡）')
  window.go07 = () => jumpToPredicate(p => p.type === 'video' && /07-(男|女)/.test(p.src || ''), '07 视频')

  // ─── 交互页快捷 ───
  window.goEmail = () => jumpToPredicate(p => p.background === 'email-error', '邮件解析失败页')
  window.goPassword = () => {
    jumpToPredicate(p => p.type === 'video' && /02\.mp4/.test(p.src || ''), '02 视频 · 7 位密码浮层 (13-17s)')
    setTimeout(() => {
      const v = document.querySelector('.video-full')
      if (v) v.currentTime = 13
    }, 800)
  }
  window.goAudio0405 = () => {
    console.warn('goAudio0405 已废弃 — 04-05 音频已合并进 03+04 剪辑视频。请用 goCard2nd()。')
  }

  // ─── 第一组密码（04 视频内浮层）─── 04 视频里有两段 windowOverlays，
  // 1-2s 显示 4 位数密码本身，2-4.5s 显示"在校总天数"解释。
  // 跳转后定位到目标时间点并暂停，方便细看；点击视频可继续播放。
  function seekAndPauseVideo(time, label) {
    setTimeout(() => {
      const v = document.querySelector('.video-full')
      if (!v) return
      const apply = () => {
        v.currentTime = time
        v.pause()
        console.log(`%c⏸  已定位到 ${label} (t=${time}s)，点击视频继续`, 'color:#f5d398')
      }
      if (v.readyState >= 2) apply()
      else v.addEventListener('canplay', apply, { once: true })
    }, 900)
  }
  window.goFirstPassword = () => {
    jumpToPredicate(p => p.type === 'video' && /03(?:\+|%2B)04-(男|女)/.test(p.src || ''), '03+04 视频 · 第一组密码 4 位数浮层 (11-14s)')
    seekAndPauseVideo(11.5, '第一组密码 4 位数')
  }
  window.goFirstPasswordExplain = () => {
    jumpToPredicate(p => p.type === 'video' && /03(?:\+|%2B)04-(男|女)/.test(p.src || ''), '03+04 视频 · 在校总天数解释浮层 (14-18s)')
    seekAndPauseVideo(12.5, '在校总天数解释')
  }
  window.goSecondPassword = () => {
    jumpToPredicate(p => p.type === 'video' && /03(?:\+|%2B)04-(男|女)/.test(p.src || ''), '03+04 视频 · 第二组密码浮层 (36-40s)')
    seekAndPauseVideo(36.5, '第二组密码')
  }
  window.goCard2nd = () => {
    jumpToPredicate(p => p.type === 'video' && /03(?:\+|%2B)04-(男|女)/.test(p.src || ''), '03+04 视频 · 末帧第二组数据卡')
    setTimeout(() => {
      const v = document.querySelector('.video-full')
      if (!v) return
      const apply = () => {
        try { v.currentTime = Math.max(0, (v.duration || 50) - 0.5) } catch (_) {}
      }
      if (v.readyState >= 2) apply()
      else v.addEventListener('canplay', apply, { once: true })
    }, 900)
  }
  window.goThirdPassword = () => {
    jumpToPredicate(p => p.type === 'video' && /05(?:\+|%2B)06-(男|女)/.test(p.src || ''), '05+06 视频 · 第三组密码浮层 (20-24s)')
    seekAndPauseVideo(20.5, '第三组密码')
  }
  window.goCard3rd = () => {
    jumpToPredicate(p => p.type === 'video' && /05(?:\+|%2B)06-(男|女)/.test(p.src || ''), '05+06 视频 · 末帧第三组数据卡')
    setTimeout(() => {
      const v = document.querySelector('.video-full')
      if (!v) return
      const apply = () => {
        try { v.currentTime = Math.max(0, (v.duration || 40) - 0.5) } catch (_) {}
      }
      if (v.readyState >= 2) apply()
      else v.addEventListener('canplay', apply, { once: true })
    }, 900)
  }

  window.goOpen = () => jumpToPredicate(p => p.type === 'narrative' && p.background === 'shot07-08', 'OPEN 按钮页')

  // ─── 字幕暂停定位 ───
  // 跳到字幕所在场景，并通过 window.__subtitleFreeze 把字幕"钉死"在
  // 指定那一句上（SubtitleOverlay 内部 250ms 轮询读取该全局变量并覆盖
  // 自己的计时器输出）。同时静音并暂停所有 audio 元素，避免声音继续推进。
  // unfreezeSubtitle() 取消钉死，字幕恢复正常播放。
  function freezeSubtitle(text, lion) {
    window.__subtitleFreeze = { text, lion: !!lion }
    setTimeout(() => {
      document.querySelectorAll('audio').forEach(a => { try { a.pause() } catch (_) {} })
    }, 1100)
    console.log(`%c💬 字幕已钉死："${text}"${lion ? ' (小花狮框)' : ''} — unfreezeSubtitle() 解除`, 'color:#f5d398')
  }
  window.unfreezeSubtitle = () => {
    delete window.__subtitleFreeze
    console.log('%c💬 字幕已解除钉死', 'color:#f5d398')
  }
  window.goSub_huh = () => {
    jumpToPredicate(p => p.type === 'audio-interlude' && p.background === 'shot04-05', '字幕：哎？这又是什么数字？')
    freezeSubtitle('哎？这又是什么数字？', false)
  }
  window.goSub_lion1 = () => {
    jumpToPredicate(p => p.type === 'audio-interlude' && p.background === 'shot04-05', '字幕：可能你自己都不知道哦')
    freezeSubtitle('可能你自己都不知道哦', true)
  }
  window.goSub_search = () => {
    jumpToPredicate(p => p.type === 'match-scenario' && p.mode !== 'digit-hit', '字幕：多维检索校园数据……')
    freezeSubtitle('多维检索校园数据……', true)
  }
  window.goSub_match = () => {
    jumpToPredicate(p => p.type === 'match-scenario' && p.mode !== 'digit-hit', '字幕：匹配成功！')
    freezeSubtitle('匹配成功！', true)
  }
  window.goSub_last = () => {
    jumpToPredicate(p => p.type === 'audio-interlude' && p.background === 'shot05-06', '字幕：最后一组数字')
    freezeSubtitle('最后一组数字', true)
  }
  window.goSub_unlock = () => {
    jumpToPredicate(p => p.type === 'audio-interlude' && p.background === 'shot05-06', '字幕：启动深度解锁')
    freezeSubtitle('启动深度解锁', true)
  }
  window.goSub_lucky = () => {
    jumpToPredicate(p => p.type === 'match-scenario' && p.mode === 'digit-hit', '字幕：这是你的幸运数字呀')
    freezeSubtitle('这是你的幸运数字呀', true)
  }
  window.goSub_freq1 = () => {
    jumpToPredicate(p => p.type === 'match-scenario' && p.mode === 'digit-hit', '字幕：它在你的生活里')
    freezeSubtitle('它在你的生活里', true)
  }
  window.goSub_freq2 = () => {
    jumpToPredicate(p => p.type === 'match-scenario' && p.mode === 'digit-hit', '字幕：出现的频率最高')
    freezeSubtitle('出现的频率最高', true)
  }

  // ─── ending / 海报 / 致谢 ───
  window.goEnd = () => {
    jumpToPredicate(p => p.type === 'ending', 'ending 页')
    setTimeout(() => {
      const v = document.querySelector('.ending-video')
      if (v && v.duration) {
        try { v.currentTime = Math.max(0, v.duration - 0.5) } catch (_) {}
      }
    }, 800)
  }
  window.goPoster = () => {
    window.goEnd()
    setTimeout(() => document.querySelector('.ending-btn--gold')?.click(), 5000)
  }
  window.goCredits = () => {
    story.gamePhase = 'credits'
    story.pageReady = true
  }

  // ─── 状态查看 ───
  window.scenes = () => {
    story.scenes.forEach((s, i) => {
      const types = s.pages.map(p => p.type).join(', ')
      const mark = i === story.sceneIndex ? ' ◀ YOU ARE HERE' : ''
      console.log(
        `%c[${i}] bg=${s.background}  pages=${s.pages.length}  (${types})${mark}`,
        i === story.sceneIndex ? 'color:#f5d398;font-weight:bold' : 'color:#888'
      )
    })
  }
  window.passwords = () => {
    console.log(
      `%c完整密码 = ${userData.donationAmountRaw}\n` +
      `编号1 入学天数 = ${userData.enrollDays}\n` +
      `编号2 第二组密码 = ${userData.secondGroupDigits}\n` +
      `编号16 第三组密码 = ${userData.mostFrequentDigit}`,
      'color:#f5d398;font-size:13px'
    )
  }
  window.scenarios = () => {
    console.table(userData.scenarios.map(s => ({
      id: s.id, category: s.category, eligible: s.eligible, digits: s.digits,
    })))
  }
  window.story = story
  window.userData = userData

  console.log(
    `%c🎬 Dev 快捷键 (v${APP_VERSION} · 合并剪辑版)\n\n` +
    '  ── 视频 ──\n' +
    '  go01()        01 (本/硕/博 视频)\n' +
    '  go02()        02 (选性别视频)\n' +
    '  go0304()      03+04 合并剪辑（含一/二组密码 + 数据卡）\n' +
    '  go0506()      05+06 合并剪辑（含三组密码 + 数据卡）\n' +
    '  go07()        07 视频\n\n' +
    '  ── 交互页 ──\n' +
    '  goEmail()              邮件解析失败页\n' +
    '  goPassword()           02 视频内 7 位密码浮层（自动跳到 13s）\n' +
    '  goFirstPassword()      03+04 · 第一组 4 位数密码浮层（暂停在 11.5s）\n' +
    '  goFirstPasswordExplain() 03+04 · 在校总天数解释浮层（暂停在 12.5s）\n' +
    '  goSecondPassword()     03+04 · 第二组密码浮层（暂停在 36.5s）\n' +
    '  goCard2nd()            03+04 · 末帧第二组数据卡\n' +
    '  goThirdPassword()      05+06 · 第三组密码浮层（暂停在 20.5s）\n' +
    '  goCard3rd()            05+06 · 末帧第三组数据卡\n' +
    '  goOpen()               OPEN 按钮页\n' +
    '  goEnd()                ending（自动跳到 08 视频末尾）\n' +
    '  goPoster()             专属海报\n' +
    '  goCredits()            致谢页\n\n' +
    '  ── 状态 ──\n' +
    '  scenes()      场景列表\n' +
    '  passwords()   三组密码\n' +
    '  scenarios()   8 方案命中表\n' +
    '  story / userData  暴露 store',
    'color:#f5d398;font-size:12px'
  )
}
