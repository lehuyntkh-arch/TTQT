import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  base: './',
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  build: {
    outDir: '../web',
    emptyOutDir: false,
    assetsDir: 'assets',
    target: 'es2022',
    sourcemap: false,
  },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://127.0.0.1:8080',
      '/sinh': 'http://127.0.0.1:8080',
      '/may.js': 'http://127.0.0.1:8080',
      '/tho.js': 'http://127.0.0.1:8080',
      '/bieu_tuong.svg': 'http://127.0.0.1:8080',
      '/ung_dung.webmanifest': 'http://127.0.0.1:8080',
    },
  },
});
