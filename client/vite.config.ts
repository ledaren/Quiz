import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dev: http://127.0.0.1:5173 (Spotify kräver 127.0.0.1, inte localhost). Socket.IO proxas till servern på 3000.
// CLIENT_PORT och PORT byter portar, så att flera utvecklingsservrar kan köra samtidigt.
const api = `http://127.0.0.1:${process.env.PORT ?? 3000}`;

export default defineConfig({
  // TV:n kan ha en flera år gammal webbläsare: bygg så att stilmallen behåller reserver för den.
  build: { cssTarget: 'chrome80' },
  plugins: [react()],
  server: {
    host: true,
    port: Number(process.env.CLIENT_PORT ?? 5173),
    strictPort: true,
    proxy: {
      '/socket.io': { target: api, ws: true },
      '/api': { target: api },
      '/media': { target: api },
    },
  },
});
