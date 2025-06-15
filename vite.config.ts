/// <reference types="vitest" />

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './tests/setupTests.ts',
    include: ['tests/**/*.test.{ts,tsx}'],
    css: false,
    passWithNoTests: true,
    coverage: {
      all: false,
      provider: 'v8',
      reporter: ['lcov', 'clover', 'html'],
      exclude: [
        'main.tsx',
        'App.tsx',
        'src/types/Client.ts',
        'src/components/ClientForm.tsx'
      ],
      thresholds: {
        statements: 90,
        branches: 90,
        functions: 90,
        lines: 90,
      },
    },
    silent: true,
  },
  resolve: {
    alias: {
      '@': './src'
    }
  }
})
