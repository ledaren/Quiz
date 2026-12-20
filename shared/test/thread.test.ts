import { describe, expect, it } from 'vitest';
import { applyAction, createGame, THREAD_MS } from '../src/game';
import { quizProblems, validateQuiz } from '../src/quiz';
import { estimateRound } from '../src/estimate';
import { roundSay, scoringText } from '../src/rules';
import { hostView, publicView, teamView } from '../src/views';
import type { Action, GameState } from '../src/types';

const song = (id: string, title: string, artist: string, extra = {}) => ({ id, spotifyUri: `spotify:track:${id}`, title, artist, year: 1980, ...extra });
const songs = [
  song('a', 'Purple Rain', 'Prince', { threadWord: 'Rain' }),
  song('b', 'Here Comes the Sun', 'The Beatles', { threadWord: 'Sun', accept: ['Solen kommer'] }),
  song('c', 'Riders on the Storm', 'The Doors', { threadWord: 'Storm' }),
];
const raw = (round = {}, more: object[] = []) => ({
  id: 'q', title: 'Q',
  rounds: [{ id: 'r', type: 'thread', title: 'Röda tråden', thread: 'Väder', threadAccept: ['vädret'], items: songs, ...round }, ...more],
});
const next = { id: 'n', type: 'nearYear', title: 'Året', items: [song('d', 'D', 'D')] };

function game(q: object = raw({}, [next])): GameState {
  let s = createGame('ABCD', validateQuiz(q));
  for (const id of ['x', 'y', 'z']) s = applyAction(s, { type: 'join', teamId: id, name: id.toUpperCase(), color: '#fff' });
  return s;
}
const run = (s: GameState, ...as: Action[]) => as.reduce(applyAction, s);
const start = (s = game()) => run(s, { type: 'startRound', now: 0 }, { type: 'play', now: 0 });
const title = (teamId: string, text: string, now = 1): Action => ({ type: 'submitTexts', teamId, texts: { titel: text }, now });
const guess = (teamId: string, text: string, now = 1, done?: boolean): Action => ({ type: 'guessThread', teamId, text, now, ...(done ? { done } : {}) });
const score = (s: GameState, id: string) => s.teams.find(t => t.id === id)!.score;
/** Till sista chansen på tråden, vid tiden 1000. */
const toThread = (s = start()) => run(s,
  { type: 'reveal' }, { type: 'next', now: 100 }, { type: 'reveal' }, { type: 'next', now: 200 }, { type: 'reveal' }, { type: 'next', now: 1000 });
const shown = (s: GameState) => run(s, { type: 'closeAnswers', now: 2000 }, { type: 'reveal' });

describe('Röda tråden: quizfilen', () => {
  it('kräver tråden och 3–6 låtar', () => {
    expect(quizProblems(raw({ thread: ' ' }))).toEqual(['Runda 1: den röda tråden (thread) saknas – vad har låtarna gemensamt?']);
    expect(quizProblems(raw({ items: songs.slice(0, 2) }))).toEqual(['Runda 1: Röda tråden behöver 3–6 låtar']);
  });
  it('ordet måste finnas i titeln eller artisten', () => {
    expect(quizProblems(raw({ items: [song('a', 'Purple Rain', 'Prince', { threadWord: 'snö' }), ...songs.slice(1)] }))[0]).toContain('ordet "snö" finns varken');
  });
  it('titeln är låtens fråga och följer med när titeln eller poängen ändras', () => {
    const q = validateQuiz(raw());
    const again = validateQuiz({ ...q, rounds: [{ ...q.rounds[0], settings: { ...q.rounds[0].settings, correctPoints: 2 }, items: q.rounds[0].items.map(i => ({ ...i, title: `${i.title}!` })) }] });
    expect(again.rounds[0].items[0].questions).toEqual([{ id: 'titel', text: 'Vilken låt är det?', answer: 'Purple Rain!', points: 2 }]);
  });
  it('beskriver sig själv och räknas i tiden', () => {
    const r = validateQuiz(raw()).rounds[0];
    expect(scoringText(r)).toBe('Rätt låt: 3 p · Den röda tråden: +3 p');
    expect(roundSay(r)).not.toContain('Väder');
    expect(estimateRound(r).maxPoints).toBe(12);
  });
});

describe('Röda tråden: låtarna', () => {
  it('titeln rättas själv, med stavfel och godkända svar', () => {
    let s = run(start(), title('x', 'purpel rain'), title('y', 'Kiss'), { type: 'reveal' });
    expect([score(s, 'x'), score(s, 'y')]).toEqual([3, 0]);
    s = run(s, { type: 'next', now: 10 }, title('y', 'solen kommer', 11), { type: 'reveal' });
    expect(score(s, 'y')).toBe(3);
  });
  it('quizmastern kan ändra domen efter facit', () => {
    const s = run(start(), title('y', 'Kiss'), { type: 'reveal' }, { type: 'judgeText', teamId: 'y', questionId: 'titel', verdict: 'right' });
    expect(score(s, 'y')).toBe(3);
  });
  it('korten hängs upp vartefter', () => {
    let s = start();
    expect(publicView(s).thread!.cards).toEqual([null, null, null]);
    s = applyAction(s, { type: 'reveal' });
    expect(publicView(s).thread!.cards).toEqual([{ title: 'Purple Rain', artist: 'Prince' }, null, null]);
    expect(publicView(applyAction(s, { type: 'next', now: 5 })).thread!.cards[1]).toBeNull();
  });
});

describe('Röda tråden: tråden', () => {
  it('får gissas under alla låtar och vid facit, och ändras', () => {
    let s = run(start(), guess('x', 'regn'), { type: 'reveal' }, guess('x', 'vädret'));
    expect(teamView(s, 'x').myThread).toBe('vädret');
    expect(s.threadGuesses!.x).toEqual({ text: 'vädret', verdict: 'right', auto: true });
    s = applyAction(s, guess('x', ''));
    expect(s.threadGuesses).toEqual({});
  });
  it('går inte att gissa innan rundan börjar', () => {
    expect(() => run(game(), { type: 'startRound' }, guess('x', 'väder'))).toThrow();
  });
  it('inget om tråden läcker till TV:n eller andra lag före facit', () => {
    const s = toThread(run(start(), guess('x', 'hemlig gissning'), guess('y', 'väder')));
    for (const st of [s, applyAction(s, { type: 'closeAnswers', now: 2000 })]) {
      for (const v of [publicView(st), teamView(st, 'z')]) {
        const json = JSON.stringify(v).toLowerCase();
        expect(json).not.toContain('väder');
        expect(json).not.toContain('hemlig');
        expect(json).not.toContain('"word"');
        expect(v.answeredTeamIds).toEqual([]);
      }
      expect(JSON.stringify(teamView(st, 'y'))).not.toContain('verdict');
      expect(hostView(st).threadKey!.guesses.x.text).toBe('hemlig gissning');
    }
  });
  it('sista chansen kommer efter sista låtens facit, med egen klocka', () => {
    const s = toThread();
    expect(s).toMatchObject({ phase: 'answering', threadStep: 'guess', answersClosesAt: 1000 + THREAD_MS, roundIndex: 0 });
    const v = publicView(s);
    expect(v.thread!.cards.every(Boolean)).toBe(true);
    expect(v.reveal).toBeUndefined();
    expect(v.questions).toBeUndefined();
  });
  it('när alla är klara kortas tiden', () => {
    const s = run(toThread(), guess('x', 'a', 1001, true), guess('y', '', 1001, true), guess('z', 'c', 1001, true));
    expect(s.answersClosesAt).toBe(6001);
    expect(publicView(s).answeredTeamIds).toEqual(['x', 'y', 'z']);
  });
  it('en ändring tar bort Klar', () => {
    expect(run(toThread(), guess('x', 'a', 1001, true), guess('x', 'ab', 1002)).ready).toEqual([]);
  });
  it('sista tangenttrycken hinner fram, sedan är det stängt', () => {
    const s = applyAction(toThread(), { type: 'closeAnswers', now: 2000 });
    expect(applyAction(s, guess('x', 'väder', 2500)).threadGuesses!.x.text).toBe('väder');
    expect(() => applyAction(s, guess('x', 'väder', 9000))).toThrow();
  });
  it('alla gissningar döms före facit, och rätt ger bonusen en gång', () => {
    let s = applyAction(run(toThread(run(start(), guess('x', 'väder'), guess('y', 'det regnar mycket')))), { type: 'closeAnswers', now: 2000 });
    expect(() => applyAction(s, { type: 'reveal' })).toThrow('Döm alla');
    s = run(s, { type: 'judgeThread', teamId: 'y', correct: true }, { type: 'reveal' });
    expect([score(s, 'x'), score(s, 'y'), score(s, 'z')]).toEqual([3, 3, 0]);
    expect(publicView(s).thread!.reveal).toEqual({ answer: 'Väder', guesses: { x: 'väder', y: 'det regnar mycket' }, right: ['x', 'y'] });
    expect(publicView(s).thread!.cards[0]).toEqual({ title: 'Purple Rain', artist: 'Prince', word: 'Rain' });
    expect(() => applyAction(s, { type: 'reveal' })).toThrow();
    s = applyAction(s, { type: 'judgeThread', teamId: 'y', correct: false });
    expect(score(s, 'y')).toBe(0);
  });
  it('låtarna kan inte dömas om när tråden gissas', () => {
    const s = toThread(applyAction(start(), title('x', 'Purple Rain')));
    expect(() => applyAction(s, title('x', 'hej', 1001))).toThrow();
  });
  it('efter tråden kommer nästa runda, utan något kvar av tråden', () => {
    const s = applyAction(shown(toThread(applyAction(start(), guess('x', 'väder')))), { type: 'next', now: 3000 });
    expect(s).toMatchObject({ phase: 'roundIntro', roundIndex: 1 });
    expect([s.threadStep, s.threadGuesses, s.threadAwards]).toEqual([undefined, undefined, undefined]);
    expect(publicView(s).thread).toBeUndefined();
  });
  it('som sista runda slutar quizet efter tråden', () => {
    expect(applyAction(shown(toThread(start(game(raw())))), { type: 'next', now: 3000 }).phase).toBe('finished');
  });
  it('två trådrundor i rad delar inga gissningar', () => {
    const two = game(raw({}, [{ ...raw().rounds[0], id: 'r2' }]));
    const s = run(shown(toThread(applyAction(start(two), guess('x', 'väder')))), { type: 'next', now: 3000 });
    expect(teamView(s, 'x').myThread).toBeUndefined();
  });
});

describe('Röda tråden: kraft och Grinch', () => {
  it('jokern dubblar låten men inte tråden', () => {
    let s = run(game(), { type: 'startRound' }, { type: 'usePowerup', teamId: 'x', kind: 'joker' }, { type: 'play', now: 0 }, title('x', 'Purple Rain'), guess('x', 'väder'), { type: 'reveal' });
    expect(score(s, 'x')).toBe(6);
    s = run(s, { type: 'next', now: 1 }, { type: 'reveal' }, { type: 'next', now: 2 }, { type: 'reveal' }, { type: 'next', now: 1000 });
    expect(teamView(s, 'y').jokerOff).toBeTruthy();
    expect(teamView(s, 'y').fiftyOff).toBeTruthy();
    expect(score(shown(s), 'x')).toBe(9);
  });
  it('50/50 ger bokstav och antal ord', () => {
    const s = applyAction(start(), { type: 'usePowerup', teamId: 'x', kind: 'fifty' });
    expect(teamView(s, 'x').myFifty).toEqual({ initials: { title: 'P', words: 2 } });
  });
  it('Grinchen varken stjäl tråden eller får hjärta av den', () => {
    const s0 = toThread(applyAction(start(), guess('x', 'väder')));
    s0.grinch = { teamId: 'x' };
    s0.grinchShows = 1;
    expect(() => applyAction(s0, { type: 'grinchSteal', teamId: 'x', targetId: 'y' })).toThrow();
    const s = shown(s0);
    expect(score(s, 'x')).toBe(3);
    expect(s.grinch!.heart).toBeUndefined();
  });
});

describe('Röda tråden: Ångra', () => {
  it('tar tillbaka bonusen men behåller gissningarna', () => {
    const s = applyAction(shown(toThread(applyAction(start(), guess('x', 'väder')))), { type: 'undo', now: 3000 });
    expect(s).toMatchObject({ phase: 'playing', threadStep: 'guess' });
    expect(score(s, 'x')).toBe(0);
    expect(s.threadGuesses!.x.text).toBe('väder');
  });
  it('från sista chansen tillbaka till sista låtens facit', () => {
    const s = run(toThread(applyAction(start(), title('x', 'Purple Rain'))), guess('x', 'väder', 1001), { type: 'undo', now: 1500 });
    expect(s).toMatchObject({ phase: 'revealed', itemIndex: 2 });
    expect(s.threadStep).toBeUndefined();
    expect(s.threadGuesses!.x.text).toBe('väder');
  });
  it('en ångrad dom kommer tillbaka odömd', () => {
    const s = run(toThread(applyAction(start(), guess('x', 'regn'))), { type: 'closeAnswers', now: 2000 }, { type: 'judgeThread', teamId: 'x', correct: true }, { type: 'undo', now: 2100 });
    expect(s.threadGuesses!.x.verdict).toBeUndefined();
  });
  it('en gissning som lämnas efter steget står kvar i nästa låt', () => {
    const s = run(start(), { type: 'reveal' }, { type: 'next', now: 5 }, guess('x', 'regn', 6), { type: 'undo', now: 7 });
    expect(s.threadGuesses!.x.text).toBe('regn');
  });
});
