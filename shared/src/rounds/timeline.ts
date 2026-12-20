import { currentItem, currentRound, GameError, hurryWhenEveryoneAnswered, requireOpenAnswers, requireTeam, type RoundRules } from './common';

/** Rätt om årtalet ryms i luckan; lika år räknas rätt på båda sidor. */
export function placementFits(timeline: number[], slot: number, year: number): boolean {
  return (slot === 0 || timeline[slot - 1] <= year) && (slot === timeline.length || year <= timeline[slot]);
}

/** Tidslinjen: alla lag placerar samtidigt på samma linje. Linjen sparas per lag, men är alltid lika för alla. */
export const timelineRules: RoundRules = {
  usesAnswerWindow: true,
  onRoundStart(s) {
    const start = currentRound(s)!.items[0].year;
    for (const t of s.teams) s.timelines[t.id] = [start];
    s.itemIndex = 1; // första låten är startkortet
  },
  onJoin(s, teamId) {
    // Ett lag som kommer sent får linjen som den ser ut nu.
    s.timelines[teamId] ??= [...(Object.values(s.timelines)[0] ?? [currentRound(s)!.items[0].year])];
  },
  handle(s, a) {
    if (a.type !== 'place') return false;
    requireOpenAnswers(s, a.now);
    requireTeam(s, a.teamId);
    const tl = s.timelines[a.teamId] ?? [];
    if (!Number.isInteger(a.slot) || a.slot < 0 || a.slot > tl.length) throw new GameError('Ogiltig plats på tidslinjen');
    s.placements[a.teamId] = a.slot;
    hurryWhenEveryoneAnswered(s, a.now, id => s.placements[id] !== undefined);
    return true;
  },
  fraction(s, teamId) {
    const slot = s.placements[teamId];
    return slot !== undefined && placementFits(s.timelines[teamId] ?? [], slot, currentItem(s)!.year) ? 1 : 0;
  },
  /** Vid facit: rätt placering ger poäng, och låtens år läggs in på linjen hos alla – även när ingen gissade rätt. */
  score(s) {
    const year = currentItem(s)!.year;
    const pts = currentRound(s)!.settings.cardPoints;
    const awards: Record<string, number> = {};
    for (const [teamId, slot] of Object.entries(s.placements)) {
      if (placementFits(s.timelines[teamId] ?? [], slot, year)) awards[teamId] = pts;
    }
    for (const [teamId, tl] of Object.entries(s.timelines)) s.timelines[teamId] = [...tl, year].sort((a, b) => a - b);
    return awards;
  },
};
