import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Bubble } from '../src/scene/parts';

const size = (text: string, width: number) => {
  const html = renderToStaticMarkup(createElement(Bubble, { tone: 'ok', mark: '✓', text, width }));
  return Number(/font-size:calc\(var\(--u\) \* ([\d.]+)\)/.exec(html)![1]);
};

describe('Pratbubblans textstorlek', () => {
  // Bubblan har .9em luft på var sida, och ett tecken är ungefär .6em brett.
  it('ett kort svar står på en rad tillsammans med tecknet', () => expect(size('Kiruna', 11) * ('✓ Kiruna'.length * .6 + 1.8)).toBeLessThanOrEqual(11));
  it('ett ord delas inte i en smal bubbla', () => expect(size('Köpenhamn', 8.1) * (9 * .6 + 1.8)).toBeLessThanOrEqual(8.11));
  it('ett långt svar går fortfarande att läsa', () => expect(size('x'.repeat(80), 17)).toBeGreaterThanOrEqual(1.05));
});
