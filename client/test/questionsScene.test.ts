import { describe, expect, it } from 'vitest';
import { QuestionsScene } from '../src/scene/QuestionsScene';
import { draw, pills, sceneView } from './sceneView';

const q = (id: string, text: string) => ({ id, text, points: 2, choices: ['Ett', 'Två', 'Tre', 'Fyra'] });
const base = { roundType: 'questions', song: { title: 'Testlåten', artist: 'Testkören', year: 1987 }, questionNo: 1, questionCount: 2, answersOpened: true };
const asking = (over: object = {}) => sceneView({ ...base, phase: 'answering', questions: [q('q1', 'Fråga ett?')], ...over });
const facitOne = () => asking({ phase: 'playing', questionReveal: { questionId: 'q1', answer: 'Två', picks: { a: 'Två', b: 'Fyra' } } });
const facitSong = () => sceneView({
  ...base, phase: 'revealed', questionNo: 2, questions: [q('q1', 'Fråga ett?'), q('q2', 'Fråga två?')],
  reveal: { title: 'Testlåten', artist: 'Testkören', year: 1987, winners: [], answers: {}, points: { a: 4, b: 2 }, questionAnswers: { q1: 'Ett', q2: 'Tre' }, texts: { a: { q1: 'Ett', q2: 'Tre' }, b: { q1: 'Ett', q2: 'Fyra' }, c: { q1: 'Två' } } },
});
const count = (html: string, state: string) => html.split(`rum-gift-${state}`).length - 1;

describe('Låt + följdfrågor på TV:n', () => {
  it('låten presenteras stort innan frågan syns', () => {
    const html = draw(QuestionsScene, asking({ songIntroUntil: Date.now() + 60_000 }));
    for (const s of ['Ni hör', 'Testlåten', 'Testkören, 1987']) expect(html).toContain(s);
    for (const s of ['Fråga ett?', 'Fyra', 'Svarar …']) expect(html).not.toContain(s);
    expect(count(html, 'closed')).toBe(5);
  });
  it('frågan och alla fyra alternativen syns, låten på en liten skylt, paketen är stängda', () => {
    const html = draw(QuestionsScene, asking());
    for (const s of ['Fråga ett?', 'Fråga 1 av 2', '2 p', 'Ett', 'Två', 'Tre', 'Fyra', 'Testlåten', '▲', '■']) expect(html).toContain(s);
    expect(count(html, 'closed')).toBe(5);
  });
  it('vem som valt vad syns inte förrän frågans facit', () => {
    const html = draw(QuestionsScene, asking({ answeredTeamIds: ['a'] }));
    expect(html).not.toMatch(/rum-gift-(open|coal)/);
    expect(html.match(/Har svarat ✓/g)).toHaveLength(1);
    expect(html.match(/Svarar …/g)).toHaveLength(4);
  });
  it('rätt öppnar paketet, fel ger kol, utan svar förblir stängt', () => {
    const html = draw(QuestionsScene, facitOne());
    expect([count(html, 'open'), count(html, 'coal'), count(html, 'closed')]).toEqual([1, 1, 3]);
    for (const s of ['Fråga ett?', '◆ Två', 'Rätt', '■ Fyra', 'Inget svar']) expect(html).toContain(s);
    expect(pills(html)).toEqual([]);
  });
  it('nästa fråga börjar med stängda paket', () => {
    expect(count(draw(QuestionsScene, asking({ questionNo: 2, questions: [q('q2', 'Fråga två?')] })), 'closed')).toBe(5);
  });
  it('låtens facit visar sista frågan i paketen, antal rätt och piller för alla', () => {
    const html = draw(QuestionsScene, facitSong());
    expect([count(html, 'open'), count(html, 'coal'), count(html, 'closed')]).toEqual([1, 1, 3]);
    for (const s of ['Fråga två?', '● Tre', '2 av 2 rätt', '1 av 2 rätt']) expect(html).toContain(s);
    expect(pills(html)).toEqual(['a', 'b', 'c', 'd', 'e']);
  });
  it('trumvirveln avslöjar inget', () => {
    const html = draw(QuestionsScene, facitSong(), true);
    for (const s of ['rb-pill', '● Tre', 'Fyra', 'rätt', 'gala-cheer']) expect(html).not.toContain(s);
    expect(count(html, 'closed')).toBe(5);
  });
});
