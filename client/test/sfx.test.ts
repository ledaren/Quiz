import { describe, it, expect } from 'vitest';
import type { PublicView } from '@julquiz/shared';
import { existsSync, statSync } from 'node:fs';
import { CUES, createSfx, facitHit, FILES, GAIN, holdCancelled, sfxCues, duelStart, standingsStart, tickCue, type AudioLike } from '../src/sfx';

const team = (id: string) => ({ id, name: id.toUpperCase(), color: 'lingon', score: 0, connected: true });
const view = (over: Partial<PublicView> = {}): PublicView => ({
  code: 'ABCD', phase: 'playing', quizTitle: 'Q', roundType: 'nearYear', roundNo: 1, roundCount: 2, itemNo: 1, itemCount: 3,
  teams: [team('a'), team('b')], answeredTeamIds: [], lockedOut: [], timelines: {}, clueGuessedTeamIds: [],
  powerups: {}, jokers: [], final: false, answersOpened: false, intermission: false, scoring: '', wageredTeamIds: [],
  sfx: { on: true, volume: 2 }, undoCount: 0, ...over,
});

describe('sfxCues', () => {
  it('a new clue swooshes, but not a new destination or an undo', () => {
    const clue = (over: Partial<PublicView>) => view({ roundType: 'journey', clueStep: 0, ...over });
    expect(sfxCues(clue({}), clue({ clueStep: 1 }))).toEqual(['swoosh']);
    expect(sfxCues(clue({ clueStep: 2, phase: 'revealed' }), clue({ itemNo: 2 }))).toEqual([]);
    expect(sfxCues(clue({ clueStep: 1 }), clue({ clueStep: 0, undoCount: 1 }))).toEqual([]);
  });
  it('the final cheers at the right answer and strikes for every opened envelope', () => {
    const fin = (stage: string, over = {}) => view({ roundType: 'final', phase: 'revealed', finalReveal: { stage, teams: [{ teamId: 'a', answer: 'x', correct: true }], ...over } as PublicView['finalReveal'] });
    expect(sfxCues(view({ roundType: 'final', phase: 'answering' }), fin('answers'))).toEqual(['drumroll']);
    expect(sfxCues(fin('answers'), fin('facit'))).toEqual(['tada']);
    expect(sfxCues(fin('answers'), fin('facit', { teams: [{ teamId: 'a', answer: '', correct: false }] }))).toEqual(['nobody']);
    expect(sfxCues(fin('facit'), fin('wagers'))).toEqual(['swoosh']);
    expect(sfxCues(fin('wagers'), fin('open', { now: 'a' }))).toEqual(['cymbal']);
    expect(sfxCues(fin('open', { now: 'a' }), fin('open', { now: 'b' }))).toEqual(['cymbal']);
    expect(sfxCues(fin('open', { now: 'b' }), fin('open', { now: 'b' }))).toEqual([]);
  });
  it('first view is silent', () => {
    expect(sfxCues(undefined, view({ phase: 'finished' }))).toEqual([]);
  });
  it('join', () => {
    expect(sfxCues(view({ phase: 'lobby', teams: [team('a')] }), view({ phase: 'lobby' }))).toEqual(['join']);
  });
  it('jingle from lobby and on a new round, not when going back to the intro', () => {
    expect(sfxCues(view({ phase: 'lobby' }), view({ phase: 'roundIntro' }))).toEqual(['jingle']);
    expect(sfxCues(view({ phase: 'revealed' }), view({ phase: 'roundIntro', roundNo: 2 }))).toEqual(['jingle']);
    expect(sfxCues(view({ phase: 'playing' }), view({ phase: 'roundIntro' }))).toEqual([]);
  });
  it('a scheduled pause holds the jingle until the pause ends', () => {
    expect(sfxCues(view({ phase: 'revealed' }), view({ phase: 'roundIntro', roundNo: 2, intermission: true }))).toEqual([]);
    expect(sfxCues(view({ phase: 'roundIntro', roundNo: 2, intermission: true }), view({ phase: 'roundIntro', roundNo: 2 }))).toEqual(['jingle']);
  });
  it('the Grinch giggles in when let in during the pause (the first time after a build-up), but not when the host skips the entrance', () => {
    const g = (shows: number) => ({ teamId: 'b', shows, heart: false, canSteal: false });
    expect(sfxCues(view({ phase: 'roundIntro', intermission: true }), view({ phase: 'roundIntro', intermission: true, grinch: g(1) }))).toEqual(['grinchLurk']);
    expect(sfxCues(view({ phase: 'roundIntro', intermission: true, grinch: g(1) }), view({ phase: 'roundIntro', intermission: true, grinch: g(2) }))).toEqual(['grinch']);
    expect(sfxCues(view({ phase: 'roundIntro', intermission: true }), view({ phase: 'roundIntro', grinch: g(1) }))).toEqual(['jingle']);
  });
  it('a steal plays its own sound', () => {
    expect(sfxCues(view(), view({ effect: { id: 1, kind: 'steal', teamId: 'b', targetId: 'a' } }))).toEqual(['steal']);
  });
  it('the heart grows after the drumroll, or right away when a later ruling gives the Grinch the win', () => {
    const rev = (grinch?: { teamId: string; heart?: number }) => view({ phase: 'revealed', reveal: { title: 'T', artist: 'A', year: 1990, answers: {}, winners: ['b'], ...(grinch ? { grinch } : {}) } });
    const last = { itemNo: 3 };
    expect(sfxCues(view({ phase: 'answering', ...last }), { ...rev({ teamId: 'b', heart: 5 }), ...last })).toEqual(['drumroll', 'tada', 'heart']);
    expect(sfxCues(rev(), rev({ teamId: 'b', heart: 5 }))).toEqual(['heart']);
  });
  it('buzzer', () => {
    expect(sfxCues(view(), view({ phase: 'buzzed', buzzTeamId: 'a' }))).toEqual(['buzzer']);
  });
  it('bonk', () => {
    expect(sfxCues(view({ phase: 'buzzed', buzzTeamId: 'a' }), view({ lockedOut: ['a'] }))).toEqual(['bonk']);
  });
  it('swoosh', () => {
    expect(sfxCues(view(), view({ phase: 'answering', answersOpened: true }))).toEqual(['swoosh']);
  });
  it('gong when answers close without reveal', () => {
    expect(sfxCues(view({ phase: 'answering', answersOpened: true }), view({ answersOpened: true }))).toEqual(['gong']);
  });
  const won = (winners: string[]): Partial<PublicView> => ({ phase: 'revealed', reveal: { title: 'T', artist: 'A', year: 1990, answers: {}, winners } });
  it('gong not on reveal', () => {
    expect(sfxCues(view({ phase: 'answering' }), view(won(['a'])))).toEqual(['tada']);
  });
  it('the drumroll is saved for the last song of the round', () => {
    const last = { itemNo: 3 };
    expect(sfxCues(view(), view(won(['a'])))).toEqual(['tada']);
    expect(sfxCues(view(last), view({ ...last, ...won(['a']) }))).toEqual(['drumroll', 'tada']);
    // En buzz som dömts rätt firas direkt, utan trumvirvel.
    const intro = { roundType: 'intro' as const, ...last };
    expect(sfxCues(view({ ...intro, phase: 'buzzed', buzzTeamId: 'a' }), view({ ...intro, ...won(['a']), buzzTeamId: 'a' }))).toEqual(['tada']);
    expect(sfxCues(view(intro), view({ ...intro, ...won(['b']) }))).toEqual(['drumroll', 'tada']);
  });
  it('Gissa filmen och Fortsätt texten har inget ensamt slag vid facit, bara när något har byggt upp till det', () => {
    expect(facitHit('film', { roll: 0, unveil: 0 })).toBe(false);
    expect(facitHit('film', { roll: 1500, unveil: 0 })).toBe(true);
    expect(facitHit('film', { roll: 0, unveil: 4000 })).toBe(true);
    expect(facitHit('lyrics', { roll: 0, unveil: 0 })).toBe(false);
    expect(facitHit('lyrics', { roll: 1500, unveil: 0 })).toBe(true);
  });
  it('the questions round never has a drumroll: the facit is the answer to its last question', () => {
    const q = { roundType: 'questions' as const };
    expect(sfxCues(view(q), view({ ...q, ...won(['a']) }))).toEqual(['tada']);
    const last = { ...q, itemNo: 3, itemCount: 3 };
    expect(sfxCues(view(last), view({ ...last, ...won(['a']) }))).toEqual(['tada']);
  });
  it('the sack: the last song is the one where no team can go on', () => {
    const sack = (canChoose?: true) => ({ roundType: 'sack' as const, sack: { a: { pot: 3, status: canChoose ? 'in' as const : 'bust' as const, ...(canChoose ? { canChoose } : {}) } } });
    expect(sfxCues(view({ roundType: 'sack' }), view({ ...won(['a']), ...sack(true) }))).toEqual(['tada']);
    expect(sfxCues(view({ roundType: 'sack' }), view({ ...won([]), ...sack() }))).toEqual(['drumroll', 'nobody']);
  });
  it('no cheering when nobody scored: the sad trombone instead', () => {
    expect(sfxCues(view(), view(won([])))).toEqual(['nobody']);
    expect(sfxCues(view({ roundType: 'intro' }), view({ roundType: 'intro', phase: 'revealed' }))).toEqual(['nobody']);
  });
  it('a small bell when a team hands something in, not on a new song or question', () => {
    expect(sfxCues(view({ phase: 'answering' }), view({ phase: 'answering', answeredTeamIds: ['a'] }))).toEqual(['lockin']);
    expect(sfxCues(view({ roundType: 'snippet' }), view({ roundType: 'snippet', clueGuessedTeamIds: ['b'] }))).toEqual(['lockin']);
    // Vart är vi på väg: nödbromsen i stället för klockan.
    expect(sfxCues(view({ roundType: 'journey' }), view({ roundType: 'journey', clueGuessedTeamIds: ['b'] }))).toEqual(['brake']);
    expect(sfxCues(view({ phase: 'roundIntro', final: true }), view({ phase: 'roundIntro', final: true, wageredTeamIds: ['a'] }))).toEqual(['lockin']);
    expect(sfxCues(view({ answeredTeamIds: ['a'] }), view({ answeredTeamIds: ['a'] }))).toEqual([]);
    expect(sfxCues(view({ roundType: 'questions', questionNo: 1 }), view({ roundType: 'questions', questionNo: 2, answeredTeamIds: ['a'] }))).toEqual([]);
  });
  it('next song is silent', () => {
    expect(sfxCues(view({ phase: 'revealed' }), view({ itemNo: 2 }))).toEqual([]);
  });
  it('each power-up has its own sound', () => {
    expect(sfxCues(view(), view({ effect: { id: 1, kind: 'joker', teamId: 'a' } }))).toEqual(['joker']);
    expect(sfxCues(view(), view({ effect: { id: 1, kind: 'fifty', teamId: 'a' } }))).toEqual(['fifty']);
    const e = { id: 1, kind: 'joker' as const, teamId: 'a' };
    expect(sfxCues(view({ effect: e }), view({ effect: e }))).toEqual([]);
  });
  it('the ending: one hit per team, a roll while two are left, cheering for the winner and a quiet podium', () => {
    const at = (stage: string, id?: string, over: object = {}) => view({ phase: 'finished', ending: { stage, ...(id ? { teams: [{ id }] } : {}), ...over } } as never);
    expect(sfxCues(view({ phase: 'revealed' }), at('place', 'c'))).toEqual(['cymbal']);
    expect(sfxCues(at('place', 'c'), at('place', 'b'))).toEqual(['cymbal']);
    expect(sfxCues(at('place', 'b'), at('place', 'b'))).toEqual([]);
    expect(sfxCues(at('place', 'b'), at('duel'))).toEqual([]);
    expect(duelStart(at('place', 'b'), at('duel'))).toBe(true);
    expect(duelStart(view({ phase: 'revealed' }), at('duel'))).toBe(true);
    expect(duelStart(at('duel'), at('duel'))).toBe(false);
    expect(duelStart(undefined, at('duel'))).toBe(false);
    // Fanfaren krockar med vinnarlåten, så den spelas bara när låten saknas.
    expect(sfxCues(at('duel'), at('winner', 'a', { song: true }))).toEqual(['cymbal', 'applause']);
    expect(sfxCues(at('duel'), at('winner', 'a'))).toEqual(['cymbal', 'applause', 'fanfare']);
    expect(sfxCues(at('winner', 'a'), at('podium'))).toEqual([]);
  });
  it('the final: the roll starts when only the last teams are left, not at the earlier envelopes', () => {
    const fin = (stage: string) => view({ roundType: 'final', phase: 'revealed', finalReveal: { stage, teams: [] } as unknown as PublicView['finalReveal'] });
    expect(duelStart(fin('wagers'), fin('open'))).toBe(false);
    expect(duelStart(fin('open'), fin('duel'))).toBe(true);
    expect(duelStart(fin('duel'), fin('duel'))).toBe(false);
  });
  it('intermission itself makes no cue', () => {
    expect(sfxCues(view(), view({ intermission: true }))).toEqual([]);
  });
  it('video silences', () => {
    expect(sfxCues(view(), view({ phase: 'revealed', video: { id: 1, youtubeId: 'x' } }))).toEqual([]);
  });
  it('undo is silent even when it looks forward', () => {
    const before = view({ intermission: true });
    const after = view({ undoCount: 1 });
    expect(sfxCues(before, after)).toEqual([]);
    expect(sfxCues(view(), view({ intermission: true, undoCount: 1 }))).toEqual([]);
    expect(standingsStart(view(), view({ intermission: true, undoCount: 1 }))).toBe(false);
    expect(sfxCues(view(), view({ phase: 'buzzed', buzzTeamId: 'a', undoCount: 1 }))).toEqual([]);
  });
  it('another room is silent', () => {
    expect(sfxCues(view({ phase: 'lobby' }), view({ phase: 'roundIntro', code: 'EFGH' }))).toEqual([]);
  });
});

describe('standingsStart', () => {
  it('true at the start of the pause, false while it lasts and at the final podium', () => {
    expect(standingsStart(view(), view({ intermission: true }))).toBe(true);
    expect(standingsStart(view({ phase: 'revealed' }), view({ phase: 'finished' }))).toBe(false);
    expect(standingsStart(view({ intermission: true }), view({ intermission: true }))).toBe(false);
    expect(standingsStart(undefined, view({ intermission: true }))).toBe(false);
    expect(standingsStart(view(), view({ intermission: true, video: { id: 1, youtubeId: 'x' } }))).toBe(false);
  });
});

describe('tickCue', () => {
  it('ticks on each of the last five seconds', () => {
    expect(tickCue(6, 5)).toBe(true);
    expect(tickCue(5, 5)).toBe(false);
    expect(tickCue(1, 0)).toBe(false);
    expect(tickCue(undefined, 3)).toBe(true);
    expect(tickCue(7, 6)).toBe(false);
  });
});

describe('createSfx', () => {
  const fake = (behaviour: 'ok' | 'throw' | 'reject' = 'ok') => {
    const made: (AudioLike & { url: string; plays: number })[] = [];
    const make = (url: string) => {
      const a = { url, volume: 1, currentTime: 3, plays: 0, play() {
        a.plays++;
        if (behaviour === 'throw') throw new Error('nope');
        return behaviour === 'reject' ? Promise.reject(new Error('blocked')) : Promise.resolve();
      } };
      made.push(a);
      return a;
    };
    return { made, sfx: createSfx(make) };
  };
  it('plays at the chosen volume from the start', () => {
    const { made, sfx } = fake();
    sfx.play('buzzer', { on: true, volume: 3 });
    expect(made).toHaveLength(1);
    expect(made[0].url).toBe(`/sfx/${FILES.buzzer}`);
    expect(made[0].volume).toBeCloseTo(GAIN.buzzer);
    expect(made[0].currentTime).toBe(0);
    expect(made[0].plays).toBe(1);
    sfx.play('buzzer', { on: true, volume: 1 });
    expect(made).toHaveLength(1);
    expect(made[0].volume).toBeCloseTo(0.35 * GAIN.buzzer);
  });
  it('off makes no sound', () => {
    const { made, sfx } = fake();
    sfx.play('buzzer', { on: false, volume: 3 });
    expect(made.every(a => a.plays === 0)).toBe(true);
  });
  it('a broken file is silence, never an error', async () => {
    for (const b of ['throw', 'reject'] as const) {
      const { sfx } = fake(b);
      expect(() => sfx.play('gong', { on: true, volume: 2 })).not.toThrow();
    }
    const throwing = createSfx(() => { throw new Error('no audio'); });
    expect(() => throwing.play('gong', { on: true, volume: 2 })).not.toThrow();
    expect(() => throwing.unlock()).not.toThrow();
    await new Promise(r => setTimeout(r, 0));
  });
  it('stop pauses a playing sound and ignores missing ones', () => {
    const made: (AudioLike & { paused: number })[] = [];
    const sfx = createSfx(() => { const a = { volume: 1, currentTime: 0, paused: 0, play() {}, pause() { a.paused++; } }; made.push(a); return a; });
    expect(() => sfx.stop('drumroll')).not.toThrow();
    sfx.play('drumroll', { on: true, volume: 2 });
    sfx.stop('drumroll');
    expect(made[made.length - 1].paused).toBe(1);
  });
  it('loops only when asked to', () => {
    const { made, sfx } = fake();
    sfx.play('drumroll', { on: true, volume: 2 }, { loop: true });
    expect(made[0].loop).toBe(true);
    sfx.play('drumroll', { on: true, volume: 2 });
    expect(made[0].loop).toBe(false);
  });
  it('unlock prepares every sound', () => {
    const { made, sfx } = fake();
    sfx.unlock();
    expect(made.length).toBe(CUES.length);
  });
});

describe('sound files', () => {
  it('every cue has a small file in public/sfx', () => {
    for (const c of CUES) {
      const p = new URL(`../public/sfx/${FILES[c]}`, import.meta.url);
      expect(existsSync(p), c).toBe(true);
      expect(statSync(p).size, c).toBeLessThan(220 * 1024);
    }
  });
});

describe('holdCancelled', () => {
  it('stops the drum roll on undo or when the reveal is left', () => {
    expect(holdCancelled(view({ phase: 'revealed' }), view({ phase: 'answering', undoCount: 1 }))).toBe(true);
    expect(holdCancelled(view({ phase: 'revealed' }), view({ phase: 'playing', itemNo: 2 }))).toBe(true);
    expect(holdCancelled(view({ phase: 'revealed' }), view({ phase: 'revealed', undoCount: 1 }))).toBe(true);
    expect(holdCancelled(view({ phase: 'answering' }), view({ phase: 'revealed' }))).toBe(false);
    expect(holdCancelled(view({ phase: 'revealed' }), view({ phase: 'revealed' }))).toBe(false);
  });
});
