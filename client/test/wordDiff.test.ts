import { describe, it, expect } from 'vitest';
import { diffWords } from '../src/wordDiff';

const off = (a: string, g: string) => diffWords(a, g).filter(w => w.off).map(w => w.text);

describe('diffWords – ord som skiljer sig från facit (K9)', () => {
  it('markerar det ord som är fel', () => {
    expect(off('på jordens mörka rund', 'på jordens mörka grund')).toEqual(['grund']);
  });
  it('struntar i versaler och skiljetecken', () => {
    expect(off('på jordens mörka rund', 'På jordens mörka rund!')).toEqual([]);
  });
  it('behåller mellanrummen så att texten ser ut som laget skrev den', () => {
    expect(diffWords('a b', 'a  c').map(w => w.text).join('')).toBe('a  c');
  });
});

describe('phoneSwapSay – byt mobil i pausen (K11)', () => {
  it('i pausen, men inte medan Grinchen väntar på sin entré eller före finalen', async () => {
    const { phoneSwapSay } = await import('../src/grinchScript');
    expect(phoneSwapSay({ intermission: true })).toMatch(/Byt vem som håller i mobilen/);
    expect(phoneSwapSay({ intermission: true, grinchWaiting: true })).toBeUndefined();
    expect(phoneSwapSay({ intermission: true, grinchAway: 'final' })).toBeUndefined();
    expect(phoneSwapSay({ intermission: false })).toBeUndefined();
  });
});
