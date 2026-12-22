import { describe, it, expect } from 'vitest';
import { createGame, applyAction, GameError } from '../src/game';
import { publicView } from '../src/views';
import { presentationStep, presentNeighbours, PRESENT_HIT_MS, PRESENT_INTRO_MS, PRESENT_LAND_MS, PRESENT_MOTTO_MS, PRESENT_SEARCH_MAX_MS, mascotEmoji, isMascot } from '../src/mascots';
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
  const join = (id: string, name: string): Action => ({ type: 'join', teamId: id, name, color: id });
  const lobby = () => run(createGame('ABCD', quiz), join('a', 'Tomtarna'), join('b', 'Renarna'));
  const show = (s: GameState, to: string, now = 1000) => applyAction(s, { type: 'present', show: to, now });

  it('kräver minst ett lag, ett känt steg och lobbyn', () => {
    expect(() => show(createGame('ABCD', quiz), 'host')).toThrow(GameError);
    expect(() => show(lobby(), 'finns-inte')).toThrow(GameError);
    expect(() => show(applyAction(lobby(), { type: 'startRound' }), 'host')).toThrow(GameError);
  });

  it('visar det steg quizmastern väljer, och bara i lobbyn', () => {
    const s = show(lobby(), 'host');
    expect(publicView(s).present).toEqual({ show: 'host', at: 1000 });
    expect(publicView(applyAction(s, { type: 'startRound' })).present).toBeUndefined();
  });

  it('samma steg två gånger ändrar ingenting', () => {
    const s = show(show(show(lobby(), 'host'), 'a', 5000), 'a', 5200);
    expect(s.present).toEqual({ show: 'a', at: 5000, opening: true });
  });

  it('titeln visas bara när man kommer från entrén', () => {
    const first = show(show(lobby(), 'host'), 'a');
    expect(first.present!.opening).toBe(true);
    const second = show(first, 'b');
    expect(second.present!.opening).toBeUndefined();
    expect(show(second, 'a').present!.opening).toBeUndefined();
    expect(show(show(first, 'host'), 'a').present!.opening).toBe(true);
  });

  it('droppet kan flyttas tills quizmastern har kört in, och bara vid entrén', () => {
    const drop = (s: GameState, dropAt: number, now: number) => applyAction(s, { type: 'presentDrop', dropAt, now });
    let s = drop(show(lobby(), 'host'), 10_000, 1200);
    expect(s.present).toEqual({ show: 'host', at: 1000, dropAt: 10_000 });
    s = drop(s, 9_500, 3000);
    expect(s.present!.dropAt).toBe(9_500);
    // Ett läge som redan har varit betyder nu, inte att entrén hoppas över.
    expect(drop(s, 2_000, 3000).present!.dropAt).toBe(3000);
    // Han är redan inne: ett sent besked startar inte om entrén.
    expect(drop(s, 20_000, 9_600).present!.dropAt).toBe(9_500);
    expect(drop(show(s, 'a'), 20_000, 2000).present).not.toHaveProperty('dropAt');
    expect(drop(lobby(), 20_000, 2000).present).toBeUndefined();
  });

  it('ett lag som går med mitt i hamnar sist och ändrar inte vem som är framme', () => {
    const s = applyAction(show(show(lobby(), 'host'), 'b'), join('c', 'Nissarna'));
    expect(s.present).toEqual({ show: 'b', at: 1000, opening: true });
    expect(presentNeighbours('b', s.teams.map(t => t.id))).toEqual({ prev: 'a', next: 'c' });
  });

  it('ett sparat spel från förra versionen visar väntrummet', () => {
    expect(publicView({ ...lobby(), presentAt: 1000 } as GameState).present).toBeUndefined();
  });

  it('grannarna följer lagens ordning', () => {
    const ids = ['a', 'b'];
    expect(presentNeighbours('host', ids)).toEqual({ next: 'a' });
    expect(presentNeighbours('a', ids)).toEqual({ prev: 'host', next: 'b' });
    expect(presentNeighbours('b', ids)).toEqual({ prev: 'a', next: 'lineup' });
    expect(presentNeighbours('lineup', ids)).toEqual({ prev: 'b' });
  });

  it('räknar bara tiden inom steget, och varje steg står kvar', () => {
    const ids = ['a', 'b'];
    const at = (s: string, ms: number, opening?: boolean) => presentationStep({ show: s, at: 1000, opening }, 1000 + ms, ids);
    expect(at('host', -50)).toEqual({ stage: 'search', team: -1 });
    // Kommer inget besked om droppet rullar quizmastern in ändå.
    expect(at('host', PRESENT_SEARCH_MAX_MS - 1).stage).toBe('search');
    expect(at('host', PRESENT_SEARCH_MAX_MS).stage).toBe('skate');
    expect(at('host', PRESENT_SEARCH_MAX_MS + PRESENT_LAND_MS)).toEqual({ stage: 'host', team: -1 });
    // På droppet: exakt då.
    const drop = (now: number) => presentationStep({ show: 'host', at: 1000, dropAt: 11_000 }, now, ids).stage;
    expect([drop(10_999), drop(11_000), drop(11_000 + PRESENT_LAND_MS)]).toEqual(['search', 'skate', 'host']);
    expect(at('host', 1e9)).toEqual({ stage: 'host', team: -1 });
    expect(at('a', PRESENT_INTRO_MS - 1, true)).toEqual({ stage: 'intro', team: -1 });
    expect(at('a', PRESENT_INTRO_MS, true)).toEqual({ stage: 'dark', team: 0 });
    expect(at('a', PRESENT_INTRO_MS + PRESENT_HIT_MS, true)).toEqual({ stage: 'hit', team: 0 });
    expect(at('b', -50)).toEqual({ stage: 'dark', team: 1 });
    expect(at('b', PRESENT_HIT_MS)).toEqual({ stage: 'hit', team: 1 });
    expect(at('b', PRESENT_MOTTO_MS)).toEqual({ stage: 'motto', team: 1 });
    expect(at('b', 1e9)).toEqual({ stage: 'motto', team: 1 });
    expect(at('lineup', 0)).toEqual({ stage: 'lineup', team: 2 });
  });
});
