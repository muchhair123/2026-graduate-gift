# 2026 数智毕业漫剧 — "数据侦探"互动故事

> 为华东师范大学 2026 届毕业生打造的个性化数字毕业礼物。每位毕业生通过一段"数据侦探"互动短剧，重新发现自己四年的大学旅程。

## 预览

移动端优先的全屏互动叙事体验：视频片段 → 对话卡片 → 个性化数据揭示 → 分支选择 → 专属海报生成。

## 技术栈

- **Vue 3.5** + **Vite 8** — 现代前端构建
- **Pinia 3** — 状态管理
- **UnoCSS** — 原子化 CSS
- **GSAP** — 高性能动画
- **html2canvas / html-to-image** — 海报截图生成
- **Swiper** — 滑动交互
- **QRCode** — 二维码动态生成

## 功能亮点

- **故事引擎**：纯函数 `buildPages(userData)` 驱动的卡片流，支持分支剧情
- **数据驱动叙事**：后端注入学生真实数据 → 前端实时插值渲染个性化文案
- **动态文案分档**：根据数据阈值自动匹配不同文案层级（如"图书馆达人" vs "校园探索者"）
- **多视频分支**：基于性别/学历自动选择对应视频片段
- **专属密码生成**：三组数字组合（在校天数 + 排名百分比 + 高频数字）
- **海报分享**：`html2canvas` 实时生成个人专属毕业海报
- **场景式背景系统**：CSS 类名与故事配置联动，背景切换即场景切换

## 架构设计

```
用户数据注入 (window.USER_DATA)
        ↓
   userData Store (Pinia)
        ↓
   buildPages(userData) → 页面卡片数组
        ↓
   storyState Store → 场景/步骤导航
        ↓
   App.vue → 渲染对应 Card 组件
```

### 页面卡片类型

| 类型 | 组件 | 用途 |
|------|------|------|
| `narrative` | NarrativeCard | 对话/终端打字机动画 |
| `data-card` | DataCard | 全屏大数字展示 |
| `data-list` | DataListCard | 多项数据列表 |
| `video` | VideoPage | 全屏视频 + 字幕覆盖 |
| `choice` | ChoiceCard | 剧情分支选择 |
| `celebration` | CelebrationCard | 粒子撒花庆祝 |
| `ending` | EndingCard | 结尾 + 海报生成 |

## 快速开始

```bash
# 安装依赖
npm install

# 启动开发服务器 (http://localhost:3000)
npm run dev

# 生产构建 → dist/
npm run build

# 预览构建产物
npm run preview
```

## 环境配置

复制 `.env.example` 并按需修改：

```bash
cp .env.example .env.production
```

| 变量 | 说明 | 默认 |
|------|------|------|
| `VITE_ASSET_BASE` | 静态资源 CDN 地址（留空则走本地 `public/`） | 空 |
| `VITE_BASE_PATH` | 部署子路径（如 `/app/`） | `/` |

## 数据注入

后端在返回 `index.html` 前替换 `window.USER_DATA` 对象：

```js
window.USER_DATA = {
  name: "张三",
  enrollDate: "2022-09-01",
  gender: "female",           // "male" | "female"
  degreeLevel: "undergrad",   // "undergrad" | "master" | "phd"
  libraryVisitDays: 144,
  bookBorrowCount: 51,
  // ... 完整字段见 index.html
}
```

前端自动计算的字段（无需后端注入）：
- `enrollDays` — 入学到毕业的天数
- `secondGroupDigits` — 第二组密码（排名百分比）
- `mostFrequentDigit` — 第三组密码（最高频数字）
- `donationAmount` — 完整密码拼接

## 目录结构

```
src/
├── config/
│   ├── story.js          # 剧本配置（页面卡片流）
│   ├── assets.js         # 资源路径处理 (CDN/本地切换)
│   ├── copywriting.js    # 动态文案映射
│   └── thresholds.js     # 数据分档阈值
├── stores/
│   ├── storyState.js     # 导航状态 (场景/步骤)
│   └── userData.js       # 用户数据 Store
├── components/           # 页面卡片组件
├── styles/
│   └── main.css          # 全局样式 + 背景系统
├── App.vue               # 根组件 (全屏卡片流)
└── main.js               # 入口
```

## 素材说明

视频、图片、音频等大型媒体文件未包含在仓库中（已 gitignore）。如需本地运行完整体验，请将素材放入：

```
public/
├── video/    # .mp4 视频片段
├── images/   # 背景图、UI 素材
└── audio/    # 语音片段
```

## License

MIT
