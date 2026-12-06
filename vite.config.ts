import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/MDS-Motion-Agency/',
  plugins: [react()],
  server: {
    host: true,
    port: 4000,
    strictPort: true,
    allowedHosts: ['e2b.app', 'agent37.app', 'on.boat.dev', '.e2b.app', '.agent37.app', '.on.boat.dev'],
  },
  preview: {
    host: true,
    port: 4000,
    strictPort: true,
    allowedHosts: ['e2b.app', 'agent37.app', 'on.boat.dev', '.e2b.app', '.agent37.app', '.on.boat.dev'],
  },
});
