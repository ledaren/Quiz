/** Ett ord som quizmastern ser i lagets svar: off = ordet finns inte i facit. */
export interface DiffWord { text: string; off: boolean }

const norm = (w: string) => w.toLocaleLowerCase('sv').replace(/[^\p{L}\p{N}]/gu, '');

/**
 * Fortsätt texten: lagets svar ord för ord, där ord som inte finns i facit markeras. Rättningsförslaget förlåter
 * småfel, så "grund" kan föreslås som rätt mot "rund" – markeringen visar quizmastern var skillnaden sitter.
 * Varje facitord räknas en gång, så ett upprepat ord markeras andra gången.
 */
export function diffWords(answer: string, guess: string): DiffWord[] {
  const left = new Map<string, number>();
  for (const w of answer.split(/\s+/).map(norm).filter(Boolean)) left.set(w, (left.get(w) ?? 0) + 1);
  return guess.split(/(\s+)/).filter(Boolean).map(text => {
    const n = norm(text);
    if (!n) return { text, off: false };
    const k = left.get(n) ?? 0;
    if (k > 0) { left.set(n, k - 1); return { text, off: false }; }
    return { text, off: true };
  });
}
