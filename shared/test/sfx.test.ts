import { describe, it, expect } from 'vitest';
import { applyAction, createGame, normalizeState } from '../src/game';
import { publicView } from '../src/views';
import type { Action, GameState } from '../src/types';
import { gameWith, item, run } from './helpers';

const yearGame = () => gameWith({ type: 'nearYear', items: [item('x', 1990)] });
const set = (on: unknown, volume: unknown) => ({ type: 'setSfx', on, volume }) as unknown as Action;

describe('sfx setting', () => {
  it('defaults to on, volume 2', () => {
    expect(createGame('ABCD', yearGame().quiz).sfx).toEqual({ on: true, volume: 2 });
  });

  it('old saved state gets the default', () => {
    const old = { ...yearGame() } as Partial<GameState>;
    delete old.sfx;
    expect(normalizeState(old as GameState).sfx).toEqual({ on: true, volume: 2 });
  });

  it('setSfx works in lobby, answering and intermission', () => {
    const lobby = createGame('ABCD', yearGame().quiz);
    expect(applyAction(lobby, set(false, 3)).sfx).toEqual({ on: false, volume: 3 });
    const answering = run(yearGame(), { type: 'play' }, { type: 'openAnswers', now: 0 });
    expect(applyAction(answering, set(false, 1)).sfx).toEqual({ on: false, volume: 1 });
    const pause = run(yearGame(), { type: 'startIntermission' });
    expect(applyAction(pause, set(true, 3)).sfx).toEqual({ on: true, volume: 3 });
  });

  it('rejects bad values', () => {
    expect(() => applyAction(yearGame(), set(true, 4))).toThrow();
    expect(() => applyAction(yearGame(), set('ja', 2))).toThrow();
  });

  it('is in the public view', () => {
    const s = applyAction(yearGame(), set(false, 1));
    expect(publicView(s).sfx).toEqual({ on: false, volume: 1 });
  });
});
