import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Three pages: the site, the partner page at /partner/ (/brands/ forwards to it), and the free tools at /tools/ (tools that run in the browser sit in public/tools/<name>/).
  build: { rollupOptions: { input: { index: 'index.html', tools: 'tools/index.html', partner: 'partner/index.html' } } },
})
