import { describe, expect, it } from 'vitest';
import { IntroScene } from '../src/scene/IntroScene';
import { SCENES } from '../src/scene';
import { draw, pills, sceneView } from './sceneView';

const facit = sceneView({
  roundType: 'intro', phase: 'revealed', buzzArtist: true, lockedOut: ['b'],
  reveal: { title: 'Testlåten', artist: 'Testartisten', year: 1984, winners: ['a'], points: { a: 4, b: -1 }, penalties: { b: -1 } },
});

describe('Introtävlingen på scenen', () => {
  it('rundan har en egen plats på TV:n', () => expect(SCENES.intro).toBe(IntroScene));

  it('alla lag har en knapp, och de som buzzat fel är släckta med förklaring', () => {
    const html = draw(IntroScene, sceneView({ roundType: 'intro', lockedOut: ['b'] }));
    expect(html.match(/rum-button/g)).toHaveLength(5);
    expect(html.match(/Ute den här låten/g)).toHaveLength(1);
    expect(html.match(/rum-dim/g)).toHaveLength(1);
    expect(html).toContain('Fel! Musiken fortsätter');
  });

  it('innan någon buzzat frågar scenen vilken låt det är', () => {
    const html = draw(IntroScene, sceneView({ roundType: 'intro' }));
    expect(html).toContain('Vilken låt är det?');
    expect(html).not.toContain('rum-dim');
    expect(html).not.toContain('rum-splat');
  });

  it('en omladdad sida kastar ingen snöboll: laget har redan snön i ansiktet', () => {
    const html = draw(IntroScene, sceneView({ roundType: 'intro', lockedOut: ['b'] }));
    expect(html).toContain('rum-splat');
    expect(html).not.toContain('rum-snowball');
    expect(html).not.toContain('rum-moves');
  });

  it('laget som buzzar får scenen och quizmasterns mikrofon', () => {
    const html = draw(IntroScene, sceneView({ roundType: 'intro', phase: 'buzzed', buzzTeamId: 'c' }));
    expect(html).toContain('mf-qmic');
    expect(html).toContain('rum-buzzed');
    expect(html).toContain('rum-clock');
    expect(html).toContain('Pepparkakorna buzzade!');
    expect(html.match(/rum-dim/g)).toHaveLength(4);
  });

  it('buzz, fel och ny buzz: laget och quizmastern glider varje gång', () => {
    const at = (over: object) => draw(IntroScene, sceneView({ roundType: 'intro', roundNo: 72, ...over }));
    at({});
    const seen = [{ phase: 'buzzed', buzzTeamId: 'c' }, { lockedOut: ['c'] }, { phase: 'buzzed', buzzTeamId: 'd', lockedOut: ['c'] }, { lockedOut: ['c', 'd'] }]
      .map(over => [...at(over).matchAll(/class="(rum-team rum-moves[^"]*)"[^>]*left:calc\(var\(--u\) \* ([\d.-]+)/g)].map(m => m[1]!.includes('rum-again')));
    for (const s of seen) expect(s.length).toBeGreaterThan(0);
    expect(seen[1]).toContain(true);
  });

  it('trumvirveln avslöjar inget', () => {
    const html = draw(IntroScene, facit, true);
    expect(html).toContain('Och svaret är…');
    for (const s of ['Testlåten', 'Testartisten', 'rb-pill', 'gala-cheer']) expect(html).not.toContain(s);
  });

  it('facit: vinnaren jublar, alla lag har piller, buzzavdraget syns', () => {
    const html = draw(IntroScene, facit);
    expect(pills(html)).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(html.match(/gala-cheer/g)).toHaveLength(1);
    for (const s of ['Testlåten', 'Testartisten', '1984', 'Tog titeln och artisten', 'Buzzade fel']) expect(html).toContain(s);
  });

  it('ingen kunde den', () => {
    const html = draw(IntroScene, { ...facit, reveal: { ...facit.reveal!, winners: [], points: {} } });
    expect(html).toContain('Ingen kunde den!');
    expect(html).not.toContain('gala-cheer');
  });

  it('en låttitel på två rader är mindre, så att skylten inte täcker vinnarens bubbla', () => {
    const long = draw(IntroScene, { ...facit, reveal: { ...facit.reveal!, title: 'En ovanligt lång låttitel om en släde som aldrig kom fram' } });
    const size = Number(long.match(/rum-sign" style="font-size:calc\(var\(--u\) \* ([\d.]+)/)![1]);
    expect(size).toBeLessThanOrEqual(3.2);
  });

  it('en vinnare som bestulits står i vanlig storlek, så att raden om Grinchen får plats', () => {
    const size = (html: string) => Number(html.match(/--size:calc\(var\(--u\) \* ([\d.]+)/)![1]);
    const robbed = { ...facit, reveal: { ...facit.reveal!, grinch: { teamId: 'c', targetId: 'a', stolen: 4 } } };
    expect(size(draw(IntroScene, facit))).toBeGreaterThan(16);
    expect(size(draw(IntroScene, robbed))).toBe(16);
  });
});
