import type { Action, GameState, Item, Phase, Round } from '../types';

export class GameError extends Error {}

export interface RoundRules {
  /** Typ-specifika actions. Muterar klonen och returnerar true om den hanterades. */
  handle(s: GameState, a: Action): boolean;
  /** Poäng vid reveal: teamId -> poäng. */
  score(s: GameState): Record<string, number>;
  /** Anropas när rundan startar. */
  onRoundStart?(s: GameState): void;
  /** Anropas när ett nytt lag går med under rundan. */
  onJoin?(s: GameState, teamId: string): void;
  /** Final: hur stor andel (0–1) av insatsen laget vinner på aktuell låt. */
  fraction?(s: GameState, teamId: string): number;
  /** Får quizmastern öppna för svar i den här typen? */
  usesAnswerWindow: boolean;
  /** Rundan räknar själv in jokern i score (Tomtesäcken: bara frågans värde dubblas, inte hela potten). */
  countsJoker?: boolean;
  /** Rundan är avgjord före sista frågan (Tomtesäcken: ingen har säcken kvar på spel). */
  roundOver?(s: GameState): boolean;
}

export const currentRound = (s: GameState): Round | undefined => s.quiz.rounds[s.roundIndex];
export const currentItem = (s: GameState): Item | undefined => currentRound(s)?.items[s.itemIndex];

export function requirePhase(s: GameState, ...phases: Phase[]) {
  if (!phases.includes(s.phase)) throw new GameError(`Går inte just nu (fas: ${s.phase})`);
}

export function requireTeam(s: GameState, teamId: string) {
  const t = s.teams.find(t => t.id === teamId);
  if (!t) throw new GameError('Okänt lag');
  return t;
}

/** Svarsfönstret måste vara öppet och deadline inte passerad. */
export function requireOpenAnswers(s: GameState, now: number) {
  requirePhase(s, 'answering');
  if (s.answersClosesAt !== undefined && now > s.answersClosesAt) throw new GameError('Tiden är ute');
}

/** Fritext: så länge efter stängningen tas det som redan stod i rutan emot. Mobilen skickar det när rutan försvinner. */
export const LATE_TEXT_MS = 1500;

/** Som requireOpenAnswers, men med LATE_TEXT_MS extra. Aldrig efter facit. */
export function requireOpenTexts(s: GameState, now: number) {
  if (s.phase === 'playing' && s.lateTextsUntil !== undefined && now <= s.lateTextsUntil) return;
  requirePhase(s, 'answering');
  if (s.answersClosesAt !== undefined && now > s.answersClosesAt + LATE_TEXT_MS) throw new GameError('Tiden är ute');
}

/** Kvar av svarstiden när alla lag har svarat: tid att ändra sig, men ingen väntan i onödan. */
export const HURRY_MS = 5000;

/**
 * När alla anslutna lag som får svara har svarat (enligt `has`) kortas svarstiden till HURRY_MS.
 * Flervalet stängs i stället direkt (svaren är låsta där).
 */
export function hurryWhenEveryoneAnswered(s: GameState, now: number, has: (teamId: string) => boolean) {
  if (s.phase !== 'answering' || s.answersClosesAt === undefined) return;
  const waiting = s.teams.filter(t => t.connected);
  if (!waiting.length || !waiting.every(t => has(t.id))) return;
  s.answersClosesAt = Math.min(s.answersClosesAt, now + HURRY_MS);
}

export function resetItemState(s: GameState) {
  s.answers = {};
  s.texts = {};
  delete s.ready;
  s.judgments = {};
  s.buzz = { lockedOut: [] };
  s.placements = {};
  s.lastAwards = undefined;
  s.answersClosesAt = undefined;
  s.answersOpened = undefined;
  delete s.lateTextsUntil;
  s.fifty = [];
  s.wagers = {};
  s.clueStep = 0;
  s.clueGuesses = {};
  s.questionNo = 0;
  s.questionShown = false;
  delete s.songIntroUntil;
  delete s.grinchResult;
}

/** Laget får tillbaka en joker på nästa låt som inte längre kan ge något. */
export function refundNextJoker(s: GameState, teamId: string) {
  if (!s.nextJokers?.includes(teamId)) return;
  s.nextJokers = s.nextJokers.filter(t => t !== teamId);
  const left = s.powerups[teamId];
  if (left) left.joker++;
}

/** Faktor för lagets poäng på aktuell låt: joker dubblar (aldrig i finalen). */
export const jokerFactor = (s: GameState, teamId: string) => (s.jokers.includes(teamId) && !currentRound(s)?.final ? 2 : 1);

export const noRules: RoundRules = { handle: () => false, score: () => ({}), usesAnswerWindow: true };
