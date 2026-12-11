import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Stamps a per-build id into the copied sw.js so each deploy gets its own cache name (old ones are deleted on activate).
const stampServiceWorker = (): Plugin => {
  let outDir = ''
  return {
    name: 'stamp-sw',
    apply: 'build',
    configResolved: (c) => {
      outDir = resolve(c.root, c.build.outDir)
    },
    closeBundle: () => {
      const file = resolve(outDir, 'sw.js')
      writeFileSync(file, readFileSync(file, 'utf8').replaceAll('__BUILD_ID__', Date.now().toString(36)))
    },
  }
}

// Locally the built UI is served by Spring Boot from the same origin (no CORS).
// On Netlify, VITE_OUT_DIR=dist and VITE_API_BASE points at the Render API (see netlify.toml).
export default defineConfig({
  plugins: [react(), stampServiceWorker()],
  build: {
    outDir: process.env.VITE_OUT_DIR ?? '../src/main/resources/static',
    emptyOutDir: true,
  },
  server: {
    port: 5180,
    proxy: { '/api': 'http://127.0.0.1:8090' },
  },
})
