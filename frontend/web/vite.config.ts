import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The built app is served by the Test Studio server (backend/ui_studio/server.py) under /new/ while it is
// being built side by side with the old frontend/app.html, so every path in the build is relative ('./').
// `npm run dev` proxies the API, the live screen sockets and noVNC to a local Studio on 127.0.0.1:8778.
const STUDIO = process.env.STUDIO_URL || 'http://127.0.0.1:8778'   // STUDIO_URL: another local Studio (e.g. a second copy on 8779)
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { outDir: 'dist', emptyOutDir: true, sourcemap: false },
  server: {
    port: 5178,
    proxy: {
      '/api': { target: STUDIO, ws: true, changeOrigin: false },
      '/novnc': { target: STUDIO },
    },
  },
})
