import type { Round } from './types';
import { cluePointsAt, sackValueAt } from './rounds';

const WAGER = 'Rätt: ni vinner insatsen · Fel: ni förlorar den';

/** Hur rundan ger poäng, med rundans egna siffror. Visas på TV:n och i mobilen när rundan presenteras. */
export function scoringText(r: Round): string {
  const s = r.settings;
  switch (r.type) {
    case 'nearYear': return [
      ...s.nearScale.map(x => (x.within === 0 ? `Exakt: ${x.points} p` : `Högst ${x.within} år fel: ${x.points} p`)),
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
      // Regeltexten säger redan att man väljer av fyra alternativ.
      return r.type === 'questions' ? `${right}${full}` : `${right} · Halvrätt: halva poängen`;
    }
    case 'thread': return `Rätt låt: ${s.correctPoints} p${s.threadPoints > 0 ? ` · Den röda tråden: +${s.threadPoints} p` : ''}`;
    case 'timeline': return `Rätt plats: ${s.cardPoints} p`;
    case 'journey': {
      const n = Math.max(...r.items.map(i => i.steps?.length ?? 0), 1);
      const steps = Array.from({ length: n }, (_, i) => `${i === 0 ? 'Ledtråd 1' : i + 1}: ${cluePointsAt(s.cluePoints, i)} p`);
      return [...steps, 'En gissning per resmål'].join(' · ');
    }
    case 'sack': {
      // Vad säcken blir, inte vad varje fråga lägger till: "1 → 3 → 6" läses snabbare än "1 + 2 + 3".
      return `Säcken växer: ${sackPots(r).join(' → ')} p · Fel svar tömmer den · Stanna när ni vill`;
    }
    case 'snippet': {
      const steps = s.snippetSteps.map((ms, i) => `${(ms / 1000).toLocaleString('sv-SE')} s: ${cluePointsAt(s.snippetPoints, i)} p`);
      return [...steps, 'En gissning per låt'].join(' · ');
    }
    case 'final': return `Satsa på kategorin innan frågan visas${s.wagerFloor > 0 ? ` · Har ni under ${s.wagerFloor} p får ni ändå satsa ${s.wagerFloor}` : ''} · ${WAGER}`;
    default: return '';
  }
}

/** Säckens storlek efter varje rätt svar i rad: 1, 3, 6, 10, 15 med standardstegen. */
export function sackPots(r: Round): number[] {
  let pot = 0;
  return r.items.map((_, i) => (pot += sackValueAt(r.settings.sackPoints, i)));
}

const WORDS = ['noll', 'en', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio'];
/** Små tal i ord ("fem ledtrådar"), större som siffror. */
const word = (n: number) => WORDS[n] ?? String(n);
/** "1, 3 och 6" */
const andList = (xs: (string | number)[]) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} och ${xs[xs.length - 1]}`;
const pts = (n: number) => `${n} poäng`;

/**
 * Quizmasterns "Säg:"-rad när rundan presenteras: reglerna med egen röst, cirka tio sekunder,
 * för den som inte läser TV:n. Siffrorna kommer från rundans inställningar.
 */
export function roundSay(r: Round): string {
  const s = r.settings;
  switch (r.type) {
    case 'nearYear': {
      const exact = s.nearScale.find(x => x.within === 0)?.points ?? s.nearScale[0]?.points ?? 0;
      return `Gissa året! Dra reglaget i mobilen till det år ni tror att låten spelades in. Pricka exakt så får ni ${pts(exact)}`
        + `${s.closestBonus > 0 ? ' – och laget som kommer närmast får en bonus' : ''}.`;
    }
    case 'intro': return 'Introtävling! Känner ni igen låten – tryck BUZZ och ropa titeln.'
      + `${s.artistBonus > 0 ? ` Artisten också ger ${s.artistBonus === 1 ? 'en extrapoäng' : `${s.artistBonus} extrapoäng`}.` : ''}`
      + ' Men buzzar ni fel får ni vänta ut låten.';
    case 'questions': {
      const full = s.fullHouseBonus > 0 && r.items.some(i => (i.questions?.length ?? 0) >= 2);
      return `Historien bakom låten! Ni får se vilken låt som spelas, och sedan kommer frågor om den i mobilen, en i taget. Välj ett av fyra svar.${full ? ' Alla rätt på en låt ger bonus.' : ''}`;
    }
    case 'lyrics': return 'Sjung med! Musiken tystnar mitt i en rad – skriv hur den fortsätter. Halvrätt ger halva poängen.';
    case 'thread': return `Röda tråden! Skriv vilken låt ni hör – ${pts(s.correctPoints)} för varje. Men låtarna har också något gemensamt. `
      + `Kommer ni på vad, skriv det i den röda rutan${s.threadPoints > 0 ? ` så får ni ${pts(s.threadPoints)} till` : ''}. Ni kan ändra er ända till slutet.`;
    case 'film': return 'Titta på TV:n – vilken film är bilden från? Skriv i mobilen, och viska, så att grannlaget inte hör!';
    case 'sack': return `Tomtesäcken! Säcken växer för varje rätt svar: ${andList(sackPots(r))} poäng. `
      + 'Efter varje fråga väljer ni: stanna och ta hem säcken – eller chansa vidare. Svarar ni fel spricker den.';
    case 'snippet': {
      const ms = s.snippetSteps[0] ?? 1000;
      const secs = ms === 1000 ? 'en sekund' : `${(ms / 1000).toLocaleString('sv-SE')} sekunder`;
      return `Ni hör ${secs} av en låt. Vet ni – skriv titeln direkt för ${pts(cluePointsAt(s.snippetPoints, 0))}. `
        + 'Annars väntar ni på längre klipp, men då blir det färre poäng. En gissning per låt!';
    }
    case 'timeline': return 'Tidslinjen! Alla lag delar en ljusslinga med årtal. För varje låt väljer ni luckan där den hör hemma – före, mellan eller efter lamporna. '
      + `Rätt plats ger ${pts(s.cardPoints)}. Sedan tänds låtens årtal på slingan.`;
    case 'journey': {
      const n = Math.max(...r.items.map(i => i.steps?.length ?? 0), 1);
      const ledtradar = n === 1 ? 'En ledtråd' : `${word(n)[0].toUpperCase()}${word(n).slice(1)} ledtrådar, svåraste först`;
      return `Vart är vi på väg? ${ledtradar}. Bromsa när ni tror att ni vet – direkt ger ${pts(cluePointsAt(s.cluePoints, 0))}`
        + `${n > 1 ? `, sista ledtråden bara ${pts(cluePointsAt(s.cluePoints, n - 1))}` : ''}. Bara en gissning!`;
    }
    case 'final': return 'Finalen! Ni ser bara kategorin. Satsa så mycket ni vågar av era poäng – rätt svar vinner insatsen, fel svar förlorar den.';
    default: return '';
  }
}
