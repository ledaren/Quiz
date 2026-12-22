import { POWERUP_KINDS, type Action, type GameState, type Powerups, type Quiz } from './types';
import { validateQuiz } from './quiz';
import { allJudged, currentItem, currentRound, GameError, jokerFactor, LATE_TEXT_MS, refundNextJoker, requirePhase, requireTeam, resetItemState, RULES, inSack, endThread, keepThreadGuesses, revealThread, startThreadStep } from './rounds';
import { everyoneAnswered } from './rounds/questions';
import { maxWager } from './rounds/final';
import { handlePowerup } from './powerups';
import { places } from './places';
import { youtubeId } from './youtube';
import { endingDone, nextEnding, nextFinal } from './ending';
import { PRESENT_SKIP_MS, presentDropAt } from './mascots';
import { logItem, logPause, prizesReady } from './prizes';
import { grinchSteal, pickGrinch, settleGrinch, showGrinch } from './grinch';

export { GameError, currentItem, MIN_YEAR, MAX_YEAR, cluePointsAt, snippetStepCount, THREAD_MS } from './rounds';
export const MAX_TEAMS = 5;
export { grinchCandidate } from './grinch';
/** Det enda som går medan pausen pågår. */
const INTERMISSION_ACTIONS = new Set<Action['type']>(['endIntermission', 'revealGrinch', 'adjustScore', 'join', 'setConnected', 'closeVideo', 'setSfx', 'undo']);
/** Quizmasterns spelsteg som Ångra kan ta tillbaka. */
const UNDOABLE = new Set<Action['type']>(['startRound', 'play', 'openAnswers', 'closeAnswers', 'reveal', 'next', 'adjustScore',
  'judgeBuzz', 'judgeText', 'nextClue', 'judgeClue', 'judgeThread', 'startIntermission', 'endIntermission', 'revealGrinch', 'nextFinal', 'nextEnding', 'showAnswer', 'nextQuestion']);
/** Spelsteg som stänger en video som visas. */
const CLEARS_VIDEO = new Set<Action['type']>(['play', 'openAnswers', 'nextQuestion', 'reveal', 'next', 'startIntermission', 'startRound']);

export function createGame(code: string, quiz: Quiz): GameState {
  return {
    code, quiz, teams: [], phase: 'lobby', roundIndex: 0, itemIndex: 0,
    answers: {}, texts: {}, judgments: {}, buzz: { lockedOut: [] }, clueStep: 0, questionNo: 0, clueGuesses: {}, timelines: {}, placements: {},
    powerups: {}, jokers: [], fifty: [], wagers: {},
    sfx: { on: true, volume: 2 },
  };
}

/** Fyller i fält som saknas i state sparat av en äldre version (t.ex. fas 1). */
export function normalizeState(old: GameState): GameState {
  const fresh = createGame(old.code, validateQuiz(old.quiz));
  const s: GameState = { ...fresh, ...old, quiz: fresh.quiz, buzz: old.buzz ?? fresh.buzz };
  s.sfx = old.sfx ?? fresh.sfx;
  // Rum sparade mitt i det gamla avslöjandet (lag för lag) börjar om från lagens svar.
  if (s.phase === 'revealed' && currentRound(s)?.type === 'final') s.finalStep ??= { stage: 'answers', placed: [] };
  // Bara power-ups som finns kvar: rum sparade före en borttagning (blockeraren) får den rensad.
  s.powerups = {};
  for (const [id, left] of Object.entries(old.powerups ?? {})) {
    s.powerups[id] = Object.fromEntries(POWERUP_KINDS.map(k => [k, left[k] ?? 0])) as Powerups;
  }
  for (const t of s.teams) s.powerups[t.id] ??= { ...s.quiz.powerups };
  delete (s as Partial<Record<'blocked', unknown>>).blocked;
  return s;
}

/** Utdelning för aktuell låt vid facit, med jokern tillämpad. */
export function computeAwards(s: GameState): Record<string, number> {
  const rules = rulesFor(s);
  if (currentRound(s)?.final && rules.fraction) {
    // Final: insatsen ersätter rundans poäng. Inget rätt = −insats, annars insats × andel (avrundat till 0,5).
    const out: Record<string, number> = {};
    for (const t of s.teams) {
      const w = s.wagers[t.id] ?? 0;
      if (!w) continue;
      const f = rules.fraction(s, t.id);
      out[t.id] = f > 0 ? Math.round(w * f * 2) / 2 : -w;
    }
    return out;
  }
  const raw = rules.score(s);
  if (rules.countsJoker) return raw;
  // Jokern dubblar vinster, inte avdrag (en fel buzz i introt kostar lika mycket med joker).
  return Object.fromEntries(Object.entries(raw).map(([t, p]) => [t, p > 0 ? p * jokerFactor(s, t) : p]));
}

/** Räknar om facit-utdelningen och justerar poängen med skillnaden (dömning efter facit). */
export function rescore(s: GameState) {
  const before = s.lastAwards ?? {};
  const after = computeAwards(s);
  for (const t of new Set([...Object.keys(before), ...Object.keys(after)])) {
    requireTeam(s, t).score += (after[t] ?? 0) - (before[t] ?? 0);
  }
  s.lastAwards = after;
}

/** Låten som ska spelas just nu: aktuellt steg i Vart är vi på väg, annars låtens egen. */
export function playbackFor(s: GameState): { uri?: string; startMs: number } {
  const item = currentItem(s);
  if (currentRound(s)?.type === 'journey') {
    const step = item?.steps?.[s.clueStep];
    return { uri: step?.spotifyUri, startMs: step?.startMs ?? 0 };
  }
  return { uri: item?.spotifyUri, startMs: item?.startMs ?? 0 };
}

const rulesFor = (s: GameState) => RULES[currentRound(s)?.type ?? 'intro'];

/** Nollställer rundans state och kör grentypens startlogik (t.ex. tidslinjens startkort). */
function beginRound(s: GameState) {
  s.phase = 'roundIntro';
  s.itemIndex = 0;
  s.timelines = {};
  s.jokers = [];
  delete s.prizes;
  endThread(s);
  resetItemState(s);
  rulesFor(s).onRoundStart?.(s);
}

/** Minsta svarstid kvar när Ångra öppnar svaren igen. */
export const UNDO_MIN_ANSWER_MS = 10_000;

/** Återställer läget före senaste spelsteget; lag, anslutningar, ljud och video behålls. */
function undoLast(s: GameState, now: number): GameState {
  if (!s.undo) throw new GameError('Inget att ångra');
  const count = (s.undoCount ?? 0) + 1;
  if (s.undoOf === 'adjustScore') {
    // En poängjustering ångras genom att bara poängen återställs; lagens svar efter den står kvar.
    const r = structuredClone(s);
    for (const t of r.teams) t.score = s.undo.teams.find(x => x.id === t.id)?.score ?? t.score;
    delete r.undo; delete r.undoOf;
    r.undoCount = count;
    return r;
  }
  const r = structuredClone(s.undo);
  // När quizet är slut är låtens svar och insatser redan rensade: då gäller de sparade.
  if (s.undoOf !== 'openAnswers' && s.phase !== 'finished' && !s.threadStep === !r.threadStep && r.roundIndex === s.roundIndex && r.itemIndex === s.itemIndex) {
    // Samma låt: lagens egna svar och power-ups efter steget står kvar. Bara "Öppna för svar" tar dem med sig.
    Object.assign(r, structuredClone({
      answers: s.answers, texts: s.texts, placements: s.placements, wagers: s.wagers,
      powerups: s.powerups, jokers: s.jokers, nextJokers: s.nextJokers, fifty: s.fifty, effect: s.effect,
    }));
    // Flervalsdomarna räknas fram ur svaren, så de följer med svaren.
    if (currentRound(s)?.type === 'questions') r.judgments = structuredClone(s.judgments);
    // Gissningar som lämnats efter steget står kvar med sitt steg; de som fanns innan tas från snapshotet (utan ångrad dom).
    for (const [t, g] of Object.entries(s.clueGuesses ?? {})) if (!r.clueGuesses?.[t]) (r.clueGuesses ??= {})[t] = structuredClone(g);
    // Grinchens stöld är lagets eget val, som svaren.
    if (r.grinch && s.grinch?.steal && r.grinch.teamId === s.grinch.teamId && !r.grinch.pending) r.grinch.steal = { ...s.grinch.steal };
  }
  if (r.roundIndex === s.roundIndex) keepThreadGuesses(r, s);
  // Trådens sista steg: lag som tryckt Klar är fortfarande klara.
  if (s.threadStep && r.threadStep) r.ready = s.ready;
  r.sfx = s.sfx;
  // Quizet ändras bara när quizmastern väljer väntemusik; det valet ska inte ångras på köpet.
  r.quiz = s.quiz;
  r.videoSeq = s.videoSeq;
  if (s.revealCount !== undefined) r.revealCount = s.revealCount;
  if (s.video) r.video = s.video; else delete r.video;
  for (const t of r.teams) {
    const cur = s.teams.find(x => x.id === t.id);
    if (!cur) continue;
    Object.assign(t, { connected: cur.connected, name: cur.name, color: cur.color });
    // Maskot och motto är lagets egna val, som namnet.
    if (cur.mascot) t.mascot = cur.mascot; else delete t.mascot;
    if (cur.motto) t.motto = cur.motto; else delete t.motto;
  }
  for (const t of s.teams) {
    if (r.teams.some(x => x.id === t.id)) continue;
    r.teams.push({ ...t, score: t.score });
    r.powerups[t.id] = { ...s.powerups[t.id] };
    // Laget gick med efter steget: det behöver rundans startläge (startkort, säck), som när det gick med.
    if (r.phase !== 'lobby' && r.phase !== 'finished') rulesFor(r).onJoin?.(r, t.id);
  }
  if (r.phase === 'answering' && (r.answersClosesAt ?? 0) <= now) {
    r.phase = 'playing';
    r.answersClosesAt = undefined;
  } else if (r.phase === 'answering' && r.answersClosesAt !== undefined) {
    // Svaren stängdes för tidigt och öppnas igen: lagen ska hinna svara, inte bara se några sekunder ticka bort.
    r.answersClosesAt = Math.max(r.answersClosesAt, now + UNDO_MIN_ANSWER_MS);
  }
  r.undoCount = count;
  delete r.undo; delete r.undoOf;
  return r;
}

/** Facit: poängen delas ut och låten avslöjas. */
function doReveal(s: GameState) {
  const rules = rulesFor(s);
  const isJeopardy = currentRound(s)?.type === 'final';
  if (isJeopardy && !allJudged(s)) throw new GameError('Döm alla svar först');
  if (isJeopardy) s.finalStep = { stage: 'answers', placed: [] };
  const awards = computeAwards(s);
  if (currentRound(s)?.final) rules.score(s); // sidoeffekter, t.ex. tidslinjens kort
  for (const [teamId, pts] of Object.entries(awards)) requireTeam(s, teamId).score += pts;
  s.lastAwards = awards;
  if (currentRound(s)?.final) {
    s.finalWagers = { ...(s.finalWagers ?? {}) };
    for (const [t, w] of Object.entries(s.wagers)) s.finalWagers[t] = (s.finalWagers[t] ?? 0) + w;
  }
  s.answersClosesAt = undefined;
  s.revealCount = (s.revealCount ?? 0) + 1;
  s.phase = 'revealed';
}

/** Låt + följdfrågor: så länge visas låten stort innan första frågan kommer. */
export const SONG_INTRO_MS = 4000;

/** Grentyper som rättas av sig själva: när svaren stängs går spelet direkt vidare till facit. */
const SELF_SCORING = new Set(['nearYear', 'timeline', 'sack']);

/** Stänger svaren går spelet vidare vid stängning (av tiden, när alla svarat eller av quizmastern)? */
export function closeLeadsOn(s: GameState): boolean {
  const type = currentRound(s)?.type ?? '';
  return type === 'questions' || SELF_SCORING.has(type);
}

/**
 * Svarsfönstret stängs (tiden ute, alla har svarat eller quizmastern stänger). Flödet går vidare av sig självt:
 * flervalet visar svaret (efter låtens sista fråga också poängen), årtal och tidslinje går till facit. Fritext väntar på quizmasterns dom (Visa facit).
 */
function closeWindow(s: GameState, now?: number) {
  s.answersClosesAt = undefined;
  const type = currentRound(s)?.type ?? '';
  if (type === 'questions') {
    showQuestionAnswer(s);
  } else if (SELF_SCORING.has(type)) {
    doReveal(s);
  } else {
    s.phase = 'playing';
    // Lagens sista tangenttryckningar är kanske på väg.
    if (now !== undefined) s.lateTextsUntil = now + LATE_TEXT_MS;
  }
}

/** Låt + följdfrågor: svaret på frågan visas. Efter låtens sista fråga kommer poängen i samma stund, utan egen sammanfattning. */
function showQuestionAnswer(s: GameState) {
  s.questionShown = true;
  s.answersClosesAt = undefined;
  delete s.songIntroUntil;
  const last = (s.questionNo ?? 0) >= (currentItem(s)?.questions?.length ?? 1) - 1;
  if (last) doReveal(s);
  else s.phase = 'playing';
}

/** Flerval: ett lag som tappar anslutningen kan vara det sista som fattades – då stängs frågan direkt. */
function closeIfEveryoneAnswered(s: GameState) {
  if (s.phase !== 'answering' || !everyoneAnswered(s)) return;
  closeWindow(s);
}

function openAnswers(s: GameState, now: number) {
  s.phase = 'answering';
  delete s.lateTextsUntil;
  s.answersOpened = true;
  s.answersClosesAt = now + currentRound(s)!.settings.answerSeconds * 1000;
}

/** Närmast året, Tidslinjen, Låt + följdfrågor, Gissa filmen, Röda tråden och Tomtesäcken: svaren (första frågan) öppnas när låten (frågan, bilden) börjar, så att lagen kan gissa medan de lyssnar. Kräver serverns klocka (now). */
function openOnPlay(s: GameState, now: number | undefined) {
  const round = currentRound(s);
  if (now === undefined) return;
  if (round?.type !== 'sack' && !((round?.type === 'nearYear' || round?.type === 'timeline' || round?.type === 'questions' || round?.type === 'film' || round?.type === 'thread') && round.settings.openOnPlay)) return;
  openAnswers(s, now);
  if (round?.type === 'questions') {
    // Låten presenteras först. Svarstiden räknas från att frågan syns.
    s.songIntroUntil = now + SONG_INTRO_MS;
    s.answersClosesAt = s.answersClosesAt! + SONG_INTRO_MS;
  }
}

/** Paus med ställning: Grinchen väljs (och visas när quizmastern släpper in den). */
function startPause(s: GameState, now?: number) {
  s.intermission = true;
  if (s.roundClock && now !== undefined) s.roundClock.pausedAt = now;
  pickGrinch(s);
}

/** Rundans klocka: pausen räknas inte. Utan tid (t.ex. i tester) mäts ingenting. */
function startClock(s: GameState, now?: number) {
  if (now === undefined) { delete s.roundClock; return; }
  s.roundClock = { startedAt: now };
}
function stopClock(s: GameState, now?: number) {
  if (s.roundClock && now !== undefined) {
    const secs = Math.round((now - s.roundClock.startedAt) / 1000);
    (s.roundSeconds ??= [])[s.roundIndex] = Math.max(secs, 0);
  }
  delete s.roundClock;
}

/** Ren reducer: returnerar nytt state, kastar GameError vid otillåten action. */
export function applyAction(prev: GameState, a: Action): GameState {
  const s = reduce(prev, a);
  settleGrinch(s);
  return s;
}

function reduce(prev: GameState, a: Action): GameState {
  const s = structuredClone(prev);
  const rules = rulesFor(s);
  if (s.intermission && !INTERMISSION_ACTIONS.has(a.type)) throw new GameError('Pausen pågår – tryck Fortsätt först');
  // "Spela igen" ändrar inget i spelet och får inte ersätta steget som ska kunna ångras.
  // En automatisk stängning som bara stänger går inte att ångra till något vettigt; en som går vidare (facit, svaret) går.
  if (UNDOABLE.has(a.type) && !(a.type === 'closeAnswers' && a.auto && !closeLeadsOn(prev)) && !(a.type === 'play' && prev.phase !== 'roundIntro')) {
    const snap = structuredClone(prev);
    delete snap.undo; delete snap.undoOf;
    s.undo = snap;
    s.undoOf = a.type;
  }
  if (CLEARS_VIDEO.has(a.type)) delete s.video;
  switch (a.type) {
    case 'showVideo': {
      requirePhase(s, 'roundIntro', 'playing', 'revealed');
      if (currentRound(s)?.type === 'journey' && s.phase !== 'revealed') throw new GameError('I Vart är vi på väg visas videon efter facit');
      const link = currentItem(s)?.video;
      const id = link ? youtubeId(link) : undefined;
      if (!id) throw new GameError('Den här låten har ingen video');
      s.videoSeq = (s.videoSeq ?? 0) + 1;
      s.video = { id: s.videoSeq, youtubeId: id };
      return s;
    }
    case 'undo':
      return undoLast(s, a.now);
    case 'present': {
      // Lagpresentationen: quizmastern väljer vad TV:n visar, och tiden räknas från valet.
      requirePhase(s, 'lobby');
      if (!s.teams.length) throw new GameError('Inga lag att presentera än');
      const isTeam = s.teams.some(t => t.id === a.show);
      if (!isTeam && a.show !== 'host' && a.show !== 'lineup') throw new GameError('Laget finns inte');
      if (s.present?.show === a.show) return s;
      s.present = { show: a.show, at: a.now, ...(isTeam && s.present?.show === 'host' ? { opening: true } : {}) };
      return s;
    }
    case 'prizes':
      if (!prizesReady(s)) throw new GameError('Priserna delas ut före finalen');
      if (!['title', 'lineup', 'done'].includes(a.show)) requireTeam(s, a.show);
      if (s.prizes?.show !== a.show) s.prizes = { show: a.show, at: a.now };
      return s;
    case 'presentDrop':
      // Servern har hört var i låten Spotify är. Är quizmastern redan inne ändras inget.
      if (s.present?.show === 'host' && a.now < presentDropAt(s.present)) {
        s.present.dropAt = Math.max(a.dropAt, a.now);
        if (a.drums) s.present.drums = true;
      }
      return s;
    case 'presentHit':
      if (s.present?.show === 'host' && a.now < presentDropAt(s.present)) s.present.dropAt = Math.min(presentDropAt(s.present), a.now + PRESENT_SKIP_MS);
      return s;
    case 'setSfx':
      if (typeof a.on !== 'boolean' || ![1, 2, 3].includes(a.volume)) throw new GameError('Ogiltig ljudinställning');
      s.sfx = { on: a.on, volume: a.volume };
      return s;
    case 'closeVideo':
      if (a.videoId === undefined || a.videoId === s.video?.id) delete s.video;
      return s;
    case 'startIntermission':
      requirePhase(s, 'roundIntro', 'playing', 'revealed');
      if (s.intermission) throw new GameError('Pausen pågår redan');
      startPause(s, a.now);
      return s;
    case 'revealGrinch':
      if (!s.intermission) throw new GameError('Grinchen kommer bara i pausen');
      if (!s.grinch?.pending) throw new GameError('Ingen Grinch att släppa in');
      showGrinch(s);
      return s;
    case 'grinchSteal':
      if (s.intermission) throw new GameError('Pausen pågår');
      grinchSteal(s, a);
      return s;
    case 'endIntermission':
      if (!s.intermission) throw new GameError('Ingen paus pågår');
      s.lastPausePlaces = places(s.teams);
      logPause(s);
      s.lastPauseScores = Object.fromEntries(s.teams.map(t => [t.id, t.score]));
      delete s.intermission;
      if (s.roundClock?.pausedAt !== undefined && a.now !== undefined) {
        s.roundClock.startedAt += a.now - s.roundClock.pausedAt;
      }
      if (s.roundClock) delete s.roundClock.pausedAt;
      // Quizmastern hoppade över entrén: Grinchen gäller ändå.
      showGrinch(s);
      return s;
    case 'join': {
      const existing = s.teams.find(t => t.id === a.teamId);
      const looks = { ...(a.mascot ? { mascot: a.mascot } : {}), ...(a.motto ? { motto: a.motto } : {}) };
      if (existing) {
        Object.assign(existing, { name: a.name, color: a.color, connected: true }, looks);
        if (!a.motto) delete existing.motto;
      } else {
        if (s.teams.length >= MAX_TEAMS) throw new GameError(`Max ${MAX_TEAMS} lag`);
        s.teams.push({ id: a.teamId, name: a.name, color: a.color, ...looks, score: 0, connected: true });
        s.powerups[a.teamId] = { ...s.quiz.powerups };
        if (s.phase !== 'lobby' && s.phase !== 'finished') rules.onJoin?.(s, a.teamId);
      }
      return s;
    }
    case 'setConnected':
      requireTeam(s, a.teamId).connected = a.connected;
      closeIfEveryoneAnswered(s);
      return s;
    case 'startRound':
      requirePhase(s, 'lobby', 'roundIntro');
      if (s.phase === 'lobby') startClock(s, a.now);
      beginRound(s);
      return s;
    case 'play':
      requirePhase(s, 'roundIntro', 'playing', 'buzzed', 'answering', 'revealed');
      if (s.phase === 'roundIntro') {
        s.phase = 'playing';
        openOnPlay(s, a.now);
      }
      return s;
    case 'openAnswers':
      requirePhase(s, 'playing');
      if (!rules.usesAnswerWindow) throw new GameError('Den här rundtypen har inget svarsfönster');
      if (s.questionShown) throw new GameError('Svaret på frågan visas redan – gå till nästa fråga');
      openAnswers(s, a.now);
      return s;
    case 'closeAnswers':
      requirePhase(s, 'answering');
      closeWindow(s, a.now);
      return s;
    case 'showAnswer':
      requirePhase(s, 'playing', 'answering');
      if (currentRound(s)?.type !== 'questions') throw new GameError('Går bara i Låt + följdfrågor');
      if (s.questionShown) throw new GameError('Svaret visas redan');
      showQuestionAnswer(s);
      return s;
    case 'nextQuestion':
      requirePhase(s, 'playing');
      if (currentRound(s)?.type !== 'questions') throw new GameError('Går bara i Låt + följdfrågor');
      if (!s.questionShown) throw new GameError('Visa svaret först');
      if ((s.questionNo ?? 0) >= (currentItem(s)?.questions?.length ?? 1) - 1) throw new GameError('Det finns ingen fler fråga');
      s.questionNo = (s.questionNo ?? 0) + 1;
      s.questionShown = false;
      s.fifty = [];
      openAnswers(s, a.now);
      return s;
    case 'reveal':
      // Introt: en buzz som väntar på dom avgörs med Rätt eller Fel, inte med facit.
      requirePhase(s, 'playing', 'answering');
      if (s.threadStep) revealThread(s);
      else doReveal(s);
      return s;
    case 'nextFinal': {
      requirePhase(s, 'revealed');
      if (currentRound(s)?.type !== 'final') throw new GameError('Går bara i finalen');
      const step = nextFinal(s);
      // Vinnaren kommer med next, aldrig som ett eget steg här.
      if (!step) throw new GameError('Bara vinnaren är kvar att visa');
      s.finalStep = step;
      return s;
    }
    case 'next': {
      requirePhase(s, 'revealed');
      const final = currentRound(s)?.type === 'final';
      if (final && nextFinal(s)) throw new GameError('Avslöja alla lag först');
      const over = rules.roundOver?.(s) ?? false;
      logItem(s);
      resetItemState(s);
      const round = currentRound(s)!;
      const goesOn = s.itemIndex + 1 < round.items.length && !over;
      // Jokrarna gäller en låt: de som togs vid facit börjar gälla nu. Säcken kan ha spruckit efter en ångrad fråga.
      for (const t of [...(s.nextJokers ?? [])]) if (!goesOn || (round.type === 'sack' && !inSack(s, t))) refundNextJoker(s, t);
      s.jokers = s.nextJokers ?? [];
      delete s.nextJokers;
      // Röda tråden: efter sista låten får lagen en sista chans på tråden.
      if (round.type === 'thread' && !goesOn && !s.threadStep) {
        startThreadStep(s, a.now);
        return s;
      }
      if (!goesOn) endThread(s);
      if (goesOn) {
        s.itemIndex++;
        s.phase = 'playing';
        openOnPlay(s, a.now);
      } else if (s.roundIndex + 1 < s.quiz.rounds.length) {
        stopClock(s, a.now);
        s.roundIndex++;
        beginRound(s);
        startClock(s, a.now);
        // Körschemat: pausen före rundan kommer av sig själv.
        if (currentRound(s)?.pauseBefore) startPause(s, a.now);
      } else {
        stopClock(s, a.now);
        s.phase = 'finished';
        // Efter finalen har alla andra lag redan haft sin stund: rakt på vinnaren.
        s.ending = final && s.teams.length ? { stage: 'winner', placed: [] } : nextEnding(s);
        if (s.ending.stage === 'winner' && a.song) s.ending.song = true;
      }
      return s;
    }
    case 'nextEnding':
      requirePhase(s, 'finished');
      if (endingDone(s)) throw new GameError('Slutställningen visas redan');
      s.ending = nextEnding(s, s.ending);
      if (s.ending.stage === 'winner' && a.song) s.ending.song = true;
      return s;
    case 'adjustScore':
      requireTeam(s, a.teamId).score += a.delta;
      return s;
    case 'placeWager': {
      // Jeopardy: man satsar på kategorin, så insatsen låses när frågan visas.
      if (currentRound(s)?.type === 'final' && s.phase !== 'roundIntro') throw new GameError('Insatsen är låst – frågan visas redan');
      requirePhase(s, 'roundIntro', 'playing');
      if (!currentRound(s)?.final) throw new GameError('Satsning finns bara i finalen');
      if (s.answersOpened) throw new GameError('Insatsen är låst – svaren har redan öppnats');
      const max = maxWager(s, requireTeam(s, a.teamId).score);
      if (!Number.isInteger(a.amount) || a.amount < 0 || a.amount > max) throw new GameError(`Satsa mellan 0 och ${max}`);
      s.wagers[a.teamId] = a.amount;
      return s;
    }
    case 'usePowerup':
      handlePowerup(s, a);
      return s;
    default:
      if (!currentItem(s) || !rules.handle(s, a)) throw new GameError('Går inte i den här rundan');
      if ((a.type === 'judgeText' || (a.type === 'judgeClue' && (currentRound(s)?.type === 'snippet' || currentRound(s)?.type === 'journey'))) && s.phase === 'revealed') rescore(s);
      // Introt: rätt dom på en buzz är facit.
      if (a.type === 'judgeBuzz' && a.correct) doReveal(s);
      // Tomtesäcken: när sista laget i säcken har svarat kommer svaret direkt.
      if (a.type === 'submitTexts' && currentRound(s)?.type === 'sack') closeIfEveryoneAnswered(s);
      return s;
  }
}
