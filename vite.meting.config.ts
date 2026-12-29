// VIS-05G: the small phone measurement, apart from the test version and never part of the production build.
//   npx vite build -c vite.meting.config.ts               → dist-meting/          a folder (Claude artifact)
//   EEN=1 npx vite build -c vite.meting.config.ts         → dist-meting-los/      the same with every file inside the page; scripts/meting-los.mjs makes it one file
// Only the files that the two measured versions ask for are kept: NEEDED, checked by scripts/meting-check.mjs (a missing file fails the round).
import { defineConfig, type Plugin } from 'vite';
import { fileURLToPath } from 'node:url';
import base from './vite.config';
import { boot } from './vite.boot.ts';

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url)), one = !!process.env.EEN;
const NEEDED = /\/(manor[^/]*\.bin|forged\.bin|soft\.bin|curtain\.bin|achter-licht\.bin|(room|shared)\.pack|LGB[^/]*\.png|day-EP\.webp|fabric-256\.webp|fabric-rand-256\.webp|wood-low\.webp|heerd\.webp|prints\.webp|rug\.webp|hal-seizoenen\.webp|achterhal-berken\.webp|flw-d2-atlas\.webp|sky-c01-cloud-atlas\.png)$/;
const lean = (): Plugin => ({ name: 'flw-lean', generateBundle(_, b) { for (const [k, f] of Object.entries(b)) if (f.type === 'asset' && !/\.(css|html)$/.test(k) && !f.originalFileNames.some((n) => NEEDED.test(`/${n}`))) delete b[k]; } });
export default defineConfig({
  define: { ...base.define, 'import.meta.env.VITE_AS_DEPLOYED': '"1"' }, base: './', root: here('./review'), publicDir: false, plugins: [boot(), lean()],
  build: { target: 'es2020', assetsInlineLimit: one ? (p) => NEEDED.test(p) : 0, cssCodeSplit: false, modulePreload: false, rollupOptions: { input: here('./review/meting.html') }, chunkSizeWarningLimit: 20000, outDir: here(one ? './dist-meting-los' : './dist-meting'), emptyOutDir: true },
});
