import type { ClueGuess, Ending, FinalStep, GameState, Item, NearStep, Phase, Powerups, Presentation, Round, RoundType, Team, ThreadGuess, Verdict } from './types';
import { cluePointsAt, currentItem } from './game';
import { places } from './places';
import { prizeView, type PrizeView } from './prizes';
import { roundSay, scoringText } from './rules';
import { closestTeams } from './rounds/nearYear';
import { fullHouseTeams } from './rounds/questions';
import { maxWager } from './rounds/final';
import { lineVerdict } from './titleMatch';
import { sackGhosts, sackPending, sackValueAt } from './rounds/sack';
import { maskSack } from './sackMask';
import { wrongBuzzCost } from './rounds/intro';
import { fiftyBlocked, jokerBlocked } from './powerups';
import { choicesFor } from './choices';
import { canSteal, grinchSecret, lastBeforePause, unmaskedHere } from './grinch';
import { estimateRound } from './estimate';
import { endingDone, finalists, nextEnding, nextFinal } from './ending';

export { places };

export interface RevealInfo {
  /** nearYear: laget eller lagen som kom närmast */
  /** questions: lag med alla frågor rätt på låten (Fullt hus-bonus) */
  fullHouse?: string[];
  closest?: string[];
  /** intro: vad fel buzzar kostade (negativa poäng) */
  penalties?: Record<string, number>;
  title: string;
  artist: string;
  year: number;
  answers: Record<string, number>;
  /** lag som fick poäng på låten */
  winners: string[];
  questionAnswers?: Record<string, string>;
  texts?: Record<string, Record<string, string>>;
  judgments?: Record<string, Record<string, Verdict>>;
  placements?: Record<string, number>;
  /**
   * Lagens poäng på låten (med joker), bara lag som fick poäng. Visas som "+N" vid facit.
   * Totalställningen visas fortfarande bara i pauserna: en envis tittare kan summera en runda, men knappast hela kvällen.
   */
  points?: Record<string, number>;
  /** clues: alla lagens gissningar med steg, poäng och dom */
  clueGuesses?: Record<string, ClueGuess>;
  /** Grinchen på låten: hjärtat växte (bonus) eller stölden (från vem och hur mycket; 0 = gick tomhänt) */
  grinch?: { teamId: string; heart?: number; targetId?: string; stolen?: number };
}

/** Grinchen, när den är avslöjad. */
export interface GrinchView {
  /** Grinch-laget. Saknas för TV:n och de andra lagen när Grinchen är hemlig (från andra pausen, tills den slår till). */
  teamId?: string;
  /** Grinchen valdes i hemlighet och har inte avslöjats än */
  hidden: boolean;
  /** hemlig Grinch: lagen den gömmer sig bland */
  suspects?: string[];
  /** samma lag som förra Grinchen */
  again?: true;
  /** sista låten före nästa paus, och stölden är inte använd */
  lastChance: boolean;
  /** den hemliga Grinchen avslöjades på den här låten (vid facit där den slog till) */
  unmasked?: true;
  /** antal avslöjanden hittills; 1 = första gången (stora entrén) */
  shows: number;
  /** hjärtat har vuxit: Grinchen stjäl inte längre */
  heart: boolean;
  /** stölden är använd (current: på aktuell låt). targetId saknas för TV:n och de andra lagen tills låten har facit: stölden är hemlig. */
  steal?: { targetId?: string; current: boolean };
  /** Grinchen får stjäla just nu */
  canSteal: boolean;
  /** Ställningen vid förra pausen, för stöldvalet ("Tomtarna · 31 p · leder"). Bara Grinchen och quizmastern. */
  pauseStandings?: Record<string, { score: number; place: number }>;
}

/** Finalens avslöjande: lagen i ordning från lägst poäng före finalen. */
export interface FinalRevealRow {
  teamId: string;
  /** tomt = inget svar */
  answer: string;
  /** från och med rätt svar */
  correct?: boolean;
  /** kuvertet är öppnat: insatsen, poängen och placeringen */
  opened?: { wager: number; before: number; after: number; place: number };
}
export interface FinalRevealView {
  stage: FinalStep['stage'];
  teams: FinalRevealRow[];
  /** laget vars kuvert just öppnades */
  now?: string;
  /** lagen som är kvar på slutet, i bokstavsordning */
  left?: string[];
}

export interface StandingRow {
  id: string; name: string; color: string; score: number; place: number;
  mascot?: string; motto?: string;
  /** placering vid förra pausen */
  prevPlace?: number;
  /** slutställningen: finalens insats */
  wager?: number;
}
/** Avslutningen på TV:n: ett lag från botten, de sista kvar, vinnaren/vinnarna eller prispallen (då finns standings). */
export interface EndingView {
  stage: Ending['stage'];
  /** laget som visas just nu, eller alla vinnare */
  teams?: StandingRow[];
  /** de sista kvar, i bokstavsordning */
  left?: string[];
  /** vinnarsteget: låten spelas. Utan den skriver TV:n ingen låt och spelar sin egen fanfar. */
  song?: boolean;
  /** vinnarsteget efter finalen: rätt svar, som ingen har sett ännu */
  answer?: string;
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
  /** Rundor kvar där jokern och 50/50 går att använda: finalen räknas aldrig, och den här rundan bara tills dess sista facit. */
  cardRoundsLeft: number;
  itemNo: number;
  itemCount: number;
  teams: Team[];
  /** Lagpresentationen (lobbyn): steget quizmastern har valt. */
  present?: Presentation;
  /** Prisutdelningen (finalens rundintro): steget, och priserna som har delats ut. */
  prizes?: PrizeView;
  answeredTeamIds: string[];
  /** fritext: lag som tryckt "Vi är klara" */
  readyTeamIds?: string[];
  answersClosesAt?: number;
  /** intro */
  buzzTeamId?: string;
  /** intro: buzzen dömdes rätt med artisten */
  buzzArtist?: boolean;
  /** Tomtesäcken: varje lags säck; canChoose när laget just svarat rätt och får välja stanna eller fortsätta */
  /** ghost: laget svarade rätt för äran (utan säck på spel) – 0 p men ett 👻 på TV:n */
  sack?: Record<string, { pot: number; status: 'in' | 'stayed' | 'bust'; lost?: number; burst?: true; canChoose?: true; chose?: true; ghost?: true; honor?: true }>;
  /** sack: något lag har inte valt stanna eller fortsätta än. Lagens val hålls hemliga så länge. */
  sackChoosing?: true;
  /** Tomtesäcken: vad aktuell fråga lägger i säcken, och värdet för varje fråga i rundan */
  sackValue?: number;
  sackLadder?: number[];
  /** intro: artistbonus och vad en fel buzz kostar */
  introPoints?: { artistBonus: number; wrongPenalty: number };
  lockedOut: string[];
  /** film: bilden, när den visas (efter Spela) */
  image?: string;
  /** Hur rundan ger poäng, med rundans siffror. */
  scoring: string;
  /** questions/lyrics: frågetexter och poäng (utan facit) */
  questions?: { id: string; text: string; points: number; choices?: string[] }[];
  /** questions: aktuell fråga (1-baserad) och antal frågor i låten */
  questionNo?: number;
  questionCount?: number;
  /** questions: låten är känd från början – frågorna handlar om historien bakom den */
  song?: { title: string; artist: string; year: number };
  /** questions: låten presenteras fram till dess (serverns klocka), sedan visas första frågan */
  songIntroUntil?: number;
  /** questions: svaret på aktuell fråga och vad varje lag valde, när värden visat svaret */
  questionReveal?: { questionId: string; answer: string; picks: Record<string, string> };
  /** timeline: den gemensamma linjen (samma år hos alla lag) och rundans startår */
  timelines: Record<string, number[]>;
  startYear?: number;
  /** year/nearYear: sliderns intervall */
  yearRange?: { min: number; max: number };
  /** nearYear: poängskalan */
  nearScale?: NearStep[];
  /** film/lyrics: lagens svar (lag → fråga → text) när svaren är stängda men inte facit. Aldrig domar eller rätt svar. */
  answerTexts?: Record<string, Record<string, string>>;
  /** lyrics: raden som sjöngs före tystnaden, medan lagen svarar */
  lineBefore?: string;
  /** finalen: kategorin, från rundintrot */
  category?: string;
  /** thread: korten på tråden och, sist, trådens facit */
  thread?: ThreadView;
  /** finalen: avslöjandet, steg för steg */
  finalReveal?: FinalRevealView;
  /** finalen: rätt svar, när lagens svar har visats */
  finalAnswer?: string;
  /** final: lag som har lagt en insats på aktuell låt. Beloppen visas först i slutställningen (de avslöjar poängen). */
  wageredTeamIds: string[];
  /** clues: raderna t.o.m. aktuellt steg (alla vid facit), antal rader och aktuellt stegs poäng */
  clues?: string[];
  /** journey: stegens bilder t.o.m. aktuellt steg (alla vid facit); tomma där steget saknar bild */
  clueImages?: (string | null)[];
  clueStep?: number;
  clueCount?: number;
  cluePointsNow?: number;
  /** clues: rundans poängsteg, så att en gissnings poäng kan visas */
  cluePoints?: number[];
  /** snippet: klippens längd i ms per steg */
  snippetSteps?: number[];
  /** clues: lag som gissat på rebusen (inte vad, förrän vid facit) */
  clueGuessedTeamIds: string[];
  /** Steg-intro och Vart är vi på väg: steget där varje lag låste sin gissning (nödbromsen), utan gissningen. */
  clueGuessSteps: Record<string, number>;
  reveal?: RevealInfo;
  /** power-ups kvar per lag, lag med joker på aktuell låt och lag som tagit joker på nästa */
  powerups: Record<string, Powerups>;
  jokers: string[];
  nextJokers: string[];
  /** senaste power-up eller stöld; teamId saknas för en hemlig Grinchs stöld */
  effect?: Omit<NonNullable<GameState['effect']>, 'teamId'> & { teamId?: string };
  /** Grinchen (laget som låg sist i senaste pausen), när den är avslöjad */
  grinch?: GrinchView;
  /** antal gånger Grinchen har visats; 0 = inte än (TV:n visar förvarningar) */
  grinchShows: number;
  /** antal facit hittills i spelet; styr förebuden och därmed hur länge svaret dröjer */
  revealCount: number;
  /** pausen utan Grinch, fast det har funnits en: alla ligger lika ('tied') eller finalen är nästa ('final') */
  grinchAway?: 'tied' | 'final';
  /** pausen: det finns en Grinch som väntar på att släppas in */
  grinchWaiting?: boolean;
  final: boolean;
  /** svaren har öppnats på aktuell låt */
  answersOpened: boolean;
  /** paus med ställning pågår */
  intermission: boolean;
  /** video som TV:n ska visa just nu */
  video?: { id: number; youtubeId: string };
  /** ställningen: bara i pausen och när quizet är slut */
  standings?: Standings;
  /** Avslutningen, när quizet är slut. */
  ending?: EndingView;
  /** TV:ns ljudeffekter */
  sfx: GameState['sfx'];
  /** ändras vid Ångra, så att TV:n vet att det var ett bakåtsteg */
  undoCount: number;
}

/** 50/50-ledtråd för ett lag. */
export interface FiftyHint {
  options?: Record<string, [string, string]>;
  /** flerval: per fråga de två felaktiga alternativ som döljs */
  hidden?: Record<string, string[]>;
  decade?: number;
  /** intro: titelns första bokstav och antal ord */
  initials?: { title: string; words: number };
}

/** Röda tråden som alla ser den. Före facit finns bara låtarna som redan har avslöjats, aldrig vem som har gissat vad. */
export interface ThreadView {
  /** ett kort per låt; null tills låten har fått facit */
  cards: ({ title: string; artist: string; word?: string } | null)[];
  /** bonusen */
  points: number;
  /** steget efter sista låten */
  step?: 'guess' | 'shown';
  /** trådens facit: svaret, gissningarna och lagen som hade rätt */
  reveal?: { answer: string; guesses: Record<string, string>; right: string[] };
}

export interface TeamView extends PublicView {
  /** thread: lagets egen gissning på tråden */
  myThread?: string;
  me: Team;
  myAnswer?: number;
  myTexts?: Record<string, string>;
  myPlacement?: number;
  /** clues: lagets egen gissning på rebusen */
  myClueGuess?: ClueGuess;
  /** 50/50 kan inte hjälpa laget just nu: varför (knappen är då avstängd) */
  fiftyOff?: string;
  /** varför jokern inte kan tas just nu (saknas när den går att ta) */
  jokerOff?: string;
  myFifty?: FiftyHint;
  /** intro: laget har buzzat fel på låten */
  myWrongBuzz?: boolean;
  /** intro: vad den fela buzzen kostar vid facit (0 när laget inte har några poäng att förlora) */
  myWrongCost?: number;
  myWager?: number;
  /** vinnarsteget: lagets egen plats, som ingen mer ser förrän prispallen */
  myResult?: { place: number; score: number };
  /** lagets egna poäng på låten vid facit */
  myAward?: number;
  /** finalen: så mycket laget kan satsa */
  myMaxWager?: number;
}
export interface HostView extends PublicView {
  /** rundintrot: quizmasterns "Säg:"-rad med rundans regler */
  say?: string;
  /** pausen: Grinchen som väntar på att släppas in (quizmastern får veta först, för sitt manus) */
  grinchNext?: { teamId: string; hidden?: string[]; again?: true };
  item?: Item;
  answers: Record<string, number>;
  texts: Record<string, Record<string, string>>;
  judgments: Record<string, Record<string, Verdict>>;
  /** lyrics: förslag på dom för svar som inte är dömda än (ordjämförelse mot facit) */
  suggestions?: Record<string, Record<string, Verdict>>;
  placements: Record<string, number>;
  /** thread: trådens svar och alla lags gissningar */
  threadKey?: { answer: string; guesses: Record<string, ThreadGuess> };
  /** clues: alla lags gissningar på rebusen */
  allClueGuesses: Record<string, ClueGuess>;
  /** final: alla insatser för aktuell låt */
  wagers: Record<string, number>;
  /** poäng per lag på aktuell låt vid facit */
  awards: Record<string, number>;
  /** det finns ett steg att ångra */
  canUndo: boolean;
  /** Finalen: vad nästa tryck i avslöjandet visar. `winner` = bara vinnaren är kvar. */
  finalNext?: { stage: FinalStep['stage'] | 'winner'; place?: number };
  /** Avslutningen: vad nästa tryck visar. */
  endingNext?: { stage: Ending['stage']; place?: number };
  /** När quizet är slut: varje rundas uppmätta speltid (utan pauser) bredvid editorns uppskattning, i sekunder. */
  roundTimes?: { title: string; seconds?: number; estimate: number }[];
}

const inJeopardy = (s: GameState) => s.quiz.rounds[s.roundIndex]?.type === 'final' && s.phase !== 'lobby' && s.phase !== 'finished';

/** Poängen syns i pausen, i finalen (lagen satsar utifrån ställningen) och vid slutet när vinnaren har visats. */
const scoresVisible = (s: GameState) => !!s.intermission || (s.phase === 'finished' && endingDone(s)) || inJeopardy(s);

/** Finalen: lag som ännu inte avslöjats visas med poängen före finalen. */
function shownScore(s: GameState, teamId: string): number {
  const score = s.teams.find(t => t.id === teamId)?.score ?? 0;
  if (!inJeopardy(s) || s.phase !== 'revealed') return score;
  return s.finalStep?.placed.includes(teamId) ? score : score - (s.lastAwards?.[teamId] ?? 0);
}

/** Finalen: bara avslöjade lags poäng syns, så värdens skärm inte avslöjar något före TV:n. */
function shownAwards(s: GameState): Record<string, number> {
  const all = s.lastAwards ?? {};
  if (!inJeopardy(s) || s.phase !== 'revealed') return { ...all };
  return Object.fromEntries(Object.entries(all).filter(([t]) => s.finalStep?.placed.includes(t)));
}

/** Finalens avslöjande: bara det som aktuellt steg visar. Insatser och nya poäng först när lagets kuvert är öppnat. */
function finalReveal(s: GameState, step: FinalStep): FinalRevealView {
  const q = currentItem(s)?.questions?.[0];
  const place = places(s.teams);
  const before = (t: Team) => t.score - (s.lastAwards?.[t.id] ?? 0);
  return {
    stage: step.stage,
    teams: [...s.teams].sort((x, y) => before(x) - before(y) || x.name.localeCompare(y.name, 'sv')).map(t => ({
      teamId: t.id,
      answer: (q && s.texts[t.id]?.[q.id]) ?? '',
      ...(step.stage !== 'answers' ? { correct: !!q && s.judgments[t.id]?.[q.id] === 'right' } : {}),
      ...(step.placed.includes(t.id) ? { opened: { wager: s.wagers[t.id] ?? 0, before: before(t), after: t.score, place: place[t.id] } } : {}),
    })),
    ...(step.stage === 'open' ? { now: step.placed[step.placed.length - 1] } : {}),
    ...(step.stage === 'duel' ? { left: finalists(s) } : {}),
  };
}

function cardRoundsLeft(s: GameState): number {
  if (s.phase === 'finished') return 0;
  const roundOver = !!s.threadStep || (s.phase === 'revealed' && s.itemIndex + 1 >= (s.quiz.rounds[s.roundIndex]?.items.length ?? 0));
  return s.quiz.rounds.slice(s.roundIndex + (roundOver ? 1 : 0)).filter(r => !r.final).length;
}

function standings(s: GameState): Standings {
  const scored = s.teams.map(t => ({ ...t, score: shownScore(s, t.id) }));
  const now = places(scored);
  const final = s.phase === 'finished';
  const next = s.phase === 'roundIntro' ? s.quiz.rounds[s.roundIndex] : s.quiz.rounds[s.roundIndex + 1];
  const teams: StandingRow[] = scored.map(t => ({
    id: t.id, name: t.name, color: t.color, score: t.score, place: now[t.id],
    ...(t.mascot ? { mascot: t.mascot } : {}), ...(t.motto ? { motto: t.motto } : {}),
    ...(s.lastPausePlaces?.[t.id] !== undefined ? { prevPlace: s.lastPausePlaces[t.id] } : {}),
    ...(final && s.finalWagers?.[t.id] !== undefined ? { wager: s.finalWagers[t.id] } : {}),
  }));
  teams.sort((a, b) => a.place - b.place || a.name.localeCompare(b.name, 'sv'));
  return { teams, final, ...(!final && next ? { nextRoundTitle: next.title } : {}) };
}

/** Avslutningen på TV:n och i mobilerna: bara det steget visar, aldrig vem som leder före vinnarsteget. */
function endingView(s: GameState, e: Ending): EndingView {
  const { teams } = standings(s);
  const row = (id: string) => teams.filter(t => t.id === id);
  const round = s.quiz.rounds[s.roundIndex];
  const answer = round?.type === 'final' ? round.items[0]?.questions?.[0]?.answer : undefined;
  return {
    stage: e.stage,
    ...(e.stage === 'place' ? { teams: row(e.placed[e.placed.length - 1]) } : {}),
    // De sista i bokstavsordning och utan poäng, så att ordningen inte avslöjar något.
    ...(e.stage === 'duel' ? { left: finalists(s) } : {}),
    ...(e.stage === 'winner' ? { teams: teams.filter(t => t.place === 1), ...(e.song ? { song: true } : {}), ...(answer ? { answer } : {}) } : {}),
  };
}

/** Lag som har lämnat något svar på aktuell låt, oavsett grentyp. */
function answered(s: GameState): string[] {
  if (s.threadStep) return [...(s.ready ?? [])];
  const rtype = s.quiz.rounds[s.roundIndex]?.type;
  if (rtype === 'questions' || rtype === 'sack') {
    const qid = currentItem(s)?.questions?.[s.questionNo ?? 0]?.id;
    // Säcken: svar för äran (lag utan säck på spel) räknas inte – de väntar ingen på.
    return Object.keys(s.texts).filter(t => qid !== undefined && s.texts[t][qid] !== undefined && (rtype !== 'sack' || s.sack?.[t]?.honorAt !== s.itemIndex));
  }
  // Fritext sparas medan laget skriver: laget är klart först när det trycker Vi är klara (eller när svaren har stängts).
  if ((rtype === 'lyrics' || rtype === 'film' || rtype === 'thread' || rtype === 'final') && s.phase === 'answering') return [...(s.ready ?? [])].filter(t => s.texts[t]);
  return [...new Set([...Object.keys(s.answers), ...Object.keys(s.texts), ...Object.keys(s.placements)])];
}

/** Grinchens stöld på aktuell låt, innan facit: bara Grinchen själv och quizmastern vet vilket lag den gäller. */
function stealSecret(s: GameState): boolean {
  const st = s.grinch?.steal;
  return !!st && st.round === s.roundIndex && st.item === s.itemIndex && s.phase !== 'revealed' && !s.threadStep;
}

/** secret: TV:ns och de andra lagens bild (hemlig stöld före facit, hemlig Grinch). Grinchen själv och quizmastern ser allt. */
function grinchView(s: GameState, g: NonNullable<GameState['grinch']>, secret: boolean): GrinchView {
  const current = !!g.steal && g.steal.round === s.roundIndex && g.steal.item === s.itemIndex;
  const hidden = grinchSecret(s);
  const may = canSteal(s);
  return {
    ...(secret && hidden ? {} : { teamId: g.teamId }),
    hidden, shows: s.grinchShows ?? 1, heart: !!g.heart, canSteal: may, lastChance: may && lastBeforePause(s),
    ...(g.hidden && hidden ? { suspects: [...g.hidden] } : {}),
    ...(g.again ? { again: true as const } : {}),
    ...(unmaskedHere(s) ? { unmasked: true as const } : {}),
    ...(g.steal ? { steal: secret && stealSecret(s) ? { current } : { targetId: g.steal.targetId, current } } : {}),
  };
}

/** Poäng och placering vid förra pausen: det alla såg på TV:n, så inget avslöjas. */
function pauseStandings(s: GameState): Pick<GrinchView, 'pauseStandings'> {
  const scores = s.lastPauseScores;
  const placesAt = s.lastPausePlaces;
  if (!scores || !placesAt) return {};
  return { pauseStandings: Object.fromEntries(Object.entries(scores).filter(([t]) => placesAt[t] !== undefined).map(([t, score]) => [t, { score, place: placesAt[t] }])) };
}

/** Grinchen och stöldscenen som Grinchen själv och quizmastern ser dem: med det bestulna laget. */
function grinchInTheKnow(s: GameState): Pick<PublicView, 'grinch' | 'effect'> {
  const g = s.grinch;
  return {
    ...(g && !g.pending ? { grinch: { ...grinchView(s, g, false), ...pauseStandings(s) } } : {}),
    effect: s.effect && { ...s.effect },
  };
}

/** TV:ns bild. I säcken är lagens val hemliga tills alla har valt. */
export const publicView = (s: GameState): PublicView => buildView(maskSack(s));

function buildView(s: GameState): PublicView {
  const round = s.quiz.rounds[s.roundIndex];
  const item = currentItem(s);
  const type = round?.type ?? 'intro';
  const v: PublicView = {
    code: s.code,
    phase: s.phase,
    quizTitle: s.quiz.title,
    roundType: type,
    roundTitle: round?.title,
    roundNo: s.roundIndex + 1,
    roundCount: s.quiz.rounds.length,
    cardRoundsLeft: cardRoundsLeft(s),
    itemNo: type === 'timeline' ? s.itemIndex : s.itemIndex + 1,
    itemCount: type === 'timeline' ? (round?.items.length ?? 1) - 1 : round?.items.length ?? 0,
    teams: s.teams.map(t => ({ ...t, score: scoresVisible(s) ? shownScore(s, t.id) : 0 })),
    answeredTeamIds: answered(s),
    readyTeamIds: [...(s.ready ?? [])],
    ...(s.phase === 'lobby' && s.present ? { present: s.present } : {}),
    ...prizeView(s),
    answersClosesAt: s.answersClosesAt,
    buzzTeamId: s.buzz.teamId,
    buzzArtist: s.buzz.artist || undefined,
    lockedOut: [...s.buzz.lockedOut],
    timelines: structuredClone(s.timelines),
    clueGuessedTeamIds: Object.keys(s.clueGuesses ?? {}),
    clueGuessSteps: Object.fromEntries(Object.entries(s.clueGuesses ?? {}).map(([t, g]) => [t, g.step])),
    powerups: structuredClone(s.powerups),
    jokers: [...s.jokers],
    nextJokers: [...(s.nextJokers ?? [])],
    effect: s.effect && { ...s.effect },
    final: !!round?.final,
    answersOpened: !!s.answersOpened,
    scoring: round ? scoringText(round) : '',
    wageredTeamIds: round?.final ? Object.keys(s.wagers) : [],
    intermission: !!s.intermission,
    sfx: { ...s.sfx },
    undoCount: s.undoCount ?? 0,
    grinchShows: s.grinchShows ?? 0,
    revealCount: s.revealCount ?? 0,
    ...(s.video ? { video: { ...s.video } } : {}),
  };
  if (scoresVisible(s)) v.standings = standings(s);
  if (s.phase === 'finished' && s.ending) v.ending = endingView(s, s.ending);
  const g = s.grinch;
  if (g && !g.pending) v.grinch = grinchView(s, g, true);
  if (v.effect?.kind === 'steal') {
    if (stealSecret(s)) delete v.effect.targetId;
    if (grinchSecret(s)) delete v.effect.teamId;
  }
  // Ingen Grinch den här pausen, fast det har funnits en: TV:n säger varför (före första Grinchen säger den inget).
  if (s.intermission && !g && (s.grinchShows ?? 0) > 0 && s.teams.length >= 2) v.grinchAway = round?.final ? 'final' : 'tied';
  if (g?.pending && s.intermission) v.grinchWaiting = true;
  if (type === 'final' && round?.category) v.category = round.category;
  if (type === 'thread' && round && s.phase !== 'lobby' && s.phase !== 'finished') v.thread = threadView(s, round);
  // Trådens sista steg gäller ingen låt: varken fråga eller låtfacit hör dit.
  if (s.threadStep) return v;
  if (item?.questions) {
    v.questions = item.questions.map(q => ({ id: q.id, text: q.text, points: q.points, ...(type === 'questions' || type === 'sack' ? { choices: choicesFor(item.id, q) } : {}) }));
    if (type === 'questions') {
      // En fråga i taget; alla frågor först vid låtens facit.
      const no = s.questionNo ?? 0;
      v.questionNo = no + 1;
      v.questionCount = item.questions.length;
      if (s.phase === 'playing' || s.phase === 'answering' || s.phase === 'revealed') {
        v.song = { title: item.title, artist: item.artist, year: item.year };
        if (s.songIntroUntil !== undefined) v.songIntroUntil = s.songIntroUntil;
      }
      if (s.phase !== 'revealed') v.questions = v.questions.slice(no, no + 1);
      const q = item.questions[no];
      if (s.questionShown && s.phase !== 'revealed' && q) {
        const picks = Object.fromEntries(Object.entries(s.texts).filter(([, t]) => t[q.id] !== undefined).map(([teamId, t]) => [teamId, t[q.id]]));
        v.questionReveal = { questionId: q.id, answer: q.answer, picks };
      }
    }
  }
  if (type === 'film' && item?.image && (s.phase === 'playing' || s.phase === 'answering' || s.phase === 'revealed')) v.image = item.image;
  if ((type === 'film' || type === 'lyrics') && s.phase === 'playing' && s.answersOpened) v.answerTexts = structuredClone(s.texts);
  if (type === 'lyrics' && item?.lineBefore && s.phase === 'answering') v.lineBefore = item.lineBefore;
  if (type === 'sack' && round) {
    const last = s.itemIndex >= round.items.length - 1;
    v.sackLadder = round.items.map((_, i) => sackValueAt(round.settings.sackPoints, i));
    v.sackValue = v.sackLadder[s.itemIndex];
    const ghosts = sackGhosts(s);
    v.sack = Object.fromEntries(Object.entries(s.sack ?? {}).map(([t, st]) => [t, {
      pot: st.pot, status: st.status,
      ...(st.lost !== undefined ? { lost: st.lost } : {}),
      ...(s.phase === 'revealed' && st.bustAt === s.itemIndex ? { burst: true as const } : {}),
      ...(s.phase === 'revealed' && !last && st.status !== 'bust' && st.rightAt === s.itemIndex ? { canChoose: true as const } : {}),
      ...(s.phase === 'revealed' && st.choseAt === s.itemIndex ? { chose: true as const } : {}),
      ...(ghosts.includes(t) ? { ghost: true as const } : {}),
      ...(s.phase === 'revealed' && st.honorAt === s.itemIndex ? { honor: true as const } : {}),
    }]));
    if (sackPending(s).length) v.sackChoosing = true;
  }
  if (type === 'intro' && round) v.introPoints = { artistBonus: round.settings.artistBonus, wrongPenalty: round.settings.wrongPenalty };
  if (type === 'nearYear' && round) v.yearRange = { min: round.settings.sliderMin, max: round.settings.sliderMax };
  if (type === 'nearYear' && round) v.nearScale = round.settings.nearScale.map(r => ({ ...r }));
  if (type === 'timeline' && round) v.startYear = round.items[0].year;
  if (type === 'journey' && round && item?.steps && s.phase !== 'roundIntro') {
    const shown = s.phase === 'revealed' ? item.steps.length : s.clueStep + 1;
    v.clues = item.steps.slice(0, shown).map(st => st.clue);
    if (item.steps.some(st => st.image)) v.clueImages = item.steps.slice(0, shown).map(st => st.image ?? null);
    v.clueStep = s.clueStep;
    v.clueCount = item.steps.length;
    v.cluePointsNow = cluePointsAt(round.settings.cluePoints, s.clueStep);
    v.cluePoints = [...round.settings.cluePoints];
  }
  if (type === 'snippet' && round && s.phase !== 'roundIntro') {
    v.clueStep = s.clueStep;
    v.clueCount = round.settings.snippetSteps.length;
    v.cluePointsNow = cluePointsAt(round.settings.snippetPoints, s.clueStep);
    v.cluePoints = [...round.settings.snippetPoints];
    v.snippetSteps = [...round.settings.snippetSteps];
  }
  if (type === 'final' && s.phase === 'revealed') {
    const step = s.finalStep ?? { stage: 'answers', placed: [] };
    v.finalReveal = finalReveal(s, step);
    if (step.stage !== 'answers') v.finalAnswer = item?.questions?.[0]?.answer;
    return v;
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
    v.reveal.points = Object.fromEntries(Object.entries(s.lastAwards ?? {}).filter(([, p]) => p > 0));
    if (type === 'timeline') v.reveal.placements = { ...s.placements };
    if (type === 'nearYear') v.reveal.closest = closestTeams(s);
    if (type === 'questions') { const full = fullHouseTeams(s); if (full.length) v.reveal.fullHouse = full; }
    if (type === 'intro') {
      const pen = Object.entries(s.lastAwards ?? {}).filter(([, p]) => p < 0);
      if (pen.length) v.reveal.penalties = Object.fromEntries(pen);
    }
    if (s.grinchResult && (s.grinchResult.heart !== undefined || s.grinchResult.targetId)) v.reveal.grinch = { ...s.grinchResult };

    if (type === 'snippet') v.reveal.clueGuesses = structuredClone(s.clueGuesses);
    if (type === 'journey') {
      v.reveal.clueGuesses = structuredClone(s.clueGuesses);
      v.reveal.winners = Object.entries(s.clueGuesses).filter(([, g]) => g.verdict === 'right').map(([t]) => t);
    }
  }
  return v;
}

/** Korten på tråden: låtar med facit, resten är tomma. Ordet som avslöjar tråden kommer först med trådens facit. */
function threadView(s: GameState, round: Round): ThreadView {
  const known = s.threadStep || s.phase === 'revealed' ? s.itemIndex + 1 : s.phase === 'roundIntro' ? 0 : s.itemIndex;
  const shown = s.threadStep === 'shown';
  const guesses = Object.entries(s.threadGuesses ?? {});
  return {
    cards: round.items.map((it, i) => (i < known ? { title: it.title, artist: it.artist, ...(shown && it.threadWord ? { word: it.threadWord } : {}) } : null)),
    points: round.settings.threadPoints,
    ...(s.threadStep ? { step: s.threadStep } : {}),
    ...(shown ? { reveal: {
      answer: round.thread ?? '',
      guesses: Object.fromEntries(guesses.map(([t, g]) => [t, g.text])),
      right: guesses.filter(([, g]) => g.verdict === 'right').map(([t]) => t),
    } } : {}),
  };
}

function fiftyHint(s: GameState): FiftyHint | undefined {
  const item = currentItem(s);
  const type = s.quiz.rounds[s.roundIndex]?.type;
  if (!item) return undefined;
  if (type === 'questions' || type === 'sack') {
    // Flerval: de två första felaktiga alternativen i visningsordningen döljs.
    const hidden: Record<string, string[]> = {};
    const q = item.questions?.[s.questionNo ?? 0];
    if (q) hidden[q.id] = choicesFor(item.id, q).filter(c => c !== q.answer).slice(0, 2);
    return { hidden };
  }
  if (type === 'lyrics' || type === 'film') {
    const options: Record<string, [string, string]> = {};
    for (const q of item.questions ?? []) {
      if (q.wrong) options[q.id] = [q.answer, q.wrong].sort((x, y) => x.localeCompare(y, 'sv')) as [string, string];
    }
    return { options };
  }
  if (type === 'nearYear' || type === 'timeline') return { decade: Math.floor(item.year / 10) * 10 };
  if (type === 'intro' || type === 'snippet' || type === 'thread') {
    const title = item.title.trim();
    return { initials: { title: title.charAt(0).toUpperCase(), words: title.split(/\s+/).filter(Boolean).length } };
  }
  return undefined;
}

export function teamView(s: GameState, teamId: string): TeamView {
  const me = s.teams.find(t => t.id === teamId);
  if (!me) throw new Error('Okänt lag');
  const myClue = s.clueGuesses?.[teamId];
  const seen = maskSack(s, teamId);
  const finalHidden = s.quiz.rounds[s.roundIndex]?.type === 'final' && !s.finalStep?.placed.includes(teamId);
  const own = s.phase === 'finished' && s.ending?.stage === 'winner' ? standings(s).teams.find(t => t.id === teamId) : undefined;
  const award = s.phase !== 'revealed' || finalHidden ? undefined : s.lastAwards?.[teamId];
  return {
    ...buildView(seen),
    ...(s.grinch?.teamId === teamId ? grinchInTheKnow(seen) : {}),
    me: { ...me, score: scoresVisible(s) ? shownScore(s, teamId) : 0 },
    ...(award !== undefined ? { myAward: award } : {}),
    ...(own ? { myResult: { place: own.place, score: own.score } } : {}),
    ...(s.quiz.rounds[s.roundIndex]?.final ? { myMaxWager: maxWager(s, me.score) } : {}),
    myAnswer: s.answers[teamId],
    myTexts: s.texts[teamId] && { ...s.texts[teamId] },
    myPlacement: s.placements[teamId],
    ...(s.threadGuesses?.[teamId] ? { myThread: s.threadGuesses[teamId].text } : {}),
    // Domen syns i mobilen först vid facit, som för alla andra.
    ...(myClue ? { myClueGuess: s.phase === 'revealed' ? { ...myClue } : { text: myClue.text, step: myClue.step } } : {}),
    myFifty: s.fifty.includes(teamId) ? fiftyHint(s) : undefined,
    ...((s.phase === 'playing' || s.phase === 'answering') && !s.fifty.includes(teamId) && fiftyBlocked(s, teamId) ? { fiftyOff: fiftyBlocked(s, teamId) } : {}),
    ...(jokerBlocked(s, teamId) ? { jokerOff: jokerBlocked(s, teamId) } : {}),
    myWrongBuzz: s.buzz.wrong?.includes(teamId) || undefined,
    ...(s.buzz.wrong?.includes(teamId) && s.quiz.rounds[s.roundIndex]?.type === 'intro' ? { myWrongCost: wrongBuzzCost(s, teamId) } : {}),
    myWager: s.wagers[teamId],
  };
}

/** Vad nästa tryck i finalens avslöjande visar, till quizmasterns knapp. Aldrig vilket lag: skärmen kan synas i rummet. */
function finalNext(s: GameState): NonNullable<HostView['finalNext']> {
  const next = nextFinal(s);
  if (!next) return { stage: 'winner' };
  return { stage: next.stage, ...(next.stage === 'open' ? { place: places(s.teams)[next.placed[next.placed.length - 1]] } : {}) };
}

/** Vad nästa tryck i avslutningen visar, till quizmasterns knapp. */
function endingNext(s: GameState, e: Ending): NonNullable<HostView['endingNext']> {
  const next = nextEnding(s, e);
  return next.stage === 'place' ? { stage: 'place', place: places(s.teams)[next.placed[next.placed.length - 1]] } : { stage: next.stage };
}

/** Fortsätt texten: förslag på dom för varje skrivet svar som inte är dömt. */
function lyricSuggestions(s: GameState): Record<string, Record<string, Verdict>> {
  const qs = currentItem(s)?.questions ?? [];
  const out: Record<string, Record<string, Verdict>> = {};
  for (const [teamId, texts] of Object.entries(s.texts)) {
    for (const q of qs) {
      if (texts[q.id] === undefined || s.judgments[teamId]?.[q.id]) continue;
      (out[teamId] ??= {})[q.id] = lineVerdict(texts[q.id], q.answer);
    }
  }
  return out;
}

export function hostView(s: GameState): HostView {
  const item = currentItem(s);
  return {
    // Quizmastern ser lagens val i säcken direkt.
    ...buildView(s),
    ...prizeView(s, true),
    ...grinchInTheKnow(s),
    ...(s.grinch?.pending ? { grinchNext: { teamId: s.grinch.teamId, ...(s.grinch.hidden ? { hidden: [...s.grinch.hidden] } : {}), ...(s.grinch.again ? { again: true as const } : {}) } } : {}),
    teams: s.teams.map(t => ({ ...t, score: shownScore(s, t.id) })),
    awards: shownAwards(s),
    // Quizmastern ser hela ställningen även innan TV:n har visat den.
    ...(s.phase === 'finished' ? { standings: standings(s) } : {}),
    ...(s.phase === 'finished' && s.ending && !endingDone(s) ? { endingNext: endingNext(s, s.ending) } : {}),
    ...(s.phase === 'roundIntro' && s.quiz.rounds[s.roundIndex] ? { say: roundSay(s.quiz.rounds[s.roundIndex]) } : {}),
    item: item && structuredClone(item),
    answers: { ...s.answers },
    texts: structuredClone(s.texts),
    judgments: structuredClone(s.judgments),
    ...(s.quiz.rounds[s.roundIndex]?.type === 'lyrics' ? { suggestions: lyricSuggestions(s) } : {}),
    placements: { ...s.placements },
    ...(s.quiz.rounds[s.roundIndex]?.thread ? { threadKey: { answer: s.quiz.rounds[s.roundIndex].thread!, guesses: structuredClone(s.threadGuesses ?? {}) } } : {}),
    allClueGuesses: structuredClone(s.clueGuesses ?? {}),
    wagers: { ...s.wagers },
    canUndo: !!s.undo,
    ...(s.phase === 'revealed' && s.finalStep ? { finalNext: finalNext(s) } : {}),
    ...(s.phase === 'finished' ? { roundTimes: s.quiz.rounds.map((r, i) => ({ title: r.title, seconds: s.roundSeconds?.[i] ?? undefined, estimate: estimateRound(r).seconds })) } : {}),
  };
}
