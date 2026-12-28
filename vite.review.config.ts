// VIS-01B review build: the same game code with a measuring panel, as a stand-alone folder of relative files.
// It is never part of the production build (vite.config.ts) or of the Pages deployment.
//   npx vite build -c vite.review.config.ts   → dist-review/
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import base from './vite.config';
import { boot } from './vite.boot.ts';

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
export default defineConfig({
  define: { ...base.define, 'import.meta.env.VITE_AS_DEPLOYED': '"1"' }, base: './', root: here('./review'), publicDir: here('./public'), plugins: [boot()],
  build: { target: 'es2020', rollupOptions: { input: { index: here('./review/index.html'), studio: here('./review/studio.html') } }, chunkSizeWarningLimit: 3000, outDir: here('./dist-review'), emptyOutDir: true },
});
