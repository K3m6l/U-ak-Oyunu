import { defineConfig } from 'vite';

// base: './' -> derlenen site GitHub Pages'te alt klasörde de çalışır
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 1200 },
});
