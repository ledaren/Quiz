import { describe, expect, it } from 'vitest';
import { SCENES } from '../src/scene';
import { JourneyScene } from '../src/scene/JourneyScene';
import { draw, pills, sceneView } from './sceneView';

const cluePoints = [10, 8, 6, 4, 2];
const spel = (over: object = {}) => sceneView({ roundType: 'journey', clues: ['Första', 'Andra'], clueStep: 1, clueCount: 5, cluePoints, cluePointsNow: 8, clueGuessSteps: {}, clueGuessedTeamIds: [], ...over });
const facit = sceneView({
  roundType: 'journey', phase: 'revealed', clues: ['Första', 'Andra', 'Tredje', 'Fjärde', 'Femte'], clueStep: 4, clueCount: 5, cluePoints, clueGuessSteps: { a: 0, b: 1 }, clueGuessedTeamIds: ['a', 'b'],
  reveal: { title: 'Paris', artist: '', year: 0, winners: ['a'], points: { a: 10 }, clueGuesses: { a: { step: 0, text: 'Paris', verdict: 'right' }, b: { step: 1, text: 'London', verdict: 'wrong' } } },
});

describe('Resan över byn', () => {
  it('rundan har en egen plats på TV:n', () => expect(SCENES.journey).toBe(JourneyScene));
  it('bara den aktuella ledtråden visas, med värdet på varje tak', () => {
    const html = draw(JourneyScene, spel());
    expect(html).toContain('Andra');
    expect(html).not.toContain('Första');
    for (const p of cluePoints) expect(html).toContain(`${p} p`);
  });
  it('en ledtråd med bara bild visas utan textruta', () => {
    const html = draw(JourneyScene, spel({ clues: ['Första', ''], clueImages: [null, 'data:image/png;base64,AA'] }));
    expect(html).toContain('data:image/png;base64,AA');
    expect(html).not.toContain('rum-clue-text');
  });
  it('före sista ledtråden varnar scenen', () => {
    const clues = ['1', '2', '3', '4', '5'];
    expect(draw(JourneyScene, spel({ clues, clueStep: 4, cluePointsNow: 2 }))).toContain('Bromsa nu eller aldrig');
    expect(draw(JourneyScene, spel())).not.toContain('Bromsa nu eller aldrig');
  });
  it('laget som bromsat står på taket utan att gissningen syns, övriga åker med', () => {
    const html = draw(JourneyScene, spel({ clueGuessSteps: { a: 0 }, clueGuessedTeamIds: ['a'] }));
    expect(html.match(/Gissat/g)).toHaveLength(1);
    expect(html.match(/rum-trailer-team/g)).toHaveLength(4);
  });
  it('fem lag på samma tak syns alla', () => {
    const html = draw(JourneyScene, spel({ clueGuessSteps: { a: 0, b: 0, c: 0, d: 0, e: 0 }, clueGuessedTeamIds: ['a', 'b', 'c', 'd', 'e'] }));
    expect(html.match(/rum-roof-team/g)).toHaveLength(5);
  });
  it('lag på samma tak delar på en bubbla, så att bubblorna inte krockar', () => {
    const html = draw(JourneyScene, spel({ clueGuessSteps: { a: 0, b: 0, c: 1 }, clueGuessedTeamIds: ['a', 'b', 'c'] }));
    expect(html.match(/rum-roof-team/g)).toHaveLength(3);
    expect(html.match(/Gissat/g)).toHaveLength(2);
  });
  it('facit: rätt jublar på taket, fel ligger i snön med sin gissning, aldrig gissat sitter kvar', () => {
    const html = draw(JourneyScene, facit);
    expect(html).toContain('Paris');
    expect(html.match(/gala-cheer/g)).toHaveLength(1);
    expect(html.match(/rum-fallen/g)).toHaveLength(1);
    expect(html).toContain('✗');
    expect(html).toContain('London');
    expect(html.match(/Inget svar/g)).toHaveLength(3);
    expect(pills(html)).toEqual(['a', 'b', 'c', 'd', 'e']);
  });
  it('trumvirveln visar varken målet, gissningarna eller vem som ramlar', () => {
    const html = draw(JourneyScene, facit, true);
    for (const s of ['Paris', 'London', 'rum-fallen', 'rb-pill']) expect(html).not.toContain(s);
  });
  it('en omladdad TV vid facit: laget ligger redan i snön', () => expect(draw(JourneyScene, { ...facit, itemNo: 9 })).not.toContain('rum-falling'));
});
