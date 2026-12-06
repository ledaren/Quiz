import type { PublicView } from '@julquiz/shared';

const ANSWER_LATER = new Set(['year', 'nearYear', 'questions', 'lyrics', 'timeline']);

/** Vänteskärmen i mobilen: var i rundan man är och vad som händer snart. */
export function waitText(v: Pick<PublicView, 'phase' | 'roundType' | 'itemNo' | 'itemCount'>): { title: string; text: string } {
  const word = v.roundType === 'film' ? 'Bild' : v.roundType === 'clues' ? 'Rebus' : 'Låt';
  const title = `${word} ${v.itemNo} av ${v.itemCount}`;
  if (v.phase === 'answering') return { title, text: 'Väntar på de andra lagen.' };
  const text = v.roundType === 'clues' ? 'Titta på TV:n – gissa när ni vet.'
    : v.roundType === 'film' ? 'Titta på TV:n – snart får ni svara.'
    : ANSWER_LATER.has(v.roundType) ? 'Lyssna – snart får ni svara.'
    : 'Lyssna noga.';
  return { title, text };
}
