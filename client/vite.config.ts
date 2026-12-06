import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dev: http://127.0.0.1:5173 (Spotify kräver 127.0.0.1, inte localhost). Socket.IO proxas till servern på 3000.
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    proxy: {
      '/socket.io': { target: 'http://127.0.0.1:3000', ws: true },
      '/api': { target: 'http://127.0.0.1:3000' },
      '/media': { target: 'http://127.0.0.1:3000' },
    },
  },
});
