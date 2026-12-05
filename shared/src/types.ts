export type RoundType = 'year'; // fler typer i fas 2

export interface Item {
  id: string;
  spotifyUri: string;
  title: string;
  artist: string;
  year: number;
  startMs: number;
  clipMs?: number;
}

export interface RoundSettings {
  closestPoints: number;
  exactBonus: number;
  answerSeconds: number;
}

export interface Round {
  id: string;
  type: RoundType;
  title: string;
  items: Item[];
  settings: RoundSettings;
}

export interface Quiz {
  id: string;
  title: string;
  rounds: Round[];
}

export interface Team {
  id: string;
  name: string;
  color: string;
  score: number;
  connected: boolean;
}

export type Phase = 'lobby' | 'roundIntro' | 'playing' | 'answering' | 'revealed' | 'finished';

export interface GameState {
  code: string;
  quiz: Quiz;
  teams: Team[];
  phase: Phase;
  roundIndex: number;
  itemIndex: number;
  answers: Record<string, number>; // teamId -> year, för aktuellt item
  answersClosesAt?: number; // epoch ms
  lastAwards?: Record<string, number>; // teamId -> poäng för aktuellt item
}

export type Action =
  | { type: 'join'; teamId: string; name: string; color: string }
  | { type: 'setConnected'; teamId: string; connected: boolean }
  | { type: 'startRound' }
  | { type: 'play' }
  | { type: 'openAnswers'; now: number }
  | { type: 'submitYear'; teamId: string; year: number; now: number }
  | { type: 'closeAnswers' }
  | { type: 'reveal' }
  | { type: 'next' }
  | { type: 'adjustScore'; teamId: string; delta: number };

export const quizSchemaVersion = 1;
