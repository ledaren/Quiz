export type RoundType = 'year' | 'intro' | 'questions' | 'lyrics' | 'thread' | 'timeline';

export interface Question {
  id: string;
  text: string;
  answer: string;
  points: number;
}

export interface Item {
  id: string;
  spotifyUri: string;
  title: string;
  artist: string;
  year: number;
  startMs: number;
  clipMs?: number;
  /** Fortsätt texten: absolut position i låten där musiken pausas. */
  pauseMs?: number;
  /** Låt + följdfrågor / fortsätt texten. */
  questions?: Question[];
}

export interface RoundSettings {
  answerSeconds: number;
  /** year */
  closestPoints: number;
  exactBonus: number;
  /** intro */
  correctPoints: number;
  /** thread: poäng för rätt under första låten (minskar med 1 per låt, minst 1) */
  maxPoints: number;
  /** timeline */
  cardPoints: number;
}

export interface Round {
  id: string;
  type: RoundType;
  title: string;
  items: Item[];
  settings: RoundSettings;
  /** Röda tråden: svaret. */
  thread?: string;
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

export type Phase = 'lobby' | 'roundIntro' | 'playing' | 'buzzed' | 'answering' | 'revealed' | 'finished';
export type Verdict = 'right' | 'half' | 'wrong';

export interface ThreadGuess {
  teamId: string;
  itemIndex: number;
  text: string;
  verdict?: 'right' | 'wrong';
}

export interface GameState {
  code: string;
  quiz: Quiz;
  teams: Team[];
  phase: Phase;
  roundIndex: number;
  itemIndex: number;
  /** year: teamId -> år, för aktuell låt */
  answers: Record<string, number>;
  answersClosesAt?: number; // epoch ms
  lastAwards?: Record<string, number>; // teamId -> poäng för aktuell låt
  /** questions/lyrics: teamId -> questionId -> svar */
  texts: Record<string, Record<string, string>>;
  judgments: Record<string, Record<string, Verdict>>;
  /** intro */
  buzz: { teamId?: string; lockedOut: string[] };
  /** thread: lever genom rundan */
  threadGuesses: ThreadGuess[];
  threadRevealed?: boolean;
  /** timeline: lever genom rundan, sorterade år */
  timelines: Record<string, number[]>;
  /** timeline: teamId -> vald lucka för aktuell låt */
  placements: Record<string, number>;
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
  | { type: 'adjustScore'; teamId: string; delta: number }
  | { type: 'buzz'; teamId: string; now: number }
  | { type: 'submitTexts'; teamId: string; texts: Record<string, string>; now: number }
  | { type: 'place'; teamId: string; slot: number; now: number }
  | { type: 'guessThread'; teamId: string; text: string }
  | { type: 'judgeBuzz'; correct: boolean }
  | { type: 'judgeText'; teamId: string; questionId: string; verdict: Verdict }
  | { type: 'judgeThread'; guessIndex: number; correct: boolean };

export const quizSchemaVersion = 2;
