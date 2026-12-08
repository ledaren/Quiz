import { describe, it, expect } from 'vitest';
import { holdWakeLock, type Sentinel, type VisibilityDoc, type WakeLockApi } from '../src/wakeLock';

const tick = () => new Promise(r => setTimeout(r, 0));

function fakes() {
  const locks: { released: boolean; drop: () => void }[] = [];
  const api: WakeLockApi = {
    async request() {
      let onRelease = () => {};
      const l = { released: false, drop: () => { l.released = true; onRelease(); } };
      locks.push(l);
      const s: Sentinel = { release: async () => { l.released = true; }, addEventListener: (_t, fn) => { onRelease = fn; } };
      return s;
    },
  };
  const listeners = new Set<() => void>();
  const doc: VisibilityDoc & { show(v: string): void } = {
    visibilityState: 'visible',
    addEventListener: (_t, fn) => { listeners.add(fn); },
    removeEventListener: (_t, fn) => { listeners.delete(fn); },
    show(v) { this.visibilityState = v; listeners.forEach(f => f()); },
  };
  return { api, doc, locks, listeners };
}

describe('holdWakeLock', () => {
  it('takes the lock and releases it when stopped', async () => {
    const { api, doc, locks, listeners } = fakes();
    const stop = holdWakeLock(api, doc);
    await tick();
    expect(locks).toHaveLength(1);
    stop();
    await tick();
    expect(locks[0].released).toBe(true);
    expect(listeners.size).toBe(0);
  });

  it('takes the lock again when the page is shown after the browser dropped it', async () => {
    const { api, doc, locks } = fakes();
    holdWakeLock(api, doc);
    await tick();
    locks[0].drop();
    doc.show('hidden');
    await tick();
    expect(locks).toHaveLength(1);
    doc.show('visible');
    await tick();
    expect(locks).toHaveLength(2);
  });

  it('waits until the page is visible', async () => {
    const { api, doc, locks } = fakes();
    doc.visibilityState = 'hidden';
    holdWakeLock(api, doc);
    await tick();
    expect(locks).toHaveLength(0);
  });

  it('survives a browser that refuses', async () => {
    const { doc } = fakes();
    const stop = holdWakeLock({ request: () => Promise.reject(new Error('nej')) }, doc);
    await tick();
    expect(() => stop()).not.toThrow();
  });
});
