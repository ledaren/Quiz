import type { GameState } from '../types';
import { currentItem, currentRound, GameError, jokerFactor, refundNextJoker, requirePhase, requireTeam, type RoundRules } from './common';
import { questionRules } from './questions';

/** Vad fråga nummer `index` (0-baserad) lägger i säcken; frågor bortom listan får det sista värdet. */
export function sackValueAt(points: number[], index: number): number {
  return points[Math.min(index, points.length - 1)] ?? 0;
}

/** Så länge lagen har på sig att välja stanna eller fortsätta, räknat från facit (inklusive trumvirveln på TV:n). */
export const SACK_CHOICE_MS = 11_500;
/** Ett val som når servern strax efter tiden räknas ändå. */
const SACK_CHOICE_GRACE_MS = 750;

const isLast = (s: GameState) => s.itemIndex >= (currentRound(s)?.items.length ?? 1) - 1;

/** Lag som fortfarande har säcken på spel. */
export const inSack = (s: GameState, teamId: string) => s.sack?.[teamId]?.status === 'in';

/** Laget tar hem potten: poängen läggs till direkt och räknas som lagets poäng på frågan. */
function bank(s: GameState, teamId: string) {
  const st = s.sack![teamId];
  requireTeam(s, teamId).score += st.pot;
  // En joker på nästa fråga gör ingen nytta när laget stannar.
  refundNextJoker(s, teamId);
  st.status = 'stayed';
  st.banked = st.pot;
  s.lastAwards = { ...(s.lastAwards ?? {}), [teamId]: st.pot };
}

/** Laget fortsätter: potten som togs hem ställs på spel igen. */
function unbank(s: GameState, teamId: string) {
  const st = s.sack![teamId];
  requireTeam(s, teamId).score -= st.banked ?? 0;
  st.status = 'in';
  delete st.banked;
  const { [teamId]: _gone, ...rest } = s.lastAwards ?? {};
  s.lastAwards = rest;
}

/**
 * Tomtesäcken: en stege av flervalsfrågor. Rätt svar lägger frågans värde i säcken, och laget tar hem potten
 * – om det inte väljer att fortsätta. Fel (eller inget) svar på en fråga laget har på spel tömmer säcken.
 */
export const sackRules: RoundRules = {
  countsJoker: true,
  usesAnswerWindow: true,
  onRoundStart(s) {
    s.sack = Object.fromEntries(s.teams.map(t => [t.id, { pot: 0, status: 'in' as const }]));
  },
  onJoin(s, teamId) {
    s.sack ??= {};
    s.sack[teamId] ??= { pot: 0, status: 'in' };
  },
  handle(s, a) {
    if (a.type === 'submitTexts') {
      // Lag som stannat eller spruckit svarar "för äran": svaret sparas och rättas, men ger inga poäng (score hoppar över dem).
      const st = s.sack?.[a.teamId];
      if (!st) throw new GameError('Ni är inte med i säcken');
      const handled = questionRules.handle(s, a);
      if (st.status !== 'in') st.honorAt = s.itemIndex;
      return handled;
    }
    if (a.type === 'sackChoice') {
      requirePhase(s, 'revealed');
      requireTeam(s, a.teamId);
      const st = s.sack?.[a.teamId];
      if (!st || st.rightAt !== s.itemIndex || st.status === 'bust') throw new GameError('Ni kan inte välja nu');
      if (isLast(s)) throw new GameError('Det här var sista frågan – potten är er');
      // Tiden för valet är ute (med lite marginal för nätet): laget stannar.
      const until = sackChoiceUntil(s);
      if (a.now !== undefined && until !== undefined && a.now > until + SACK_CHOICE_GRACE_MS) throw new GameError(st.status === 'stayed' ? 'Tiden är ute – ni stannar' : 'Tiden är ute – ni kör vidare');
      if (a.stay && st.status === 'in') bank(s, a.teamId);
      if (!a.stay && st.status === 'stayed') unbank(s, a.teamId);
      st.choseAt = s.itemIndex;
      return true;
    }
    return false;
  },
  /**
   * Vid facit: rätt svar fyller säcken och tar hem den (laget kan välja att fortsätta i stället),
   * fel eller inget svar spräcker den. På sista frågan tas allt hem.
   */
  score(s) {
    const round = currentRound(s)!;
    const q = currentItem(s)!.questions![0];
    const value = sackValueAt(round.settings.sackPoints, s.itemIndex);
    const last = isLast(s);
    const awards: Record<string, number> = {};
    for (const [teamId, st] of Object.entries(s.sack ?? {})) {
      if (st.status !== 'in') continue;
      if (s.judgments[teamId]?.[q.id] === 'right') {
        st.pot += value * jokerFactor(s, teamId);
        st.rightAt = s.itemIndex;
        awards[teamId] = st.pot;
      } else {
        st.lost = st.pot;
        st.pot = 0;
        st.status = 'bust';
        continue;
      }
      if (awards[teamId] !== undefined) {
        st.status = 'stayed';
        st.banked = st.pot;
      }
    }
    return awards;
  },
  roundOver: s => !Object.values(s.sack ?? {}).some(st => st.status === 'in'),
};

/** Lag som svarade rätt för äran på aktuell fråga: de hade inte säcken på spel (stannat eller spruckit tidigare). */
export function sackGhosts(s: GameState): string[] {
  if (currentRound(s)?.type !== 'sack' || s.phase !== 'revealed') return [];
  const qid = currentItem(s)?.questions?.[0]?.id;
  if (!qid) return [];
  return Object.entries(s.sack ?? {})
    .filter(([t, st]) => st.honorAt === s.itemIndex && s.judgments[t]?.[qid] === 'right')
    .map(([t]) => t);
}

/** Lag som kan välja stanna eller fortsätta på aktuell fråga (rätt svar, inte sista frågan). */
export function sackChoosers(s: GameState): string[] {
  if (currentRound(s)?.type !== 'sack' || s.phase !== 'revealed' || isLast(s)) return [];
  return Object.entries(s.sack ?? {}).filter(([, st]) => st.status !== 'bust' && st.rightAt === s.itemIndex).map(([t]) => t);
}

/** Pågår valet på aktuell fråga, och till när (undefined om inget val pågår). */
export function sackChoiceUntil(s: GameState): number | undefined {
  const c = s.sackChoice;
  return c && c.round === s.roundIndex && c.item === s.itemIndex && sackChoosers(s).length ? c.until : undefined;
}

/**
 * Servern stämplar när valet efter en fråga tar slut, första gången facit visas med lag som kan välja.
 * Klockan behövs för att alla skärmar ska räkna ner till samma tid, och reducern har ingen klocka vid facit.
 */
export function stampSackChoice(s: GameState, now: number): void {
  if (!sackChoosers(s).length) return;
  const c = s.sackChoice;
  if (c && c.round === s.roundIndex && c.item === s.itemIndex) return;
  s.sackChoice = { round: s.roundIndex, item: s.itemIndex, until: now + SACK_CHOICE_MS };
}
