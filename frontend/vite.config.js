import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  build: {assetsInlineLimit:100000},
  plugins: [tailwindcss()],
  preview: { host: '127.0.0.1', proxy: { '/api': process.env.RECONX_E2E==='1'?'http://127.0.0.1:18080':'http://127.0.0.1:8080' } },
  server: { host: '127.0.0.1', proxy: { '/api': 'http://127.0.0.1:8080' } }
})
