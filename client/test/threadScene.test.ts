import { describe, expect, it } from 'vitest';
import { ThreadScene } from '../src/scene/ThreadScene';
import { draw, pills, sceneView } from './sceneView';

const CARD = { title: 'Testlåten', artist: 'Testkören' };
const Q = { id: 'titel', text: 'Vilken låt är det?', points: 3 };
const view = (over: object = {}) => sceneView({
  roundType: 'thread', roundTitle: 'Röda tråden', itemNo: 2, itemCount: 3, questions: [Q],
  thread: { cards: [{ title: 'Första låten', artist: 'Alfa' }, null, null], points: 3 }, ...over,
});
const song = (reveal: object = {}) => view({
  phase: 'revealed', answersOpened: true,
  thread: { cards: [{ title: 'Första låten', artist: 'Alfa' }, CARD, null], points: 3 },
  reveal: {
    ...CARD, year: 1990, winners: ['a'], answers: {}, points: { a: 3 }, questionAnswers: { titel: 'Testlåten' },
    texts: { a: { titel: 'Testlåten' }, b: { titel: 'En annan visa' } }, judgments: { a: { titel: 'right' }, b: { titel: 'wrong' } }, ...reveal,
  },
});
const CARDS = [{ title: 'Purple i regn', artist: 'Alfa' }, { title: 'Blå timmen', artist: 'Beta' }, { title: 'Sista låten', artist: 'Rosa Laget' }];
const final = (step: 'guess' | 'shown', over: object = {}) => view({
  itemNo: 3, answersOpened: true, phase: step === 'shown' ? 'revealed' : 'playing',
  thread: {
    cards: step === 'shown' ? CARDS.map((c, i) => ({ ...c, word: ['Purple', 'Blå', 'Rosa'][i] })) : CARDS, points: 3, step,
    ...(step === 'shown' ? { reveal: { answer: 'Färger', guesses: { a: 'Hemlig gissning', b: 'Djur' }, right: ['a'] } } : {}),
  },
  ...over,
});

describe('Röda tråden medan låtarna spelas', () => {
  it('visar vilka lag som är klara och vilka som skriver', () => {
    const html = draw(ThreadScene, view({ phase: 'answering', answeredTeamIds: ['a', 'c'] }));
    expect(html).toContain('Vilken låt är det?');
    expect(html).toContain('Första låten');
    expect(html.match(/Har svarat ✓/g)).toHaveLength(2);
    expect(html.match(/Skriver …/g)).toHaveLength(3);
  });
  it('säger inte att någon skriver innan svaren är öppna eller när de har stängts', () => {
    expect(draw(ThreadScene, view())).not.toContain('rum-bub');
    const html = draw(ThreadScene, view({ answersOpened: true, answeredTeamIds: ['a'] }));
    expect(html).not.toContain('Skriver …');
    expect(html.match(/Har svarat ✓/g)).toHaveLength(1);
  });
  it('trumvirveln hänger inte upp kortet i förväg', () => {
    const html = draw(ThreadScene, song(), true);
    expect(html).toContain('Och svaret är…');
    expect(html).toContain('Första låten');
    for (const s of ['Testlåten', 'Testkören', 'En annan visa', 'rb-pill', '✓', '✗']) expect(html).not.toContain(s);
  });
  it('varje låts facit visar lagens svar och poäng under tråden', () => {
    const html = draw(ThreadScene, song());
    for (const s of ['Testlåten', 'Testkören', '1990', 'En annan visa', 'Inget svar']) expect(html).toContain(s);
    expect(pills(html)).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(html.match(/gala-cheer/g)).toHaveLength(1);
  });
  it('Grinchens rad får plats: figurerna blir mindre just då', () => {
    const size = (html: string) => Number(/--size:calc\(var\(--u\) \* ([\d.]+)\)/.exec(html)![1]);
    expect(size(draw(ThreadScene, song({ grinch: { teamId: 'b', targetId: 'a', stolen: 3 } })))).toBeLessThan(size(draw(ThreadScene, song())));
  });
});

describe('Rundans sista steg', () => {
  it('sista chansen: lagen skriver och alla låtar hänger på tråden', () => {
    const html = draw(ThreadScene, final('guess', { phase: 'answering', answeredTeamIds: ['b'] }));
    for (const s of ['Vad är den röda tråden?', 'Sista chansen', 'Purple i regn', 'Klara ✓']) expect(html).toContain(s);
    expect(html).not.toContain('mf-qpen');
  });
  it('när tråden rättas syns quizmastern men inga gissningar', () => {
    const html = draw(ThreadScene, final('guess', { threadKey: { answer: 'Färger', guesses: { a: { text: 'Hemlig gissning' } } } }));
    expect(html).toContain('mf-qpen');
    for (const s of ['Hemlig gissning', 'Färger', 'Skriver …']) expect(html).not.toContain(s);
  });
  it('trumvirveln säger Den röda tråden är… utan svaret', () => {
    const html = draw(ThreadScene, final('shown'), true);
    expect(html).toContain('Den röda tråden är…');
    for (const s of ['Färger', 'Hemlig gissning', 'rb-pill', '✓', '✗', '<mark', 'thread-lit']) expect(html).not.toContain(s);
  });
  it('trådens facit lyser upp tråden och märker ordet i varje titel', () => {
    const html = draw(ThreadScene, final('shown'));
    expect(html).toContain('Färger');
    expect(html).toContain('thread-lit');
    for (const w of ['Purple', 'Blå', 'Rosa']) expect(html).toMatch(new RegExp(`<mark[^>]*>${w}<`));
  });
  it('varje lag får sin gissning och bonus, och bara laget med rätt tråd jublar', () => {
    const html = draw(ThreadScene, final('shown'));
    for (const s of ['Hemlig gissning', 'Djur', 'Ingen gissning', '✓ +3']) expect(html).toContain(s);
    expect(pills(html)).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(html.match(/gala-cheer/g)).toHaveLength(1);
  });
});
