import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import path from 'node:path';
import { nitro } from 'nitro/vite'


export default defineConfig({
  plugins: [
    tanstackStart({
      spa: {
        enabled: false,
      },
    }),
    nitro(),
    react(),
  ],
  base: '/',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 3000,
  },
});
