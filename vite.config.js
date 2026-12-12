import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' keeps every asset URL relative, so the build works from any sub-path
// (for example https://<user>.github.io/<repo>/). The build goes to docs/ for GitHub Pages.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { outDir: 'docs', emptyOutDir: true, chunkSizeWarningLimit: 1200 },
  server: { host: true, port: 5173 },
});
