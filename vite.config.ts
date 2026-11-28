/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const COVERAGE_THRESHOLD_PERCENT = 90;

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'tests/**/*.test.{ts,tsx}'],
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/**/index.ts', 'src/app/main.tsx'],
      thresholds: {
        'src/domain/**': {
          statements: COVERAGE_THRESHOLD_PERCENT,
          branches: COVERAGE_THRESHOLD_PERCENT,
          functions: COVERAGE_THRESHOLD_PERCENT,
          lines: COVERAGE_THRESHOLD_PERCENT,
        },
        'src/features/import/**': {
          statements: COVERAGE_THRESHOLD_PERCENT,
          branches: COVERAGE_THRESHOLD_PERCENT,
          functions: COVERAGE_THRESHOLD_PERCENT,
          lines: COVERAGE_THRESHOLD_PERCENT,
        },
      },
    },
  },
});
