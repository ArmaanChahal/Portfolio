import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig(({ command, isPreview, mode }) => ({
  root: 'app',
  publicDir: '../public',
  base:
    (command === 'serve' && !isPreview) || mode === 'test'
      ? '/'
      : process.env.PUBLIC_BASE || '/Portfolio/',
  plugins: [react()],
  server: { fs: { allow: ['..'] } },
  build: { outDir: '../dist', emptyOutDir: true },
  test: { root: process.cwd(), include: ['tests/*.test.ts'] },
}))
