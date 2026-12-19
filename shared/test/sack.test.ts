import { describe, it, expect } from 'vitest';
import { applyAction, GameError, SACK_CHOICE_MS, stampSackChoice } from '../src/game';
import { choicesFor } from '../src/choices';
import { validateQuiz } from '../src/quiz';
import { publicView } from '../src/views';
import type { Action, GameState } from '../src/types';
import { gameWith, run, score } from './helpers';

const q = (id: string, answer = 'Rätt') => ({ id, questions: [{ id: 'q', text: `Fråga ${id}?`, answer, wrongs: ['Fel 1', 'Fel 2', 'Fel 3'] }] });
const sack = (n = 3, settings: Record<string, unknown> = {}, teams = ['a', 'b']) =>
  gameWith({ type: 'sack', settings, items: Array.from({ length: n }, (_, i) => q(`s${i + 1}`)) }, teams);
const play = (now = 0): Action => ({ type: 'play', now });
const pick = (teamId: string, right = true): Action => ({ type: 'submitTexts', teamId, texts: { q: right ? 'Rätt' : 'Fel 1' }, now: 1 });
const choose = (teamId: string, stay: boolean): Action => ({ type: 'sackChoice', teamId, stay });
const next: Action = { type: 'next', now: 2 };
const sackOf = (s: GameState, t: string) => s.sack![t];

describe('Tomtesäcken', () => {
  it('validates: one multiple-choice question per item, song optional, at least two items', () => {
    const quiz = validateQuiz({ id: 'x', title: 'X', rounds: [{ id: 'r', type: 'sack', title: 'Säcken', items: [q('1'), q('2')] }] });
    expect(quiz.rounds[0].settings.sackPoints).toEqual([1, 2, 3, 4, 5]);
    expect(() => validateQuiz({ id: 'x', title: 'X', rounds: [{ id: 'r', type: 'sack', title: 'S', items: [q('1')] }] })).toThrow(/minst två/);
    expect(() => validateQuiz({ id: 'x', title: 'X', rounds: [{ id: 'r', type: 'sack', title: 'S', items: [q('1'), { id: '2', questions: [{ text: 'F?', answer: 'A' }] }] }] })).toThrow(/wrongs/);
  });

  it('answers open when the question is shown, and close when every team in the sack has answered', () => {
    let s = run(sack(), play(1000));
    expect(s.phase).toBe('answering');
    expect(s.answersClosesAt).toBe(31000);
    s = run(s, pick('a'), pick('b', false));
    expect(s.phase).toBe('revealed');
  });

  it('a right answer fills the sack and banks it by default; a wrong answer bursts it', () => {
    const s = run(sack(), play(), pick('a'), pick('b', false));
    expect(sackOf(s, 'a')).toMatchObject({ pot: 1, status: 'stayed' });
    expect(sackOf(s, 'b')).toMatchObject({ pot: 0, status: 'bust', lost: 0 });
    expect(score(s, 'a')).toBe(1);
    expect(s.lastAwards).toEqual({ a: 1 });
  });

  it('continuing puts the pot back at stake, and the next right answer grows it', () => {
    let s = run(sack(), play(), pick('a'), pick('b'), choose('a', false));
    expect(sackOf(s, 'a').status).toBe('in');
    expect(score(s, 'a')).toBe(0);
    expect(s.lastAwards).toEqual({ b: 1 });
    s = run(s, next);
    // b stannade: b får svara för äran (0 p), men frågan väntar bara på a.
    s = run(s, pick('b'));
    expect(s.phase).toBe('answering');
    s = run(s, pick('a'));
    expect(s.phase).toBe('revealed');
    expect(sackOf(s, 'a')).toMatchObject({ pot: 3, status: 'stayed' });
    expect(score(s, 'a')).toBe(3);
    expect(score(s, 'b')).toBe(1);
  });

  it('a wrong answer after continuing loses the whole pot', () => {
    const s = run(sack(), play(), pick('a'), pick('b', false), choose('a', false), next, pick('a', false));
    expect(sackOf(s, 'a')).toMatchObject({ pot: 0, status: 'bust', lost: 1 });
    expect(score(s, 'a')).toBe(0);
  });

  it('the team can change its mind until the next question', () => {
    const s = run(sack(), play(), pick('a'), pick('b', false), choose('a', false), choose('a', true));
    expect(sackOf(s, 'a').status).toBe('stayed');
    expect(score(s, 'a')).toBe(1);
  });

  it('only a team that was right on this question can choose, and not on the last question', () => {
    const s = run(sack(2), play(), pick('a'), pick('b', false));
    expect(() => applyAction(s, choose('b', false))).toThrow(GameError);
    const last = run(s, choose('a', false), next, pick('a'));
    expect(sackOf(last, 'a')).toMatchObject({ pot: 3, status: 'stayed' });
    expect(() => applyAction(last, choose('a', false))).toThrow(/sista/);
  });

  it('no answer counts as wrong', () => {
    const s = run(sack(), play(), pick('a'), { type: 'closeAnswers' });
    expect(sackOf(s, 'b').status).toBe('bust');
  });

  it('when nobody is left in the sack, next skips the rest of the round', () => {
    const quiz = validateQuiz({ id: 'x', title: 'X', rounds: [
      { id: 'r', type: 'sack', title: 'Säcken', items: [q('1'), q('2'), q('3')] },
      { id: 'r2', type: 'nearYear', title: 'År', items: [{ id: 'y', spotifyUri: 'spotify:track:y', title: 'T', artist: 'A', year: 1990 }] },
    ] });
    let s = gameWith({ type: 'sack', items: [q('1'), q('2')] });
    s = { ...s, quiz: { ...s.quiz, rounds: quiz.rounds } };
    s = run(s, play(), pick('a'), pick('b', false), next);
    expect(s.roundIndex).toBe(1);
    expect(s.phase).toBe('roundIntro');
  });

  it('the ladder follows sackPoints, and the last value repeats', () => {
    let s = run(sack(3, { sackPoints: [2, 5] }, ['a']), play(), pick('a'), choose('a', false), next, pick('a'), choose('a', false), next, pick('a'));
    expect(sackOf(s, 'a').pot).toBe(12);
    expect(score(s, 'a')).toBe(12);
    s = run(sack(3, {}, ['a']), play());
    expect(publicView(s).sackLadder).toEqual([1, 2, 3]);
  });

  const joker = (teamId = 'a'): Action => ({ type: 'usePowerup', teamId, kind: 'joker' });
  it('jokern dubblar det frågan lägger i säcken, inte hela potten', () => {
    let s = run(sack(), joker(), play(), pick('a'), pick('b'));
    expect(score(s, 'a')).toBe(2);
    s = run(s, choose('a', false));
    expect(score(s, 'a')).toBe(0);
    s = run(s, next, pick('a'));
    expect(sackOf(s, 'a').pot).toBe(4);
    expect(score(s, 'a')).toBe(4);
  });

  it('jokern på en senare fråga: 1 + 2×2', () => {
    const s = run(sack(), play(), pick('a'), pick('b'), choose('a', false), joker(), next, pick('a'));
    expect(score(s, 'a')).toBe(5);
    expect(s.lastAwards).toEqual({ a: 5 });
  });

  it('bara lag som kör vidare kan ta jokern, och den som ångrar sig och stannar får tillbaka den', () => {
    let s = run(sack(), play(), pick('a'), pick('b', false));
    expect(() => applyAction(s, joker())).toThrow(/Välj Fortsätt/);
    expect(() => applyAction(s, joker('b'))).toThrow(/inte med i säcken/);
    s = run(s, choose('a', false), joker(), choose('a', true));
    expect(s.nextJokers ?? []).toEqual([]);
    expect(s.powerups.a.joker).toBe(1);
  });

  it('a team out of the sack cannot take 50/50', () => {
    const s = run(sack(3, {}, ['a', 'b', 'c']), play(), pick('a'), pick('b'), pick('c', false), choose('b', false), next);
    expect(() => applyAction(s, { type: 'usePowerup', teamId: 'a', kind: 'fifty' })).toThrow(/inte med i säcken/);
  });

  it('shows the choices, the ladder and every team’s sack on the TV', () => {
    const s = run(sack(), play(), pick('a'), pick('b', false));
    const v = publicView(s);
    expect(v.questions?.[0].choices).toEqual(choicesFor('s1', s.quiz.rounds[0].items[0].questions![0]));
    expect(v.sack).toEqual({ a: { pot: 1, status: 'stayed', canChoose: true }, b: { pot: 0, status: 'bust', lost: 0 } });
    expect(v.sackValue).toBe(1);
  });

  describe('valet stanna eller fortsätta har en tidsgräns', () => {
    const revealed = (now = 5000) => { const s = run(sack(), play(), pick('a'), pick('b')); stampSackChoice(s, now); return s; };
    it('servern stämplar tiden en gång per fråga, och TV:n får den', () => {
      const s = revealed();
      expect(s.sackChoice).toEqual({ round: 0, item: 0, until: 5000 + SACK_CHOICE_MS });
      stampSackChoice(s, 9000);
      expect(s.sackChoice?.until).toBe(5000 + SACK_CHOICE_MS);
      expect(publicView(s).sackChoiceUntil).toBe(5000 + SACK_CHOICE_MS);
    });
    it('förvalet stanna syns inte som ett val förrän laget tryckt', () => {
      let s = revealed();
      expect(publicView(s).sack?.a).toEqual({ pot: 1, status: 'stayed', canChoose: true });
      s = run(s, { type: 'sackChoice', teamId: 'a', stay: true, now: 6000 });
      expect(publicView(s).sack?.a).toEqual({ pot: 1, status: 'stayed', canChoose: true, chose: true });
    });
    it('ett val efter tiden tas inte emot', () => {
      const s = revealed();
      expect(() => applyAction(s, { type: 'sackChoice', teamId: 'a', stay: false, now: 5000 + SACK_CHOICE_MS + 2000 })).toThrow(/Tiden är ute – ni stannar/);
      expect(sackOf(run(s, { type: 'sackChoice', teamId: 'a', stay: false, now: 5000 + SACK_CHOICE_MS + 100 }), 'a').status).toBe('in');
    });
    it('ingen tid när inget lag kan välja, och ingen på sista frågan', () => {
      const none = run(sack(), play(), pick('a', false), pick('b', false));
      stampSackChoice(none, 1);
      expect(none.sackChoice).toBeUndefined();
      const last = run(sack(2), play(), pick('a'), pick('b'), choose('a', false), next, pick('a'));
      stampSackChoice(last, 1);
      expect(publicView(last).sackChoiceUntil).toBeUndefined();
    });
  });
});

describe('för äran (K2)', () => {
  it('a team out of the sack answers for honour: 0 p, a ghost on the TV, not counted as waiting', () => {
    let s = run(sack(), play(), pick('a'), pick('b', false));
    expect(sackOf(s, 'b').status).toBe('bust');
    s = run(s, choose('a', false), next);
    const before = score(s, 'b');
    s = run(s, pick('b'));
    expect(s.phase).toBe('answering');
    expect(publicView(s).answeredTeamIds).toEqual([]);
    s = run(s, pick('a', false));
    expect(score(s, 'b')).toBe(before);
    expect(publicView(s).sack?.b.ghost).toBe(true);
    expect(publicView(s).sack?.a.ghost).toBeUndefined();
  });
  it('a wrong honour answer is no ghost', () => {
    const s = run(sack(), play(), pick('a'), pick('b', false), choose('a', false), next, pick('b', false), pick('a'));
    expect(publicView(s).sack?.b.ghost).toBeUndefined();
  });
});
