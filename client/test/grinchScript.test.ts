import { describe, it, expect } from 'vitest';
import type { HostView } from '@julquiz/shared';
import { grinchScript } from '../src/grinchScript';

const teams = [{ id: 'a', name: 'Tomtarna' }, { id: 'b', name: 'Renarna' }, { id: 'c', name: 'Pepparkakorna' }];
const host = (v: Partial<HostView>) => ({ intermission: true, grinchShows: 0, teams, ...v }) as HostView;

describe('grinchScript', () => {
  it('first pause: the host knows who, the room only hears a teaser', () => {
    const s = grinchScript(host({ grinchNext: { teamId: 'c' } }))!;
    expect(s.note).toContain('Pepparkakorna');
    expect(s.say).not.toContain('Pepparkakorna');
  });

  it('after the first entrance: the rules in the host\'s own voice', () => {
    const s = grinchScript(host({ grinchShows: 1, grinch: { teamId: 'c', shows: 1, hidden: false, heart: false, canSteal: false, lastChance: false } }))!;
    expect(s.say).toMatch(/Pepparkakorna ligger sist.*stjäla allt/);
  });

  it('hidden Grinch: the host must not say who, only who it hides among', () => {
    const s = grinchScript(host({ grinchShows: 1, grinchNext: { teamId: 'b', hidden: ['c', 'b'] } }))!;
    expect(s.note).toContain('Renarna');
    expect(s.say).toContain('Pepparkakorna och Renarna');
    expect(s.say).not.toMatch(/är Renarna/);
  });

  it('stays, changes team, sleeps or has gone home', () => {
    expect(grinchScript(host({ grinchShows: 1, grinchNext: { teamId: 'c', again: true } }))!.say).toMatch(/stannar kvar/);
    expect(grinchScript(host({ grinchShows: 1, grinchNext: { teamId: 'b' } }))!.say).toMatch(/byter lag.*Renarna/);
    expect(grinchScript(host({ grinchShows: 1, grinchAway: 'tied' }))!.say).toMatch(/sover/);
    expect(grinchScript(host({ grinchShows: 1, grinchAway: 'final' }))!.say).toMatch(/gått hem/);
    expect(grinchScript(host({ intermission: false }))).toBeUndefined();
  });
});
