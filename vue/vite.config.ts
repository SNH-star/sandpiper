import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: [
      { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
      // vue-leaflet imports Leaflet's ES-module build while `import ... from 'leaflet'`
      // resolves to its CommonJS build, so both were bundled (about 43 kB gzipped each, and
      // two separate copies of Leaflet's classes). Pointing the bare name at the ES build
      // leaves one copy for both.
      { find: /^leaflet$/, replacement: 'leaflet/dist/leaflet-src.esm.js' }
    ]
  },
  optimizeDeps: {
    // maplibre-gl loads its own worker file (maplibre-gl-worker.mjs) from beside the package. The dev server's
    // dependency optimiser does not copy that file, so the map fails to start; serving the package as it is fixes it.
    exclude: ['maplibre-gl']
  },
  server: {
    // This checkout lives on a network-mounted home directory (HPC), where
    // the default fs.watch/inotify-based watcher frequently misses file
    // change events entirely -- edits land on disk but never trigger HMR,
    // so the dev server keeps serving whatever was loaded at last restart.
    // Polling stat()s each watched file on an interval instead, which is
    // reliable on network filesystems at the cost of slightly higher CPU.
    watch: {
      usePolling: true,
      interval: 300
    }
  }
})
