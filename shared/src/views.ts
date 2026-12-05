import type { GameState, Item, Phase, RoundType, Team, ThreadGuess, Verdict } from './types';
import { currentItem } from './game';

export interface RevealInfo {
  title: string;
  artist: string;
  year: number;
  answers: Record<string, number>;
  awards: Record<string, number>;
  questionAnswers?: Record<string, string>;
  texts?: Record<string, Record<string, string>>;
  judgments?: Record<string, Record<string, Verdict>>;
  placements?: Record<string, number>;
}

export interface PublicView {
  code: string;
  phase: Phase;
  quizTitle: string;
  roundType: RoundType;
  roundTitle?: string;
  roundNo: number;
  roundCount: number;
  itemNo: number;
  itemCount: number;
  teams: Team[];
  answeredTeamIds: string[];
  answersClosesAt?: number;
  /** intro */
  buzzTeamId?: string;
  lockedOut: string[];
  /** questions/lyrics: frågetexter (utan facit) */
  questions?: { id: string; text: string }[];
  /** timeline: vunna kort per lag och rundans startår */
  timelines: Record<string, number[]>;
  startYear?: number;
  /** thread: lag som gissat på aktuell låt; tråden och alla gissningar först när den avslöjats */
  threadGuessedTeamIds: string[];
  thread?: string;
  threadGuesses?: ThreadGuess[];
  reveal?: RevealInfo;
}
export interface TeamView extends PublicView {
  me: Team;
  myAnswer?: number;
  myTexts?: Record<string, string>;
  myPlacement?: number;
  myThreadGuesses: ThreadGuess[];
}
export interface HostView extends PublicView {
  item?: Item;
  answers: Record<string, number>;
  texts: Record<string, Record<string, string>>;
  judgments: Record<string, Record<string, Verdict>>;
  placements: Record<string, number>;
  /** alla gissningar i rundan, med index som används vid judgeThread */
  allThreadGuesses: ThreadGuess[];
  /** röda tråden: svaret, för quizmasterns dömning */
  threadAnswer?: string;
}

/** Lag som har lämnat något svar på aktuell låt, oavsett grentyp. */
function answered(s: GameState): string[] {
  return [...new Set([...Object.keys(s.answers), ...Object.keys(s.texts), ...Object.keys(s.placements)])];
}

export function publicView(s: GameState): PublicView {
  const round = s.quiz.rounds[s.roundIndex];
  const item = currentItem(s);
  const type = round?.type ?? 'year';
  const v: PublicView = {
    code: s.code,
    phase: s.phase,
    quizTitle: s.quiz.title,
    roundType: type,
    roundTitle: round?.title,
    roundNo: s.roundIndex + 1,
    roundCount: s.quiz.rounds.length,
    itemNo: type === 'timeline' ? s.itemIndex : s.itemIndex + 1,
    itemCount: type === 'timeline' ? (round?.items.length ?? 1) - 1 : round?.items.length ?? 0,
    teams: s.teams.map(t => ({ ...t })),
    answeredTeamIds: answered(s),
    answersClosesAt: s.answersClosesAt,
    buzzTeamId: s.buzz.teamId,
    lockedOut: [...s.buzz.lockedOut],
    timelines: structuredClone(s.timelines),
    threadGuessedTeamIds: s.threadGuesses.filter(g => g.itemIndex === s.itemIndex).map(g => g.teamId),
  };
  if (item?.questions) v.questions = item.questions.map(q => ({ id: q.id, text: q.text }));
  if (type === 'timeline' && round) v.startYear = round.items[0].year;
  if (s.threadRevealed) {
    v.thread = round?.thread;
    v.threadGuesses = structuredClone(s.threadGuesses);
  }
  if (s.phase === 'revealed' && item) {
    v.reveal = {
      title: item.title, artist: item.artist, year: item.year,
      answers: { ...s.answers }, awards: { ...(s.lastAwards ?? {}) },
    };
    if (item.questions) {
      v.reveal.questionAnswers = Object.fromEntries(item.questions.map(q => [q.id, q.answer]));
      v.reveal.texts = structuredClone(s.texts);
      v.reveal.judgments = structuredClone(s.judgments);
    }
    if (type === 'timeline') v.reveal.placements = { ...s.placements };
  }
  return v;
}

export function teamView(s: GameState, teamId: string): TeamView {
  const me = s.teams.find(t => t.id === teamId);
  if (!me) throw new Error('Okänt lag');
  return {
    ...publicView(s),
    me: { ...me },
    myAnswer: s.answers[teamId],
    myTexts: s.texts[teamId] && { ...s.texts[teamId] },
    myPlacement: s.placements[teamId],
    myThreadGuesses: s.threadGuesses.filter(g => g.teamId === teamId).map(g => ({ ...g })),
  };
}

export function hostView(s: GameState): HostView {
  const item = currentItem(s);
  return {
    ...publicView(s),
    item: item && structuredClone(item),
    answers: { ...s.answers },
    texts: structuredClone(s.texts),
    judgments: structuredClone(s.judgments),
    placements: { ...s.placements },
    allThreadGuesses: structuredClone(s.threadGuesses),
    threadAnswer: s.quiz.rounds[s.roundIndex]?.thread,
  };
}
