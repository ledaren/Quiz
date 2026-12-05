import type { GameState, Verdict } from '../types';
import { currentItem, GameError, requireOpenAnswers, requirePhase, requireTeam, type RoundRules } from './common';

const FACTOR: Record<Verdict, number> = { right: 1, half: 0.5, wrong: 0 };
const MAX_LEN = 200;

/** Poäng för ett lag på aktuell låt utifrån domarna. Odömt = 0. */
function teamPoints(s: GameState, teamId: string): number {
  const qs = currentItem(s)?.questions ?? [];
  const j = s.judgments[teamId] ?? {};
  return qs.reduce((sum, q) => sum + q.points * FACTOR[j[q.id] ?? 'wrong'], 0);
}

function scoreAll(s: GameState): Record<string, number> {
  const awards: Record<string, number> = {};
  for (const teamId of Object.keys(s.texts)) {
    const p = teamPoints(s, teamId);
    if (p > 0) awards[teamId] = p;
  }
  return awards;
}

/** Låt + följdfrågor och fortsätt texten: lagen skriver svar, quizmastern dömer. */
export const questionRules: RoundRules = {
  usesAnswerWindow: true,
  handle(s, a) {
    if (a.type === 'submitTexts') {
      requireOpenAnswers(s, a.now);
      requireTeam(s, a.teamId);
      const ids = new Set((currentItem(s)?.questions ?? []).map(q => q.id));
      const mine = { ...(s.texts[a.teamId] ?? {}) };
      for (const [qid, text] of Object.entries(a.texts ?? {})) {
        if (!ids.has(qid)) throw new GameError('Okänd fråga');
        const t = String(text ?? '').trim().slice(0, MAX_LEN);
        // Ändrat svar ska dömas på nytt.
        if (t !== mine[qid] && s.judgments[a.teamId]?.[qid]) {
          const { [qid]: _old, ...rest } = s.judgments[a.teamId];
          s.judgments[a.teamId] = rest;
        }
        mine[qid] = t;
      }
      s.texts[a.teamId] = mine;
      return true;
    }
    if (a.type === 'judgeText') {
      requirePhase(s, 'playing', 'answering', 'revealed');
      if (!['right', 'half', 'wrong'].includes(a.verdict)) throw new GameError('Okänd dom');
      if (s.texts[a.teamId]?.[a.questionId] === undefined) throw new GameError('Laget har inte svarat på frågan');
      const before = teamPoints(s, a.teamId);
      s.judgments[a.teamId] = { ...(s.judgments[a.teamId] ?? {}), [a.questionId]: a.verdict };
      if (s.phase === 'revealed') {
        // Rättning i efterhand: justera poängen med skillnaden.
        const after = teamPoints(s, a.teamId);
        requireTeam(s, a.teamId).score += after - before;
        s.lastAwards = scoreAll(s);
      }
      return true;
    }
    return false;
  },
  score: scoreAll,
};
