import {
  DEFAULT_CARD_POINTS, DEFAULT_CLUE_POINTS, DEFAULT_NEAR_SCALE, DEFAULT_SACK_POINTS, DEFAULT_SNIPPET_POINTS, DEFAULT_THREAD_POINTS,
  defaultAnswerSeconds, defaultQuestionPoints,
} from './quiz';
import { sackValueAt } from './rounds';

/**
 * Ungefär hur lång tid en runda tar och hur många poäng den kan ge, för att balansera quizet i editorn.
 * Fungerar på halvfärdiga rundor: det som saknas får standardvärdena.
 * Tiderna är uppskattningar (svarstid, facit och quizmasterns prat); kalibrera mot de uppmätta tiderna efter ett genrep.
 */
export interface RoundLike {
  type: string;
  items: { questions?: { points?: number }[]; steps?: unknown[]; pauseMs?: number }[];
  settings?: object;
  pauseBefore?: boolean;
}
export interface RoundEstimate {
  seconds: number;
  /** Mesta ett lag kan få på rundan (utan joker). Finalen har ingen: där spelar lagen om insatsen. */
  maxPoints?: number;
  /** Ungefär vad ett ganska bra lag får, när fyra lag spelar. */
  typicalPoints?: number;
}

/**
 * Hur stor del av maxpoängen ett ganska bra lag brukar få, per rundtyp (fyra lag). Grova antaganden:
 * exakt år är sällsynt, introt är en kapplöpning där bara ett lag får poäng per låt (ett bra lag tar ungefär var tredje), och 10 p på resan ska vara svårt.
 */
export const TYPICAL_SHARE: Record<string, number> = {
  intro: 0.3, nearYear: 0.45, sack: 0.4, snippet: 0.6, questions: 0.6, lyrics: 0.65, film: 0.65, thread: 0.6, timeline: 0.65, journey: 0.5,
};
/** Målet: ungefär lika många poäng per minut i alla rundor. Utanför det här spannet sticker rundan ut. */
export const PACE_RANGE = { min: 1.2, max: 3 } as const;

/**
 * Väntade poäng per minut speltid för ett ganska bra lag, eller undefined (finalen).
 * Presentationen och ställningen räknas inte, så att en kort runda inte ser billigare ut än den är.
 */
export const pointsPerMinute = (e: RoundEstimate) =>
  (e.typicalPoints === undefined ? undefined : e.typicalPoints / (Math.max(e.seconds - ROUND_OVERHEAD_S, 1) / 60));

/** Presentation av rundan och ställningen efteråt. */
export const ROUND_OVERHEAD_S = 45;
/** Paus med ställning och Grinchen. */
export const PAUSE_S = 120;
/** Målet för hela quizet: 30–60 minuter (en kväll med blandade åldrar). */
export const TARGET_MINUTES = { min: 30, max: 60 } as const;

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const list = (v: unknown, d: number[]) => (Array.isArray(v) && v.length && v.every(x => typeof x === 'number') ? v as number[] : d);
const qPoints = (r: RoundLike, it: RoundLike['items'][number]) =>
  (it.questions ?? []).reduce((sum, q) => sum + num(q.points, defaultQuestionPoints(r.type)), 0);

export function estimateRound(r: RoundLike): RoundEstimate {
  const s = (r.settings ?? {}) as Record<string, unknown>;
  const answer = num(s.answerSeconds, defaultAnswerSeconds(r.type));
  const n = r.items.length;
  const per = (secs: (it: RoundLike['items'][number]) => number) => r.items.reduce((t, it) => t + secs(it), 0);
  let seconds: number;
  let maxPoints: number | undefined;
  switch (r.type) {
    case 'intro':
      seconds = n * 45;
      maxPoints = n * (num(s.correctPoints, 3) + num(s.artistBonus, 1));
      break;
    case 'nearYear': {
      const scale = Array.isArray(s.nearScale) && s.nearScale.length ? s.nearScale as { points?: number }[] : DEFAULT_NEAR_SCALE;
      seconds = n * (answer + 35);
      maxPoints = n * (Math.max(...scale.map(x => num(x.points, 0))) + num(s.closestBonus, 1));
      break;
    }
    case 'sack':
      seconds = n * (answer + 12);
      maxPoints = r.items.reduce((t, _, i) => t + sackValueAt(list(s.sackPoints, DEFAULT_SACK_POINTS), i), 0);
      break;
    case 'snippet':
      // Uppmätt i genrepen (36–111 s per låt).
      seconds = n * 60;
      maxPoints = n * list(s.snippetPoints, DEFAULT_SNIPPET_POINTS)[0];
      break;
    case 'questions': {
      const bonus = num(s.fullHouseBonus, 1);
      seconds = per(it => 35 + (it.questions?.length ?? 0) * (answer + 10));
      maxPoints = r.items.reduce((t, it) => t + qPoints(r, it) + ((it.questions?.length ?? 0) >= 2 ? bonus : 0), 0);
      break;
    }
    case 'lyrics':
      seconds = per(it => num(it.pauseMs, 30_000) / 1000 + answer + 30);
      maxPoints = r.items.reduce((t, it) => t + qPoints(r, it), 0);
      break;
    case 'thread':
      // Sist kommer sista chansen på tråden, domarna och trådens facit.
      seconds = n * (answer + 25) + 60;
      maxPoints = n * num(s.correctPoints, 3) + num(s.threadPoints, DEFAULT_THREAD_POINTS);
      break;
    case 'film':
      seconds = n * (answer + 30);
      maxPoints = r.items.reduce((t, it) => t + qPoints(r, it), 0);
      break;
    case 'timeline':
      // Det första kortet är startkortet och spelas inte.
      seconds = Math.max(n - 1, 0) * (answer + 15) + 15;
      maxPoints = Math.max(n - 1, 0) * num(s.cardPoints, DEFAULT_CARD_POINTS);
      break;
    case 'journey':
      seconds = per(it => (it.steps?.length ?? 5) * 35 + 20);
      maxPoints = n * list(s.cluePoints, DEFAULT_CLUE_POINTS)[0];
      break;
    case 'final':
      // Satsning, frågan och facit lag för lag.
      seconds = 30 + answer + 75;
      break;
    default:
      seconds = n * 60;
  }
  // Pausen före rundan räknas inte in i rundans takt, bara i quizets tid.
  const est: RoundEstimate = { seconds: seconds + ROUND_OVERHEAD_S };
  if (maxPoints !== undefined) {
    est.maxPoints = maxPoints;
    est.typicalPoints = Math.round(maxPoints * (TYPICAL_SHARE[r.type] ?? 0.5) * 10) / 10;
  }
  return est;
}

/** Hela quizet: total tid i minuter (avrundad) och om den ligger inom målet. */
export function estimateQuiz(rounds: RoundLike[]): { minutes: number; inTarget: boolean } {
  const seconds = rounds.reduce((t, r, i) => t + estimateRound(r).seconds + (r.pauseBefore && i > 0 ? PAUSE_S : 0), 0);
  const minutes = Math.round(seconds / 60);
  return { minutes, inTarget: minutes >= TARGET_MINUTES.min && minutes <= TARGET_MINUTES.max };
}
