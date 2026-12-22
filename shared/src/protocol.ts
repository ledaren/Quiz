import type { Action, PowerupKind } from './types';

export type Ack<T = {}> = (res: ({ ok: true } & T) | { ok: false; error: string }) => void;

export type HostAction = Extract<Action, { type: 'startRound' | 'play' | 'openAnswers' | 'closeAnswers' | 'reveal' | 'next' | 'adjustScore' | 'judgeBuzz' | 'judgeText' | 'nextClue' | 'showAnswer' | 'nextQuestion' | 'judgeClue' | 'judgeThread' | 'nextFinal' | 'nextEnding' | 'startIntermission' | 'endIntermission' | 'revealGrinch' | 'showVideo' | 'closeVideo' | 'setSfx' | 'undo' | 'present' | 'presentHit' | 'prizes' }>;
/** openAnswers.now och undo.now sätts av servern, så klienten skickar dem utan now. */
export type HostActionIn = Exclude<HostAction, { type: 'openAnswers' | 'undo' | 'nextQuestion' | 'present' | 'presentHit' | 'prizes' }> | { type: 'openAnswers' } | { type: 'presentHit' } | { type: 'undo' } | { type: 'nextQuestion' } | { type: 'present' | 'prizes'; show: string };
/** Host-actions som servern stämplar med sin klocka (`now`); det klienten skickar i övrigt ignoreras för dem. */
export const SERVER_CLOCK: readonly string[] = ['openAnswers', 'closeAnswers', 'undo', 'nextQuestion', 'play', 'next', 'present', 'presentHit', 'prizes', 'startRound', 'startIntermission', 'endIntermission'];
export const HOST_ACTIONS = ['startRound', 'play', 'openAnswers', 'closeAnswers', 'reveal', 'next', 'adjustScore', 'judgeBuzz', 'judgeText', 'nextClue', 'showAnswer', 'nextQuestion', 'judgeClue', 'judgeThread', 'nextFinal', 'nextEnding', 'startIntermission', 'endIntermission', 'revealGrinch', 'showVideo', 'closeVideo', 'setSfx', 'undo', 'present', 'presentHit', 'prizes'] as const;

/** Lag-actions som klienten skickar; servern lägger till teamId och now. */
export type TeamActionIn =
  | { type: 'buzz' }
  | { type: 'submitYear'; year: number }
  | { type: 'submitTexts'; texts: Record<string, string>; done?: boolean }
  | { type: 'place'; slot: number }
  | { type: 'guessClue'; text: string }
  | { type: 'guessThread'; text: string; done?: boolean }
  | { type: 'usePowerup'; kind: PowerupKind }
  | { type: 'placeWager'; amount: number }
  | { type: 'grinchSteal'; targetId: string };
export const TEAM_ACTIONS = ['buzz', 'submitYear', 'submitTexts', 'place', 'guessClue', 'guessThread', 'usePowerup', 'placeWager', 'grinchSteal', 'sackChoice'] as const;

export interface SpotifyTokens { accessToken: string; refreshToken: string; expiresAt: number; clientId: string }
/** Det hostens webbläsare skickar: expiresIn (sekunder) räknas om på servern. */
export type SpotifyTokensIn = SpotifyTokens & { expiresIn?: number };
export interface SpotifyDevice { id: string; name: string; type: string; isActive: boolean }

export interface ClientToServer {
  'host:create': (p: { quiz: unknown; pin: string }, ack: Ack<{ code: string }>) => void;
  'host:auth': (p: { code: string; pin: string; token?: string }, ack: Ack<{ token: string }>) => void;
  'host:action': (p: { code: string; action: HostActionIn }, ack: Ack) => void;
  'host:spotify': (p: { code: string; tokens: SpotifyTokensIn }, ack: Ack) => void;
  'host:devices': (p: { code: string }, ack: Ack<{ devices: SpotifyDevice[]; deviceId?: string }>) => void;
  'host:setDevice': (p: { code: string; deviceId: string }, ack: Ack) => void;
  'host:pause': (p: { code: string }, ack: Ack) => void;
  'host:musicStatus': (p: { code: string }, ack: Ack<{ music: HostMusic }>) => void;
  /** Fortsätter där musiken pausades (ett klipp med stopptid spelar bara det som är kvar). */
  'host:resume': (p: { code: string }, ack: Ack) => void;
  /** Sätter väntemusikens spellista för det här spelet (länk eller spotify:playlist:…). */
  'host:playlist': (p: { code: string; playlist: string }, ack: Ack) => void;
  'host:music': (p: { code: string; on: boolean }, ack: Ack) => void;
  /** Ljudkollen i lobbyn: några sekunder av quizets första låt på högtalaren och en effekt på TV:n. */
  'host:soundcheck': (p: { code: string }, ack: Ack<SoundCheck>) => void;
  'room:peek': (p: { code: string }, ack: Ack<{ title: string; teams: { name: string; color: string; mascot?: string }[]; full: boolean }>) => void;
  'team:join': (p: { code: string; name: string; color: string; mascot?: string; motto?: string; token?: string }, ack: Ack<{ token: string; teamId: string }>) => void;
  'team:action': (p: { code: string; token: string; action: TeamActionIn }, ack: Ack) => void;
  'screen:watch': (p: { code: string }, ack: Ack) => void;
  /** TV:n säger att videon har spelats klart, eller att den inte gick att spela (error: YouTubes felkod, 0 = okänt). */
  'screen:videoEnded': (p: { code: string; videoId: number; error?: number }, ack: Ack) => void;
}

/** Resultatet av ljudkollen. ok betyder att allt hördes; annars står felet i klartext. */
export interface SoundCheck {
  spotify: { ok: boolean; text: string };
  tv: { ok: boolean; text: string };
}

/** Musiken just nu. Går bara till quizmastern: `label` är låtens titel, alltså facit. */
export interface HostMusic {
  spotify: boolean;
  playlist: boolean;
  /** ended: klippet är slut och kan bara spelas om från början. */
  state: 'off' | 'playing' | 'paused' | 'ended';
  what?: 'song' | 'playlist';
  label?: string;
}

export interface ServerToClient {
  view: (v: unknown) => void;
  music: (m: HostMusic) => void;
  notice: (n: { level: 'info' | 'error'; text: string }) => void;
  /** TV:n spelar en testeffekt och svarar om ljudet är upplåst (Starta TV-vyn är tryckt). */
  soundcheck: (ack: (r: { started: boolean }) => void) => void;
}
