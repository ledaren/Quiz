import type { GameState, Item, Phase, Team } from './types';
import { currentItem } from './game';

export interface PublicView {
  code: string;
  phase: Phase;
  quizTitle: string;
  roundTitle?: string;
  roundNo: number;
  roundCount: number;
  itemNo: number;
  itemCount: number;
  teams: Team[];
  answeredTeamIds: string[];
  answersClosesAt?: number;
  reveal?: { title: string; artist: string; year: number; answers: Record<string, number>; awards: Record<string, number> };
}
export interface TeamView extends PublicView { me: Team; myAnswer?: number }
export interface HostView extends PublicView { item?: Item; answers: Record<string, number> }

export function publicView(s: GameState): PublicView {
  const round = s.quiz.rounds[s.roundIndex];
  const item = currentItem(s);
  const v: PublicView = {
    code: s.code,
    phase: s.phase,
    quizTitle: s.quiz.title,
    roundTitle: round?.title,
    roundNo: s.roundIndex + 1,
    roundCount: s.quiz.rounds.length,
    itemNo: s.itemIndex + 1,
    itemCount: round?.items.length ?? 0,
    teams: s.teams.map(t => ({ ...t })),
    answeredTeamIds: Object.keys(s.answers),
    answersClosesAt: s.answersClosesAt,
  };
  if (s.phase === 'revealed' && item) {
    v.reveal = { title: item.title, artist: item.artist, year: item.year, answers: { ...s.answers }, awards: { ...(s.lastAwards ?? {}) } };
  }
  return v;
}

export function teamView(s: GameState, teamId: string): TeamView {
  const me = s.teams.find(t => t.id === teamId);
  if (!me) throw new Error('Okänt lag');
  return { ...publicView(s), me: { ...me }, myAnswer: s.answers[teamId] };
}

export function hostView(s: GameState): HostView {
  const item = currentItem(s);
  return { ...publicView(s), item: item && { ...item }, answers: { ...s.answers } };
}
