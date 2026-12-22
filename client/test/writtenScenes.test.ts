import { describe, expect, it } from 'vitest';
import { FilmScene } from '../src/scene/FilmScene';
import { LyricsScene } from '../src/scene/LyricsScene';
import { draw, pills, sceneView } from './sceneView';

const Q = { id: 'q1', text: 'Vad svarar ni?', points: 3 };
const ANSWER = 'Rätta svaret';
const WROTE = 'Hemligt svar';

describe.each([['film', FilmScene, { image: 'bild.jpg' }], ['lyrics', LyricsScene, {}]] as const)('lagen skriver sina svar: %s', (type, Scene, more) => {
  const view = (over: object) => sceneView({ roundType: type, questions: [Q], ...more, ...over });
  const revealed = (over: object = {}) => view({
    phase: 'revealed',
    reveal: {
      title: ANSWER, artist: 'Testkören', year: 1990, winners: ['a'], answers: {}, points: { a: 3 }, questionAnswers: { q1: ANSWER },
      texts: { a: { q1: WROTE }, b: { q1: 'Något annat' } }, judgments: { a: { q1: 'right' }, b: { q1: 'wrong' } },
    },
    ...over,
  });

  it('lagen som är klara syns medan de andra skriver', () => {
    const html = draw(Scene, view({ phase: 'answering', answeredTeamIds: ['a', 'c'] }));
    expect(html.match(/Klara ✓/g)).toHaveLength(2);
    expect(html).not.toContain(ANSWER);
  });
  it('rättningen visar quizmastern med rödpenna och lapparna vända', () => {
    const html = draw(Scene, view({ answerTexts: { a: { q1: WROTE } } }));
    expect(html).toContain('mf-qpen');
    expect(html.match(/rum-slip-turned/g)).toHaveLength(5);
    expect(html).not.toContain(WROTE);
  });
  it('trumvirveln visar varken svar eller rätt och fel', () => {
    const html = draw(Scene, revealed(), true);
    for (const s of [ANSWER, WROTE, 'rb-pill', '✓', '✗']) expect(html).not.toContain(s);
  });
  it('facit visar varje lags svar och poäng', () => {
    const html = draw(Scene, revealed());
    expect(pills(html)).toEqual(['a', 'b', 'c', 'd', 'e']);
    for (const s of [ANSWER, WROTE, 'Något annat', 'Inget svar']) expect(html).toContain(s);
    expect(html).not.toContain('rum-slip-turned');
  });
});

describe('Biosalongen', () => {
  it('flera frågor: varje svar har sin egen bock eller sitt eget kryss, och frågorna står med rätt svar', () => {
    const html = draw(FilmScene, sceneView({
      roundType: 'film', phase: 'revealed', questions: [Q, { id: 'q2', text: 'Och den andra frågan?', points: 1 }],
      reveal: {
        title: 'En titel', artist: 'Testkören', year: 1990, winners: [], answers: {}, points: { a: 3 }, questionAnswers: { q1: ANSWER, q2: 'Andra svaret' },
        texts: { a: { q1: WROTE, q2: 'Fel gissat' } }, judgments: { a: { q1: 'right', q2: 'wrong' } },
      },
    }));
    expect(html).toMatch(/✓[^✗]*Hemligt svar[\s\S]*✗[^✓]*Fel gissat/);
    for (const s of ['Och den andra frågan?', 'Andra svaret', 'En titel']) expect(html).toContain(s);
  });
  it('filmens bild finns kvar vid facit', () => {
    const film = (over: object) => draw(FilmScene, sceneView({ roundType: 'film', image: 'bild.jpg', questions: [Q], ...over }));
    expect(film({ phase: 'answering' })).toContain('bild.jpg');
    expect(film({ phase: 'answering' })).toContain('Vad svarar ni?');
    expect(film({ phase: 'revealed', reveal: { title: 'Filmen', winners: [], answers: {}, questionAnswers: { q1: 'Filmen' } } })).toContain('bild.jpg');
  });
  it('frågar man om något annat än titeln står frågan och svaret med', () => {
    const html = draw(FilmScene, sceneView({ roundType: 'film', questions: [Q], phase: 'revealed', reveal: { title: 'Filmen', winners: [], answers: {}, questionAnswers: { q1: ANSWER } } }));
    expect(html).toContain('Vad svarar ni?');
    expect(html).toContain(ANSWER);
  });
});

describe('Luciakören', () => {
  const choir = (over: object) => draw(LyricsScene, sceneView({ roundType: 'lyrics', questions: [Q], ...over }));
  it('visar bara raden före tystnaden och frågan medan lagen svarar', () => {
    const html = choir({ phase: 'answering', lineBefore: 'En påhittad rad …' });
    expect(html).toContain('En påhittad rad');
    expect(html).toContain('Vad svarar ni?');
    expect(html).not.toContain(ANSWER);
  });
  it('säger inget om frågan medan musiken spelar', () => {
    const html = choir({ phase: 'playing' });
    expect(html).toContain('Lyssna noga!');
    expect(html).not.toContain('Vad svarar ni?');
  });
});
