import type { Question } from './types';

/** FNV-1a: en liten, stabil sträng-hash som frö till blandningen. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Mulberry32: deterministiska slumptal från ett frö. */
function random(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Flervalsfrågans fyra alternativ, i samma ordning för mobil, TV och quizmaster. */
export function choicesFor(itemId: string, q: Question): string[] {
  const out = [q.answer, ...(q.wrongs ?? [])];
  const rnd = random(hash(`${itemId}/${q.id}`));
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
