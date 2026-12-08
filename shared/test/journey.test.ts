import { describe, it, expect } from 'vitest';
import { applyAction, normalizeState, playbackFor } from '../src/game';
import { quizProblems, validateQuiz } from '../src/quiz';
import { cluePointsAt, hostView, publicView, teamView } from '../src';
import type { GameState } from '../src/types';
import { gameWith, run, score } from './helpers';

const rebus = (id: string, clues = ['🎅', '🎄', '⭐']) => ({ id, title: `Svar ${id}`, steps: clues.map(clue => ({ clue })) });
const game = (items = [rebus('c1'), rebus('c2')], settings?: Record<string, unknown>) =>
  gameWith({ type: 'journey', items, ...(settings ? { settings } : {}) });
const playing = (s = game()) => run(s, { type: 'play' });
const guess = (teamId: string, text = 'Tomten') => ({ type: 'guessClue' as const, teamId, text });
const judge = (teamId: string, correct: boolean) => ({ type: 'judgeClue' as const, teamId, correct });
const next = { type: 'nextClue' as const };
const block = (teamId: string, targetId: string) => ({ type: 'usePowerup' as const, teamId, kind: 'blocker' as const, targetId });
const undo = { type: 'undo' as const, now: 0 };

describe('Vart är vi på väg', () => {
  it('starts on the first clue and steps to the last', () => {
    const s = playing();
    expect(s.phase).toBe('playing');
    expect(s.clueStep).toBe(0);
    const s2 = run(s, next, next);
    expect(s2.clueStep).toBe(2);
    expect(() => applyAction(s2, next)).toThrow(/sista ledtråden/);
  });

  it('takes one guess per team, locked at the current step', () => {
    const s = run(playing(), next, guess('a', '  Tomten  '));
    expect(s.clueGuesses.a).toMatchObject({ text: 'Tomten', step: 1 });
    expect(() => applyAction(s, guess('a', 'Annat'))).toThrow(/redan gissat/);
    expect(() => applyAction(s, guess('b', '   '))).toThrow(/Skriv en gissning/);
    expect(run(s, guess('b', 'x'.repeat(130))).clueGuesses.b.text).toHaveLength(120);
  });

  it('takes guesses only while playing', () => {
    expect(() => applyAction(game(), guess('a'))).toThrow();
    expect(() => applyAction(run(playing(), { type: 'reveal' }), guess('a'))).toThrow();
  });

  it('judges the guess automatically and gives the step points at the reveal, with the joker', () => {
    const s = run(playing(), next, guess('a', 'svar  C1'), guess('b'));
    expect(s.clueGuesses.a).toMatchObject({ verdict: 'right', auto: true });
    expect(s.clueGuesses.b).toMatchObject({ verdict: 'wrong', auto: true });
    expect(score(s, 'a')).toBe(0); // inga poäng (och ingen ledtråd om domen) förrän facit
    const shown = run(s, { type: 'reveal' });
    expect(score(shown, 'a')).toBe(8);
    expect(score(shown, 'b')).toBe(0);
    expect(() => applyAction(playing(), judge('a', true))).toThrow(/inte gissat/);
    const joker = run(game(), { type: 'usePowerup', teamId: 'a', kind: 'joker' }, { type: 'play' }, next, guess('a', 'Svar c1'), { type: 'reveal' });
    expect(score(joker, 'a')).toBe(16);
  });

  it('accepts other names for the destination and small typos, and the host can change the verdict', () => {
    const s = run(playing(game([Object.assign(rebus('ny'), { title: 'New York', accept: ['NYC'] })])), guess('a', 'nyc'), guess('b', 'New Yrok'), { type: 'join', teamId: 'c', name: 'C', color: 'gran' }, guess('c', 'Boston'));
    expect([s.clueGuesses.a.verdict, s.clueGuesses.b.verdict, s.clueGuesses.c.verdict]).toEqual(['right', 'right', 'wrong']);
    const judged = run(s, judge('b', false), { type: 'reveal' }, judge('c', true));
    expect(judged.clueGuesses.c).toEqual({ text: 'Boston', step: 0, verdict: 'right' });
    expect(judged.lastAwards).toEqual({ a: 10, c: 10 });
  });

  it('shows every clue even when all teams have guessed', () => {
    const s = run(playing(), guess('a'), guess('b'));
    expect(s.phase).toBe('playing');
    expect(run(s, next).clueStep).toBe(1);
  });

  it('can judge after the reveal', () => {
    const s = run(playing(), guess('a'), { type: 'reveal' }, judge('a', true));
    expect(score(s, 'a')).toBe(10);
  });

  it('keeps the last points value for steps past the ladder', () => {
    expect(cluePointsAt([10, 5], 0)).toBe(10);
    expect(cluePointsAt([10, 5], 4)).toBe(5);
    const s = run(playing(game([rebus('c', ['1', '2', '3', '4', '5'])], { cluePoints: [10, 5] })),
      next, next, next, guess('a'), judge('a', true), { type: 'reveal' });
    expect(score(s, 'a')).toBe(5);
  });

  it('blocks a team for the current clue only', () => {
    const s = run(playing(), block('a', 'b'));
    expect(() => applyAction(s, guess('b'))).toThrow(/blockerade/);
    expect(run(s, next, guess('b')).clueGuesses.b).toMatchObject({ text: 'Tomten', step: 1 });
  });

  it('refuses a blocker on the last clue and against a team that has guessed', () => {
    expect(() => applyAction(run(playing(), next, next), block('a', 'b'))).toThrow(/sista ledtråden/);
    const s = run(playing(), guess('b'));
    expect(() => applyAction(s, block('a', 'b'))).toThrow(/redan gissat/);
    expect(s.clueGuesses.b).toMatchObject({ text: 'Tomten', step: 0 });
    expect(s.powerups.a.blocker).toBe(1);
  });

  it('says ledtråden when a team is blocked twice', () => {
    const three = run(gameWith({ type: 'journey', items: [rebus('c1')] }, ['a', 'b', 'c']), { type: 'play' }, block('a', 'b'));
    expect(() => applyAction(three, block('c', 'b'))).toThrow(/blockerat på den här ledtråden/);
  });

  it('refuses 50/50', () => {
    expect(() => applyAction(playing(), { type: 'usePowerup', teamId: 'a', kind: 'fifty' })).toThrow(/50\/50 går inte/);
  });

  it('shows the video only after the reveal', () => {
    const items = [{ ...rebus('c1'), video: 'https://youtu.be/dQw4w9WgXcQ' }];
    const s = playing(game(items));
    expect(() => applyAction(s, { type: 'showVideo' })).toThrow(/efter facit/);
    expect(run(s, { type: 'reveal' }, { type: 'showVideo' }).video?.youtubeId).toBe('dQw4w9WgXcQ');
  });

  it('starts the next rebus fresh', () => {
    const s = run(playing(), next, guess('a'), { type: 'reveal' }, { type: 'next' });
    expect(s.itemIndex).toBe(1);
    expect(s.clueStep).toBe(0);
    expect(s.clueGuesses).toEqual({});
  });

  it('undoes a clue step but keeps a guess made after it, and brings back the block', () => {
    const s = run(playing(), block('a', 'b'), next, guess('a'), guess('b'), undo);
    expect(s.clueStep).toBe(0);
    expect(s.clueGuesses.a).toMatchObject({ text: 'Tomten', step: 1 });
    expect(s.clueGuesses.b).toMatchObject({ text: 'Tomten', step: 1 });
    expect(s.blocked.b).toBe('a');
  });

  it('keeps a block made after the undone clue step, so the spent blocker is not wasted', () => {
    const s = run(playing(), next, block('a', 'b'), undo);
    expect(s.clueStep).toBe(0);
    expect(s.blocked.b).toBe('a');
    expect(s.powerups.a.blocker).toBe(0);
  });

  it('undoes a verdict, also after the reveal', () => {
    const before = run(playing(), guess('a'), { type: 'reveal' });
    const s = run(before, judge('a', true), undo);
    expect(score(s, 'a')).toBe(0);
    expect(s.clueGuesses.a).toEqual({ text: 'Tomten', step: 0, verdict: 'wrong', auto: true });
    expect(s.phase).toBe('revealed');
  });

  it('lets a team that joins mid-rebus guess', () => {
    const s = run(playing(), next, { type: 'join', teamId: 'c', name: 'C', color: 'gran' }, guess('c'));
    expect(s.clueGuesses.c).toMatchObject({ text: 'Tomten', step: 1 });
  });

  it('fills in the clue state for a room saved by an older version', () => {
    const old = playing() as Partial<GameState>;
    delete old.clueStep;
    delete old.clueGuesses;
    const s = normalizeState(old as GameState);
    expect(s.clueStep).toBe(0);
    expect(s.clueGuesses).toEqual({});
  });
});

describe('Vart är vi på väg – vyer', () => {
  it('shows the clues so far and the step points, but not what teams guessed', () => {
    const s = run(playing(), next, guess('a', 'Tomten'));
    const v = publicView(s);
    expect(v.clues).toEqual(['🎅', '🎄']);
    expect(v.clueStep).toBe(1);
    expect(v.clueCount).toBe(3);
    expect(v.cluePointsNow).toBe(8);
    expect(v.cluePoints).toEqual([10, 8, 6, 4, 2]);
    expect(v.clueGuessedTeamIds).toEqual(['a']);
    expect(v.clueGuessSteps).toEqual({ a: 1 });
    expect(JSON.stringify(v)).not.toContain('Tomten');
    expect(JSON.stringify(teamView(s, 'b'))).not.toContain('Tomten');
    expect(teamView(s, 'a').myClueGuess).toEqual({ text: 'Tomten', step: 1 });
    expect(hostView(s).allClueGuesses.a).toEqual({ text: 'Tomten', step: 1, verdict: 'wrong', auto: true });
    expect(hostView(s).item?.steps).toHaveLength(3);
  });

  it('shows every clue, the guesses and the winners at the reveal', () => {
    const s = run(playing(), guess('a', 'Tomten'), guess('b', 'Rudolf'), judge('a', true), judge('b', false), { type: 'reveal' });
    const v = publicView(s);
    expect(v.clues).toEqual(['🎅', '🎄', '⭐']);
    expect(v.reveal?.title).toBe('Svar c1');
    expect(v.reveal?.clueGuesses?.b).toMatchObject({ text: 'Rudolf', step: 0, verdict: 'wrong' });
    expect(v.reveal?.winners).toEqual(['a']);
    expect(teamView(s, 'a').myAward).toBe(10);
    expect(teamView(s, 'b').myAward).toBeUndefined();
  });

  it('keeps the verdict from the phone until the reveal', () => {
    const s = run(playing(), guess('a', 'Tomten'), judge('a', true));
    expect(teamView(s, 'a').myClueGuess).toEqual({ text: 'Tomten', step: 0 });
    expect(teamView(run(s, { type: 'reveal' }), 'a').myClueGuess).toEqual({ text: 'Tomten', step: 0, verdict: 'right' });
  });

  it('has no clue fields in other round types', () => {
    const v = publicView(gameWith({ type: 'intro', items: [{ id: 'i', spotifyUri: 'spotify:track:i', title: 'T', artist: 'A', year: 1990 }] }));
    expect(v.clues).toBeUndefined();
    expect(v.clueGuessedTeamIds).toEqual([]);
  });
});

const song = (clue: string, n: string, extra: Record<string, unknown> = {}) => ({ clue, spotifyUri: `spotify:track:${n}`, song: `Låt ${n}`, ...extra });
const trip = (steps: unknown[]) => ({ id: 'rv', title: 'Rovaniemi', steps });

describe('Vart är vi på väg – låtar per steg', () => {
  const s0 = () => playing(gameWith({ type: 'journey', items: [trip([song('Norrut', 'a', { startMs: 30000 }), { clue: 'Utan låt' }, song('Skägg', 'c')])] }));

  it('plays the song of the current step', () => {
    expect(playbackFor(s0())).toEqual({ uri: 'spotify:track:a', startMs: 30000 });
    expect(playbackFor(run(s0(), next))).toEqual({ uri: undefined, startMs: 0 });
    expect(playbackFor(run(s0(), next, next))).toEqual({ uri: 'spotify:track:c', startMs: 0 });
  });

  it('plays the item song in other round types', () => {
    const s = run(gameWith({ type: 'intro', items: [{ id: 'i', spotifyUri: 'spotify:track:i', title: 'T', artist: 'A', year: 1990, startMs: 5000 }] }), { type: 'play' });
    expect(playbackFor(s)).toEqual({ uri: 'spotify:track:i', startMs: 5000 });
  });

  it('shows step images up to the current step only', () => {
    const img = `/media/${'b'.repeat(64)}.png`;
    const s = playing(gameWith({ type: 'journey', items: [trip([{ clue: 'Norrut' }, { clue: 'Bild', image: img }, { clue: 'Sist' }])] }));
    expect(publicView(s).clueImages).toEqual([null]);
    expect(publicView(run(s, next)).clueImages).toEqual([null, img]);
    expect(publicView(run(s, { type: 'reveal' })).clueImages).toEqual([null, img, null]);
    expect(publicView(s0()).clueImages).toBeUndefined();
  });

  it('never shows the song names to the players', () => {
    expect(publicView(run(s0(), next)).clues).toEqual(['Norrut', 'Utan låt']);
    expect(JSON.stringify(publicView(run(s0(), { type: 'reveal' })))).not.toContain('Låt a');
  });
});

const quiz = (items: unknown[]) => ({ id: 'q', title: 'Q', rounds: [{ id: 'r', type: 'journey', title: 'Vart är vi på väg?', items }] });

describe('Vart är vi på väg – format', () => {
  it('fills the defaults', () => {
    const r = validateQuiz(quiz([trip([{ clue: ' Norrut ' }, song('Skägg', 'c')])])).rounds[0];
    expect(r.items[0].steps).toEqual([{ clue: 'Norrut', startMs: 0 }, { clue: 'Skägg', spotifyUri: 'spotify:track:c', startMs: 0, song: 'Låt c' }]);
    expect(r.items[0]).toMatchObject({ title: 'Rovaniemi', artist: '', year: 0 });
    expect(r.settings.cluePoints).toEqual([10, 8, 6, 4, 2]);
  });

  it('needs 2–5 steps', () => {
    expect(() => validateQuiz(quiz([trip([{ clue: 'a' }])]))).toThrow(/2–5 steg/);
    expect(() => validateQuiz(quiz([trip(Array.from({ length: 6 }, () => ({ clue: 'a' })))]))).toThrow(/2–5 steg/);
  });

  it('needs a clue of at most 160 characters on every step', () => {
    expect(() => validateQuiz(quiz([trip([{ clue: 'a' }, { clue: '  ' }])]))).toThrow(/ledtråd 2 är tom/);
    expect(() => validateQuiz(quiz([trip([{ clue: 'a' }, { clue: 'x'.repeat(161) }])]))).toThrow(/högst 160 tecken/);
    expect(validateQuiz(quiz([trip([{ clue: 'a' }, { clue: 'x'.repeat(160) }])])).rounds[0].items[0].steps![1].clue).toHaveLength(160);
  });

  it('takes an optional image per step', () => {
    const img = `/media/${'a'.repeat(64)}.png`;
    const steps = validateQuiz(quiz([trip([{ clue: 'a', image: img }, { clue: 'b' }])])).rounds[0].items[0].steps!;
    expect(steps[0].image).toBe(img);
    expect(steps[1].image).toBeUndefined();
    expect(() => validateQuiz(quiz([trip([{ clue: 'a', image: 'https://x/y.png' }, { clue: 'b' }])]))).toThrow(/ledtråd 1: bilden är ogiltig/);
  });

  it('checks the step songs', () => {
    expect(() => validateQuiz(quiz([trip([{ clue: 'a', spotifyUri: 'https://open.spotify.com/track/x' }, { clue: 'b' }])]))).toThrow(/spotify:track:/);
  });

  it('needs 1–8 destinations', () => {
    expect(() => validateQuiz(quiz(Array.from({ length: 9 }, (_, i) => ({ ...trip([{ clue: 'a' }, { clue: 'b' }]), id: `t${i}` }))))).toThrow(/1–8 resmål/);
  });

  it('validates the points scale', () => {
    const q = (cluePoints: unknown) => ({ ...quiz([trip([{ clue: 'a' }, { clue: 'b' }])]), rounds: [{ ...quiz([]).rounds[0], items: [trip([{ clue: 'a' }, { clue: 'b' }])], settings: { cluePoints } }] });
    expect(validateQuiz(q([5, 3])).rounds[0].settings.cluePoints).toEqual([5, 3]);
    expect(() => validateQuiz(q([0]))).toThrow(/poängstegen/);
  });

  it('lists a broken destination as a problem without hiding the round', () => {
    const problems = quizProblems(quiz([trip([{ clue: 'a' }, { clue: 'b' }]), { ...trip([{ clue: 'bara en' }]), id: 't2' }]));
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/Runda 1, resmål 2: .*2–5 steg/);
  });
});
