import type { GameState, Verdict } from '../types';
import { choicesFor } from '../choices';
import { titleMatches } from '../titleMatch';
import { currentItem, currentRound, GameError, hurryWhenEveryoneAnswered, requireOpenAnswers, requireOpenTexts, requirePhase, requireTeam, type RoundRules } from './common';

const FACTOR: Record<Verdict, number> = { right: 1, half: 0.5, wrong: 0 };
const MAX_LEN = 200;

/** Poäng för ett lag på aktuell låt utifrån domarna. Odömt = 0. */
function teamPoints(s: GameState, teamId: string): number {
  const qs = currentItem(s)?.questions ?? [];
  const j = s.judgments[teamId] ?? {};
  return qs.reduce((sum, q) => sum + q.points * FACTOR[j[q.id] ?? 'wrong'], 0);
}

/** Flervalet: lag som har alla frågor rätt på en låt med minst två frågor (Fullt hus). */
export function fullHouseTeams(s: GameState): string[] {
  const round = currentRound(s);
  const qs = currentItem(s)?.questions ?? [];
  if (round?.type !== 'questions' || qs.length < 2 || round.settings.fullHouseBonus <= 0) return [];
  return Object.keys(s.texts).filter(t => qs.every(q => s.judgments[t]?.[q.id] === 'right'));
}

function scoreAll(s: GameState): Record<string, number> {
  const awards: Record<string, number> = {};
  const full = new Set(fullHouseTeams(s));
  const bonus = currentRound(s)?.settings.fullHouseBonus ?? 0;
  for (const teamId of Object.keys(s.texts)) {
    const p = teamPoints(s, teamId) + (full.has(teamId) ? bonus : 0);
    if (p > 0) awards[teamId] = p;
  }
  return awards;
}

/** Flerval: alla anslutna lag som får svara har svarat på aktuell fråga (och minst ett lag finns kvar att vänta på). */
export function everyoneAnswered(s: GameState): boolean {
  const qid = currentItem(s)?.questions?.[s.questionNo ?? 0]?.id;
  const type = currentRound(s)?.type;
  if (!qid || (type !== 'questions' && type !== 'sack')) return false;
  // Tomtesäcken: bara lag som har säcken på spel svarar.
  const waiting = s.teams.filter(t => t.connected && (type !== 'sack' || s.sack?.[t.id]?.status === 'in'));
  return waiting.length > 0 && waiting.every(t => s.texts[t.id]?.[qid] !== undefined);
}

/** Flerval: när alla har svarat stängs frågan direkt (servern stänger vid deadline). */
function closeWhenAllAnswered(s: GameState, now: number) {
  if (everyoneAnswered(s)) s.answersClosesAt = now;
}

/** Låt + följdfrågor och fortsätt texten: lagen skriver svar, quizmastern dömer. */
export const questionRules: RoundRules = {
  usesAnswerWindow: true,
  handle(s, a) {
    if (a.type === 'submitTexts') {
      const mc = currentRound(s)?.type === 'questions' || currentRound(s)?.type === 'sack';
      if (mc) requireOpenAnswers(s, a.now); else requireOpenTexts(s, a.now);
      requireTeam(s, a.teamId);
      const item = currentItem(s)!;
      const byId = new Map((item.questions ?? []).map(q => [q.id, q]));
      const mine = { ...(s.texts[a.teamId] ?? {}) };
      let changed = false;
      for (const [qid, text] of Object.entries(a.texts ?? {})) {
        const q = byId.get(qid);
        if (!q) throw new GameError('Okänd fråga');
        const t = String(text ?? '').trim().slice(0, MAX_LEN);
        if (mc) {
          // En fråga i taget: bara den öppna frågan, och svaret låses vid första trycket.
          if (s.questionShown || item.questions?.[s.questionNo ?? 0]?.id !== qid) throw new GameError('Den frågan är inte öppen');
          if (mine[qid] !== undefined) throw new GameError('Svaret är låst');
          // Flerval rättas direkt: svaret måste vara ett av alternativen.
          if (!choicesFor(item.id, q).includes(t)) throw new GameError('Okänt alternativ');
          mine[qid] = t;
          s.judgments[a.teamId] = { ...(s.judgments[a.teamId] ?? {}), [qid]: t === q.answer ? 'right' : 'wrong' };
          continue;
        }
        // Ändrat svar ska dömas på nytt.
        if (t !== mine[qid] && s.judgments[a.teamId]?.[qid]) {
          const { [qid]: _old, ...rest } = s.judgments[a.teamId];
          s.judgments[a.teamId] = rest;
        }
        if (t !== mine[qid]) changed = true;
        mine[qid] = t;
        // Filmrundan, Röda tråden och finalen rättas automatiskt mot facit och de godkända svaren; quizmastern kan ändra domen.
        const auto = ['film', 'final', 'thread'].includes(currentRound(s)?.type ?? '');
        if (auto && !s.judgments[a.teamId]?.[qid]) {
          s.judgments[a.teamId] = { ...(s.judgments[a.teamId] ?? {}), [qid]: t && titleMatches(t, q.answer, item.accept) ? 'right' : 'wrong' };
        }
      }
      s.texts[a.teamId] = mine;
      if (mc) {
        closeWhenAllAnswered(s, a.now);
        return true;
      }
      // Fritext sparas medan laget skriver, så "klar" är ett eget tryck. Ändras svaret efteråt är laget inte klart längre.
      const ready = new Set(s.ready ?? []);
      if (a.done) ready.add(a.teamId);
      else if (changed) ready.delete(a.teamId);
      s.ready = [...ready];
      hurryWhenEveryoneAnswered(s, a.now, id => ready.has(id));
      return true;
    }
    if (a.type === 'judgeText') {
      if (currentRound(s)?.type === 'questions' || currentRound(s)?.type === 'sack') throw new GameError('Flervalsfrågor rättas automatiskt');
      requirePhase(s, 'playing', 'answering', 'revealed');
      if (!['right', 'half', 'wrong'].includes(a.verdict)) throw new GameError('Okänd dom');
      if (s.texts[a.teamId]?.[a.questionId] === undefined) throw new GameError('Laget har inte svarat på frågan');
      s.judgments[a.teamId] = { ...(s.judgments[a.teamId] ?? {}), [a.questionId]: a.verdict };
      // Dömning efter facit justeras centralt i game.ts (rescore).
      return true;
    }
    return false;
  },
  fraction(s, teamId) {
    const total = (currentItem(s)?.questions ?? []).reduce((sum, q) => sum + q.points, 0);
    return total > 0 ? teamPoints(s, teamId) / total : 0;
  },
  score: scoreAll,
};
