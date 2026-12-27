import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

// The web app and the API share the .env file at the repository root. Vite only passes on
// values that start with VITE_, so nothing else in there can end up in the browser.
const ENV_DIR = '../..';

/**
 * Only lets the built app run its own code and talk to its own address. Photos and map
 * images come from other places. The development server needs inline scripts.
 */
const CONTENT_POLICY = [
  "default-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https:",
  "font-src 'self' data:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const contentPolicy: Plugin = {
  name: 'content-policy',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: { 'http-equiv': 'Content-Security-Policy', content: CONTENT_POLICY },
      injectTo: 'head-prepend',
    },
  ],
};

export default defineConfig(({ mode }) => {
  const { PORT = '5000' } = loadEnv(mode, ENV_DIR, 'PORT');

  const server = {
    port: 5173,
    // Google only redirects to registered addresses, so fail instead of silently
    // moving to another port.
    strictPort: true,
    // The browser reaches the API through the web app's own address. This keeps the
    // session cookie first-party, the same way the hosted version works.
    proxy: { '/api': { target: `http://localhost:${PORT}`, ws: true } },
  };

  return {
    envDir: ENV_DIR,
    plugins: [react(), tailwindcss(), contentPolicy],
    server,
    preview: server,
    // The terms page links to this list of everything the web app includes.
    build: { license: { fileName: 'licenses.txt' } },
  };
});
