import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
  ],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5001',
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on('error', (err) => {
            if (['ECONNRESET', 'EPIPE', 'ECONNREFUSED'].includes(err.code)) return;
            console.warn('[Vite API Proxy]', err.message);
          });
        },
      },
      '/socket.io': {
        target: 'http://localhost:5001',
        ws: true,
        changeOrigin: true,
        rewriteWsOrigin: true,
        configure: (proxy) => {
          proxy.on('error', (err) => {
            // Silently swallow disconnect/abort socket errors during HMR/refresh
            if (['ECONNRESET', 'EPIPE', 'ECONNREFUSED'].includes(err.code)) return;
            console.warn('[Vite WS Proxy]', err.message);
          });
          proxy.on('proxyReqWs', (_proxyReq, _req, socket) => {
            socket.on('error', (err) => {
              if (['ECONNRESET', 'EPIPE', 'ECONNREFUSED'].includes(err.code)) return;
              console.warn('[Vite WS Socket]', err.message);
            });
          });
        },
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react-router-dom') || id.includes('react-dom') || id.includes('/react/') || id.endsWith('/react')) {
              return 'vendor-react';
            }
            if (id.includes('recharts') || id.includes('d3-') || id.includes('victory')) {
              return 'vendor-recharts';
            }
            if (id.includes('lucide-react')) {
              return 'vendor-icons';
            }
            if (id.includes('@tanstack/react-virtual')) {
              return 'vendor-virtual';
            }
            if (id.includes('socket.io-client') || id.includes('axios')) {
              return 'vendor-socket';
            }
            return 'vendor-common';
          }
        },
      },
    },
    chunkSizeWarningLimit: 600,
  },
})
