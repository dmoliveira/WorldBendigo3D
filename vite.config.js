import { defineConfig } from 'vite'
import { readFileSync, writeFileSync } from 'node:fs'
import pkg from './package.json' with { type: 'json' }

export default defineConfig({
  base: '/WorldBendigo3D/',
  plugins: [{
    name: 'stamp-reference-atlas',
    apply: 'build',
    closeBundle() {
      const path = 'dist/atlas/index.html'
      const html = readFileSync(path, 'utf8')
      writeFileSync(path, html.replace(/<footer>v[\d.]+/, `<footer>v${pkg.version}`))
    },
  }],
})
