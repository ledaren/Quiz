import { describe, it, expect } from 'vitest';
import { createGame, applyAction, GameError } from '../src/game';
import { publicView } from '../src/views';
import { presentationMs, presentationStep, PRESENT_HIT_MS, PRESENT_HOST_MS, PRESENT_INTRO_MS, PRESENT_LAND_MS, PRESENT_MOTTO_MS, PRESENT_TEAM_MS, mascotEmoji, isMascot } from '../src/mascots';
import type { Action, GameState, Quiz } from '../src/types';

const settings = { answerSeconds: 30, correctPoints: 2, artistBonus: 1, wrongPenalty: 1, closestBonus: 0, fullHouseBonus: 0, wagerFloor: 0, openOnPlay: true, cardPoints: 1, nearScale: [{ within: 0, points: 3 }], sliderMin: 1950, sliderMax: 2025, cluePoints: [10, 8, 6, 4, 2], sackPoints: [1, 2, 3, 4, 5], snippetSteps: [1000, 3000, 6000, 12000], snippetPoints: [4, 3, 2, 1], threadPoints: 3 };
const quiz: Quiz = {
  id: 'q', title: 'Julquiz', powerups: { joker: 1, fifty: 1 },
  rounds: [{ id: 'r1', type: 'nearYear', title: 'Årtal', settings, items: [
    { id: '1', spotifyUri: 'spotify:track:1', title: 'T', artist: 'A', year: 1984, startMs: 0 },
  ] }],
};
const run = (s: GameState, ...actions: Action[]) => actions.reduce(applyAction, s);

describe('lagens maskot och stridsrop', () => {
  it('stores mascot and motto, and the TV sees them', () => {
    const s = run(createGame('ABCD', quiz),
      { type: 'join', teamId: 'a', name: 'Tomtarna', color: 'red', mascot: 'tomte', motto: 'Vi kör tills granen faller!' });
    expect(s.teams[0]).toMatchObject({ mascot: 'tomte', motto: 'Vi kör tills granen faller!' });
    expect(publicView(s).teams[0]).toMatchObject({ mascot: 'tomte', motto: 'Vi kör tills granen faller!' });
  });

  it('changing the team clears a removed motto but keeps the mascot on a plain rejoin', () => {
    let s = run(createGame('ABCD', quiz),
      { type: 'join', teamId: 'a', name: 'Tomtarna', color: 'red', mascot: 'tomte', motto: 'Hej' });
    s = applyAction(s, { type: 'join', teamId: 'a', name: 'Tomtarna', color: 'red' });
    expect(s.teams[0].mascot).toBe('tomte');
    expect(s.teams[0].motto).toBeUndefined();
  });

  it('knows its mascots', () => {
    expect(isMascot('ren')).toBe(true);
    expect(isMascot('drake')).toBe(false);
    expect(mascotEmoji('tomte')).toBe('🎅');
    expect(mascotEmoji(undefined)).toBe('');
  });
});

describe('lagpresentationen', () => {
  const lobby = () => run(createGame('ABCD', quiz),
    { type: 'join', teamId: 'a', name: 'Tomtarna', color: 'red' },
    { type: 'join', teamId: 'b', name: 'Renarna', color: 'green' });

  it('needs teams', () => {
    expect(() => applyAction(createGame('ABCD', quiz), { type: 'presentTeams', now: 1 })).toThrow(GameError);
  });

  it('starts the presentation on the TV in the lobby, and can be replayed', () => {
    let s = applyAction(lobby(), { type: 'presentTeams', now: 1000 });
    expect(publicView(s).presentAt).toBe(1000);
    s = applyAction(s, { type: 'presentTeams', now: 5000 });
    expect(publicView(s).presentAt).toBe(5000);
  });

  it('is only for the lobby', () => {
    const s = run(lobby(), { type: 'presentTeams', now: 1000 }, { type: 'startRound' });
    expect(publicView(s).presentAt).toBeUndefined();
    expect(() => applyAction(s, { type: 'presentTeams', now: 2000 })).toThrow(GameError);
  });

  it('takes longer the more teams there are', () => {
    expect(presentationMs(2)).toBe(PRESENT_HOST_MS + PRESENT_INTRO_MS + 2 * PRESENT_TEAM_MS);
  });

  it('goes intro, silhouette, hit and battle cry per team, then the line-up', () => {
    const first = PRESENT_HOST_MS + PRESENT_INTRO_MS;
    const second = first + PRESENT_TEAM_MS;
    expect(presentationStep(-50, 2)).toEqual({ stage: 'skate', team: -1 });
    expect(presentationStep(PRESENT_LAND_MS, 2)).toEqual({ stage: 'host', team: -1 });
    expect(presentationStep(PRESENT_HOST_MS, 2)).toEqual({ stage: 'intro', team: -1 });
    expect(presentationStep(first - 1, 2)).toEqual({ stage: 'intro', team: -1 });
    expect(presentationStep(first, 2)).toEqual({ stage: 'dark', team: 0 });
    expect(presentationStep(first + PRESENT_HIT_MS, 2)).toEqual({ stage: 'hit', team: 0 });
    expect(presentationStep(first + PRESENT_MOTTO_MS, 2)).toEqual({ stage: 'motto', team: 0 });
    expect(presentationStep(second - 1, 2)).toEqual({ stage: 'motto', team: 0 });
    expect(presentationStep(second, 2)).toEqual({ stage: 'dark', team: 1 });
    expect(presentationStep(presentationMs(2), 2)).toEqual({ stage: 'lineup', team: 2 });
    expect(presentationStep(1e9, 2)).toEqual({ stage: 'lineup', team: 2 });
  });
});
