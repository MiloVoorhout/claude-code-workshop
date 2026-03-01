// vite.config.js — Vite dev server configuration for ORION.
// The proxy routes Anthropic API calls through the dev server to avoid CORS blocking.
// In production, you would need a server-side proxy or edge function.

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api/anthropic': {
        target: 'https://api.anthropic.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/anthropic/, ''),
      },
    },
  },
})
