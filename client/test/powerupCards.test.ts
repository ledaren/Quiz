import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { TeamView } from '@julquiz/shared';
import { PowerupHand, PowerupRest, cardNote, usableCard } from '../src/rounds/Powerups';
import { sceneView } from './sceneView';

const view = (over: object = {}) => {
  const v = sceneView({ nextJokers: [], powerups: { a: { joker: 1, fifty: 1 } }, cardRoundsLeft: 3, ...over });
  return { ...v, me: v.teams[0] } as unknown as TeamView;
};
const intro = (over: object = {}) => view({ phase: 'roundIntro', ...over });
const play = (over: object = {}) => view({ phase: 'playing', jokerOff: 'Jokern tas innan låten börjar', ...over });
const act = async () => undefined;
const hand = (v: TeamView) => renderToStaticMarkup(createElement(PowerupHand, { view: v, act }));
const rest = (v: TeamView) => renderToStaticMarkup(createElement(PowerupRest, { view: v }));

describe('spelkorten i mobilen', () => {
  it('kortet som går att använda ligger överst som en knapp, med vad det gör', () => {
    expect(usableCard(intro())).toBe('joker');
    expect(hand(intro())).toMatch(/<button[^>]*powerup-joker/);
    expect(hand(intro())).toContain('Dubbla poäng på första låten');
    expect(rest(intro())).not.toContain('spelkort-joker');
    expect(usableCard(play())).toBe('fifty');
    expect(hand(play())).toMatch(/<button[^>]*powerup-fifty/);
    expect(rest(play())).not.toContain('spelkort-fifty');
  });
  it('kortet som inte går att använda ligger nere, utan knapp och med varför', () => {
    expect(rest(play())).toContain('spelkort-joker');
    expect(rest(play())).toContain('Jokern tas innan låten börjar');
    expect(rest(play())).not.toContain('<button');
    expect(cardNote(intro(), 'fifty')).toBe('Går att ta medan låten spelar');
    expect(cardNote(intro({ roundType: 'film' }), 'fifty')).toBe('Går att ta medan bilden visas');
    expect(cardNote(play({ fiftyOff: 'Ni har redan svarat' }), 'fifty')).toBe('Ni har redan svarat');
    expect(cardNote(play({ roundType: 'journey' }), 'fifty')).toBe('Går inte att använda i den här rundan');
  });
  it('ett förbrukat kort säger det, och går aldrig att ta igen', () => {
    const used = intro({ powerups: { a: { joker: 0, fifty: 1 } } });
    expect(usableCard(used)).toBeUndefined();
    expect(cardNote(used, 'joker')).toBe('Förbrukad');
    expect(cardNote(play({ powerups: { a: { joker: 1, fifty: 0 } }, myFifty: { decade: 1980 } }), 'fifty')).toBe('Används nu');
  });
  it('ledtråden från 50/50 står där kortet låg', () => {
    expect(hand(play({ powerups: { a: { joker: 1, fifty: 0 } }, myFifty: { decade: 1980 } }))).toContain('låten är från 1980-talet');
  });
  it('säcken: den som är ute ur säcken kan inte ta 50/50', () => {
    expect(usableCard(play({ roundType: 'sack', sack: { a: { status: 'bust' } } }))).toBeUndefined();
  });
  it('sista rundan säger att det är sista chansen, men bara på kortet som går att ta', () => {
    expect(hand(intro({ cardRoundsLeft: 1 }))).toContain('Sista rundan ni kan ta den!');
    expect(hand(intro({ cardRoundsLeft: 2 }))).not.toContain('Sista rundan');
  });
  it('inga kort i lobbyn, finalen och när quizet är slut', () => {
    for (const over of [{ phase: 'lobby' }, { phase: 'finished' }, { roundType: 'final' }]) {
      expect(hand(view(over)) + rest(view(over))).toBe('');
    }
  });
});
