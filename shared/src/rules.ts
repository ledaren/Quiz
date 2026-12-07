import type { Round } from './types';
import { cluePointsAt } from './rounds';

const WAGER = 'Rätt: ni vinner insatsen · Fel: ni förlorar den';

/** Finalens uppgift, per grentyp. */
function finalTask(r: Round): string {
  switch (r.type) {
    case 'year': return r.settings.yearTolerance > 0 ? `Gissa året – inom ±${r.settings.yearTolerance} år räknas som rätt` : 'Gissa exakt rätt år';
    case 'questions': return 'Svara på frågorna – andelen rätt ger samma andel av insatsen';
    case 'lyrics': return 'Fortsätt texten';
    case 'timeline': return 'Placera låten rätt på er tidslinje';
    default: return '';
  }
}

/** Hur rundan ger poäng, med rundans egna siffror. Visas på TV:n och i mobilen när rundan presenteras. */
export function scoringText(r: Round): string {
  const s = r.settings;
  if (r.final) return [finalTask(r), WAGER].filter(Boolean).join(' · ');
  switch (r.type) {
    case 'year': return `Närmast: ${s.closestPoints} p · Exakt rätt: ${s.exactBonus} p extra`;
    case 'nearYear': return s.nearScale.map(x => (x.within === 0 ? `Exakt: ${x.points} p` : `±${x.within} år: ${x.points} p`)).join(' · ');
    case 'intro': return `Rätt svar: ${s.correctPoints} p · Fel svar: utelåsta resten av låten`;
    case 'questions': case 'lyrics': case 'film': {
      const pts = new Set(r.items.flatMap(i => (i.questions ?? []).map(q => q.points)));
      const each = r.type === 'questions' ? ' per fråga' : '';
      const right = pts.size === 1 ? `Rätt svar: ${[...pts][0]} p${each}` : 'Rätt svar: poängen står vid frågan';
      // Flervalet rättas själv och har ingen halv dom.
      return r.type === 'questions' ? `Välj rätt av fyra alternativ · ${right}` : `${right} · Halvrätt: halva poängen`;
    }
    case 'thread': {
      const steps = r.items.map((_, i) => `${i === 0 ? 'Rätt på låt 1' : `låt ${i + 1}`}: ${Math.max(s.maxPoints - i, 1)} p`);
      return [...steps, 'En gissning per låt'].join(' · ');
    }
    case 'timeline': return `Rätt placerad: ${s.cardPoints} p och kortet`;
    case 'journey': {
      const n = Math.max(...r.items.map(i => i.steps?.length ?? 0), 1);
      const steps = Array.from({ length: n }, (_, i) => `${i === 0 ? 'Ledtråd 1' : i + 1}: ${cluePointsAt(s.cluePoints, i)} p`);
      return [...steps, 'En gissning per resmål'].join(' · ');
    }
    default: return '';
  }
}
