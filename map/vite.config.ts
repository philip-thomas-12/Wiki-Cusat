import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The frontend talks to both FastAPI services through the dev server so that
// browsers never need cross-origin calls during development.
export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    proxy: {
      '/api/chat': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/chat/, '/chat'),
      },
      // Signup goes straight to the chat API (/auth/signup), so strip /api only.
      '/api/auth': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
      '/api/forum': {
        target: 'http://127.0.0.1:8002',
        changeOrigin: true,
        ws: true,
        rewrite: (path) => path.replace(/^\/api\/forum/, ''),
      },
    },
  },
})
