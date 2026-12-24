import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // The API only accepts requests from this origin, so fail instead of
    // silently moving to another port.
    strictPort: true,
  },
});
