import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ItemForm } from '../src/editor/ItemForm';
import { RoundForm } from '../src/editor/RoundForm';

describe('editor for Ledtrådar', () => {
  it('the round form offers rebuses and the points ladder', () => {
    const html = renderToStaticMarkup(<RoundForm round={{ id: 'r', type: 'clues', title: 'Ledtrådar', items: [], settings: { cluePoints: [5, 3] } }} isLast={false} onChange={() => {}} />);
    expect(html).toContain('Ledtrådar (rebus)');
    expect(html).toContain('+ Lägg till rebus');
    expect(html).toContain('value="5, 3"');
    expect(html).not.toContain('Importera låtar');
  });

  it('the rebus form shows the answer, one clue per line and a song picker', () => {
    const html = renderToStaticMarkup(<ItemForm item={{ id: 'c1', title: 'Ensam hemma', artist: '', clues: ['🏠 👦', '✈️'] }} type="clues" onChange={() => {}} />);
    expect(html).toContain('value="Ensam hemma"');
    expect(html).toContain('🏠 👦\n✈️');
    expect(html).toContain('(2 av 2–6)');
    expect(html).toContain('Välj låt');
    expect(html).not.toContain('Spela från start');
  });

  it('a rebus with a song can play it from its start', () => {
    const html = renderToStaticMarkup(<ItemForm item={{ id: 'c1', title: 'T', artist: 'Ted', year: 1999, spotifyUri: 'spotify:track:x', clues: [] }} type="clues" onChange={() => {}} />);
    expect(html).toContain('Spela från start');
    expect(html).toContain('Ta bort låten');
  });
});

describe('quizmaster guesses panel', () => {
  it('shows only while a destination is played or revealed', async () => {
    const { HostJudge } = await import('../src/rounds/HostRound');
    const base = { roundType: 'journey', teams: [], allClueGuesses: {}, cluePoints: [10] } as unknown as import('@julquiz/shared').HostView;
    const html = (phase: string) => renderToStaticMarkup(<HostJudge view={{ ...base, phase } as typeof base} act={() => {}} />);
    expect(html('playing')).toContain('Gissningar');
    expect(html('revealed')).toContain('Gissningar');
    expect(html('lobby')).toBe('');
    expect(html('finished')).toBe('');
  });
});

describe('rebus clue count warning', () => {
  it('marks too few clue lines', () => {
    const html = renderToStaticMarkup(<ItemForm item={{ id: 'c1', title: 'T', artist: '', clues: ['🎅'] }} type="clues" onChange={() => {}} />);
    expect(html).toContain('aria-invalid="true"');
  });
});
