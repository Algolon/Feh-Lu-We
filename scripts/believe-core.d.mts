export interface Thing { name: string; pos: Float32Array; hangs?: boolean; house?: boolean; thin?: boolean }
export interface Finding { kind: 'through' | 'floating' | 'tipping'; a: string; b?: string; mm: number; at: number[]; share?: number; allowed?: string }
export function believe(objects: Thing[], o?: { floor?: number; allow?: [RegExp, RegExp, number, string][]; depth?: number; walls?: [number, number, number, number] | null }): Finding[];
export function carried(x: number, z: number, P: number[][], m?: number): boolean;
export function toTriangle(p: number[], a: number[], b: number[], c: number[]): number;
