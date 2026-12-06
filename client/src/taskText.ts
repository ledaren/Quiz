import type { PublicView } from '@julquiz/shared';

type V = Pick<PublicView, 'roundType' | 'questions'>;

/** Uppgiften som TV:n visar stort medan låten spelas, så att alla vet vad de ska lyssna efter. */
export function taskText(v: V): string {
  switch (v.roundType) {
    case 'year': case 'nearYear': return 'Vilket år kom låten?';
    case 'intro': return 'Buzza när ni känner igen låten!';
    case 'questions': return 'Lyssna och svara på frågorna';
    case 'lyrics': return 'Musiken stannar mitt i en rad';
    case 'thread': return 'Vad har låtarna gemensamt?';
    case 'timeline': return 'Var på tidslinjen hör låten hemma?';
    case 'film': return v.questions?.[0]?.text ?? 'Vilken film?';
    case 'clues': return 'Vad är svaret?';
    default: return '';
  }
}

/** "Låt 2 av 5", "Bild 1 av 3" eller "Rebus 1 av 2". */
export function itemLabel(v: Pick<PublicView, 'roundType' | 'itemNo' | 'itemCount'>): string {
  const word = v.roundType === 'film' ? 'Bild' : v.roundType === 'clues' ? 'Rebus' : 'Låt';
  return `${word} ${v.itemNo} av ${v.itemCount}`;
}

/** Facit i årtalsrundorna: vad den gula etiketten vid ett vinnande lag säger. */
export function yearWinLabel(v: Pick<PublicView, 'final'>, guess: number, year: number): string {
  if (v.final) return 'Rätt!';
  return guess === year ? 'Exakt!' : 'Närmast!';
}
