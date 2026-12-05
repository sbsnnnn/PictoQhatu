import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig, searchForWorkspaceRoot } from 'vite'

const backend = 'http://localhost:8000'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true, // accesible desde tablets en la red local
    fs: { allow: [searchForWorkspaceRoot(import.meta.dirname), fileURLToPath(new URL('../../datos', import.meta.url))] },
    proxy: {
      '/api': backend,
      '/pictos': backend,
      '/ws': { target: backend, ws: true },
    },
  },
})
