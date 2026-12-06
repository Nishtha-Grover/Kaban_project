import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: '/',
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api':    { target: 'http://127.0.0.1:3000', changeOrigin: false },
      '/data':   { target: 'http://127.0.0.1:3000', changeOrigin: false },
      '/legacy': { target: 'http://127.0.0.1:3000', changeOrigin: false },
    },
  },
  build: { outDir: 'dist', sourcemap: false },
});
