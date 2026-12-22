import type { PublicView, SfxSetting } from '@julquiz/shared';

/** TV:ns ljudeffekter. Filerna ligger i public/sfx/. */
export const CUES = [
  'join', 'jingle', 'buzzer', 'bonk', 'swoosh', 'tick', 'gong', 'drumroll', 'drumrollLoop', 'cymbal', 'tada', 'nobody', 'lockin',
  'joker', 'fifty', 'applause', 'fanfare', 'grinch', 'grinchLurk', 'steal', 'heart', 'omen', 'brake', 'omenDark',
] as const;
export type Cue = typeof CUES[number];

/**
 * Filnamn i public/sfx/ per ljud. Källor och licenser står i public/sfx/LICENSES.md.
 * .wav-filerna räknas fram av client/scripts/make-sfx.mjs.
 */
export const FILES: Record<Cue, string> = {
  join: 'join.wav', jingle: 'jingle.wav', buzzer: 'buzzer.ogg', bonk: 'bonk.wav', swoosh: 'swoosh.ogg', tick: 'tick.ogg',
  gong: 'gong.wav', drumroll: 'drumroll.mp3', drumrollLoop: 'drumroll-loop.wav', cymbal: 'cymbal.wav', tada: 'tada.wav', nobody: 'nobody.wav', lockin: 'lockin.wav',
  joker: 'joker.wav', fifty: 'fifty.wav', applause: 'applause.mp3', fanfare: 'fanfare.wav',
  grinch: 'grinch.wav', grinchLurk: 'grinch-lurk.wav', steal: 'steal.wav', heart: 'heart.wav', omen: 'omen.wav',
  brake: 'brake.wav', omenDark: 'omen-dark.wav',
};

/** Volymstegen gäller bara effekterna; musiken sänks aldrig. */
export const VOLUME: Record<SfxSetting['volume'], number> = { 1: 0.35, 2: 0.65, 3: 1 };
/**
 * Nivåjustering per fil i tre klasser, mätt som upplevd ljudstyrka (LUFS, starkaste 0,4 s) genom ett filter som
 * liknar TV-högtalare (inget under 150 Hz), 2026-12-11:
 * - höjdpunkt ≈ −11: fanfaren och applåderna (vinnaren ska vara kvällens starkaste ögonblick);
 * - händelse ≈ −15: facit, buzz, power-ups, stöld; cymbalen ligger under ta-da och bonken är mjuk med flit (barn i rummet);
 * - bakgrund ≈ −20: det som hörs ofta eller länge (låsklick, tick, förebud, virvelns rullning).
 * Tidigare var alla utjämnade i rå signalnivå, och då blev facit starkare än vinnaren och basiga ljud försvann i TV:n.
 */
export const GAIN: Record<Cue, number> = {
  join: 0.8, jingle: 0.58, buzzer: 0.95, bonk: 0.3, swoosh: 0.65, tick: 1, gong: 0.51, drumroll: 1, drumrollLoop: 1, cymbal: 0.5,
  tada: 0.8, nobody: 0.42, lockin: 0.23, joker: 0.69, fifty: 0.48, applause: 0.9, fanfare: 1,
  grinch: 1, grinchLurk: 0.7, steal: 0.83, heart: 0.69,
  // Förebudet ska knappt höras: man ska undra om man hörde rätt. Med 0,3 hördes det inte alls i ett rum med prat.
  omen: 0.55,
  brake: 0.6,
  // Första förebudet: det enda som ska få folk att hoppa till.
  omenDark: 0.8,
};

/** Ljuden som väntar tills trumvirveln är slut (facit vänds fram). */
export const AFTER_DRUMROLL: readonly Cue[] = ['tada', 'nobody', 'heart'];

/** Ljud spelas bara vid övergångar TV:n själv ser, framåt, utan video och utan Ångra emellan. */
function silent(prev: PublicView | undefined, next: PublicView): prev is undefined {
  return !prev || !!next.video || next.undoCount !== prev.undoCount || next.code !== prev.code;
}

/** Lag som har lämnat in något: svar, resmålsgissning eller finalinsats. */
const inIds = (v: PublicView) => new Set([...v.answeredTeamIds, ...v.clueGuessedTeamIds, ...v.wageredTeamIds]);

/** Rundans sista låt: ingen mer kommer, eller (Tomtens säck) inget lag kan fortsätta. */
const lastOfRound = (v: PublicView) => v.itemNo >= v.itemCount
  || (v.roundType === 'sack' && !Object.values(v.sack ?? {}).some(r => r.canChoose));

/**
 * Trumvirveln före facit sparas till rundans sista låt, så att den betyder något när den kommer.
 * Låt + följdfrågor har den aldrig: där är facit svaret på en fråga som de andra.
 */
const rollsBeforeFacit = (v: PublicView) => v.roundType !== 'questions' && (v.roundType === 'thread' ? v.thread?.step === 'shown' : lastOfRound(v));

/** Fick något lag poäng vid facit? I Röda trådens sista steg är det bonusen som räknas. */
export const someoneScored = (v: PublicView) => !!(v.thread?.reveal ? v.thread.reveal.right.length : v.reveal?.winners.length);

/** En buzz som quizmastern dömt rätt är redan avgjord när facit kommer: då väntar inget, inte heller för ett förebud. */
export const alreadyDecided = (prev: PublicView | undefined, next: PublicView) => next.roundType === 'intro' && prev?.phase === 'buzzed';

/**
 * Cymbalslaget när resultattavlan visas. I Gissa filmen och Fortsätt texten hörs det bara när något har byggt upp till det (virvel eller
 * Grinchens helskärm): annars kom det ensamt, en stund före domarna och jublet.
 */
export const facitHit = (roundType: PublicView['roundType'], wait: { roll: number; unveil: number }) => (roundType !== 'film' && roundType !== 'lyrics') || wait.roll + wait.unveil > 0;

/** Ljuden som hör till övergången från prev till next. */
export function sfxCues(prev: PublicView | undefined, next: PublicView): Cue[] {
  if (silent(prev, next)) return [];
  const out: Cue[] = [];
  if (next.teams.some(t => !prev.teams.some(p => p.id === t.id))) out.push('join');
  // Ny runda: jingeln, men inte under en pausen från körschemat (där hör den till när pausen slutar).
  if (next.phase === 'roundIntro' && !next.intermission && (prev.phase === 'lobby' || next.roundNo > prev.roundNo || prev.intermission)) out.push('jingle');
  // Grinchen släpps in i pausen. Första gången börjar det med uppbyggnaden; TV:ns entré spelar sedan grinch när Grinchen kommer.
  if (next.intermission && next.grinch && next.grinch.shows > (prev.grinch?.shows ?? 0)) out.push(next.grinch.shows === 1 ? 'grinchLurk' : 'grinch');
  if (next.buzzTeamId && next.buzzTeamId !== prev.buzzTeamId) out.push('buzzer');
  if (next.lockedOut.length > prev.lockedOut.length) out.push('bonk');
  if (prev.phase !== 'answering' && next.phase === 'answering') out.push('swoosh');
  if (next.roundType === 'journey' && next.itemNo === prev.itemNo && (next.clueStep ?? 0) > (prev.clueStep ?? 0)) out.push('swoosh');
  // Ett lag har svarat (samma låt och fråga): en liten klocka, så att rummet hör att det händer något.
  const before = inIds(prev);
  // Vart är vi på väg: ett lag drar i nödbromsen.
  if (next.phase !== 'revealed' && next.itemNo === prev.itemNo && next.questionNo === prev.questionNo && [...inIds(next)].some(id => !before.has(id))) out.push(next.roundType === 'journey' ? 'brake' : 'lockin');
  if (prev.phase === 'answering' && next.phase === 'playing') out.push('gong');
  if (next.roundType === 'final' && next.phase === 'revealed' && prev.phase === 'revealed') {
    // Finalens steg: jubel (eller trombon) vid rätt svar och ett slag för varje öppnat kuvert.
    const [was, now] = [prev.finalReveal, next.finalReveal];
    if (now?.stage === 'facit' && was?.stage !== 'facit') out.push(now.teams.some(t => t.correct) ? 'tada' : 'nobody');
    if (now?.stage === 'wagers' && was?.stage !== 'wagers') out.push('swoosh');
    if (now?.stage === 'open' && now.now !== was?.now) out.push('cymbal');
  } else if (next.roundType === 'final' && next.phase === 'revealed' && prev.phase !== 'revealed') {
    out.push('drumroll');
  } else if (next.phase === 'revealed' && prev.phase !== 'revealed' && next.roundNo === prev.roundNo && next.itemNo === prev.itemNo) {
    // Fick ingen poäng blir det den sorgsna trombonen i stället för jubel.
    const result: Cue = someoneScored(next) ? 'tada' : 'nobody';
    out.push(...(alreadyDecided(prev, next) || !rollsBeforeFacit(next) ? [result] : ['drumroll' as const, result]));
  }
  if ((next.effect?.id ?? 0) > (prev.effect?.id ?? 0) && next.effect) out.push(next.effect.kind);
  // Grinchens hjärta växer (vid facit, efter virveln, eller när en dom efter facit ger Grinchen vinsten).
  if (next.phase === 'revealed' && next.reveal?.grinch?.heart !== undefined && prev.reveal?.grinch?.heart === undefined) out.push('heart');
  // Avslutningen: ett slag per lag. Vinnaren får jubel, och fanfaren bara när vinnarlåten inte spelas.
  // Virveln medan två lag är kvar rullar tills quizmastern trycker (Screen).
  if (next.phase === 'finished' && next.ending && endingKey(next) !== endingKey(prev)) {
    if (next.ending.stage === 'place') out.push('cymbal');
    if (next.ending.stage === 'winner') out.push('cymbal', 'applause', ...(next.ending.song ? [] : ['fanfare' as const]));
  }
  return out;
}

/** Steget och laget som avslutningen visar. */
const endingKey = (v: PublicView) => `${v.ending?.stage}-${v.ending?.teams?.map(t => t.id).join()}`;

/** TV:n väntar på vinnaren: bara de sista lagen är kvar, i finalen eller i avslutningen. */
export const awaitingWinner = (v: PublicView | undefined) => !!v && (v.ending?.stage === 'duel' || v.finalReveal?.stage === 'duel');

/** Väntan på vinnaren börjar: trumvirveln rullar tills steget lämnas. */
export function duelStart(prev: PublicView | undefined, next: PublicView): boolean {
  return !silent(prev, next) && awaitingWinner(next) && !awaitingWinner(prev);
}

/** Pausens ställning börjar visas framåt: då får avslöjandet trumvirvel, cymbal och applåd. Prispallen i slutet är tyst, för låten spelar. */
export function standingsStart(prev: PublicView | undefined, next: PublicView): boolean {
  if (silent(prev, next)) return false;
  return next.intermission && !prev!.intermission;
}

/** Facit-väntan (och trumvirveln) avbryts när facit lämnas eller Ångra används. */
export function holdCancelled(prev: PublicView | undefined, next: PublicView): boolean {
  return next.phase !== 'revealed' || next.undoCount !== prev?.undoCount;
}

/** Tick på var och en av de sista fem sekunderna. */
export function tickCue(prevSec: number | undefined, sec: number | undefined): boolean {
  return sec !== undefined && sec >= 1 && sec <= 5 && sec !== prevSec;
}

export interface AudioLike { volume: number; currentTime: number; loop?: boolean; play(): Promise<void> | void; load?(): void; pause?(): void }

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
    /** loop: spelar om och om igen tills stop (trumvirveln under ställningen). */
    play(cue: Cue, s: SfxSetting, opts: { loop?: boolean } = {}) {
      if (!s.on) return;
      const a = get(cue);
      if (!a) return;
      try {
        a.currentTime = 0;
        a.loop = !!opts.loop;
        a.volume = Math.min(1, VOLUME[s.volume] * GAIN[cue]);
        const p = a.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch { /* tyst */ }
    },
  };
}
