import { resolve } from 'path'
import { defineConfig } from 'vite'
import sass from 'sass'

export default defineConfig(({ command }) => ({
  root: 'src',
  publicDir: command === 'serve' ? '../public' : false,
  build: {
    outDir: '..',
    emptyOutDir: false,
    rollupOptions: {
      input: resolve(__dirname, 'src/index.html')
    }
  },
  server: {
    port: 5173,
    open: true
  }
}))
