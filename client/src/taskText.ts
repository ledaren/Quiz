import type { PublicView } from '@julquiz/shared';

type V = Pick<PublicView, 'roundType' | 'questions'> & Partial<Pick<PublicView, 'phase' | 'category'>>;

/** Uppgiften som TV:n visar stort medan låten spelas, så att alla vet vad de ska lyssna efter. */
export function taskText(v: V): string {
  switch (v.roundType) {
    case 'nearYear': return 'Vilket år kom den här inspelningen?';
    case 'intro': return 'Buzza och säg titeln!';
    case 'questions': return 'Lyssna och välj rätt alternativ';
    case 'lyrics': return 'Musiken stannar mitt i en rad';
    case 'timeline': return 'Var på tidslinjen hör låten hemma?';
    case 'film': return v.questions?.[0]?.text ?? 'Vilken film?';
    case 'journey': return 'Vart är vi på väg?';
    case 'snippet': return 'Vilken låt är det?';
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
