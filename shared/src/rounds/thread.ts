import type { GameState } from '../types';
import { titleMatches } from '../titleMatch';
import { currentRound, GameError, hurryWhenEveryoneAnswered, requireOpenTexts, requirePhase, requireTeam, type RoundRules } from './common';
import { questionRules } from './questions';

/** Sista chansen att gissa tråden, efter sista låten. */
export const THREAD_MS = 30_000;
const MAX_LEN = 120;

/** Alla gissningar på tråden har en dom. */
export const threadJudged = (s: GameState) => Object.values(s.threadGuesses ?? {}).every(g => g.verdict);

function threadScore(s: GameState): Record<string, number> {
  const points = currentRound(s)?.settings.threadPoints ?? 0;
  return Object.fromEntries(Object.entries(s.threadGuesses ?? {}).filter(([, g]) => g.verdict === 'right').map(([t]) => [t, points]));
}

/** Delar ut bonusen, eller rättar den när en dom ändras efter facit. */
function award(s: GameState) {
  const before = s.threadAwards ?? {};
  const after = threadScore(s);
  for (const t of new Set([...Object.keys(before), ...Object.keys(after)])) requireTeam(s, t).score += (after[t] ?? 0) - (before[t] ?? 0);
  s.threadAwards = after;
}

/** Efter sista låtens facit: lagen får skriva eller ändra sin gissning en sista gång. */
export function startThreadStep(s: GameState, now: number | undefined) {
  s.threadStep = 'guess';
  s.phase = 'answering';
  s.answersClosesAt = now === undefined ? undefined : now + THREAD_MS;
}

/** Trådens facit. Bonusen ligger utanför låtarnas poäng: varken joker eller Grinch rör den. */
export function revealThread(s: GameState) {
  if (s.threadStep !== 'guess') throw new GameError('Tråden visas redan');
  if (!threadJudged(s)) throw new GameError('Döm alla gissningar först');
  s.threadStep = 'shown';
  s.phase = 'revealed';
  s.answersClosesAt = undefined;
  award(s);
}

/** Rundan är slut (eller börjar om): inget av tråden följer med vidare. */
export function endThread(s: GameState) {
  delete s.threadStep;
  delete s.threadGuesses;
  delete s.threadAwards;
}

/** Ångra: gissningarna är lagens egna och står kvar, men en ångrad dom följer inte med. */
export function keepThreadGuesses(to: GameState, from: GameState) {
  if (!from.threadGuesses) return;
  const old = to.threadGuesses ?? {};
  to.threadGuesses = Object.fromEntries(Object.entries(from.threadGuesses).map(([t, g]) => [t, structuredClone(old[t]?.text === g.text ? old[t] : g)]));
}

/** Röda tråden: titlarna skrivs och rättas som i filmrundan. Tråden får gissas när som helst under rundan. */
export const threadRules: RoundRules = {
  usesAnswerWindow: true,
  handle(s, a) {
    if (a.type === 'guessThread') {
      if (s.threadStep === 'guess') requireOpenTexts(s, a.now);
      else if (s.threadStep) throw new GameError('Tråden är redan avslöjad');
      else requirePhase(s, 'playing', 'answering', 'revealed');
      requireTeam(s, a.teamId);
      const round = currentRound(s)!;
      const text = String(a.text ?? '').trim().slice(0, MAX_LEN);
      const mine = s.threadGuesses?.[a.teamId]?.text ?? '';
      if (text !== mine) {
        const guesses = { ...(s.threadGuesses ?? {}) };
        // En tråd kan sägas på många sätt: bara träffar rättas av sig själva, resten dömer quizmastern.
        if (!text) delete guesses[a.teamId];
        else guesses[a.teamId] = { text, ...(titleMatches(text, round.thread ?? '', round.threadAccept) ? { verdict: 'right' as const, auto: true } : {}) };
        s.threadGuesses = guesses;
      }
      if (s.threadStep === 'guess') {
        const ready = new Set(s.ready ?? []);
        if (a.done) ready.add(a.teamId);
        else if (text !== mine) ready.delete(a.teamId);
        s.ready = [...ready];
        hurryWhenEveryoneAnswered(s, a.now, id => ready.has(id));
      }
      return true;
    }
    if (a.type === 'judgeThread') {
      if (!s.threadStep) throw new GameError('Tråden döms efter sista låten');
      const g = s.threadGuesses?.[a.teamId];
      if (!g) throw new GameError('Laget har inte gissat på tråden');
      s.threadGuesses = { ...s.threadGuesses, [a.teamId]: { text: g.text, verdict: a.correct ? 'right' : 'wrong' } };
      if (s.threadStep === 'shown') award(s);
      return true;
    }
    // Låtarna är avgjorda när tråden gissas.
    return !s.threadStep && questionRules.handle(s, a);
  },
  score: questionRules.score,
};
