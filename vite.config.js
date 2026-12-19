import { defineConfig } from 'vite';
import { resolve } from 'path';
// Two pages: index.html walks past every home; play.html is the game test build (deed, land, farming, market, hut).
// base './' lets the built files run from any folder. es2022 for top-level await in play.js.
export default defineConfig({
  base: './',
  build: { target: 'es2022', rollupOptions: { input: { main: resolve(process.cwd(), 'index.html'), play: resolve(process.cwd(), 'play.html') } } },
});
