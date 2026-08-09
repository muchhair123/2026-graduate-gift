import { rmSync } from 'fs'
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import UnoCSS from 'unocss/vite'
import { resolve } from 'path'

function removeDistVideoPlugin() {
  let root = process.cwd()
  let outDir = 'dist'

  return {
    name: 'remove-dist-video-when-using-oss',
    apply: 'build',
    configResolved(config) {
      root = config.root
      outDir = config.build.outDir
    },
    closeBundle() {
      rmSync(resolve(root, outDir, 'video'), { recursive: true, force: true })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const usesOssAssets = Boolean(env.VITE_ASSET_BASE)

  // base 路径优先级：
  //   1. 环境变量 VITE_BASE_PATH（打包到后端时使用，如 /resource/app/）
  //   2. dev 默认 / （本地 vite dev server）
  //   3. build 默认 /（适配静态部署）
  let basePath = env.VITE_BASE_PATH
  if (!basePath) {
    basePath = '/'
  }

  return {
    base: basePath,
    plugins: [
      vue(),
      UnoCSS(),
      usesOssAssets && removeDistVideoPlugin(),
    ],
    resolve: {
      alias: {
        '@': resolve(__dirname, 'src'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
    },
  }
})
