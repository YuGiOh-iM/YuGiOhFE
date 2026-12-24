import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  build: {
    // 잘게 나뉜 글꼴을 CSS에 넣으면 쓰지 않는 글자까지 모두 받게 된다
    assetsInlineLimit: (file) => (/\.woff2?$/.test(file) ? false : undefined),
  },
})
