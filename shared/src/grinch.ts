import type { Action, GameState } from './types';
import { currentItem, currentRound, GameError, requireTeam } from './rounds';

/**
 * Grinchen: i varje paus blir laget som ligger sist Grinchen fram till nästa paus.
 * Grinchen får stjäla en gång: välj ett lag före en låt och ta allt laget får på låten.
 * Vinner Grinchen själv en låt (ensam flest poäng) växer hjärtat: laget får låtens poäng en gång till, och stölden är förbrukad.
 */

type At = { round: number; item: number };
const here = (s: GameState): At => ({ round: s.roundIndex, item: s.itemIndex });
const same = (a: At | undefined, b: At) => !!a && a.round === b.round && a.item === b.item;

/** Laget som ligger sist, om det finns ett (minst två lag och inte alla lika). Vid delad sistaplats: först i namnordning. */
export function grinchCandidate(s: GameState): string | undefined {
  if (s.teams.length < 2 || currentRound(s)?.final) return undefined;
  const low = Math.min(...s.teams.map(t => t.score));
  if (s.teams.every(t => t.score === low)) return undefined;
  return s.teams.filter(t => t.score === low).sort((a, b) => a.name.localeCompare(b.name, 'sv'))[0].id;
}

/** Så många lag behöver Grinchen gömma sig bland: med två misstänkta vet det andra laget direkt vem det är. */
export const MIN_SUSPECTS = 3;

/**
 * Lagen som den hemliga Grinchen gömmer sig bland från andra pausen (sist först): nedre halvan, men minst tre lag
 * och aldrig ledaren. Fyra lag: alla utom ledaren. Tre lag eller färre räcker inte till en hemlighet: då blir listan tom
 * och Grinchen är öppen.
 */
export function grinchSuspects(s: GameState): string[] {
  const sorted = [...s.teams].sort((a, b) => a.score - b.score || a.name.localeCompare(b.name, 'sv'));
  const n = Math.min(s.teams.length - 1, Math.max(MIN_SUSPECTS, Math.ceil(s.teams.length / 2)));
  return n < MIN_SUSPECTS ? [] : sorted.slice(0, n).map(t => t.id);
}

/** Ett tal ur spelläget (rumskod, plats i quizet, antal Grinchar): oförutsägbart för lagen, men samma vid samma läge. */
function stateHash(s: GameState): number {
  let h = 2166136261;
  for (const c of `${s.code}|${s.roundIndex}|${s.itemIndex}|${s.grinchShows ?? 0}|${s.teams.map(t => t.score).join(',')}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

/**
 * Pausen börjar: en ny Grinch väljs (avslöjas med Släpp in Grinchen). Den förra Grinchens tid är slut.
 * Första gången blir laget som ligger sist Grinchen, öppet. Sedan – när alla vet regeln – väljs den i hemlighet
 * bland lagen i nedre halvan (minst tre lag, aldrig ledaren; med tre lag eller färre är Grinchen öppen).
 */
export function pickGrinch(s: GameState) {
  const last = grinchCandidate(s);
  const prev = s.grinch?.teamId;
  if (!last) { delete s.grinch; return; }
  const suspects = (s.grinchShows ?? 0) > 0 ? grinchSuspects(s) : [];
  if (suspects.length >= MIN_SUSPECTS) {
    // Lagen sparas i namnordning, så att listan på TV:n inte avslöjar vem som ligger sist.
    const names = new Map(s.teams.map(t => [t.id, t.name]));
    const byName = [...suspects].sort((a, b) => names.get(a)!.localeCompare(names.get(b)!, 'sv'));
    s.grinch = { teamId: suspects[stateHash(s) % suspects.length], pending: true, hidden: byName };
    return;
  }
  s.grinch = { teamId: last, pending: true, ...(prev === last ? { again: true as const } : {}) };
}

/** Är Grinchen hemlig just nu (vald i hemlighet och inte avslöjad än)? */
export const grinchSecret = (s: GameState) => !!s.grinch?.hidden && !s.grinch.unmasked;

/** Avslöjades den hemliga Grinchen på aktuell låt? (Banderollen säger det bara då.) */
export const unmaskedHere = (s: GameState) => same(s.grinch?.unmasked, here(s));

/** Sista låten före nästa paus (eller finalen, eller quizets slut): Grinchen har inte många chanser kvar. */
export function lastBeforePause(s: GameState): boolean {
  const round = currentRound(s);
  if (!round || s.itemIndex < round.items.length - 1) return false;
  const next = s.quiz.rounds[s.roundIndex + 1];
  return !next || !!next.final || !!next.pauseBefore;
}

/** Grinchen visas för alla. På en låt som redan har facit gör den inget förrän nästa låt. */
export function showGrinch(s: GameState) {
  const g = s.grinch;
  if (!g?.pending) return;
  delete g.pending;
  if (s.phase === 'revealed') g.after = here(s);
  s.grinchShows = (s.grinchShows ?? 0) + 1;
}

/** Varför Grinchen inte kan stjäla just nu (undefined = kan). */
function stealBlocked(s: GameState): string | undefined {
  const g = s.grinch;
  if (!g || g.pending) return 'Ni är inte Grinchen';
  if (g.heart) return 'Ert hjärta har vuxit – Grinchen stjäl inte längre';
  if (g.steal) return 'Ni har redan stulit en gång';
  if (currentRound(s)?.final) return 'Grinchen stjäl inte i finalen';
  if (s.intermission) return 'Pausen pågår';
  if (s.threadStep) return 'Grinchen stjäl inte den röda tråden';
  if (!['roundIntro', 'playing', 'answering'].includes(s.phase)) return `Går inte just nu (fas: ${s.phase})`;
  // Flervalet: när första svaret visats vet alla vem som kan.
  if (currentRound(s)?.type === 'questions' && ((s.questionNo ?? 0) > 0 || s.questionShown)) return 'Stöld väljs innan låtens första svar visas';
  if (!currentItem(s)) return 'Ingen låt att stjäla på';
  if (same(g.after, here(s))) return 'Vänta till nästa låt';
  return undefined;
}

/** Kan Grinchen stjäla på aktuell låt? */
export const canSteal = (s: GameState) => !stealBlocked(s);

/** Grinchen väljer laget den stjäl från på aktuell låt. */
export function grinchSteal(s: GameState, a: Extract<Action, { type: 'grinchSteal' }>) {
  const g = s.grinch;
  requireTeam(s, a.teamId);
  if (!g || g.pending || g.teamId !== a.teamId) throw new GameError('Ni är inte Grinchen');
  const why = stealBlocked(s);
  if (why) throw new GameError(why);
  const target = a.targetId;
  if (!target || !s.teams.some(t => t.id === target)) throw new GameError('Välj ett lag att stjäla från');
  if (target === a.teamId) throw new GameError('Ni kan inte stjäla från er själva');
  g.steal = { targetId: target, ...here(s) };
  s.effect = { id: (s.effect?.id ?? 0) + 1, kind: 'steal', teamId: a.teamId, targetId: target };
}

/** Lagens poäng på aktuell låt, utan Grinchens tillägg. */
function itemPoints(s: GameState): Record<string, number> {
  if (currentRound(s)?.type === 'journey') {
    return Object.fromEntries(Object.entries(s.clueGuesses ?? {}).filter(([, g]) => g.verdict === 'right').map(([t, g]) => [t, g.points ?? 0]));
  }
  return { ...(s.lastAwards ?? {}) };
}


/**
 * Räknar Grinchens stöld och hjärta på aktuell låt och justerar poängen med skillnaden mot förra räkningen.
 * Körs efter varje action, så att dömning efter facit (och buzz och resmål, som ger poäng vid domen) räknas om.
 */
export function settleGrinch(s: GameState) {
  const g = s.grinch;
  if (s.phase !== 'revealed' || s.threadStep || !g || g.pending || currentRound(s)?.final) return;
  const at = here(s);
  if (same(g.after, at)) return;
  const had = s.grinchResult;
  if (had && had.teamId !== g.teamId) return;

  const pts = itemPoints(s);
  const mine = pts[g.teamId] ?? 0;
  const want: NonNullable<GameState['grinchResult']> = { teamId: g.teamId };
  const heartHere = !g.heart || same(g.heart, at);
  // Bara en ensam vinst: på en lätt låt där flera lag delar toppen ska hjärtat inte äta upp stölden.
  const wins = mine > 0 && Object.entries(pts).every(([t, p]) => t === g.teamId || p < mine);
  if (heartHere && wins) {
    want.heart = mine;
    g.heart = at;
  } else {
    if (same(g.heart, at)) delete g.heart;
    if (same(g.steal, at)) {
      want.targetId = g.steal!.targetId;
      want.stolen = Math.max(pts[want.targetId] ?? 0, 0);
    }
  }

  const grinch = requireTeam(s, g.teamId);
  grinch.score += (want.heart ?? 0) - (had?.heart ?? 0) + (want.stolen ?? 0) - (had?.stolen ?? 0);
  // Den hemliga Grinchen syns vid facit på låten där den slog till (eller vann); Ångra tar tillbaka det med resten.
  if (g.hidden && (want.heart !== undefined || want.targetId)) g.unmasked ??= at;
  else if (g.hidden && same(g.unmasked, at)) delete g.unmasked;
  if (had?.targetId) requireTeam(s, had.targetId).score += had.stolen ?? 0;
  if (want.targetId) requireTeam(s, want.targetId).score -= want.stolen ?? 0;
  s.grinchResult = want;
}

/** Grinchens utfall på en låt, som det visas vid facit. */
export interface GrinchOutcome { teamId: string; heart?: number; targetId?: string; stolen?: number }

/** Ett lags poäng på en låt, uppdelat: egna poäng, vad Grinchen tog, vad Grinchen fick, och vad laget fick totalt. */
export interface ItemNet {
  /** poängen laget fick på låten (före stölden) */
  own: number;
  /** poängen Grinchen tog från laget */
  stolen: number;
  /** Grinchen: poängen den stal från ett annat lag */
  loot: number;
  /** Grinchen: extrapoängen när hjärtat växte */
  heart: number;
  /** det laget faktiskt fick på låten: own − stolen + loot + heart */
  net: number;
}

/**
 * Vad laget faktiskt fick på låten, efter Grinchen. Facit visar netto, så att ett bestulet lag inte ser "+3"
 * medan ställningen står still, och Grinchen inte ser "Inga poäng" när den just stal.
 */
export function itemNet(grinch: GrinchOutcome | undefined, teamId: string, own: number): ItemNet {
  const stolen = grinch?.targetId === teamId ? grinch.stolen ?? 0 : 0;
  const isGrinch = grinch?.teamId === teamId;
  const loot = isGrinch ? grinch.stolen ?? 0 : 0;
  const heart = isGrinch ? grinch.heart ?? 0 : 0;
  return { own, stolen, loot, heart, net: own - stolen + loot + heart };
}
