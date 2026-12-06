import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { AutoSaver, type SaveState } from '../src/editor/autosave';

type Call = { quiz: string; base: number; keepalive?: boolean; resolve: (u: number) => void; reject: (e: unknown) => void };

function setup() {
  const calls: Call[] = [];
  const states: SaveState[] = [];
  const save = (quiz: string, base: number, opts: { keepalive?: boolean }) => new Promise<{ updated: number; problems: string[] }>((res, rej) => {
    calls.push({ quiz, base, keepalive: opts.keepalive, resolve: u => res({ updated: u, problems: [] }), reject: rej });
  });
  const saver = new AutoSaver<string>(save, 10, s => states.push(s), 800);
  return { calls, states, saver };
}
const tick = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };

beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }); });
afterEach(() => { vi.useRealTimers(); });

describe('AutoSaver', () => {
  it('saves 800 ms after the last change with the newest version', async () => {
    const { calls, saver } = setup();
    saver.change('a'); vi.advanceTimersByTime(500); saver.change('ab'); vi.advanceTimersByTime(799);
    expect(calls).toHaveLength(0);
    vi.advanceTimersByTime(1);
    expect(calls.map(c => [c.quiz, c.base])).toEqual([['ab', 10]]);
  });

  it('an edit during a save is saved afterwards on the new base', async () => {
    const { calls, saver, states } = setup();
    saver.change('a'); vi.advanceTimersByTime(800);
    saver.change('ab');
    calls[0].resolve(11); await tick(); expect(calls).toHaveLength(2);
    expect(calls[1]).toMatchObject({ quiz: 'ab', base: 11 });
    calls[1].resolve(12); await tick();
    expect(states.at(-1)).toBe('saved');
  });

  it('flushNow waits for the save in flight and saves the newest edit', async () => {
    const { calls, saver } = setup();
    saver.change('a'); vi.advanceTimersByTime(800);
    saver.change('ab');
    const done = saver.flushNow();
    calls[0].resolve(11);
    await tick(); expect(calls).toHaveLength(2);
    calls[1].resolve(12);
    expect(await done).toBe(true);
    expect(calls[1].quiz).toBe('ab');
  });

  it('flushNow reports failure on a conflict and nothing more is saved', async () => {
    const { calls, saver, states } = setup();
    saver.change('a');
    const done = saver.flushNow();
    await tick();
    calls[0].reject(Object.assign(new Error('409'), { status: 409 }));
    expect(await done).toBe(false);
    expect(states.at(-1)).toBe('conflict');
    saver.change('abc'); vi.advanceTimersByTime(2000); await tick();
    expect(calls).toHaveLength(1);
  });

  it('dispose sends an unsaved edit with keepalive', async () => {
    const { calls, saver } = setup();
    saver.change('a');
    saver.dispose();
    expect(calls).toMatchObject([{ quiz: 'a', base: 10, keepalive: true }]);
  });

  it('dispose during a save sends the newer edit after it', async () => {
    const { calls, saver } = setup();
    saver.change('a'); vi.advanceTimersByTime(800);
    saver.change('ab');
    saver.dispose();
    calls[0].resolve(11);
    await tick(); expect(calls).toHaveLength(2);
    expect(calls[1]).toMatchObject({ quiz: 'ab', base: 11, keepalive: true });
  });
});
