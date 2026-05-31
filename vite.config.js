import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// In production (GitHub Pages project site) assets live under /x-clone/.
// In dev we serve from / so the local preview is simpler.
// If you rename the repo, update the build base to /<your-repo-name>/.
export default defineConfig(({ command }) => ({
  plugins: [react()],
  base: command === 'build' ? '/x-clone/' : '/',
}))
