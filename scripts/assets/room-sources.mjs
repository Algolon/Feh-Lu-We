// What the room files depend on: the generators of the estate and of the study rooms (not the loader itself).
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
const SKIP = new Set(['src/world/roomFiles.ts', 'src/world/firstDraws.ts', 'src/world/occlusion.ts', 'src/studio/roomPilot.ts', 'src/studio/roomBake.ts', 'src/world/mushroomGrove.ts']);
export function sourceHash() {
  const h = createHash('sha256'), root = new URL('../../', import.meta.url);
  for (const d of ['src/world/', 'src/studio/']) for (const f of readdirSync(new URL(d, root)).sort()) if (/\.(ts|bin|pack)$/.test(f) && !SKIP.has(d + f)) h.update(f).update(readFileSync(new URL(d + f, root)));
  return h.digest('hex').slice(0, 16);
}
