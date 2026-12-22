import type { PublicView } from '@julquiz/shared';

type V = Pick<PublicView, 'roundType' | 'questions'> & Partial<Pick<PublicView, 'phase' | 'category'>>;

/** Uppgiften som TV:n visar stort medan låten spelas, så att alla vet vad de ska lyssna efter. */
export function taskText(v: V): string {
  switch (v.roundType) {
    case 'nearYear': return 'Vilket år kom den här inspelningen?';
    case 'intro': return 'Buzza och säg titeln!';
    case 'questions': return 'Historien bakom låten';
    case 'lyrics': return 'Musiken stannar mitt i en rad';
    case 'timeline': return 'Var hör låten hemma?';
    case 'film': return v.questions?.[0]?.text ?? 'Vilken film?';
    case 'journey': return 'Vart är vi på väg?';
    case 'snippet': case 'thread': return 'Vilken låt är det?';
    case 'sack': return v.questions?.[0]?.text ?? 'Tomtesäcken';
    case 'final': return v.phase === 'roundIntro' || !v.questions?.[0] ? `Kategori: ${v.category ?? ''}` : v.questions[0].text;
    default: return '';
  }
}

/** Vad ett objekt i rundan kallas: låt, bild eller resmål. */
export function itemWord(t: PublicView['roundType']): string {
  return t === 'film' ? 'Bild' : t === 'journey' ? 'Resmål' : t === 'sack' ? 'Fråga' : 'Låt';
}

/**
 * Poängen bredvid en fråga; tom i finalen, där insatsen avgör.
 * I Tomtesäcken ger frågan säckens värde för frågan, inte frågans egna poäng.
 */
export function pointsLabel(v: Pick<PublicView, 'roundType' | 'sackValue'>, points: number): string {
  if (v.roundType === 'final') return '';
  if (v.roundType === 'sack') return v.sackValue === undefined ? '' : `+${v.sackValue} p`;
  return `${points} p`;
}

/** "Låt 2 av 5", "Bild 1 av 3" eller "Resmål 1 av 2". */
export function itemLabel(v: Pick<PublicView, 'roundType' | 'itemNo' | 'itemCount'>): string {
  return `${itemWord(v.roundType)} ${v.itemNo} av ${v.itemCount}`;
}

/** Facit i årtalsrundorna: vad den gula etiketten vid ett vinnande lag säger. */
export function yearWinLabel(guess: number, year: number): string {
  return guess === year ? 'Exakt!' : 'Närmast!';
}

/**
 * Vad rundans enhet heter i bestämd form, för hjälpmedlens texter:
 * first – vad jokern i rundintrot gäller ("på första frågan"),
 * fifty – vad 50/50 gäller ("på den här bilden"),
 * steal – vad Grinchen stjäl på ("på den här resan").
 */
export function unitWord(t: PublicView['roundType'], use: 'first' | 'fifty' | 'steal'): string {
  if (t === 'film') return 'bilden';
  if (t === 'sack') return 'frågan';
  if (t === 'journey') return use === 'first' ? 'resmålet' : 'resan';
  if (t === 'questions' && use === 'fifty') return 'frågan';
  return 'låten';
}

/** Vad en joker vid facit gäller: "nästa låt", "nästa fråga", "nästa bild" eller "nästa resmål". */
export function nextUnit(t: PublicView['roundType']): string {
  return `nästa ${t === 'film' ? 'bild' : t === 'sack' ? 'fråga' : t === 'journey' ? 'resmål' : 'låt'}`;
}

/**
 * Jokerraden på TV:n i rundintrot. Första rundan förklarar att jokern är dyrbar; sedan är det en fråga,
 * inte en order ("använd den nu" fick lagen att bränna jokern i runda 1). I sista rundan där jokern går att ta
 * är det en påminnelse: holders är lagen som har den kvar.
 */
export function jokerHint(v: Pick<PublicView, 'roundType' | 'roundNo'> & { cardRoundsLeft?: number }, jokersEach: number, holders: string[] = []): string {
  if (v.roundNo === 1) {
    const times = jokersEach === 1 ? 'en gång per kväll' : `${jokersEach} gånger per kväll`;
    return `🃏 Jokern dubblar en enda låt – ${times}. Ta den i mobilen före låten ni tror på!`;
  }
  if (v.cardRoundsLeft === 1 && holders.length > 0) {
    return `🃏 Sista chansen för jokern! ${holders.length === 1 ? holders[0] : `${holders.length} lag`} har den kvar.`;
  }
  return `🃏 Vill ni köra jokern på första ${unitWord(v.roundType, 'first')}? Ta den i mobilen nu.`;
}

/** Resan på sista ledtråden: den som inte bromsar nu är ute när facit kommer. */
export function lastClueWarning(v: Pick<PublicView, 'roundType' | 'clueStep' | 'clueCount' | 'cluePointsNow'>): string {
  if (v.roundType !== 'journey' || (v.clueCount ?? 0) < 2 || (v.clueStep ?? 0) < (v.clueCount ?? 0) - 1) return '';
  return `Sista ledtråden – ${v.cluePointsNow ?? 0} p. Bromsa nu eller aldrig!`;
}
