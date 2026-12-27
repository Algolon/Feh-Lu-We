// VIS-05E: what stands and hangs in vestibule and hall. Every piece has a use here: boots off, coat up, keys down, light on.
import type { World, GameApi } from '../interactions/world';
import type { Ctx } from '../world/arch';
import { sconce } from './hall';

export function furnish(w: World, _g: GameApi, c: Ctx) {
  sconce(c, w, 85.08, 2.2, 83.2, Math.PI / 2, 2.5, 5); sconce(c, w, 94.92, 2.25, 88.2, -Math.PI / 2, 3, 6); sconce(c, w, 85.08, 2.2, 95.6, Math.PI / 2, 3, 6);
}
