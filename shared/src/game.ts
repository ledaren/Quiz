import type { Action, GameState, Item, Phase, Quiz } from './types';
import { scoreYear } from './score';

export const MAX_TEAMS = 5;
export const MIN_YEAR = 1900;
export const MAX_YEAR = 2030;

export class GameError extends Error {}

export function createGame(code: string, quiz: Quiz): GameState {
  return { code, quiz, teams: [], phase: 'lobby', roundIndex: 0, itemIndex: 0, answers: {} };
}

export function currentItem(s: GameState): Item | undefined {
  return s.quiz.rounds[s.roundIndex]?.items[s.itemIndex];
}

function requirePhase(s: GameState, ...phases: Phase[]) {
  if (!phases.includes(s.phase)) throw new GameError(`Går inte just nu (fas: ${s.phase})`);
}

function requireTeam(s: GameState, teamId: string) {
  const t = s.teams.find(t => t.id === teamId);
  if (!t) throw new GameError('Okänt lag');
  return t;
}

/** Ren reducer: returnerar nytt state, kastar GameError vid otillåten action. */
export function applyAction(prev: GameState, a: Action): GameState {
  const s = structuredClone(prev);
  switch (a.type) {
    case 'join': {
      const existing = s.teams.find(t => t.id === a.teamId);
      if (existing) {
        Object.assign(existing, { name: a.name, color: a.color, connected: true });
      } else {
        if (s.teams.length >= MAX_TEAMS) throw new GameError(`Max ${MAX_TEAMS} lag`);
        s.teams.push({ id: a.teamId, name: a.name, color: a.color, score: 0, connected: true });
      }
      return s;
    }
    case 'setConnected':
      requireTeam(s, a.teamId).connected = a.connected;
      return s;
    case 'startRound':
      requirePhase(s, 'lobby', 'roundIntro');
      s.phase = 'roundIntro';
      return s;
    case 'play':
      requirePhase(s, 'roundIntro', 'playing', 'answering', 'revealed');
      if (s.phase === 'roundIntro') s.phase = 'playing';
      return s;
    case 'openAnswers': {
      requirePhase(s, 'playing');
      s.phase = 'answering';
      s.answersClosesAt = a.now + s.quiz.rounds[s.roundIndex].settings.answerSeconds * 1000;
      return s;
    }
    case 'submitYear': {
      requirePhase(s, 'answering');
      if (s.answersClosesAt !== undefined && a.now > s.answersClosesAt) throw new GameError('Tiden är ute');
      requireTeam(s, a.teamId);
      if (!Number.isInteger(a.year) || a.year < MIN_YEAR || a.year > MAX_YEAR) {
        throw new GameError(`Årtalet måste vara ett heltal mellan ${MIN_YEAR} och ${MAX_YEAR}`);
      }
      s.answers[a.teamId] = a.year;
      return s;
    }
    case 'closeAnswers':
      requirePhase(s, 'answering');
      s.phase = 'playing';
      s.answersClosesAt = undefined;
      return s;
    case 'reveal': {
      requirePhase(s, 'playing', 'answering');
      const item = currentItem(s)!;
      const awards = scoreYear(s.answers, item.year, s.quiz.rounds[s.roundIndex].settings);
      for (const [teamId, pts] of Object.entries(awards)) requireTeam(s, teamId).score += pts;
      s.lastAwards = awards;
      s.answersClosesAt = undefined;
      s.phase = 'revealed';
      return s;
    }
    case 'next': {
      requirePhase(s, 'revealed');
      s.answers = {};
      s.lastAwards = undefined;
      const round = s.quiz.rounds[s.roundIndex];
      if (s.itemIndex + 1 < round.items.length) {
        s.itemIndex++;
        s.phase = 'playing';
      } else if (s.roundIndex + 1 < s.quiz.rounds.length) {
        s.roundIndex++;
        s.itemIndex = 0;
        s.phase = 'roundIntro';
      } else {
        s.phase = 'finished';
      }
      return s;
    }
    case 'adjustScore':
      requireTeam(s, a.teamId).score += a.delta;
      return s;
  }
}
