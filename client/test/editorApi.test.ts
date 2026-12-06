import { describe, it, expect, beforeEach, vi } from 'vitest';

class MemStorage {
  private m = new Map<string, string>();
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem(k: string, v: string) { this.m.set(k, v); }
  removeItem(k: string) { this.m.delete(k); }
}

beforeEach(() => {
  vi.stubGlobal('sessionStorage', new MemStorage());
  vi.stubGlobal('localStorage', new MemStorage());
});

describe('saving a pending spotify login to the editor', () => {
  it('posts the pending tokens once and reports it', async () => {
    const calls: { url: string; body: string }[] = [];
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => { calls.push({ url, body: String(init.body) }); return new Response('{}'); });
    sessionStorage.setItem('julquiz:pendingSpotify', JSON.stringify({ accessToken: 'AT', refreshToken: 'RT', clientId: 'C', expiresIn: 3600 }));
    const { savePendingSpotify } = await import('../src/editorApi');
    expect(await savePendingSpotify()).toBe(true);
    expect(calls).toEqual([{ url: '/api/editor/spotify', body: JSON.stringify({ tokens: { accessToken: 'AT', refreshToken: 'RT', clientId: 'C', expiresIn: 3600 } }) }]);
    expect(await savePendingSpotify()).toBe(false);
    expect(calls).toHaveLength(1);
  });
});
