import { randomBytes } from 'node:crypto';

const MAX_WRONG = 10;
const WINDOW_MS = 10 * 60_000;

/**
 * Spärr mot att gissa quizmasterns PIN: efter tio olika fel PIN på tio minuter tar rummet inte emot fler försök.
 * Spärren gäller rummet och inte adressen, eftersom alla hemma delar på samma. Den som redan har loggat in får ett
 * kvitto (token) och går förbi spärren, så att ingen kan låsa ut quizmastern mitt i spelet.
 */
export class PinGuard {
  private wrong = new Map<string, Map<string, number>>();
  private known = new Map<string, Set<string>>();

  /** Kastar vid fel PIN eller spärr, annars returneras kvittot. */
  check(code: string, pin: unknown, token: unknown, isRight: (pin: string) => boolean, now = Date.now()): string {
    const p = String(pin ?? '').slice(0, 20);
    const trusted = typeof token === 'string' && !!this.known.get(code)?.has(token);
    const wrong = new Map([...(this.wrong.get(code) ?? [])].filter(([, at]) => now - at < WINDOW_MS));
    // Samma svar på rätt och fel PIN när rummet är spärrat, annars går det att gissa vidare.
    if (!trusted && wrong.size >= MAX_WRONG) throw new Error('För många fel PIN – vänta några minuter');
    if (!isRight(p)) {
      // Samma fel PIN igen (en mobil som återansluter) räknas bara en gång.
      if (!trusted && !wrong.has(p)) wrong.set(p, now);
      this.wrong.set(code, wrong);
      throw new Error('Fel PIN');
    }
    if (trusted) return token as string;
    const fresh = randomBytes(18).toString('base64url');
    const set = this.known.get(code) ?? new Set<string>();
    set.add(fresh);
    this.known.set(code, set);
    return fresh;
  }
}
