import { defineConfig } from 'vite';
import { resolve } from 'path';
// Two pages: index.html walks past every home; play.html is the first-day test (deed, own plot, character, hut inside).
// base './' lets the built files run from any folder.
export default defineConfig({
  base: './',
  build: { rollupOptions: { input: { main: resolve(process.cwd(), 'index.html'), play: resolve(process.cwd(), 'play.html') } } },
});
