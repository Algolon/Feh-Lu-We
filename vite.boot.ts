// VIS-05G: writes review/boot.js into a page of the review builds, ahead of everything else.
import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';
export const boot = (): Plugin => ({ name: 'flw-boot', transformIndexHtml: { order: 'post', handler: (html, ctx) => (/studio\.html$/.test(ctx.path) ? html : html.replace(/(<meta name="viewport"[^>]*>)/, (m) => `${m}\n    <script>${readFileSync(new URL('./review/boot.js', import.meta.url), 'utf8').replace(/<\/script/g, '<\\/script')}</script>`)) } });
