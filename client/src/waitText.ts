import type { PublicView } from '@julquiz/shared';
import { itemLabel } from './taskText';

const ANSWER_LATER = new Set(['nearYear', 'questions', 'lyrics', 'timeline', 'thread']);

/** Vänteskärmen i mobilen: var i rundan man är och vad som händer snart. */
export function waitText(v: Pick<PublicView, 'phase' | 'roundType' | 'itemNo' | 'itemCount'> & { answersOpened?: boolean }): { title: string; text: string } {
  // Svaren har stängts och quizmastern dömer: inget mer att göra i mobilen.
  const closed = v.phase === 'playing' && v.answersOpened && v.roundType !== 'questions';
  if (v.roundType === 'final') {
    return { title: 'Finalen', text: v.phase === 'revealed' ? 'Titta på TV:n – vi avslöjar lag för lag' : v.phase === 'answering' ? 'Väntar på de andra lagen.' : closed ? 'Svaren är inne – quizmastern rättar.' : 'Titta på TV:n – snart får ni svara.' };
  }
  const title = itemLabel(v);
  if (v.phase === 'answering') return { title, text: 'Väntar på de andra lagen.' };
  if (closed) return { title, text: 'Tiden är ute – quizmastern rättar. Titta på TV:n!' };
  const text = v.roundType === 'journey' ? 'Titta på TV:n – gissa när ni vet.'
    : v.roundType === 'lyrics' ? 'Ha mobilen redo! Svarsrutan öppnas här i samma stund som musiken tystnar.'
    : v.roundType === 'film' ? 'Titta på TV:n – snart får ni svara.'
    : ANSWER_LATER.has(v.roundType) ? 'Lyssna – snart får ni svara.'
    : 'Lyssna noga.';
  return { title, text };
}
