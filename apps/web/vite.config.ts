import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  // The API reads its port from the same .env file at the repository root.
  const { PORT = '5000' } = loadEnv(mode, '../..', 'PORT');

  const server = {
    port: 5173,
    // Google only redirects to registered addresses, so fail instead of silently
    // moving to another port.
    strictPort: true,
    // The browser reaches the API through the web app's own address. This keeps the
    // session cookie first-party, the same way the hosted version works.
    proxy: { '/api': `http://localhost:${PORT}` },
  };

  return {
    plugins: [react(), tailwindcss()],
    server,
    preview: server,
  };
});
