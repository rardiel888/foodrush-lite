import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
export default defineConfig({
  plugins: [
    vue({
      template: { compilerOptions: { isCustomElement: (tag) => tag === 'search' } },
    }),
  ],
  build: { assetsInlineLimit: 0, sourcemap: false },
})
