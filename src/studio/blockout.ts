// VIS-02H: three ways to furnish the living room, in plain blocks at true size. Only to choose a layout from the player's eye;
// nothing here is finished furniture. The fixed things (photo on its table, floor lamp, bookcase, plant) stay where the game has them.
import type { Ctx } from '../world/arch';
import { artMats, softBox, projectUV } from '../world/artkit';
import { getKit, planMatrix } from '../world/kit';
import { GF, CEIL } from '../world/layout';

const CLOTH = '#7f8a72', CLOTH2 = '#a89373', WOOD = '#6b4a30', RUG = '#8d6a58';
export function blockout(id: string) {
  return (_w: unknown, _g: unknown, c: Ctx) => {
    const b = (mat: 'cloth' | 'wood' | 'paint', color: string, x: number, y: number, z: number, sx: number, sy: number, sz: number, yaw = 0, lx = 0, lz = 0) => { const g = projectUV(softBox(sx, sy, sz, Math.min(0.05, sx / 4, sy / 4, sz / 4), 2), 1); g.translate(lx, GF + y + sy / 2, lz);
      c.b.add(mat === 'cloth' ? artMats().upholstery : mat === 'wood' ? artMats().timber : getKit().M.paint, g, planMatrix(x, 0, z, yaw), color, c.chunk); g.dispose(); };
    const solid = (x: number, z: number, w: number, d: number, h: number) => c.col.addBoxC(x, z, w, d, GF, GF + h);
    const sofa = (x: number, z: number, yaw: number, w: number, d = 0.98, col = CLOTH) => { b('cloth', col, x, 0.1, z, w, 0.33, d, yaw); b('cloth', col, x, 0.3, z, w, 0.52, 0.24, yaw, 0, d / 2 - 0.12); for (const s of [-1, 1]) b('cloth', col, x, 0.2, z, 0.2, 0.42, d, yaw, s * (w / 2 - 0.1)); const q = Math.abs(Math.sin(yaw)) > 0.8; solid(x, z, q ? d : w, q ? w : d, 0.85); };
    const table = (x: number, z: number, w: number, d: number, h: number, yaw = 0) => { b('wood', WOOD, x, h - 0.05, z, w, 0.05, d, yaw); b('wood', WOOD, x, 0, z, w * 0.72, h - 0.05, d * 0.72, yaw); solid(x, z, w, d, h); };
    const chair = (x: number, z: number, yaw: number) => { b('wood', WOOD, x, 0, z, 0.46, 0.46, 0.46, yaw); b('wood', WOOD, x, 0.46, z, 0.44, 0.5, 0.05, yaw, 0, 0.2); solid(x, z, 0.46, 0.46, 0.9); };
    const rug = (x: number, z: number, w: number, d: number) => b('paint', RUG, x, 0.002, z, w, 0.014, d);
    // the ceiling. 1–3: main beams north-south, joists along the view from the hall; 4: turned a quarter, main beams either side of the hearth
    if (id === 'X4') { for (const z of [84.6, 88.8]) b('wood', WOOD, 78.66, CEIL - GF - 0.3, z, 12.45, 0.3, 0.28); for (let i = 0; i < 14; i++) b('wood', WOOD, 73.0 + i * 0.88, CEIL - GF - 0.13, 87.17, 0.12, 0.13, 13.45); }
    else { for (const x of [77.25, 80.75]) b('wood', WOOD, x, CEIL - GF - 0.32, 87.17, 0.3, 0.32, 13.45); for (let i = 0; i < 21; i++) b('wood', WOOD, 78.66, CEIL - GF - 0.12, 80.75 + i * 0.642, 12.45, 0.12, 0.1); }
    table(83.9, 92.4, 0.6, 0.6, 0.62); table(75.3, 93.65, 2.1, 0.46, 0.92); sofa(84.05, 91.2, -Math.PI / 2, 0.95, 0.9, CLOTH2);
    if (id === 'X1') { // round the fire: two sofas in an L, two armchairs on the open side
      rug(76.1, 86.35, 4.6, 4.4); sofa(75.75, 84.2, 0, 2.8); sofa(78.05, 86.2, -Math.PI / 2, 2.3); sofa(76.45, 88.0, Math.PI + 0.3, 0.95, 0.9, CLOTH2); sofa(77.85, 88.2, Math.PI + 0.75, 0.95, 0.9, CLOTH2); table(75.95, 86.3, 1.1, 1.1, 0.42); table(78.78, 86.2, 0.36, 1.9, 0.76);
      table(81.7, 83.1, 1.25, 1.25, 0.74, 0.3); for (let i = 0; i < 4; i++) { const a = 0.35 + i * Math.PI / 2; chair(81.7 + Math.sin(a) * 0.92, 83.1 + Math.cos(a) * 0.92, a + Math.PI); } sofa(79, 80.95, 0, 1.5, 0.6, CLOTH2);
    } else if (id === 'X2') { // two long sofas face each other across the hearth's axis, armchairs close the ring
      rug(77.2, 86.6, 4.8, 4.2); sofa(76.9, 84.75, 0, 2.8); sofa(78.0, 88.15, Math.PI, 2.4); sofa(79.9, 86.0, -Math.PI / 2 + 0.15, 0.95, 0.9, CLOTH2); sofa(74.9, 84.3, 0.5, 0.95, 0.9, CLOTH2); table(77.1, 86.5, 1.5, 0.75, 0.42);
      table(81.6, 82.4, 1.0, 1.0, 0.74); for (const [x, z, a] of [[80.75, 82.4, Math.PI / 2], [82.45, 82.4, -Math.PI / 2]] as const) chair(x, z, a);
    } else if (id === 'X4') { // both: the ring at the fire and the long table, so that every view from the hall meets people's places first
      rug(76.35, 86.3, 4.9, 4.5); sofa(76.0, 84.05, 0, 2.8); sofa(78.4, 86.1, -Math.PI / 2, 2.4); sofa(76.75, 88.0, Math.PI + 0.35, 0.95, 0.9, CLOTH2); sofa(74.35, 84.75, 0.95, 0.95, 0.9, CLOTH2); table(76.2, 86.3, 1.2, 1.0, 0.42); table(79.12, 86.1, 0.38, 1.9, 0.76);
      table(82.1, 84.0, 1.05, 2.7, 0.75); for (const z of [83.1, 84.0, 84.9]) { chair(82.9, z, -Math.PI / 2); chair(81.3, z, Math.PI / 2); } b('paint', '#3d5145', 82.1, 1.75, 84.0, 0.5, 0.28, 1.2); rug(82.7, 91.3, 3.4, 2.6);
    } else { // one long table is the heart, the fire gets four armchairs
      rug(75.9, 86.7, 3.4, 3.6); for (const [x, z, a] of [[75.6, 84.75, 0.25], [76.9, 85.2, -0.5], [77.3, 86.9, -Math.PI / 2], [76.6, 88.05, Math.PI + 0.4]] as const) sofa(x, z, a, 0.95, 0.9, CLOTH2); table(75.95, 86.4, 0.8, 0.8, 0.42);
      table(80.6, 83.5, 3.2, 1.1, 0.75); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) chair(79.4 + i * 0.8, 83.5 + s * 0.78, s > 0 ? Math.PI : 0);
    }
  };
}
