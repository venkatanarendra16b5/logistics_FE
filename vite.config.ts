/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [vue()],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: {
      port: 5173,
      // In development the console calls /api/v1 on its own origin; Vite forwards it to the backend.
      proxy: { '/api': { target: env.API_PROXY_TARGET ?? 'http://localhost:3000', changeOrigin: true } },
    },
    test: { environment: 'jsdom' },
  };
});
