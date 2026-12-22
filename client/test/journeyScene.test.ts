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
  it('var i resan vi är står i rubrikraden, även när ledtråden bara är en bild', () => {
    for (const over of [{}, { clues: ['Första', ''], clueImages: [null, 'data:image/png;base64,AA'] }]) {
      const html = draw(JourneyScene, spel(over));
      expect(html).toContain('Ledtråd 2 av 5 · 8 p');
      expect(html.indexOf('rum-clue-head')).toBeLessThan(html.indexOf('rum-clue-row'));
    }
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
    // De tre på kälken delar på en skylt på kälkens sida.
    expect(html.match(/Inget svar/g)).toHaveLength(1);
    expect(pills(html)).toEqual(['a', 'b', 'c', 'd', 'e']);
  });
  it('fem rätt på samma tak: poängen på främre raden göms inte av raden bakom', () => {
    const guess = { step: 1, text: 'Paris', verdict: 'right' };
    const all = { ...facit, reveal: { ...facit.reveal!, winners: ['a', 'b', 'c', 'd', 'e'], points: { a: 8, b: 8, c: 8, d: 8, e: 8 }, clueGuesses: { a: guess, b: guess, c: guess, d: guess, e: guess }, grinch: { teamId: 'e', targetId: 'a', stolen: 8 } } } as typeof facit;
    const html = draw(JourneyScene, all);
    const at = [...html.matchAll(/class="rum-roof-team[^"]*"><div class="[^"]*" style="([^"]*)"/g)].map(m => ({
      bottom: Number(/bottom:calc\(var\(--u\) \* ([\d.-]+)\)/.exec(m[1]!)![1]), size: Number(/--size:([\d.]+)|(?:width|height):calc\(var\(--u\) \* ([\d.]+)\)/.exec(m[1]!)!.slice(1).find(Boolean)),
    }));
    expect(at).toHaveLength(5);
    const front = Math.min(...at.map(a => a.bottom)), back = Math.max(...at.map(a => a.bottom));
    expect(back - front - at[0]!.size).toBeGreaterThanOrEqual(2.8);
    // Skylten säger redan vad som är rätt, och laget som Grinchen tog från står längst bak där raden får plats.
    expect(html).not.toContain('rum-bub');
    expect(at[0]!.bottom).toBe(back);
  });
  it('facit med två ledtrådar: laget på kälken täcker inte svaret på sista taket', () => {
    const right = { step: 1, text: 'Paris', verdict: 'right' }, wrong = { step: 0, text: 'London', verdict: 'wrong' };
    const html = draw(JourneyScene, { ...facit, clues: ['Första', 'Andra'], clueStep: 1, clueCount: 2, reveal: { ...facit.reveal!, winners: ['a'], points: { a: 8 }, clueGuesses: { a: right, b: wrong, c: wrong, d: wrong } } } as typeof facit);
    // Figurerna är olika stora: jämför mitten, inte vänsterkanten.
    const centre = (marker: string) => {
      const style = new RegExp(`class="${marker}[^"]*"><div class="[^"]*" style="([^"]*)"`).exec(html)![1]!;
      const [left, width] = ['left', 'width'].map(k => Number(new RegExp(`(?:^|;)${k}:calc\\(var\\(--u\\) \\* ([\\d.-]+)\\)`).exec(style)![1]));
      return left! + width! / 2;
    };
    expect(Math.abs(centre('rum-trailer-team') - centre('rum-roof-team'))).toBeGreaterThanOrEqual(9);
  });
  it('trumvirveln visar varken målet, gissningarna eller vem som ramlar', () => {
    const html = draw(JourneyScene, facit, true);
    for (const s of ['Paris', 'London', 'rum-fallen', 'rb-pill']) expect(html).not.toContain(s);
  });
  it('en omladdad TV vid facit: laget ligger redan i snön', () => expect(draw(JourneyScene, { ...facit, itemNo: 9 })).not.toContain('rum-falling'));
});

describe('flera flyttar i rad', () => {
  // Webbläsaren startar bara om en animation som byter namn: två flyttar i följd får aldrig ha samma klass.
  const moves = (html: string, cls: string) => html.match(new RegExp(`class="(${cls} rum-moves[^"]*)"`))?.[1];
  it('släden och lagen på kälken glider vid varje ny ledtråd', () => {
    const [, first, second, third] = [0, 1, 2, 3].map(clueStep => draw(JourneyScene, spel({ roundNo: 71, clueStep, clues: ['1', '2', '3', '4'].slice(0, clueStep + 1) })));
    for (const cls of ['rum-ride', 'rum-team']) {
      const seen = [first, second, third].map(html => moves(html!, cls));
      expect(seen).not.toContain(undefined);
      expect(seen[1]).not.toBe(seen[0]);
      expect(seen[2]).toBe(seen[0]);
    }
  });
  it('vid facit glider släden även nedåt, tillsammans med lagen på kälken', () => {
    draw(JourneyScene, { ...spel({ roundNo: 74, clues: facit.clues, clueStep: 4 }) });
    const ride = draw(JourneyScene, { ...facit, roundNo: 74 }).match(/class="rum-ride rum-moves[^>]*/)![0];
    expect(ride).toContain('--dy:calc(var(--u) * -4)');
  });
  it('släden hoppar inte bakåt när kälken blir kortare vid facit', () => {
    const num = (html: string, re: RegExp) => Number(html.match(re)![1]);
    /** Kälkens framkant, där släden sitter fast. */
    const front = (html: string) => num(html, /class="rum-ride[^>]*left:calc\(var\(--u\) \* ([\d.-]+)/) + num(html, /class="rum-sled[^>]*width:calc\(var\(--u\) \* ([\d.-]+)/);
    const before = draw(JourneyScene, spel({ roundNo: 75, clues: facit.clues, clueStep: 4 }));
    const after = draw(JourneyScene, { ...facit, roundNo: 75 });
    expect(front(after) + num(after, /class="rum-ride[^>]*--dx:calc\(var\(--u\) \* ([\d.-]+)/)).toBeCloseTo(front(before), 1);
  });
});
