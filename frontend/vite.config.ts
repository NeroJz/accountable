/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const apiTarget = process.env.ACCOUNTABLE_API ?? 'http://127.0.0.1:8000'

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  // The settings file sits in the repository root. Only these two settings reach the browser,
  // and a variable already in the environment beats the file.
  envDir: '..',
  envPrefix: ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY'],
  // The e2e and dev:test servers run beside a dev server, so each mode keeps its own cache.
  cacheDir: mode === 'development' ? 'node_modules/.vite' : `node_modules/.vite-${mode}`,
  server: {
    host: '127.0.0.1',
    port: Number(process.env.ACCOUNTABLE_WEB_PORT ?? 5173),
    strictPort: true,
    proxy: { '/api': apiTarget },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test-setup.ts',
    coverage: {
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/test-setup.ts', 'src/test-utils.tsx'],
      thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
    },
  },
}))
