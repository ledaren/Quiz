/**
 * Rättar en gissad låttitel mot facit: skiftläge, accenter, skiljetecken, "the" i början,
 * parenteser ("(Remastered 2011)") och tillägg efter " - " spelar ingen roll, och små stavfel godtas.
 */

/** Gör en titel jämförbar: gemener, utan accenter, parenteser, versionstillägg och skiljetecken. */
export function normalizeTitle(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\s+[-–—]\s+.*$/, '') // "Last Christmas - Remastered" → "Last Christmas"
    .replace(/[([{][^)\]}]*[)\]}]/g, ' ')
    .replace(/&/g, ' and ')
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^the /, '');
}

/** Levenshtein-avstånd, avbrutet när det överstiger max. */
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, cur[j]);
    }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/** Hur många stavfel en titel av den här längden tål. */
const tolerance = (len: number) => (len <= 3 ? 0 : len <= 7 ? 1 : len <= 13 ? 2 : 3);

function matchesOne(guess: string, answer: string): boolean {
  if (!answer) return false;
  if (guess === answer || guess.replace(/ /g, '') === answer.replace(/ /g, '')) return true;
  if (distance(guess, answer, tolerance(answer.length)) <= tolerance(answer.length)) return true;
  // "Last Christmas med Wham" – hela titeln finns med som egna ord (bara för titlar som inte är för korta).
  return answer.length >= 6 && ` ${guess} `.includes(` ${answer} `);
}

/** Är gissningen rätt titel (eller ett av de godkända alternativen)? */
export function titleMatches(guess: string, title: string, accept: string[] = []): boolean {
  const g = normalizeTitle(guess);
  if (!g) return false;
  return [title, ...accept].some(a => matchesOne(g, normalizeTitle(a)));
}

/** Orden i en textrad: gemener, utan accenter och skiljetecken. */
function words(raw: string): string[] {
  return raw.toLowerCase().replace(/&/g, ' and ').normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ').split(' ').filter(Boolean);
}

/**
 * Fortsätt texten: förslag på dom för en skriven rad. Varje ord i facit som finns i svaret (små stavfel godtas)
 * räknas; extra ord i svaret drar ner. Nästan hela raden blir Rätt, minst ungefär halva blir Halv.
 */
export function lineVerdict(guess: string, answer: string): 'right' | 'half' | 'wrong' {
  const want = words(answer);
  const left = words(guess);
  if (!want.length || !left.length) return 'wrong';
  let hit = 0;
  for (const w of want) {
    const tol = w.length <= 3 ? 0 : w.length <= 7 ? 1 : 2;
    const i = left.findIndex(g => g === w || (tol > 0 && distance(g, w, tol) <= tol));
    if (i >= 0) { hit++; left.splice(i, 1); }
  }
  const share = hit / Math.max(want.length, hit + left.length);
  return share >= 0.75 ? 'right' : share >= 0.4 ? 'half' : 'wrong';
}
