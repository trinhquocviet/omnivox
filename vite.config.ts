import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import vike from 'vike/plugin';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'path';
import fs from 'fs';

// Load shared config
const configPath = resolve(__dirname, 'omnivox.config.json');
const omnivoxConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
const frontendPort = omnivoxConfig.ports?.frontend || 1420;
const backendPort = omnivoxConfig.ports?.backend || 4892;

export default defineConfig({
  define: {
    'import.meta.env.VITE_BACKEND_PORT': JSON.stringify(backendPort),
  },
  plugins: [
    react(),
    vike(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
      '@shared': resolve(__dirname, './shared'),
      '@pagesApp': resolve(__dirname, './src/pages/(app)'),
    },
  },
  clearScreen: false,
  server: {
    port: frontendPort,
    strictPort: true,
    watch: {
      ignored: ['**/src-tauri/**'],
    },
    hmr: {
      host: 'localhost',
      protocol: 'ws',
    },
  },
});
