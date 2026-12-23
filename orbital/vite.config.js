import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './', // the build can be dropped into any folder of a static host
  plugins: [react()],
  server: { port: 5620, strictPort: false },
  build: { chunkSizeWarningLimit: 1400 },
});
