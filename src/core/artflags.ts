// Art-refresh comparison flags. DEV-03: the sample sets are the default look; the URL flags opt back into the DEV-02
// ("base") assets for comparison. Tone mapping stays ACES at exposure 1.15 unless ?tm=neutral.
//
//   ?review=living      art-review mode: isolated in-memory save, starts in the living room, comparison bar
//   ?review=boslust     the same for the BOSLUST exterior sample (starts at the fork signpost)
//   ?review=dev01       DEV-01 structural & systems slice (own persistent save namespace, see src/slice/)
//   &art=base|sample    which living-room asset set to build (living review defaults to "sample")
//   &ext=base|sample    which BOSLUST-approach asset set to build (boslust review defaults to "sample")
//   &light=base|sample  interior lighting treatment (review mode defaults to "sample")
//   &tm=aces|neutral    tone mapping (default "aces", exposure unchanged at 1.15)
//
// The flags are read once at startup and can be changed live from the review bar (the world is rebuilt
// for `art`; `light` and `tm` apply on the next frame). Tests can use them with ?autotest=1 as well.

export type ArtSet = 'base' | 'sample';
export type LightSet = 'base' | 'sample';
export type ToneSet = 'aces' | 'neutral';

const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const pick = <T extends string>(v: string | null, ok: readonly T[], d: T): T => (ok as readonly string[]).includes(v ?? '') ? (v as T) : d;

/** Art-review mode: isolated state (see state.ts `storage`), review bar, direct start in the room under review. */
export const REVIEW: 'living' | 'boslust' | 'dev01' | 'lighting' | null = pick(q.get('review'), ['living', 'boslust', 'dev01', 'lighting'] as const, '' as never) || null;
/** DEV-01 slice review build (?review=dev01): B01 v0.2, DS01, notebook v0.2. The normal game never sets it. */
export const SLICE = REVIEW === 'dev01';

/**
 * DEV-03 (art direction rollout): the approved samples are the production look, so every set defaults to "sample" in
 * the normal game, the reviews and the DEV-01 slice alike. `?art=base`, `?ext=base`, `?light=base` still build the
 * DEV-02 assets for a side-by-side comparison where both paths exist (living room, BOSLUST approach, lighting).
 */
export const ART: { set: ArtSet; ext: ArtSet; light: LightSet; tm: ToneSet } = {
  set: pick(q.get('art'), ['base', 'sample'] as const, 'sample'),
  ext: pick(q.get('ext'), ['base', 'sample'] as const, 'sample'),
  light: pick(q.get('light'), ['base', 'sample'] as const, 'sample'),
  tm: pick(q.get('tm'), ['aces', 'neutral'] as const, 'aces'),
};

/**
 * FLW-VISUAL-EVOLUTION-01 pilot (arrival → entrance → hall). `?ve=0` is the previous look; `?ve=field,relief` builds only
 * the listed parts, so each can be judged on its own. `?field=0` leaves only the baked light field out (used by its bake).
 *   field    baked light          relief   joints that catch light        sheen   polished floors
 *   joinery  hall panelling and mouldings, forecourt gravel
 * `?lean=0` keeps the first, dearer shaders (VIS-01B comparison); `?lean=pos,foyer,…` uses only those savings.
 * The review build (review/) flips these between world rebuilds.
 */
const veList = q.get('ve')?.split(',');
const part = (n: string) => !veList || veList.includes(n);
export const VE = {
  field: part('field') && q.get('field') !== '0',
  relief: part('relief'),
  sheen: part('sheen'),
  joinery: part('joinery'),
};
const leanList = q.get('lean')?.split(',');
const lean = (n: string) => !leanList || leanList.includes(n);
/** Shader savings, see lightField.ts and relief.ts. */
export const LEAN = { pos: lean('pos'), foyer: lean('foyer'), relief: lean('relief') };
