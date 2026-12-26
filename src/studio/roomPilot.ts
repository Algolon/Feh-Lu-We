// VIS-02J: which rooms come from which file. Loaded on demand only (?rooms=later, or the switch in the review build); the
// ordinary game never fetches this module, the index or a room file.
import type { RoomInfo, RoomSource } from '../world/roomFiles';
import { roomsLater } from '../world/roomFiles';
import index from './rooms/index.json';

const files = import.meta.glob('./rooms/*.room', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
const lites = import.meta.glob('./rooms/*.lite', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
const probes = import.meta.glob('./rooms/*.png', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
/** What polish, brass and glaze reflect in the living room of this version. */
export const probeOf = (set: string) => { const f = probes[`./rooms/${set}.png`]; return f && new URL(f, import.meta.url).href; };
const { sets, rooms } = index as unknown as { sets: Record<string, Record<string, string>>; rooms: Record<string, RoomInfo> };
/** The rooms of a version of the house (review/bench.ts CONFIGS; B = the game as it is on this branch). */
export const roomsOf = (set: string): RoomSource[] => Object.values(sets[set] ?? {}).map((id) => ({ info: rooms[id], url: new URL(files[`./rooms/${id}.room`], import.meta.url).href, lite: lites[`./rooms/${id}.lite`] && new URL(lites[`./rooms/${id}.lite`], import.meta.url).href }));
export const later = (set = 'B') => roomsLater(roomsOf(set));
