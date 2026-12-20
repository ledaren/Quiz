import { describe, it, expect } from 'vitest';
import { applyAction, createGame } from '../src/game';
import { itemNet } from '../src/grinch';
import { validateQuiz } from '../src/quiz';
import { hostView, publicView, teamView } from '../src/views';
import type { Action, GameState } from '../src/types';
import { gameWith, item, run, score } from './helpers';

const adj = (teamId: string, delta: number): Action => ({ type: 'adjustScore', teamId, delta });
const start: Action = { type: 'startIntermission' };
const end: Action = { type: 'endIntermission' };
const grinchIn: Action = { type: 'revealGrinch' };
const steal = (teamId: string, targetId: string): Action => ({ type: 'grinchSteal', teamId, targetId });
const years = (a: number, b: number, c?: number): Action[] => [
  { type: 'play' }, { type: 'openAnswers', now: 0 },
  { type: 'submitYear', teamId: 'a', year: a, now: 1 }, { type: 'submitYear', teamId: 'b', year: b, now: 1 },
  ...(c !== undefined ? [{ type: 'submitYear', teamId: 'c', year: c, now: 1 } as Action] : []),
  { type: 'closeAnswers' },
];
/** Närmast året, tre låtar från 1990; exakt = 5 p enligt standardskalan. */
const nearGame = (teams = ['a', 'b']) => gameWith({ type: 'nearYear', settings: { closestBonus: 0 }, items: [item('x', 1990), item('y', 1990), item('z', 1990)] }, teams);
/** b ligger sist och blir Grinchen; pausen är slut. */
const withGrinch = (teams = ['a', 'b']) => run(nearGame(teams), adj('a', 10), ...(teams.includes('c') ? [adj('c', 5)] : []), start, grinchIn, end);

describe('Grinchen väljs i pausen', () => {
  it('laget som ligger sist blir Grinchen, men först när quizmastern släpper in den', () => {
    const s = run(nearGame(), adj('a', 3), start);
    expect(s.grinch).toEqual({ teamId: 'b', pending: true });
    expect(publicView(s).grinch).toBeUndefined();
    expect(publicView(s).grinchWaiting).toBe(true);
    const shown = applyAction(s, grinchIn);
    expect(publicView(shown).grinch).toMatchObject({ teamId: 'b', shows: 1, heart: false, canSteal: false });
    expect(publicView(shown).grinchWaiting).toBeUndefined();
  });

  it('ingen Grinch när alla har lika många poäng eller bara ett lag spelar', () => {
    expect(run(nearGame(), start).grinch).toBeUndefined();
    expect(run(nearGame(['a']), adj('a', 2), start).grinch).toBeUndefined();
  });

  it('delad sistaplats: först i namnordning', () => {
    expect(run(nearGame(['a', 'b', 'c']), adj('a', 3), start).grinch?.teamId).toBe('b');
  });

  it('TV:n vet om Grinchen har visats än (förvarningarna gäller bara före första gången)', () => {
    const s = run(nearGame(), adj('a', 3), start);
    expect(publicView(s).grinchShows).toBe(0);
    expect(publicView(applyAction(s, grinchIn)).grinchShows).toBe(1);
    expect(publicView(run(applyAction(s, grinchIn), end, adj('a', -3), start)).grinchShows).toBe(1); // ingen ny Grinch: antalet står kvar
  });

  it('Fortsätt utan entré: Grinchen gäller ändå', () => {
    const s = run(nearGame(), adj('a', 3), start, end);
    expect(publicView(s).grinch?.teamId).toBe('b');
    expect(s.grinchShows).toBe(1);
  });

  it('nästa paus väljer en ny Grinch, och antalet visningar räknas', () => {
    const s = run(withGrinch(), adj('b', 20), start, grinchIn);
    expect(publicView(s).grinch).toMatchObject({ teamId: 'a', shows: 2 });
  });

  it('quizmastern vet vem Grinchen blir redan innan den släpps in (för manuset)', () => {
    const s = run(nearGame(), adj('a', 3), start);
    expect(hostView(s).grinchNext).toEqual({ teamId: 'b' });
    expect(publicView(s)).not.toHaveProperty('grinchNext');
    expect(hostView(applyAction(s, grinchIn)).grinchNext).toBeUndefined();
  });

  it('släpp in Grinchen går bara i pausen och bara en gång', () => {
    expect(() => run(nearGame(), grinchIn)).toThrow(/bara i pausen/);
    expect(() => run(nearGame(), adj('a', 3), start, grinchIn, grinchIn)).toThrow(/Ingen Grinch/);
  });

  it('ingen Grinch inför finalen', () => {
    const quiz = validateQuiz({ id: 'q', title: 'Q', rounds: [
      { id: 'r1', title: 'R1', type: 'nearYear', items: [item('x')] },
      { id: 'f', title: 'Final', type: 'final', category: 'Jul', pauseBefore: true, items: [{ id: 'f1', title: 'T', artist: 'A', year: 1990, questions: [{ id: 'q1', text: '?', answer: '!', points: 1 }] }] },
    ] });
    let s: GameState = createGame('ABCD', quiz);
    s = run(s, { type: 'join', teamId: 'a', name: 'A', color: 'lingon' }, { type: 'join', teamId: 'b', name: 'B', color: 'gran' }, { type: 'startRound' });
    s = run(s, ...years(1990, 1950), { type: 'next' });
    expect(s.intermission).toBe(true);
    expect(s.grinch).toBeUndefined();
  });
});

describe('Grinchen i Vart är vi på väg', () => {
  const dest = (id: string) => ({ id, title: `Svar ${id}`, steps: ['1', '2', '3'].map(clue => ({ clue })) });
  const trip = () => run(gameWith({ type: 'journey', items: [dest('c1'), dest('c2')] }), adj('a', 10), start, grinchIn, end, { type: 'play' });
  const guess = (teamId: string, text: string): Action => ({ type: 'guessClue', teamId, text });

  it('tar resmålets poäng från laget, och en ändrad dom räknas om', () => {
    const s = run(trip(), steal('b', 'a'), guess('a', 'Svar c1'), guess('b', 'Fel'), { type: 'reveal' });
    const got = s.lastAwards!.a;
    expect(got).toBeGreaterThan(0);
    expect(publicView(s).reveal?.grinch).toMatchObject({ teamId: 'b', targetId: 'a', stolen: got });
    expect([score(s, 'a'), score(s, 'b')]).toEqual([10, got]);
    const judged = run(s, { type: 'judgeClue', teamId: 'a', correct: false });
    expect([score(judged, 'a'), score(judged, 'b')]).toEqual([10, 0]);
  });

  it('hjärtat växer när Grinchen ensam har flest poäng på resmålet', () => {
    const s = run(trip(), guess('b', 'Svar c1'), { type: 'reveal' });
    expect(publicView(s).reveal?.grinch?.heart).toBe(s.lastAwards!.b);
    expect(score(s, 'b')).toBe(2 * s.lastAwards!.b);
  });
});

describe('stölden', () => {
  it('är hemlig fram till facit: TV:n och de andra lagen ser att Grinchen stjäl, men inte från vem', () => {
    const s = run(withGrinch(['a', 'b', 'c']), steal('b', 'a'), { type: 'play' });
    expect(publicView(s).grinch?.steal).toEqual({ current: true });
    expect(publicView(s).effect).toMatchObject({ kind: 'steal', teamId: 'b' });
    expect(publicView(s).effect?.targetId).toBeUndefined();
    expect(teamView(s, 'a').grinch?.steal).toEqual({ current: true });
    expect(teamView(s, 'a').effect?.targetId).toBeUndefined();
    expect(teamView(s, 'c').grinch?.steal).toEqual({ current: true });
    // Grinchen själv och quizmastern vet.
    expect(teamView(s, 'b').grinch?.steal).toEqual({ targetId: 'a', current: true });
    expect(hostView(s).grinch?.steal).toEqual({ targetId: 'a', current: true });
    expect(hostView(s).effect?.targetId).toBe('a');
  });

  it('vid facit och efteråt syns det vem Grinchen stal från', () => {
    const s = run(withGrinch(['a', 'b', 'c']), steal('b', 'a'), ...years(1990, 1950, 1950));
    expect(publicView(s).grinch?.steal).toEqual({ targetId: 'a', current: true });
    expect(publicView(run(s, { type: 'next' })).grinch?.steal).toEqual({ targetId: 'a', current: false });
  });

  it('allt mållaget får på låten går till Grinchen', () => {
    const s = run(withGrinch(), steal('b', 'a'), ...years(1990, 1950));
    expect(score(s, 'a')).toBe(10 + 5 - 5);
    expect(score(s, 'b')).toBe(5);
    expect(publicView(s).reveal?.grinch).toEqual({ teamId: 'b', targetId: 'a', stolen: 5 });
    expect(publicView(s).reveal?.points).toEqual({ a: 5 }); // +N visar lagets egna poäng
  });

  it('facit visar netto: offret fick 0 på låten och Grinchen fick det stulna, precis som ställningen', () => {
    const before = withGrinch();
    const s = run(before, steal('b', 'a'), ...years(1990, 1950));
    const r = publicView(s).reveal!;
    const a = itemNet(r.grinch, 'a', r.points?.a ?? 0);
    const b = itemNet(r.grinch, 'b', r.points?.b ?? 0);
    expect(a).toEqual({ own: 5, stolen: 5, loot: 0, heart: 0, net: 0 });
    expect(b).toEqual({ own: 0, stolen: 0, loot: 5, heart: 0, net: 5 });
    expect(score(s, 'a') - score(before, 'a')).toBe(a.net);
    expect(score(s, 'b') - score(before, 'b')).toBe(b.net);
    // Ett lag som Grinchen inte rörde: netto är lagets egna poäng.
    expect(itemNet(r.grinch, 'c', 3)).toEqual({ own: 3, stolen: 0, loot: 0, heart: 0, net: 3 });
    expect(itemNet(undefined, 'a', 3).net).toBe(3);
  });

  it('fick målet inga poäng går Grinchen tomhänt', () => {
    const s = run(withGrinch(['a', 'b', 'c']), steal('b', 'c'), ...years(1990, 1950, 1950));
    expect(score(s, 'b')).toBe(0);
    expect(publicView(s).reveal?.grinch).toEqual({ teamId: 'b', targetId: 'c', stolen: 0 });
  });

  it('en gång per Grinch, och bara Grinchen', () => {
    const s = run(withGrinch(), steal('b', 'a'));
    expect(() => applyAction(s, steal('b', 'a'))).toThrow(/redan stulit/);
    expect(() => run(withGrinch(), steal('a', 'b'))).toThrow(/inte Grinchen/);
    expect(() => run(withGrinch(), steal('b', 'b'))).toThrow(/er själva/);
  });

  it('stölden gäller bara låten den valdes på', () => {
    const s = run(withGrinch(), steal('b', 'a'), ...years(1950, 1950), { type: 'next' }, ...years(1990, 1950));
    expect(score(s, 'a')).toBe(15);
    expect(score(s, 'b')).toBe(0);
  });

  it('väljs före facit, inte efter', () => {
    expect(() => run(withGrinch(), ...years(1990, 1950), steal('b', 'a'))).toThrow(/Går inte just nu/);
  });

  it('TV-effekten annonserar att Grinchen har slagit till', () => {
    const s = run(withGrinch(), steal('b', 'a'));
    expect(publicView(s).effect).toEqual({ id: 1, kind: 'steal', teamId: 'b' });
    expect(publicView(s).grinch).toMatchObject({ steal: { current: true }, canSteal: false });
  });

  it('dömning efter facit räknar om stölden', () => {
    const lyrics = gameWith({ type: 'lyrics', items: [item('x', 1990, { pauseMs: 5000, questions: [{ id: 'q1', text: '?', answer: 'ja', points: 4 }] })] });
    let s = run(lyrics, adj('a', 10), start, grinchIn, end, steal('b', 'a'), { type: 'play' }, { type: 'openAnswers', now: 0 }, { type: 'submitTexts', teamId: 'a', texts: { q1: 'ja' }, now: 1 }, { type: 'submitTexts', teamId: 'b', texts: { q1: 'ja' }, now: 1 }, { type: 'reveal' });
    expect(score(s, 'b')).toBe(0);
    s = applyAction(s, { type: 'judgeText', teamId: 'a', questionId: 'q1', verdict: 'right' });
    expect([score(s, 'a'), score(s, 'b')]).toEqual([10, 4]);
    s = applyAction(s, { type: 'judgeText', teamId: 'a', questionId: 'q1', verdict: 'half' });
    expect([score(s, 'a'), score(s, 'b')]).toEqual([10, 2]);
  });

  it('Ångra facit tar tillbaka stölden men inte valet', () => {
    const s = run(withGrinch(), steal('b', 'a'), ...years(1990, 1950), { type: 'undo', now: 99 });
    expect([score(s, 'a'), score(s, 'b')]).toEqual([10, 0]);
    expect(s.grinch?.steal?.targetId).toBe('a');
  });
});

describe('hjärtat växer', () => {
  it('vinner Grinchen en låt får laget poängen en gång till', () => {
    const s = run(withGrinch(), ...years(1950, 1990));
    expect(score(s, 'b')).toBe(10);
    expect(publicView(s).reveal?.grinch).toEqual({ teamId: 'b', heart: 5 });
    expect(itemNet(publicView(s).reveal?.grinch, 'b', 5)).toMatchObject({ own: 5, heart: 5, net: 10 });
    expect(publicView(s).grinch).toMatchObject({ heart: true, canSteal: false });
  });

  it('delad vinst räcker inte: Grinchen måste ensam få flest poäng', () => {
    const s = run(withGrinch(), ...years(1990, 1990));
    expect(score(s, 'b')).toBe(5);
    expect(publicView(s).reveal?.grinch).toBeUndefined();
    expect(publicView(s).grinch).toMatchObject({ heart: false });
  });

  it('en stöld på en låt som Grinchen delar vinsten på blir av', () => {
    const s = run(withGrinch(), steal('b', 'a'), ...years(1990, 1990));
    expect([score(s, 'a'), score(s, 'b')]).toEqual([10, 10]);
  });

  it('i stället för stölden på samma låt, och sedan stjäl Grinchen inte mer', () => {
    const s = run(withGrinch(), steal('b', 'a'), ...years(1950, 1990));
    expect([score(s, 'a'), score(s, 'b')]).toEqual([10, 10]);
    expect(publicView(s).reveal?.grinch).toEqual({ teamId: 'b', heart: 5 });
    const next = run(withGrinch(), ...years(1950, 1990), { type: 'next' });
    expect(() => applyAction(next, steal('b', 'a'))).toThrow(/hjärta/);
  });

  it('växer bara en gång', () => {
    const s = run(withGrinch(), ...years(1950, 1990), { type: 'next' }, ...years(1950, 1990));
    expect(score(s, 'b')).toBe(15);
    expect(publicView(s).reveal?.grinch).toBeUndefined();
  });

  it('en dom efter facit som tar vinsten krymper hjärtat igen', () => {
    const lyrics = gameWith({ type: 'lyrics', items: [item('x', 1990, { pauseMs: 5000, questions: [{ id: 'q1', text: '?', answer: 'ja', points: 4 }] })] });
    let s = run(lyrics, adj('a', 10), start, grinchIn, end, { type: 'play' }, { type: 'openAnswers', now: 0 }, { type: 'submitTexts', teamId: 'a', texts: { q1: 'ja' }, now: 1 }, { type: 'submitTexts', teamId: 'b', texts: { q1: 'ja' }, now: 1 }, { type: 'reveal' },
      { type: 'judgeText', teamId: 'b', questionId: 'q1', verdict: 'right' });
    expect(score(s, 'b')).toBe(8);
    s = applyAction(s, { type: 'judgeText', teamId: 'b', questionId: 'q1', verdict: 'wrong' });
    expect(score(s, 'b')).toBe(0);
    expect(s.grinch?.heart).toBeUndefined();
  });

  it('en buzz som döms rätt räknas också', () => {
    const intro = gameWith({ type: 'intro', items: [item('x')] });
    const s = run(intro, adj('a', 10), start, grinchIn, end, { type: 'play' }, { type: 'buzz', teamId: 'b', now: 1 }, { type: 'judgeBuzz', correct: true });
    expect(score(s, 'b')).toBe(6);
  });
});

describe('Grinchen i mobilen', () => {
  it('canSteal syns för Grinchen och för alla (TV:n visar vem som kan stjäla)', () => {
    const s = withGrinch();
    expect(teamView(s, 'b').grinch).toMatchObject({ teamId: 'b', canSteal: true });
  });

  it('en Grinch som visas när låten redan har facit gör inget på den låten', () => {
    let s = run(nearGame(), adj('a', 10), ...years(1990, 1950), start, grinchIn, end);
    expect(score(s, 'b')).toBe(0);
    expect(publicView(s).grinch?.canSteal).toBe(false);
    s = run(s, { type: 'next' });
    expect(publicView(s).grinch?.canSteal).toBe(true);
  });
});

describe('hemlig Grinch från andra pausen', () => {
  /** Fyra lag: a leder, d sist. Första pausen: d blir Grinch och visas. Sedan andra pausen. */
  const four = () => run(nearGame(['a', 'b', 'c', 'd']), adj('a', 10), adj('b', 6), adj('c', 3), start, grinchIn, end);
  const second = () => run(four(), start, grinchIn);

  it('väljs i hemlighet bland alla utom ledaren (fyra lag), och bara laget själv och quizmastern vet', () => {
    const s = second();
    const g = s.grinch!;
    expect(['b', 'c', 'd']).toContain(g.teamId);
    // Tre misstänkta: ett lag som inte är Grinchen kan inte räkna ut vem det är.
    expect(g.hidden).toEqual(['b', 'c', 'd']);
    expect(publicView(s).grinch).toMatchObject({ hidden: true, suspects: ['b', 'c', 'd'], shows: 2 });
    expect(publicView(s).grinch?.teamId).toBeUndefined();
    for (const other of ['b', 'c', 'd'].filter(t => t !== g.teamId)) expect(teamView(s, other).grinch?.teamId).toBeUndefined();
    expect(teamView(s, 'a').grinch?.teamId).toBeUndefined();
    expect(teamView(s, g.teamId).grinch?.teamId).toBe(g.teamId);
    expect(hostView(s).grinch?.teamId).toBe(g.teamId);
  });

  it('valet beror på spelet, inte på slumpen: samma läge ger samma Grinch', () => {
    expect(second().grinch?.teamId).toBe(second().grinch?.teamId);
  });

  it('stölden avslöjar inte Grinchen förrän vid facit, och sedan är den känd', () => {
    let s = run(second(), end);
    const g = s.grinch!.teamId;
    s = run(s, steal(g, 'a'));
    expect(publicView(s).effect?.teamId).toBeUndefined();
    expect(publicView(s).grinch?.teamId).toBeUndefined();
    // Offret är hemligt till facit: varken TV:n eller de andra lagen (inte heller offret) får veta vem det är.
    expect(publicView(s).effect?.targetId).toBeUndefined();
    expect(teamView(s, 'a').effect?.targetId).toBeUndefined();
    s = run(s, { type: 'play' }, { type: 'openAnswers', now: 0 }, { type: 'submitYear', teamId: 'a', year: 1990, now: 1 }, { type: 'closeAnswers' });
    expect(publicView(s).reveal?.grinch).toMatchObject({ teamId: g, targetId: 'a', stolen: 5 });
    expect(publicView(s).grinch?.teamId).toBe(g);
    expect(publicView(run(s, { type: 'next' })).grinch).toMatchObject({ teamId: g, hidden: false });
  });

  it('"det var X som var Grinchen" gäller bara låten där den avslöjades', () => {
    let s = run(second(), end);
    const g = s.grinch!.teamId;
    s = run(s, steal(g, 'a'), { type: 'play' }, { type: 'openAnswers', now: 0 }, { type: 'submitYear', teamId: 'a', year: 1990, now: 1 }, { type: 'closeAnswers' });
    expect(publicView(s).grinch?.unmasked).toBe(true);
    // Nästa låt vinner Grinchen ensam: hjärtat växer, men avslöjandet upprepas inte.
    s = run(s, { type: 'next' }, { type: 'play' }, { type: 'openAnswers', now: 0 }, { type: 'submitYear', teamId: g, year: 1990, now: 1 }, { type: 'closeAnswers' });
    expect(publicView(s).reveal?.grinch?.heart).toBeDefined();
    expect(publicView(s).grinch?.unmasked).toBeUndefined();
    expect(publicView(s).grinch?.teamId).toBe(g);
  });

  it('med tre lag går en hemlighet inte att hålla: Grinchen är öppen och laget som ligger sist', () => {
    // a 10, c 5, b 0: b ligger sist.
    const s = run(withGrinch(['a', 'b', 'c']), start, grinchIn);
    expect(s.grinch?.hidden).toBeUndefined();
    expect(s.grinch?.teamId).toBe('b');
    expect(publicView(s).grinch?.teamId).toBe('b');
  });

  it('med fem lag (max): nedre halvan, tre lag', () => {
    const five = run(nearGame(['a', 'b', 'c', 'd', 'e']), adj('a', 9), adj('b', 7), adj('c', 5), adj('d', 3), start, grinchIn, end, start, grinchIn);
    expect(five.grinch?.hidden).toEqual(['c', 'd', 'e']);
  });

  it('med bara två lag i nedre halvan… eller färre: då är Grinchen öppen som förut', () => {
    const s = run(withGrinch(), start, grinchIn); // två lag: nedre halvan är bara ett lag
    expect(s.grinch?.hidden).toBeUndefined();
    expect(publicView(s).grinch?.teamId).toBeDefined();
  });

  it('första Grinchen är alltid öppen och laget som ligger sist', () => {
    const s = four();
    expect(s.grinch).toMatchObject({ teamId: 'd' });
    expect(s.grinch?.hidden).toBeUndefined();
  });
});

describe('Grinchen mellan pauserna', () => {
  it('stannar kvar: samma lag som förra gången märks', () => {
    const s = run(withGrinch(), start, grinchIn);
    expect(publicView(s).grinch).toMatchObject({ teamId: 'b', again: true });
    expect(publicView(withGrinch()).grinch?.again).toBeUndefined();
  });

  it('sover när alla ligger lika efter första Grinchen, och har gått hem inför finalen', () => {
    const s = run(withGrinch(), adj('b', 10), start);
    expect(s.grinch).toBeUndefined();
    expect(publicView(s).grinchAway).toBe('tied');
    // Före första Grinchen säger TV:n ingenting (det ska vara en överraskning).
    expect(publicView(run(nearGame(), start)).grinchAway).toBeUndefined();
  });

  it('sista chansen att stjäla: sista låten före nästa paus (eller finalen)', () => {
    const quiz = validateQuiz({ id: 'q', title: 'Q', rounds: [
      { id: 'r1', title: 'R1', type: 'nearYear', items: [item('x', 1990), item('y', 1990)] },
      { id: 'r2', title: 'R2', type: 'nearYear', pauseBefore: true, items: [item('z', 1990)] },
    ] });
    let s = createGame('ABCD', quiz);
    s = run(s, { type: 'join', teamId: 'a', name: 'A', color: 'lingon' }, { type: 'join', teamId: 'b', name: 'B', color: 'gran' }, { type: 'startRound' },
      adj('a', 3), start, grinchIn, end);
    expect(teamView(s, 'b').grinch?.lastChance).toBe(false);
    s = run(s, { type: 'play' }, { type: 'reveal' }, { type: 'next' });
    expect(teamView(s, 'b').grinch).toMatchObject({ canSteal: true, lastChance: true });
  });
});

describe('pauser i körschemat', () => {
  const quiz = () => validateQuiz({ id: 'q', title: 'Q', rounds: [
    { id: 'r1', title: 'R1', type: 'nearYear', pauseBefore: true, items: [item('x')] },
    { id: 'r2', title: 'R2', type: 'nearYear', pauseBefore: true, items: [item('y')] },
    { id: 'r3', title: 'R3', type: 'nearYear', items: [item('z')] },
  ] });

  it('pauseBefore ignoreras på första rundan', () => {
    expect(quiz().rounds.map(r => !!r.pauseBefore)).toEqual([false, true, false]);
    expect(() => validateQuiz({ id: 'q', title: 'Q', rounds: [{ id: 'r', title: 'R', type: 'nearYear', pauseBefore: 'ja', items: [item('x')] }] })).toThrow(/pauseBefore/);
  });

  it('pausen och Grinchen kommer av sig själva när rundan börjar', () => {
    let s = createGame('ABCD', quiz());
    s = run(s, { type: 'join', teamId: 'a', name: 'A', color: 'lingon' }, { type: 'join', teamId: 'b', name: 'B', color: 'gran' }, { type: 'startRound' });
    expect(s.intermission).toBeUndefined();
    s = run(s, ...years(1990, 1950), { type: 'next' });
    expect(s.phase).toBe('roundIntro');
    expect(s.roundIndex).toBe(1);
    expect(s.intermission).toBe(true);
    expect(s.grinch).toEqual({ teamId: 'b', pending: true });
    s = run(s, end, ...years(1990, 1950), { type: 'next' });
    expect(s.roundIndex).toBe(2);
    expect(s.intermission).toBeUndefined();
  });

  it('Ångra tar bort den automatiska pausen och går tillbaka till facit', () => {
    let s = createGame('ABCD', quiz());
    s = run(s, { type: 'join', teamId: 'a', name: 'A', color: 'lingon' }, { type: 'join', teamId: 'b', name: 'B', color: 'gran' }, { type: 'startRound' });
    s = run(s, ...years(1990, 1950), { type: 'next' }, { type: 'undo', now: 99 });
    expect(s.phase).toBe('revealed');
    expect(s.intermission).toBeUndefined();
    expect(s.grinch).toBeUndefined();
  });
});
