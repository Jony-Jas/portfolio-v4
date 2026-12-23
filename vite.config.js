import { defineConfig } from 'vite';
import beach, { preloadFonts } from './scripts/beach-plugin.js';

export default defineConfig({
  base: './',
  plugins: [beach(), preloadFonts()],
  build: { target: 'es2022', assetsInlineLimit: 0 },
});
