import { describe, it, expect } from 'vitest';
import { buzzClockText, wrongFlashText } from '../src/buzzClock';
import { textButtonLabel } from '../src/rounds/TeamRound';

describe('buzzklockan och felbuzz-blixten (B10)', () => {
  it('räknar ned och säger till när tiden är ute', () => {
    expect(buzzClockText(5)).toBe('Säg titeln – 5…');
    expect(buzzClockText(0)).toBe('Tiden är ute!');
  });
  it('blixten säger vem och att de andra får buzza', () => {
    expect(wrongFlashText('Mormors gäng')).toBe('✗ Fel, Mormors gäng! Nu kan de andra buzza.');
  });
});

describe('textButtonLabel – två lägen i fritext (B12)', () => {
  it('tom ruta: en uppmaning med rundans ord', () => {
    expect(textButtonLabel('lyrics', 1, false, false)).toBe('Skriv er rad');
    expect(textButtonLabel('film', 1, false, false)).toBe('Skriv ert svar');
    expect(textButtonLabel('film', 2, false, false)).toBe('Skriv era svar');
  });
  it('med text: Vi är klara!, sedan Klara ✓', () => {
    expect(textButtonLabel('lyrics', 1, true, false)).toBe('Vi är klara!');
    expect(textButtonLabel('final', 1, true, true)).toBe('Klara ✓ – väntar på de andra');
  });
});

describe('nedräkningen mellan klippen (K5)', () => {
  it('räknar ned och säger sedan strax', async () => {
    const { nextClipText } = await import('../src/rounds/Snippet');
    expect(nextClipText(10)).toBe('Nästa klipp om 10 s');
    expect(nextClipText(0)).toBe('Nästa klipp strax…');
  });
});
