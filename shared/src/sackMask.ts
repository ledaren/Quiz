import { settleGrinch } from './grinch';
import { bank, sackChoosers, sackPending } from './rounds/sack';
import type { GameState } from './types';

/**
 * Spelet som det ser ut för TV:n och de andra lagen medan valet pågår: alla som kan välja står som "stannar"
 * (förvalet), så att ingen kan härma. `me` är laget som tittar och ser sitt eget val. När alla har valt visas allt.
 */
export function maskSack(s: GameState, me?: string): GameState {
  if (!sackPending(s).length) return s;
  const going = sackChoosers(s).filter(t => t !== me && s.sack![t].status === 'in');
  const m = structuredClone(s);
  for (const t of going) bank(m, t);
  if (m.effect?.kind === 'joker' && going.includes(m.effect.teamId)) delete m.effect;
  // Grinchens stöld och hjärta räknas på poängen som syns, annars avslöjar de valet.
  settleGrinch(m);
  // Ordningen i poänglistan skulle annars visa vem som ändrat sig.
  const awards = m.lastAwards;
  if (awards) m.lastAwards = Object.fromEntries(s.teams.filter(t => awards[t.id] !== undefined).map(t => [t.id, awards[t.id]]));
  return m;
}
