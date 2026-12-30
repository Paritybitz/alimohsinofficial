import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Three pages: the site, brand deals at /brands/, and the free tools at /tools/ (tools that run in the browser sit in public/tools/<name>/).
  build: { rollupOptions: { input: { index: 'index.html', tools: 'tools/index.html', brands: 'brands/index.html' } } },
})
