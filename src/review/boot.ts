// VIS-05G — the typed side of review/boot.js, which stands in the page itself.
export interface Boot {
  step(name: string, seconds?: number, part?: number): void; /** still getting somewhere within the same step */ beat(): void; done(): void; fail(e: unknown): void; guard<T>(work: Promise<T>): Promise<T>;
  report(): object; copy(o: object | string, b?: HTMLButtonElement): void; keep(where: string, o: object, b?: HTMLButtonElement | null, id?: string): Promise<boolean>;
  look(where: string, id: string): Promise<unknown>;
  thin(v: boolean): void; title(t: string): void; ready(): void; info(o: object): void;
  state: { files: Record<string, { keer: number; stand: string }>; errors: { waar: string; fout: string }[]; blocks: { s: number; bij: string }[]; state: string; lost?: boolean };
}
export const boot = (window as unknown as { __boot: Boot }).__boot;
