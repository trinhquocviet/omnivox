import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  root: __dirname,
  server: {
    fs: {
      strict: true,
      allow: [__dirname],
    },
  },
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'tests/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      thresholds: {
        statements: 80,
        branches: 75,
        functions: 80,
        lines: 80,
      },
      exclude: [
        'node_modules/**',
        'tests/**',
        '**/*.d.ts',
        'src/pages/**',      // Page shells are thin wrappers
        'vitest.config.ts',
      ],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@pagesApp': path.resolve(__dirname, './src/pages/(app)'),
      '@tauri-apps/api/core': path.resolve(__dirname, './tests/__mocks__/tauri.ts'),
      '@tauri-apps/api/event': path.resolve(__dirname, './tests/__mocks__/tauri-event.ts'),
      '@tauri-apps/plugin-dialog': path.resolve(__dirname, './tests/__mocks__/tauri-dialog.ts'),
      '@tauri-apps/plugin-fs': path.resolve(__dirname, './tests/__mocks__/tauri-fs.ts'),
    },
  },
});
