import type { ItemNet } from '@julquiz/shared';

const num = (n: number) => Math.abs(n).toLocaleString('sv-SE');
const signed = (n: number) => `${n < 0 ? '−' : '+'}${num(n)}`;

/** Rader till poängen vid facit: lagets egna poäng och Grinchens del, var för sig. */
function parts(n: ItemNet): string[] {
  return [
    n.own ? signed(n.own) : '',
    n.stolen ? `−${num(n.stolen)} 😈` : '',
    n.loot ? `+${num(n.loot)} 😈` : '',
    n.heart ? `+${num(n.heart)} 💚` : '',
  ].filter(Boolean);
}

/** Har Grinchen ändrat lagets poäng på låten? Då visar facit uträkningen, annars bara poängen. */
export const grinchTouched = (n: ItemNet) => !!(n.stolen || n.loot || n.heart);

/**
 * Lagets poäng på låten i en rad, netto: "+3" utan Grinchen, "+3 −3 😈 = 0" för ett bestulet lag,
 * "+3 +3 💚 = +6" när hjärtat växer. Tom när laget inte fick något alls.
 */
export function netLine(n: ItemNet): string {
  const p = parts(n);
  if (!grinchTouched(n)) return p[0] ?? '';
  // Bara Grinchens del (t.ex. en stöld utan egna poäng): "+3 😈" räcker.
  if (p.length === 1) return p[0];
  return `${p.join(' ')} = ${n.net ? signed(n.net) : '0'}`;
}
