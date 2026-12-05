import type { GameState, Item, Phase, Powerups, RoundType, Team, ThreadGuess, Verdict } from './types';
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
  /** final: insatserna */
  wagers?: Record<string, number>;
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
  /** power-ups kvar per lag, lag med joker i rundan, blockerade lag på låten (mål -> blockerare) */
  powerups: Record<string, Powerups>;
  jokers: string[];
  blocked: Record<string, string>;
  /** senaste power-up, för TV-effekten */
  effect?: GameState['effect'];
  final: boolean;
  /** svaren har öppnats på aktuell låt */
  answersOpened: boolean;
}

/** 50/50-ledtråd för ett lag. */
export interface FiftyHint {
  options?: Record<string, [string, string]>;
  decade?: number;
  initials?: { artist: string; title: string };
}

export interface TeamView extends PublicView {
  me: Team;
  myAnswer?: number;
  myTexts?: Record<string, string>;
  myPlacement?: number;
  myThreadGuesses: ThreadGuess[];
  myFifty?: FiftyHint;
  myWager?: number;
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
  /** final: alla insatser för aktuell låt */
  wagers: Record<string, number>;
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
    powerups: structuredClone(s.powerups),
    jokers: [...s.jokers],
    blocked: { ...s.blocked },
    effect: s.effect && { ...s.effect },
    final: !!round?.final,
    answersOpened: !!s.answersOpened,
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
    if (round?.final) v.reveal.wagers = { ...s.wagers };
  }
  return v;
}

function fiftyHint(s: GameState): FiftyHint | undefined {
  const item = currentItem(s);
  const type = s.quiz.rounds[s.roundIndex]?.type;
  if (!item) return undefined;
  if (type === 'questions' || type === 'lyrics') {
    const options: Record<string, [string, string]> = {};
    for (const q of item.questions ?? []) {
      if (q.wrong) options[q.id] = [q.answer, q.wrong].sort((x, y) => x.localeCompare(y, 'sv')) as [string, string];
    }
    return { options };
  }
  if (type === 'year' || type === 'timeline') return { decade: Math.floor(item.year / 10) * 10 };
  if (type === 'intro') return { initials: { artist: item.artist.trim().charAt(0).toUpperCase(), title: item.title.trim().charAt(0).toUpperCase() } };
  return undefined;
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
    myFifty: s.fifty.includes(teamId) ? fiftyHint(s) : undefined,
    myWager: s.wagers[teamId],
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
    wagers: { ...s.wagers },
  };
}
