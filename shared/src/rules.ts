import type { Round } from './types';
import { cluePointsAt, sackValueAt } from './rounds';

const WAGER = 'Rätt: ni vinner insatsen · Fel: ni förlorar den';

/** Hur rundan ger poäng, med rundans egna siffror. Visas på TV:n och i mobilen när rundan presenteras. */
export function scoringText(r: Round): string {
  const s = r.settings;
  switch (r.type) {
    case 'nearYear': return [
      ...s.nearScale.map(x => (x.within === 0 ? `Exakt: ${x.points} p` : `±${x.within} år: ${x.points} p`)),
      s.closestBonus > 0 ? `Närmast av alla: +${s.closestBonus} p` : '',
    ].filter(Boolean).join(' · ');
    case 'intro': return [
      `Rätt titel: ${s.correctPoints} p`,
      s.artistBonus > 0 ? `Artisten också: +${s.artistBonus} p` : '',
      `Fel buzz: ${s.wrongPenalty > 0 ? `−${s.wrongPenalty} p och ` : ''}utelåsta resten av låten`,
    ].filter(Boolean).join(' · ');
    case 'questions': case 'lyrics': case 'film': {
      const pts = new Set(r.items.flatMap(i => (i.questions ?? []).map(q => q.points)));
      const each = r.type === 'questions' ? ' per fråga' : '';
      const right = pts.size === 1 ? `Rätt svar: ${[...pts][0]} p${each}` : 'Rätt svar: poängen står vid frågan';
      // Flervalet rättas själv och har ingen halv dom.
      const full = r.type === 'questions' && s.fullHouseBonus > 0 && r.items.some(i => (i.questions?.length ?? 0) >= 2) ? ` · Alla rätt på en låt: +${s.fullHouseBonus} p` : '';
      if (r.type === 'film') return pts.size === 1 ? `Rätt film: ${[...pts][0]} p` : 'Rätt film: poängen står vid bilden';
      return r.type === 'questions' ? `Välj rätt av fyra alternativ · ${right}${full}` : `${right} · Halvrätt: halva poängen`;
    }
    case 'timeline': return `Rätt placerad: ${s.cardPoints} p och kortet`;
    case 'journey': {
      const n = Math.max(...r.items.map(i => i.steps?.length ?? 0), 1);
      const steps = Array.from({ length: n }, (_, i) => `${i === 0 ? 'Ledtråd 1' : i + 1}: ${cluePointsAt(s.cluePoints, i)} p`);
      return [...steps, 'En gissning per resmål'].join(' · ');
    }
    case 'sack': {
      const ladder = r.items.map((_, i) => sackValueAt(s.sackPoints, i));
      return `Varje rätt svar lägger ${ladder.join(' + ')} p i säcken · Fel svar tömmer den · Stanna när ni vill`;
    }
    case 'snippet': {
      const steps = s.snippetSteps.map((ms, i) => `${(ms / 1000).toLocaleString('sv-SE')} s: ${cluePointsAt(s.snippetPoints, i)} p`);
      return [...steps, 'En gissning per låt'].join(' · ');
    }
    case 'final': return `Satsa på kategorin innan frågan visas${s.wagerFloor > 0 ? ` · Har ni under ${s.wagerFloor} p får ni ändå satsa ${s.wagerFloor}` : ''} · ${WAGER}`;
    default: return '';
  }
}
