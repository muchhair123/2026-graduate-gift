import { defineConfig, presetUno, presetAttributify, presetIcons } from 'unocss'

export default defineConfig({
  presets: [
    presetUno(),
    presetAttributify(),
    presetIcons(),
  ],
  theme: {
    colors: {
      primary: '#4a90d9',
      danger: '#ff4757',
      dark: '#1a1a2e',
      pixel: '#00ff00',
    },
  },
  shortcuts: {
    'flex-center': 'flex items-center justify-center',
    'full-screen': 'w-full h-full min-h-screen',
    'pixel-text': 'font-mono text-pixel',
  },
})
