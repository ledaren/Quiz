import type { HostView } from '@julquiz/shared';
import { suspectsText } from './rounds/Grinch';

/** Quizmasterns manus i pausen. note: bara för quizmastern; say: att läsa upp för rummet. */
export interface GrinchScript { note?: string; say: string }

/**
 * Vad quizmastern kan säga om Grinchen i pausen: före insläppet (quizmastern vet redan vem det blir),
 * efter första entrén (reglerna, med quizmasterns egen röst), och när Grinchen inte kommer.
 */
export function grinchScript(v: HostView): GrinchScript | undefined {
  if (!v.intermission) return undefined;
  const name = (id?: string) => v.teams.find(t => t.id === id)?.name ?? '?';
  const list = (ids: string[]) => suspectsText(ids.map(name));
  const n = v.grinchNext;
  if (n) {
    const who = name(n.teamId);
    if (v.grinchShows === 0) {
      return {
        note: `Grinchen blir ${who} (ligger sist). Släpp in den och var tyst medan lamporna slocknar på TV:n.`,
        say: 'Något har smugit omkring här i kväll… Har ni sett lamporna? Nu ska vi se vem det är.',
      };
    }
    if (n.hidden) {
      return {
        note: `Hemlig Grinch: ${who} – säg det inte! Bara laget själv vet.`,
        say: `Grinchen har bytt skepnad. Den gömmer sig bland ${list(n.hidden)} – och bara de själva vet vem. Håll koll på varandras miner…`,
      };
    }
    if (n.again) return { say: `${who} ligger fortfarande sist – Grinchen stannar kvar hos er!` };
    return { say: `Grinchen byter lag – nu är det ${who} som får stjäla!` };
  }
  const g = v.grinch;
  if (g?.teamId && g.shows === 1) {
    return {
      say: `${name(g.teamId)} ligger sist och är nu Grinchen! En gång före nästa paus får ni stjäla allt ett annat lag får på en låt. `
        + 'Ni väljer i mobilen, och ingen vet vem ni tar förrän facit. Ni andra: se upp! '
        + 'Men vinner Grinchen en låt helt själv växer hjärtat – då får de poängen en gång till, men slutar stjäla.',
    };
  }
  if (v.grinchAway === 'tied') return { say: 'Alla ligger lika – Grinchen sover den här pausen.' };
  if (v.grinchAway === 'final') return { say: 'Grinchen har gått hem. I finalen gäller bara kunskap!' };
  return undefined;
}

/**
 * Pausmanuset: en person håller ofta lagets mobil hela kvällen. Raden kommer när Grinchen inte väntar på sin
 * entré (där ska quizmastern vara tyst), och inte före finalen, där laget satsar tillsammans.
 */
export function phoneSwapSay(v: Pick<HostView, 'intermission' | 'grinchWaiting' | 'grinchAway'>): string | undefined {
  if (!v.intermission || v.grinchWaiting || v.grinchAway === 'final') return undefined;
  return 'Byt vem som håller i mobilen – nu får någon annan i laget trycka!';
}
