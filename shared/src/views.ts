import type { GameState, Item, NearStep, Phase, Powerups, RoundType, Team, ThreadGuess, Verdict } from './types';
import { currentItem } from './game';
import { places } from './places';

export { places };

export interface RevealInfo {
  title: string;
  artist: string;
  year: number;
  answers: Record<string, number>;
  /** lag som fick poäng på låten (utan belopp, så att ställningen inte går att räkna ut) */
  winners: string[];
  questionAnswers?: Record<string, string>;
  texts?: Record<string, Record<string, string>>;
  judgments?: Record<string, Record<string, Verdict>>;
  placements?: Record<string, number>;
  /** nearYear: lagens poäng på låten (med joker). Skalan är offentlig, så de går ändå att räkna ut. */
  points?: Record<string, number>;
}

export interface StandingRow {
  id: string; name: string; color: string; score: number; place: number;
  /** placering vid förra pausen */
  prevPlace?: number;
  /** slutställningen: finalens insats */
  wager?: number;
}
export interface Standings {
  teams: StandingRow[];
  /** rundan som kommer härnäst */
  nextRoundTitle?: string;
  /** slutställningen */
  final: boolean;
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
  /** film: bilden, när den visas (efter Spela) */
  image?: string;
  /** questions/lyrics: frågetexter (utan facit) */
  questions?: { id: string; text: string }[];
  /** timeline: vunna kort per lag och rundans startår */
  timelines: Record<string, number[]>;
  startYear?: number;
  /** year/nearYear: sliderns intervall */
  yearRange?: { min: number; max: number };
  /** nearYear: poängskalan */
  nearScale?: NearStep[];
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
  /** paus med ställning pågår */
  intermission: boolean;
  /** video som TV:n ska visa just nu */
  video?: { id: number; youtubeId: string };
  /** ställningen: bara i pausen och när quizet är slut */
  standings?: Standings;
  /** TV:ns ljudeffekter */
  sfx: GameState['sfx'];
  /** ändras vid Ångra, så att TV:n vet att det var ett bakåtsteg */
  undoCount: number;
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
  /** lagets egna poäng på låten vid facit */
  myAward?: number;
  /** finalen: så mycket laget kan satsa */
  myMaxWager?: number;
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
  /** poäng per lag på aktuell låt vid facit */
  awards: Record<string, number>;
  /** det finns ett steg att ångra */
  canUndo: boolean;
}

/** Poängen syns bara i pausen och när quizet är slut. */
const scoresVisible = (s: GameState) => !!s.intermission || s.phase === 'finished';

function standings(s: GameState): Standings {
  const now = places(s.teams);
  const final = s.phase === 'finished';
  const next = s.phase === 'roundIntro' ? s.quiz.rounds[s.roundIndex] : s.quiz.rounds[s.roundIndex + 1];
  const teams: StandingRow[] = s.teams.map(t => ({
    id: t.id, name: t.name, color: t.color, score: t.score, place: now[t.id],
    ...(s.lastPausePlaces?.[t.id] !== undefined ? { prevPlace: s.lastPausePlaces[t.id] } : {}),
    ...(final && s.finalWagers?.[t.id] !== undefined ? { wager: s.finalWagers[t.id] } : {}),
  }));
  teams.sort((a, b) => a.place - b.place || a.name.localeCompare(b.name, 'sv'));
  return { teams, final, ...(!final && next ? { nextRoundTitle: next.title } : {}) };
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
    teams: s.teams.map(t => ({ ...t, score: scoresVisible(s) ? t.score : 0 })),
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
    intermission: !!s.intermission,
    sfx: { ...s.sfx },
    undoCount: s.undoCount ?? 0,
    ...(s.video ? { video: { ...s.video } } : {}),
  };
  if (scoresVisible(s)) v.standings = standings(s);
  if (item?.questions) v.questions = item.questions.map(q => ({ id: q.id, text: q.text }));
  if (type === 'film' && item?.image && (s.phase === 'playing' || s.phase === 'answering' || s.phase === 'revealed')) v.image = item.image;
  if ((type === 'year' || type === 'nearYear') && round) v.yearRange = { min: round.settings.sliderMin, max: round.settings.sliderMax };
  if (type === 'nearYear' && round) v.nearScale = round.settings.nearScale.map(r => ({ ...r }));
  if (type === 'timeline' && round) v.startYear = round.items[0].year;
  if (s.threadRevealed) {
    v.thread = round?.thread;
    v.threadGuesses = structuredClone(s.threadGuesses);
  }
  if (s.phase === 'revealed' && item) {
    v.reveal = {
      title: item.title, artist: item.artist, year: item.year,
      answers: { ...s.answers },
      winners: Object.entries(s.lastAwards ?? {}).filter(([, p]) => p > 0).map(([t]) => t),
    };
    if (item.questions) {
      v.reveal.questionAnswers = Object.fromEntries(item.questions.map(q => [q.id, q.answer]));
      v.reveal.texts = structuredClone(s.texts);
      v.reveal.judgments = structuredClone(s.judgments);
    }
    if (type === 'nearYear') v.reveal.points = Object.fromEntries(Object.entries(s.lastAwards ?? {}).filter(([, p]) => p > 0));
    if (type === 'timeline') v.reveal.placements = { ...s.placements };
  }
  return v;
}

function fiftyHint(s: GameState): FiftyHint | undefined {
  const item = currentItem(s);
  const type = s.quiz.rounds[s.roundIndex]?.type;
  if (!item) return undefined;
  if (type === 'questions' || type === 'lyrics' || type === 'film') {
    const options: Record<string, [string, string]> = {};
    for (const q of item.questions ?? []) {
      if (q.wrong) options[q.id] = [q.answer, q.wrong].sort((x, y) => x.localeCompare(y, 'sv')) as [string, string];
    }
    return { options };
  }
  if (type === 'year' || type === 'nearYear' || type === 'timeline') return { decade: Math.floor(item.year / 10) * 10 };
  if (type === 'intro') return { initials: { artist: item.artist.trim().charAt(0).toUpperCase(), title: item.title.trim().charAt(0).toUpperCase() } };
  return undefined;
}

export function teamView(s: GameState, teamId: string): TeamView {
  const me = s.teams.find(t => t.id === teamId);
  if (!me) throw new Error('Okänt lag');
  const award = s.phase === 'revealed' ? s.lastAwards?.[teamId] : undefined;
  return {
    ...publicView(s),
    me: { ...me, score: scoresVisible(s) ? me.score : 0 },
    ...(award !== undefined ? { myAward: award } : {}),
    ...(s.quiz.rounds[s.roundIndex]?.final ? { myMaxWager: Math.max(Math.floor(me.score), 0) } : {}),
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
    teams: s.teams.map(t => ({ ...t })),
    awards: { ...(s.lastAwards ?? {}) },
    item: item && structuredClone(item),
    answers: { ...s.answers },
    texts: structuredClone(s.texts),
    judgments: structuredClone(s.judgments),
    placements: { ...s.placements },
    allThreadGuesses: structuredClone(s.threadGuesses),
    threadAnswer: s.quiz.rounds[s.roundIndex]?.thread,
    wagers: { ...s.wagers },
    canUndo: !!s.undo,
  };
}
