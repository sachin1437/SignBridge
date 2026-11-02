import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const target = process.env.VITE_PROXY_TARGET || 'http://localhost:5000';

// In development the API, sockets and uploads are proxied so cookies stay same-origin.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target, changeOrigin: false },
      '/uploads': { target },
      '/socket.io': { target, ws: true },
    },
  },
  test: { environment: 'jsdom', globals: true, setupFiles: './src/test/setup.js' },
});
