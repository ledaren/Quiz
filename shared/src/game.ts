import type { Action, GameState, Quiz } from './types';
import { validateQuiz } from './quiz';
import { currentItem, currentRound, GameError, requirePhase, requireTeam, resetItemState, RULES } from './rounds';

export { GameError, currentItem, MIN_YEAR, MAX_YEAR } from './rounds';
export const MAX_TEAMS = 5;

export function createGame(code: string, quiz: Quiz): GameState {
  return {
    code, quiz, teams: [], phase: 'lobby', roundIndex: 0, itemIndex: 0,
    answers: {}, texts: {}, judgments: {}, buzz: { lockedOut: [] }, threadGuesses: [], timelines: {}, placements: {},
  };
}

/** Fyller i fält som saknas i state sparat av en äldre version (t.ex. fas 1). */
export function normalizeState(old: GameState): GameState {
  const fresh = createGame(old.code, validateQuiz(old.quiz));
  return { ...fresh, ...old, quiz: fresh.quiz, buzz: old.buzz ?? fresh.buzz };
}

const rulesFor = (s: GameState) => RULES[currentRound(s)?.type ?? 'year'];

/** Nollställer rundans state och kör grentypens startlogik (t.ex. tidslinjens startkort). */
function beginRound(s: GameState) {
  s.phase = 'roundIntro';
  s.itemIndex = 0;
  s.timelines = {};
  s.threadGuesses = [];
  s.threadRevealed = undefined;
  resetItemState(s);
  rulesFor(s).onRoundStart?.(s);
}

/** Ren reducer: returnerar nytt state, kastar GameError vid otillåten action. */
export function applyAction(prev: GameState, a: Action): GameState {
  const s = structuredClone(prev);
  const rules = rulesFor(s);
  switch (a.type) {
    case 'join': {
      const existing = s.teams.find(t => t.id === a.teamId);
      if (existing) {
        Object.assign(existing, { name: a.name, color: a.color, connected: true });
      } else {
        if (s.teams.length >= MAX_TEAMS) throw new GameError(`Max ${MAX_TEAMS} lag`);
        s.teams.push({ id: a.teamId, name: a.name, color: a.color, score: 0, connected: true });
        if (s.phase !== 'lobby' && s.phase !== 'finished') rules.onJoin?.(s, a.teamId);
      }
      return s;
    }
    case 'setConnected':
      requireTeam(s, a.teamId).connected = a.connected;
      return s;
    case 'startRound':
      requirePhase(s, 'lobby', 'roundIntro');
      beginRound(s);
      return s;
    case 'play':
      requirePhase(s, 'roundIntro', 'playing', 'buzzed', 'answering', 'revealed');
      if (s.phase === 'roundIntro') s.phase = 'playing';
      return s;
    case 'openAnswers':
      requirePhase(s, 'playing');
      if (!rules.usesAnswerWindow) throw new GameError('Den här rundtypen har inget svarsfönster');
      s.phase = 'answering';
      s.answersClosesAt = a.now + currentRound(s)!.settings.answerSeconds * 1000;
      return s;
    case 'closeAnswers':
      requirePhase(s, 'answering');
      s.phase = 'playing';
      s.answersClosesAt = undefined;
      return s;
    case 'reveal': {
      requirePhase(s, 'playing', 'answering');
      const awards = rules.score(s);
      for (const [teamId, pts] of Object.entries(awards)) requireTeam(s, teamId).score += pts;
      s.lastAwards = awards;
      s.answersClosesAt = undefined;
      s.phase = 'revealed';
      if (currentRound(s)?.type === 'thread' && s.itemIndex === currentRound(s)!.items.length - 1) s.threadRevealed = true;
      return s;
    }
    case 'next': {
      requirePhase(s, 'revealed');
      resetItemState(s);
      const round = currentRound(s)!;
      if (s.itemIndex + 1 < round.items.length) {
        s.itemIndex++;
        s.phase = 'playing';
      } else if (s.roundIndex + 1 < s.quiz.rounds.length) {
        s.roundIndex++;
        beginRound(s);
      } else {
        s.phase = 'finished';
      }
      return s;
    }
    case 'adjustScore':
      requireTeam(s, a.teamId).score += a.delta;
      return s;
    default:
      if (!currentItem(s) || !rules.handle(s, a)) throw new GameError('Går inte i den här rundan');
      return s;
  }
}
