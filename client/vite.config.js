import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// npm run dev         – pages on http://localhost:5173 while you edit (the server runs on 4000)
// npm run build       – makes client/dist, which the server shows on http://localhost:4000
// npm run build:demo  – makes one HTML file that works without a server (for trying it on a phone)
export default defineConfig(({ mode }) => {
  const demo = mode === 'demo';
  const api = { target: 'http://localhost:4000', changeOrigin: false };
  return {
    plugins: [react()],
    define: { __DEMO__: JSON.stringify(demo) },
    resolve: { alias: { '@shared': path.resolve(import.meta.dirname, '../shared') } },
    server: { port: 5173, strictPort: true, fs: { allow: ['..'] }, proxy: { '/api': api, '/uploads': api } },
    base: demo ? './' : '/',
    build: demo
      ? { outDir: 'dist-demo', assetsInlineLimit: 100_000_000, cssCodeSplit: false, copyPublicDir: false, chunkSizeWarningLimit: 20_000, rolldownOptions: { output: { codeSplitting: false } } }
      : { outDir: 'dist', assetsInlineLimit: 0 },
  };
});
