import { describe, expect, it } from 'vitest';
import { applyAction, createGame, GameError } from '../src/game';
import { validateQuiz } from '../src/quiz';
import { hostView, publicView, teamView } from '../src/views';
import type { Action, GameState } from '../src/types';
import { run } from './helpers';

const NEXT: Action = { type: 'nextEnding' };
const NAMES = ['Alfa', 'Beta', 'Cesar', 'David', 'Erik'];

/** Ett färdigspelat quiz där lagen a, b, c … har de angivna poängen. */
function finished(...scores: number[]): GameState {
  const quiz = validateQuiz({ id: 'q', title: 'Q', rounds: [{ id: 'r', type: 'nearYear', title: 'R', items: [{ id: 'i', spotifyUri: 'spotify:track:x', title: 'T', artist: 'A', year: 1990 }] }] });
  let s = createGame('ABCD', quiz);
  scores.forEach((_, i) => { s = applyAction(s, { type: 'join', teamId: 'abcde'[i], name: NAMES[i], color: 'red' }); });
  s = run(s, { type: 'startRound' }, { type: 'play' }, { type: 'reveal' });
  scores.forEach((n, i) => { s = applyAction(s, { type: 'adjustScore', teamId: 'abcde'[i], delta: n - s.teams[i].score }); });
  return run(s, { type: 'next' });
}
/** Alla steg till och med prispallen: steg och vilka lag TV:n visar. */
function steps(s: GameState): string[] {
  const out: string[] = [];
  for (;;) {
    const e = publicView(s).ending!;
    out.push([e.stage, ...(e.left ?? e.teams?.map(t => t.id) ?? [])].join(' '));
    if (e.stage === 'podium') return out;
    s = run(s, NEXT);
  }
}

describe('avslutningen', () => {
  it('visar ett lag per tryck från sista plats, sedan de två sista, vinnaren och pallen', () => {
    expect(steps(finished(20, 40, 10, 30, 5))).toEqual(['place e', 'place c', 'place a', 'duel b d', 'winner b', 'podium']);
  });

  it('två lag börjar direkt med de två sista, ett ensamt lag med vinnaren', () => {
    expect(steps(finished(3, 8))).toEqual(['duel a b', 'winner b', 'podium']);
    expect(steps(finished(3))).toEqual(['winner a', 'podium']);
  });

  it('vid delad seger visas alla vinnare samtidigt', () => {
    expect(steps(finished(9, 9, 4))).toEqual(['place c', 'duel a b', 'winner a b', 'podium']);
    expect(steps(finished(7, 7, 7))).toEqual(['duel a b c', 'winner a b c', 'podium']);
  });

  it('delad andraplats: båda är kvar till slutet, så att det inte syns vem som vann', () => {
    expect(steps(finished(9, 6, 6, 2))).toEqual(['place d', 'duel a b c', 'winner a', 'podium']);
  });

  it('TV:n och lagen ser varken poäng, ställning eller vinnare före vinnarsteget', () => {
    for (let s = finished(20, 40, 10, 30); s.ending!.stage !== 'winner'; s = run(s, NEXT)) {
      for (const v of [publicView(s), teamView(s, 'b')]) {
        expect(v.standings).toBeUndefined();
        expect(v.teams.every(t => t.score === 0)).toBe(true);
        expect(JSON.stringify(v)).not.toMatch(/"score":40|"score":30|"place":1\b|"endingNext"/);
      }
      expect(teamView(s, 'b').me.score).toBe(0);
    }
  });

  it('quizmastern ser ställningen och vad nästa tryck visar', () => {
    let s = finished(20, 40, 10, 30);
    expect(hostView(s).standings?.teams.map(t => t.id)).toEqual(['b', 'd', 'a', 'c']);
    const next = [];
    for (; s.ending!.stage !== 'podium'; s = run(s, NEXT)) next.push(hostView(s).endingNext);
    expect(next).toEqual([{ stage: 'place', place: 3 }, { stage: 'duel' }, { stage: 'winner' }, { stage: 'podium' }]);
    expect(hostView(s).endingNext).toBeUndefined();
  });

  it('pallen visar slutställningen för alla, och där är det slut', () => {
    let s = finished(3, 8);
    s = run(s, NEXT, NEXT);
    expect(publicView(s).standings?.final).toBe(true);
    expect(teamView(s, 'a').me.score).toBe(3);
    expect(() => applyAction(s, NEXT)).toThrow(GameError);
  });

  it('ångra går ett steg tillbaka', () => {
    const s = run(finished(3, 8), NEXT, { type: 'undo', now: 0 });
    expect(s.ending?.stage).toBe('duel');
    expect(publicView(s).ending?.teams).toBeUndefined();
  });

  it('en poängjustering mitt i avslutningen räknas in', () => {
    const s = run(finished(3, 8), { type: 'adjustScore', teamId: 'a', delta: 10 }, NEXT);
    expect(publicView(s).ending?.teams?.map(t => t.id)).toEqual(['a']);
  });

  it('ett rum som sparades utan avslutning visar slutställningen direkt', () => {
    const { ending: _e, ...old } = finished(3, 8);
    expect(publicView(old).standings?.final).toBe(true);
    expect(() => applyAction(old, NEXT)).toThrow(GameError);
  });

  it('går bara att använda när quizet är slut', () => {
    expect(() => applyAction(createGame('ABCD', validateQuiz({ id: 'q', title: 'Q', rounds: [] })), NEXT)).toThrow();
  });
});
