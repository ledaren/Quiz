export type RoundType = 'year' | 'intro' | 'questions' | 'lyrics' | 'thread' | 'timeline' | 'film' | 'nearYear' | 'journey' | 'final';

export interface Question {
  id: string;
  text: string;
  answer: string;
  points: number;
  /** 50/50 i fritt svar: ett felaktigt alternativ. */
  wrong?: string;
  /** Låt + följdfrågor: de tre felaktiga alternativen. */
  wrongs?: string[];
}

export type PowerupKind = 'joker' | 'blocker' | 'fifty';
export type Powerups = Record<PowerupKind, number>;
export const POWERUP_KINDS: PowerupKind[] = ['joker', 'blocker', 'fifty'];

export interface Item {
  id: string;
  /** Saknas i Gissa filmen. */
  spotifyUri?: string;
  /** Gissa filmen: bilden (/media/<sha256>.<ext>, eller inbäddad data-URL i exporterad JSON). */
  image?: string;
  /** YouTube-länk (hälsning eller ledtråd) som kan visas på TV:n. */
  video?: string;
  title: string;
  artist: string;
  year: number;
  startMs: number;
  clipMs?: number;
  /** Fortsätt texten: absolut position i låten där musiken pausas. */
  pauseMs?: number;
  /** Låt + följdfrågor / fortsätt texten. */
  questions?: Question[];
  /** Vart är vi på väg: stegen som visas en i taget (title är resmålet). */
  steps?: JourneyStep[];
}

/** Vart är vi på väg: en ledtråd och en valfri låt som spelas medan steget visas. */
export interface JourneyStep {
  clue: string;
  spotifyUri?: string;
  startMs: number;
  /** Låtens namn, visas vid facit. */
  song?: string;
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
  /** final med year: så många år fel räknas ändå som rätt */
  yearTolerance: number;
  /** nearYear: poängskala, sorterad på within. */
  nearScale: NearStep[];
  /** year/nearYear: sliderns intervall i mobilen. */
  sliderMin: number;
  sliderMax: number;
  /** journey: poäng per ledtrådssteg; steg n ger cluePoints[min(n, längd-1)]. */
  cluePoints: number[];
}

/** Inom `within` år från rätt år ger `points` poäng. */
export interface NearStep { within: number; points: number }

export interface Round {
  id: string;
  type: RoundType;
  title: string;
  items: Item[];
  settings: RoundSettings;
  /** Röda tråden: svaret. */
  thread?: string;
  /** Finalrunda med satsning (bara sista rundan). */
  final?: boolean;
  /** Finalen: kategorin lagen satsar på innan frågan visas. */
  category?: string;
}

export interface Quiz {
  id: string;
  title: string;
  rounds: Round[];
  /** Antal power-ups per lag. */
  powerups: Powerups;
}

export interface Team {
  id: string;
  name: string;
  color: string;
  score: number;
  connected: boolean;
}

export type SfxVolume = 1 | 2 | 3;
export interface SfxSetting { on: boolean; volume: SfxVolume }

export type Phase = 'lobby' | 'roundIntro' | 'playing' | 'buzzed' | 'answering' | 'revealed' | 'finished';
export type Verdict = 'right' | 'half' | 'wrong';

export interface ThreadGuess {
  teamId: string;
  itemIndex: number;
  text: string;
  verdict?: 'right' | 'wrong';
  /** Poäng som faktiskt delades ut (med joker), så att blockering kan dra av dem. */
  points?: number;
}

/** Vart är vi på väg: lagets enda gissning på aktuellt resmål, låst vid steget. */
export interface ClueGuess {
  text: string;
  step: number;
  verdict?: 'right' | 'wrong';
  /** Poäng som faktiskt delades ut (med joker). */
  points?: number;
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
  /** Svaren har öppnats på aktuell låt (finalens insats låses då, även om svaren stängs igen). */
  answersOpened?: boolean;
  lastAwards?: Record<string, number>; // teamId -> poäng för aktuell låt
  /** questions/lyrics: teamId -> questionId -> svar */
  texts: Record<string, Record<string, string>>;
  judgments: Record<string, Record<string, Verdict>>;
  /** intro */
  buzz: { teamId?: string; lockedOut: string[] };
  /** thread: lever genom rundan */
  threadGuesses: ThreadGuess[];
  threadRevealed?: boolean;
  /** journey: ledtrådssteget i aktuellt resmål (0-baserat) */
  clueStep: number;
  /** journey: teamId -> gissning på aktuellt resmål */
  clueGuesses: Record<string, ClueGuess>;
  /** timeline: lever genom rundan, sorterade år */
  timelines: Record<string, number[]>;
  /** timeline: teamId -> vald lucka för aktuell låt */
  placements: Record<string, number>;
  /** power-ups kvar per lag */
  powerups: Record<string, Powerups>;
  /** lag med joker i aktuell runda */
  jokers: string[];
  /** aktuell låt: blockerat lag -> laget som blockerade */
  blocked: Record<string, string>;
  /** aktuell låt: lag som tagit 50/50 */
  fifty: string[];
  /** final, aktuell låt: teamId -> insats */
  wagers: Record<string, number>;
  /** senaste power-up, för TV-effekten */
  effect?: { id: number; kind: PowerupKind; teamId: string; targetId?: string };
  /** paus med ställning pågår */
  intermission?: true;
  /** placeringar vid förra pausen (för pilarna) */
  lastPausePlaces?: Record<string, number>;
  /** finalens insatser, summerade över finalens låtar (visas först i slutställningen) */
  finalWagers?: Record<string, number>;
  /** Finalen: lagen i avslöjandeordning (lägst poäng före finalen först), satt vid facit. */
  finalOrder?: string[];
  /** Finalen: antal avslöjade lag. */
  finalShown?: number;
  /** video som visas på TV:n just nu (ett lager ovanpå spelet) */
  video?: { id: number; youtubeId: string };
  /** räknare för videons id */
  videoSeq?: number;
  /** TV:ns ljudeffekter */
  sfx: SfxSetting;
  /** Ångra: spelläget före quizmasterns senaste spelsteg (utan egen undo) */
  undo?: GameState;
  /** spelsteget som ögonblicksbilden togs före */
  undoOf?: Action['type'];
  /** antal gånger Ångra har använts (TV:n är tyst när den ändras) */
  undoCount?: number;
}

export type Action =
  | { type: 'join'; teamId: string; name: string; color: string }
  | { type: 'setConnected'; teamId: string; connected: boolean }
  | { type: 'startRound' }
  | { type: 'play' }
  | { type: 'openAnswers'; now: number }
  | { type: 'submitYear'; teamId: string; year: number; now: number }
  | { type: 'closeAnswers'; auto?: true }
  | { type: 'reveal' }
  | { type: 'next' }
  | { type: 'adjustScore'; teamId: string; delta: number }
  | { type: 'buzz'; teamId: string; now: number }
  | { type: 'submitTexts'; teamId: string; texts: Record<string, string>; now: number }
  | { type: 'place'; teamId: string; slot: number; now: number }
  | { type: 'guessThread'; teamId: string; text: string }
  | { type: 'judgeBuzz'; correct: boolean }
  | { type: 'judgeText'; teamId: string; questionId: string; verdict: Verdict }
  | { type: 'judgeThread'; guessIndex: number; correct: boolean }
  | { type: 'nextClue' }
  | { type: 'revealFinalTeam' }
  | { type: 'guessClue'; teamId: string; text: string }
  | { type: 'judgeClue'; teamId: string; correct: boolean }
  | { type: 'usePowerup'; teamId: string; kind: PowerupKind; targetId?: string }
  | { type: 'placeWager'; teamId: string; amount: number }
  | { type: 'startIntermission' }
  | { type: 'endIntermission' }
  | { type: 'showVideo' }
  | { type: 'closeVideo'; videoId?: number }
  | { type: 'setSfx'; on: boolean; volume: SfxVolume }
  | { type: 'undo'; now: number };

export const quizSchemaVersion = 3;
