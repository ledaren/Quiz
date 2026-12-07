import type { PublicView, SfxSetting } from '@julquiz/shared';

/** TV:ns ljudeffekter. Filerna ligger i public/sfx/. */
export const CUES = ['join', 'jingle', 'buzzer', 'bonk', 'swoosh', 'tick', 'gong', 'drumroll', 'tada', 'zap', 'applause', 'fanfare'] as const;
export type Cue = typeof CUES[number];

/** Filnamn i public/sfx/ per ljud. Källor och licenser står i public/sfx/LICENSES.md. */
export const FILES: Record<Cue, string> = {
  join: 'join.ogg', jingle: 'jingle.ogg', buzzer: 'buzzer.ogg', bonk: 'bonk.ogg', swoosh: 'swoosh.ogg', tick: 'tick.ogg',
  gong: 'gong.ogg', drumroll: 'drumroll.mp3', tada: 'tada.ogg', zap: 'zap.ogg', applause: 'applause.mp3', fanfare: 'fanfare.ogg',
};

/** Volymstegen gäller bara effekterna; musiken sänks aldrig. */
export const VOLUME: Record<SfxSetting['volume'], number> = { 1: 0.35, 2: 0.65, 3: 1 };
/** Nivåjustering per fil, så att alla låter ungefär lika starkt. */
export const GAIN: Record<Cue, number> = {
  join: 1, jingle: 1, buzzer: 1, bonk: 1, swoosh: 1, tick: 1, gong: 1, drumroll: 1, tada: 1, zap: 1, applause: 1, fanfare: 1,
};

/** Ljud spelas bara vid övergångar TV:n själv ser, framåt, utan video och utan Ångra emellan. */
function silent(prev: PublicView | undefined, next: PublicView): prev is undefined {
  return !prev || !!next.video || next.undoCount !== prev.undoCount || next.code !== prev.code;
}

/** Ljuden som hör till övergången från prev till next. */
export function sfxCues(prev: PublicView | undefined, next: PublicView): Cue[] {
  if (silent(prev, next)) return [];
  const out: Cue[] = [];
  if (next.teams.some(t => !prev.teams.some(p => p.id === t.id))) out.push('join');
  if (next.phase === 'roundIntro' && (prev.phase === 'lobby' || next.roundNo > prev.roundNo)) out.push('jingle');
  if (next.buzzTeamId && next.buzzTeamId !== prev.buzzTeamId) out.push('buzzer');
  if (next.lockedOut.length > prev.lockedOut.length) out.push('bonk');
  if (prev.phase !== 'answering' && next.phase === 'answering') out.push('swoosh');
  if (next.roundType === 'journey' && next.itemNo === prev.itemNo && (next.clueStep ?? 0) > (prev.clueStep ?? 0)) out.push('swoosh');
  if (prev.phase === 'answering' && next.phase === 'playing') out.push('gong');
  if (next.roundType === 'final' && next.phase === 'revealed' && prev.phase === 'revealed') {
    // Finalen avslöjas lag för lag: jubel för rätt svar, bonk för fel.
    const row = (next.finalReveal ?? [])[(prev.finalReveal ?? []).length];
    if (row && (next.finalReveal ?? []).length > (prev.finalReveal ?? []).length) out.push(row.correct ? 'tada' : 'bonk');
  } else if (next.roundType === 'final' && next.phase === 'revealed' && prev.phase !== 'revealed') {
    out.push('drumroll');
  } else if (next.phase === 'revealed' && prev.phase !== 'revealed' && next.roundNo === prev.roundNo && next.itemNo === prev.itemNo) {
    // En buzz som quizmastern dömt rätt är redan avgjord: firas direkt, utan trumvirvel.
    out.push(...(next.roundType === 'intro' && prev.phase === 'buzzed' ? ['tada' as const] : ['drumroll' as const, 'tada' as const]));
  }
  if ((next.effect?.id ?? 0) > (prev.effect?.id ?? 0)) out.push('zap');
  if (next.phase === 'finished' && prev.phase !== 'finished') out.push('fanfare');
  return out;
}

/** Ställningen börjar visas framåt (paus eller slut): då får avslöjandet trumvirvlar och applåd. */
export function standingsStart(prev: PublicView | undefined, next: PublicView): boolean {
  if (silent(prev, next)) return false;
  return (next.intermission && !prev.intermission) || (next.phase === 'finished' && prev.phase !== 'finished');
}

/** Facit-väntan (och trumvirveln) avbryts när facit lämnas eller Ångra används. */
export function holdCancelled(prev: PublicView | undefined, next: PublicView): boolean {
  return next.phase !== 'revealed' || next.undoCount !== prev?.undoCount;
}

/** Tick på var och en av de sista fem sekunderna. */
export function tickCue(prevSec: number | undefined, sec: number | undefined): boolean {
  return sec !== undefined && sec >= 1 && sec <= 5 && sec !== prevSec;
}

export interface AudioLike { volume: number; currentTime: number; play(): Promise<void> | void; load?(): void; pause?(): void }

/** Ljudhanterare som tål saknade filer: allt som går fel blir tystnad. */
export function createSfx(make: (url: string) => AudioLike = url => new Audio(url)) {
  const cache = new Map<Cue, AudioLike | null>();
  const get = (cue: Cue) => {
    if (!cache.has(cue)) {
      try { cache.set(cue, make(`/sfx/${FILES[cue]}`)); } catch { cache.set(cue, null); }
    }
    return cache.get(cue) ?? undefined;
  };
  return {
    /** Anropas i klicket "Starta TV-vyn". */
    unlock() {
      for (const c of CUES) { try { get(c)?.load?.(); } catch { /* tyst */ } }
    },
    /** Tystar ett ljud som spelar, t.ex. trumvirveln när facit vänds fram. */
    stop(cue: Cue) {
      try { cache.get(cue)?.pause?.(); } catch { /* tyst */ }
    },
    play(cue: Cue, s: SfxSetting) {
      if (!s.on) return;
      const a = get(cue);
      if (!a) return;
      try {
        a.currentTime = 0;
        a.volume = Math.min(1, VOLUME[s.volume] * GAIN[cue]);
        const p = a.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch { /* tyst */ }
    },
  };
}
