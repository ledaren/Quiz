import { describe, it, expect } from 'vitest';
import { applyAction, createGame } from '../src/game';
import { eveningPrizes, prizeNeighbours, type Diary } from '../src/prizes';
import { validateQuiz } from '../src/quiz';
import type { Action, GameState, PowerupKind } from '../src/types';
import { hostView, publicView, teamView } from '../src/views';
import { item, run } from './helpers';

const final = { type: 'final', category: 'Jul', items: [item('f1', 1990, { questions: [{ id: 'fq', text: 'Vad?', answer: 'Det' }] })] };
const years = (n = 2, extra: Record<string, unknown> = {}) =>
  ({ type: 'nearYear', settings: { closestBonus: 0 }, items: Array.from({ length: n }, (_, i) => item(`y${i}`, 1990)), ...extra });
const intro = { type: 'intro', items: [item('i1'), item('i2')] };

function multi(rounds: Record<string, unknown>[], teams = ['a', 'b']): GameState {
  const quiz = validateQuiz({ id: 'q', title: 'Q', rounds: rounds.map((r, i) => ({ id: `r${i}`, title: `Runda ${i + 1}`, ...r })) });
  let s = createGame('ABCD', quiz);
  for (const t of teams) s = applyAction(s, { type: 'join', teamId: t, name: t.toUpperCase(), color: 'lingon' });
  return applyAction(s, { type: 'startRound' });
}
const joker = (teamId: string): Action => ({ type: 'usePowerup', teamId, kind: 'joker' as PowerupKind });
/** En årtalslåt från spelad till facit. */
const yearSong = (answers: Record<string, number>): Action[] => [
  { type: 'openAnswers', now: 0 }, ...Object.entries(answers).map(([teamId, year]): Action => ({ type: 'submitYear', teamId, year, now: 1 })), { type: 'reveal' }];
const pause: Action[] = [{ type: 'startIntermission', now: 1 }, { type: 'endIntermission', now: 2 }];
const show = (to: string, now = 100): Action => ({ type: 'prizes', show: to, now });

/** Dagbok med bara det provet handlar om. */
const diary = (over: Partial<Diary>): Diary => ({ rounds: [], tally: {}, pauses: [], ...over });
const given = (d: Diary | undefined, teams = ['a', 'b']) =>
  Object.fromEntries(eveningPrizes({ diary: d, teams: teams.map(id => ({ id })) } as unknown as GameState).map(p => [p.teamId, p]));
const best = (over: Record<string, unknown> = {}) => ({ jokerGain: 0, buzzes: 0, run: 0, streak: 0, ...over });

describe('dagboken', () => {
  it('samlar poäng per runda, bästa låt och sviten när låten lämnas', () => {
    let s = multi([years(3), final]);
    s = run(s, { type: 'play' }, ...yearSong({ a: 1990, b: 1950 }));
    expect(s.diary).toBeUndefined();
    const first = s.lastAwards!.a;
    s = run(s, { type: 'next' }, ...yearSong({ a: 1990 }), { type: 'next' }, ...yearSong({ b: 1990 }), { type: 'next' });
    expect(s.phase).toBe('roundIntro');
    expect(s.diary!.rounds[0]).toMatchObject({ type: 'nearYear', title: 'Runda 1', points: { a: 2 * first, b: first } });
    expect(s.diary!.tally.a).toMatchObject({ streak: 2, run: 0, best: { points: first, round: 'Runda 1' } });
    expect(s.diary!.tally.b).toMatchObject({ streak: 1, run: 1 });
  });

  it('jokerns extra poäng och rätt på knappen räknas', () => {
    let s = run(multi([years(1), intro, final]), joker('a'), { type: 'play' }, ...yearSong({ a: 1990 }));
    const award = s.lastAwards!.a;
    s = run(s, { type: 'next' }, { type: 'play' }, { type: 'buzz', teamId: 'b', now: 1 }, { type: 'judgeBuzz', correct: true }, { type: 'next' });
    expect(s.diary!.tally.a.jokerGain).toBe(award / 2);
    expect(s.diary!.tally.b).toMatchObject({ buzzes: 1, jokerGain: 0 });
  });

  it('en ångrad låt försvinner ur dagboken', () => {
    let s = run(multi([years(2), final]), { type: 'play' }, ...yearSong({ a: 1990 }), { type: 'next' });
    expect(s.diary!.tally.a.streak).toBe(1);
    s = applyAction(s, { type: 'undo', now: 5 });
    expect(s.diary).toBeUndefined();
  });

  it('placeringen vid varje paus sparas', () => {
    const s = run(multi([years(2), final]), { type: 'play' }, ...yearSong({ a: 1990 }), ...pause);
    expect(s.diary!.pauses).toEqual([{ a: 1, b: 2 }]);
  });

  it('trådens bonus räknas en gång: inte som en låt i sviten, och låten innan räknas inte igen', () => {
    const song = (id: string, title: string, threadWord: string) => item(id, 1980, { title, threadWord });
    const thread = { type: 'thread', thread: 'Väder', items: [song('t1', 'Purple Rain', 'Rain'), song('t2', 'Here Comes the Sun', 'Sun'), song('t3', 'Riders on the Storm', 'Storm')] };
    let s = run(multi([thread, final]), { type: 'play', now: 0 });
    for (const text of ['Purple Rain', 'Here Comes the Sun', 'Riders on the Storm'])
      s = run(s, { type: 'submitTexts', teamId: 'a', texts: { titel: text }, now: 1 }, { type: 'reveal' }, { type: 'next', now: 100 });
    const songs = s.teams[0].score;
    s = run(s, { type: 'guessThread', teamId: 'a', text: 'Väder', now: 101 }, { type: 'closeAnswers', now: 200 }, { type: 'reveal' });
    expect(s.teams[0].score).toBeGreaterThan(songs);
    s = applyAction(s, { type: 'next', now: 300 });
    expect(s.phase).toBe('roundIntro');
    expect(s.diary!.rounds[0]!.points).toEqual({ a: s.teams[0].score, b: 0 });
    expect(s.diary!.tally.a.streak).toBe(3);
  });

  it('säcken bryter sviten och är aldrig en fullträff, men poängen räknas i rundan', () => {
    const sack = { type: 'sack', items: ['s1', 's2'].map(id => ({ id, questions: [{ id: 'q', text: 'Vad?', answer: 'Rätt', wrongs: ['Fel 1', 'Fel 2', 'Fel 3'] }] })) };
    let s = run(multi([years(2), sack, final]), { type: 'play' }, ...yearSong({ a: 1990 }), { type: 'next' }, ...yearSong({ a: 1990 }), { type: 'next' });
    const best = s.diary!.tally.a.best;
    const before = s.teams[0].score;
    s = run(s, { type: 'play', now: 0 });
    for (let i = 0; i < 2; i++) {
      s = run(s, { type: 'submitTexts', teamId: 'a', texts: { q: 'Rätt' }, now: 1 });
      if (s.phase === 'answering') s = applyAction(s, { type: 'closeAnswers', now: 2 });
      if (s.phase !== 'revealed') s = applyAction(s, { type: 'reveal' });
      if (!i) s = applyAction(s, { type: 'sackChoice', teamId: 'a', stay: false });
      s = applyAction(s, { type: 'next', now: 3 });
    }
    expect(s.phase).toBe('roundIntro');
    expect(s.teams[0].score).toBeGreaterThan(before);
    expect(s.diary!.rounds[1]!.points.a).toBe(s.teams[0].score - before);
    expect(s.diary!.tally.a).toMatchObject({ streak: 2, run: 0, best });
  });

  it('finalens poäng räknas inte', () => {
    let s = run(multi([years(1), final]), { type: 'play' }, ...yearSong({ a: 1990 }), { type: 'next' });
    const before = structuredClone(s.diary);
    s = run(s, { type: 'placeWager', teamId: 'a', amount: 1 }, { type: 'play' }, { type: 'reveal' });
    while (s.phase === 'revealed') { try { s = applyAction(s, { type: 'nextFinal' }); } catch { s = applyAction(s, { type: 'next' }); } }
    expect(s.phase).toBe('finished');
    expect(s.diary).toEqual(before);
  });
});

describe('fördelningen', () => {
  it('varje pris går till laget som är bäst på det, i turordning', () => {
    const d = diary({
      pauses: [{ a: 1, b: 2 }, { a: 2, b: 1 }],
      tally: { a: best({ buzzes: 3 }), b: best({ buzzes: 1 }) },
    });
    const p = given(d);
    expect(p.b).toMatchObject({ title: 'Kvällens comeback', reason: 'Från plats 2 till plats 1 mellan pauserna.' });
    expect(p.a).toMatchObject({ title: 'Snabbast på knappen', reason: '3 rätt på knappen, flest av alla.' });
  });

  it('så många lag som möjligt får ett riktigt pris', () => {
    // a är bäst på allt men delar knappen med b: då får b knappen och a något annat.
    const d = diary({ tally: { a: best({ buzzes: 2, streak: 4 }), b: best({ buzzes: 2, streak: 1 }) } });
    const p = given(d);
    expect(p.b).toMatchObject({ title: 'Snabbast på knappen', reason: '2 rätt på knappen.' });
    expect(p.a).toMatchObject({ title: 'Längsta sviten', reason: 'Poäng på 4 låtar i rad, längst av alla.' });
  });

  it('delad förstaplats säger inte flest', () => {
    const d = diary({ rounds: [{ type: 'film', title: 'Bion', points: { a: 4, b: 4 } }] });
    for (const p of Object.values(given(d))) expect(p.reason).not.toMatch(/flest|mest av|längst/);
  });

  it('övriga får pris för sin egen bästa runda', () => {
    const d = diary({ rounds: [
      { type: 'film', title: 'Bion', points: { a: 9, b: 2 } }, { type: 'film', title: 'Bion igen', points: { a: 9, b: 3.5 } }] });
    const p = given(d);
    expect(p.a).toMatchObject({ title: 'Kvällens filmstjärna', reason: '18 poäng på filmerna, flest av alla.' });
    expect(p.b).toMatchObject({ title: 'Kvällens personbästa', reason: 'Bästa rundan var Bion igen, med 3,5 poäng.' });
  });

  it('ett lag utan poäng är kvällens bästa sällskap', () => {
    const p = given(diary({ rounds: [{ type: 'film', title: 'Bion', points: { a: 9, b: -2 } }] }));
    expect(p.b.title).toBe('Kvällens bästa sällskap');
  });

  it('ett ensamt rätt och en kort svit skrivs rätt', () => {
    expect(given(diary({ tally: { a: best({ buzzes: 1, streak: 1 }) } })).a.reason).toBe('Ett rätt på knappen, flest av alla.');
    expect(given(diary({ tally: { a: best({ streak: 2 }) } })).a.title).toBe('Kvällens bästa sällskap');
  });

  it('årtalen räknar båda årtalsrundorna och ger inget dubbelpris', () => {
    const d = diary({ rounds: [
      { type: 'nearYear', title: 'Åren', points: { a: 3, b: 1 } }, { type: 'timeline', title: 'Linjen', points: { a: 1, b: 2 } }] });
    const p = given(d);
    expect(p.a).toMatchObject({ title: 'Bäst på årtal', reason: '4 poäng på årtalen, flest av alla.' });
    expect(p.b.title).toBe('Kvällens personbästa');
  });

  it('klättringen räknas till sista pausen, den alla har sett', () => {
    const p = given(diary({ pauses: [{ a: 2, b: 1 }, { a: 1, b: 2 }, { a: 2, b: 1 }] }));
    expect(p.a.title).toBe('Kvällens bästa sällskap');
    expect(p.b).toMatchObject({ title: 'Kvällens comeback' });
  });

  it('alla lag får exakt ett pris, i den ordning de kom in, även utan dagbok', () => {
    const s = { diary: undefined, teams: ['c', 'a', 'b'].map(id => ({ id })) } as unknown as GameState;
    expect(eveningPrizes(s).map(p => p.teamId)).toEqual(['c', 'a', 'b']);
  });

  it('jokerkungen och fullträffen', () => {
    const p = given(diary({ tally: { a: best({ jokerGain: 5 }), b: best({ best: { points: 10, round: 'Resan' } }) } }));
    expect(p.a).toMatchObject({ title: 'Kvällens jokerkung', reason: 'Jokern gav 5 extra poäng, mest av alla.' });
    expect(p.b).toMatchObject({ title: 'Kvällens fullträff', reason: '10 poäng på en gång i Resan, mest av alla.' });
  });
});

describe('utdelningen', () => {
  const atFinal = () => run(multi([years(1), final]), { type: 'play' }, ...yearSong({ a: 1990 }), { type: 'next' });

  it('går bara i finalens rundintro, efter en kväll med minst en runda', () => {
    expect(() => applyAction(multi([years(1), final]), show('title'))).toThrow('Priserna delas ut före finalen');
    expect(() => applyAction(multi([final]), show('title'))).toThrow('Priserna delas ut före finalen');
    expect(() => applyAction(atFinal(), show('x'))).toThrow('Okänt lag');
    expect(applyAction(atFinal(), show('title')).prizes).toEqual({ show: 'title', at: 100 });
  });

  it('samma val igen startar inte om steget', () => {
    const s = applyAction(atFinal(), show('a'));
    expect(applyAction(s, show('a', 900)).prizes!.at).toBe(100);
  });

  it('vyn väntar, delar ut ett i taget och avslöjar inget i förväg', () => {
    let s = atFinal();
    expect(publicView(s).prizes).toEqual({ show: 'wait', at: 0, given: [] });
    s = applyAction(s, show('title'));
    expect(publicView(s).prizes!.given).toEqual([]);
    s = applyAction(s, show('a'));
    expect(publicView(s).prizes!.given.map(p => p.teamId)).toEqual(['a']);
    expect(teamView(s, 'b').prizes!.given.map(p => p.teamId)).toEqual(['a']);
    expect(hostView(s).prizes!.given.map(p => p.teamId)).toEqual(['a', 'b']);
    s = applyAction(s, show('lineup'));
    expect(publicView(s).prizes!.given).toHaveLength(2);
    expect(publicView(applyAction(s, show('done'))).prizes!.show).toBe('done');
  });

  it('dagboken går aldrig ut', () => {
    for (const v of [publicView(atFinal()), teamView(atFinal(), 'a'), hostView(atFinal())]) expect(v).not.toHaveProperty('diary');
  });

  it('ett gammalt rum utan dagbok går till finalen som förut', () => {
    const s = atFinal();
    delete s.diary;
    expect(publicView(s).prizes).toBeUndefined();
    expect(applyAction(s, { type: 'play' }).phase).not.toBe('roundIntro');
  });

  it('syns inte under pausen eller i andra rundors intro', () => {
    expect(publicView(applyAction(atFinal(), { type: 'startIntermission', now: 1 })).prizes).toBeUndefined();
    expect(publicView(multi([years(1), final])).prizes).toBeUndefined();
  });

  it('ångra efter frågan går tillbaka till finalen med priserna utdelade', () => {
    const s = run(atFinal(), show('done'), { type: 'play' }, { type: 'undo', now: 5 });
    expect(s.phase).toBe('roundIntro');
    expect(publicView(s).prizes!.show).toBe('done');
  });

  it('stegen före och efter', () => {
    expect(prizeNeighbours('title', ['a', 'b'])).toEqual({ prev: undefined, next: 'a' });
    expect(prizeNeighbours('b', ['a', 'b'])).toEqual({ prev: 'a', next: 'lineup' });
    expect(prizeNeighbours('lineup', ['a', 'b'])).toEqual({ prev: 'b', next: 'done' });
    expect(prizeNeighbours('wait', ['a', 'b'])).toEqual({ next: 'title' });
  });
});
