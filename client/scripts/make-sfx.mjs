// Syntetiserar TV:ns julljud till client/public/sfx/*.wav. Inga externa filer: allt räknas fram här.
// Kör: node client/scripts/make-sfx.mjs
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RATE = 32000;
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'sfx');
const TAU = Math.PI * 2;

// Fast slump, så att filerna blir likadana varje gång.
let seed = 12345;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

const buf = (sec) => new Float32Array(Math.ceil(sec * RATE));
const hz = (note) => 440 * 2 ** ((note - 69) / 12); // MIDI-nummer -> Hz

/** Lägger till ljudet `src` i `dst` från `at` sekunder, med förstärkning. */
function mix(dst, src, at = 0, gain = 1) {
  const o = Math.round(at * RATE);
  for (let i = 0; i < src.length && o + i < dst.length; i++) dst[o + i] += src[i] * gain;
  return dst;
}

/** Slagton med partialer [kvot, styrka, avklingning i s]. */
function struck(freq, partials, len, attack = 0.002) {
  const b = buf(len);
  for (const [ratio, amp, decay] of partials) {
    const f = freq * ratio;
    if (f >= RATE / 2) continue;
    const ph = rnd() * TAU;
    for (let i = 0; i < b.length; i++) {
      const t = i / RATE;
      b[i] += amp * Math.sin(TAU * f * t + ph) * Math.exp(-t / decay) * Math.min(1, t / attack);
    }
  }
  return b;
}

const glock = (note, len = 1.2) => struck(hz(note), [[1, 1, 0.6], [2.76, 0.35, 0.2], [5.4, 0.15, 0.08], [8.93, 0.06, 0.04]], len);
const celesta = (note, len = 1.4) => struck(hz(note), [[1, 1, 0.7], [2, 0.3, 0.35], [3, 0.12, 0.2], [4.2, 0.05, 0.1]], len, 0.004);
const tubular = (note, len = 3.5) => struck(hz(note), [[0.5, 0.25, 1.4], [1, 1, 1.6], [1.19, 0.35, 1.1], [1.56, 0.3, 0.9], [2, 0.45, 0.8], [2.51, 0.2, 0.5], [3, 0.12, 0.35]], len, 0.003);

/** En bjällra: några höga, oharmoniska toner som klingar av snabbt. */
function jingleBell() {
  const base = 2600 + rnd() * 2200;
  return struck(base, [[1, 1, 0.05 + rnd() * 0.05], [1.47, 0.6, 0.04], [2.09, 0.45, 0.03], [2.83, 0.25, 0.02]], 0.18, 0.0008);
}

/** En skakning med bjällerkransen: många bjällror inom ~140 ms. */
function shake(len = 0.5, count = 26, spread = 0.14, gain = 1) {
  const b = buf(len);
  for (let i = 0; i < count; i++) {
    const t = rnd() * spread;
    mix(b, jingleBell(), t, (0.4 + rnd() * 0.6) * gain * (1 - (t / spread) * 0.5));
  }
  return b;
}

/** Brus med enkel högpass (skillnad mot föregående värde). */
function noise(len, decay, hp = 0.85) {
  const b = buf(len);
  let prev = 0;
  for (let i = 0; i < b.length; i++) {
    const w = rnd() * 2 - 1;
    b[i] = (w - prev * hp) * Math.exp(-i / RATE / decay);
    prev = w;
  }
  return b;
}

/** Mässing: övertoner med 1/n där ljusheten följer volymkurvan, och lite vibrato. */
function brass(freq, len, { glide = 0, bright = 1, wah = false } = {}) {
  const b = buf(len);
  let phase = 0;
  for (let i = 0; i < b.length; i++) {
    const t = i / RATE;
    const env = Math.min(1, t / 0.04) * Math.min(1, (len - t) / 0.12);
    const open = wah ? Math.sin(Math.PI * Math.min(1, t / (len * 0.9))) : env;
    const f = freq * (1 + glide * (t / len) ** 2) * (1 + 0.006 * Math.sin(TAU * 5.5 * t) * Math.min(1, t / 0.3));
    phase += TAU * f / RATE;
    let s = 0;
    const harmonics = Math.max(1, Math.floor(Math.min(14, (RATE / 2) / f)));
    for (let n = 1; n <= harmonics; n++) {
      const roll = Math.exp(-(n - 1) / (0.6 + 4.5 * open * bright));
      s += Math.sin(phase * n) * roll / n;
    }
    b[i] = s * env;
  }
  return b;
}

function cymbal(len = 2.6) {
  const b = noise(len, 0.9, 0.95);
  // Metalliska fyrkantsvågor (som en trummaskin) ger "kling" i bruset.
  for (const f of [205.3, 304.4, 369.6, 522.7, 540, 800]) {
    for (let i = 0; i < b.length; i++) {
      const t = i / RATE;
      b[i] += 0.08 * Math.sign(Math.sin(TAU * f * t)) * Math.exp(-t / 0.5);
    }
  }
  // Basslag under cymbalen.
  const kick = buf(0.5);
  for (let i = 0; i < kick.length; i++) {
    const t = i / RATE;
    kick[i] = Math.sin(TAU * (55 + 90 * Math.exp(-t / 0.03)) * t) * Math.exp(-t / 0.18) * 1.4;
  }
  return mix(b, kick);
}

/** Knäppt sträng (pizzicato): övertoner som klingar av fort. */
const pizz = (note, len = 0.5) => struck(hz(note), [[1, 1, 0.16], [2, 0.55, 0.09], [3, 0.3, 0.06], [4, 0.18, 0.04], [5, 0.08, 0.03]], len, 0.003);

/** Resonansfilter (två poler) med fast mittfrekvens och bandbredd. */
function resonate(src, f, bw) {
  const r = Math.exp(-Math.PI * bw / RATE);
  const b1 = 2 * r * Math.cos(TAU * f / RATE), b2 = -r * r, a0 = 1 - r;
  const out = buf(src.length / RATE);
  let y1 = 0, y2 = 0;
  for (let i = 0; i < src.length; i++) {
    const y = a0 * src[i] + b1 * y1 + b2 * y2;
    out[i] = y; y2 = y1; y1 = y;
  }
  return out;
}

/** En fnissande stavelse ("heh"): sågtand genom formanterna för e, med hes andning. */
function heh(f0, len = 0.11) {
  const src = buf(len);
  let ph = 0;
  for (let i = 0; i < src.length; i++) {
    const t = i / RATE;
    const f = f0 * (1 - 0.18 * t / len) * (1 + 0.01 * Math.sin(TAU * 7 * t));
    ph = (ph + f / RATE) % 1;
    const env = Math.min(1, t / 0.012) * Math.exp(-t / (len * 0.45));
    src[i] = ((ph * 2 - 1) * 0.8 + (rnd() * 2 - 1) * 0.35) * env;
  }
  const out = buf(len);
  for (const [f, bw, g] of [[560, 90, 1], [1750, 140, 0.55], [2550, 200, 0.3]]) mix(out, resonate(src, f, bw), 0, g);
  return out;
}

/** Grinchens fniss: stavelser som faller i ton och kommer allt tätare. */
function giggle() {
  const b = buf(1.3);
  [260, 250, 236, 222, 206, 188, 170].forEach((f, i) => mix(b, heh(f, 0.12), i * 0.15 - i * i * 0.004, 1 - i * 0.06));
  return b;
}

/** Hjärtslag: dubbelt dunk (lub-dub) med tonhöjd och styrka. */
function heartbeat(pitch = 60, gain = 1) {
  const b = buf(0.6);
  for (const [at, g] of [[0, 1], [0.16, 0.7]]) {
    const k = buf(0.3);
    for (let i = 0; i < k.length; i++) {
      const t = i / RATE;
      k[i] = Math.sin(TAU * (pitch + 50 * Math.exp(-t / 0.02)) * t) * Math.exp(-t / 0.09);
    }
    mix(b, k, at, g * gain);
  }
  return b;
}

function normalize(b, peak = 0.89) {
  let m = 0;
  for (const v of b) m = Math.max(m, Math.abs(v));
  if (m > 0) for (let i = 0; i < b.length; i++) b[i] *= peak / m;
  // Mjuk utklingning sista 30 ms så att inget klickar.
  const fade = Math.min(b.length, Math.round(0.03 * RATE));
  for (let i = 0; i < fade; i++) b[b.length - 1 - i] *= i / fade;
  return b;
}

function wav(b, rate = RATE) {
  const data = Buffer.alloc(b.length * 2);
  for (let i = 0; i < b.length; i++) data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, b[i])) * 32767), i * 2);
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8);
  h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}

const C5 = 72;
/** Grinchens tåsteg (start, landning i s), i takt med grinch-tiptoe i theme.css, som börjar 0,5 s in i ljudet. */
const TIPTOE = [[0, 0.35], [0.55, 0.9], [1.1, 1.45], [1.65, 2.0], [2.9, 3.3], [3.45, 3.85]].map(([a, b]) => [a + 0.5, b + 0.5]);

/**
 * Grinchen smyger in på tå: ett lätt knäpp när foten lyfts och ett tassande pizzicato i moll när den landar,
 * en tyst paus när han spanar ut mot publiken (en smygande trombon), två sista kliv, en låg stöt och ett hest fniss.
 */
function grinchSneak() {
  const b = buf(6);
  const lands = [52, 55, 58, 59, 55, 52];
  TIPTOE.forEach(([up, down], i) => {
    mix(b, pizz(lands[i] + 12, 0.3), up, 0.35);
    mix(b, pizz(lands[i], 0.45), down - 0.04, 0.8);
    mix(b, pizz(lands[i] - 12, 0.45), down - 0.04, 0.5);
  });
  mix(b, brass(hz(43), 0.5, { wah: true, bright: 0.4 }), 2.65, 0.3);
  mix(b, brass(hz(42), 0.45, { wah: true, bright: 0.4 }), 3.05, 0.3);
  mix(b, brass(hz(40), 0.5, { wah: true, bright: 0.5 }), 4.4, 0.55);
  return mix(b, giggle(), 4.65, 1.1);
}

/** När lamporna i julslingan slocknar (sekunder från start). Samma tider som LIGHTS_OUT i client/src/rounds/Grinch.tsx. */
const LIGHTS_OUT = [1.5, 1.72, 1.9, 2.05, 2.2, 2.32, 2.44, 2.55, 2.66, 2.76, 2.86, 2.95, 3.03, 3.1];
/** Hur lång uppbyggnaden är; sedan smyger Grinchen in. Samma som LURK_S i Grinch.tsx. */
const LURK = 5.5;

/**
 * Uppbyggnaden före Grinchens första entré: julslingan surrar och fladdrar, lamporna slocknar en efter en,
 * sedan mörker med ett lågt brum, hjärtslag, en kall glimt när ögonen öppnas och ett viskat fniss.
 */
function grinchLurk() {
  const b = buf(LURK);
  // Surr från slingan, med glapp som när lamporna fladdrar.
  const hum = buf(3.15);
  let gate = 1, ph = 0;
  for (let i = 0; i < hum.length; i++) {
    const t = i / RATE;
    if (i % Math.round(RATE * 0.045) === 0) gate = t > 1.5 ? (rnd() < 0.5 ? 0.15 : 0.7) : (rnd() < 0.25 ? 0.1 : 1);
    ph += 100 / RATE;
    const saw = (ph % 1) * 2 - 1;
    const fade = t > 1.5 ? Math.max(0, 1 - (t - 1.5) / 1.6) : Math.min(1, t / 0.25);
    hum[i] = (0.5 * saw + 0.6 * Math.sin(TAU * 100 * t)) * gate * fade * 0.45;
  }
  mix(b, hum);
  for (let k = 0; k < 16; k++) mix(b, noise(0.02, 0.003, 0.2), rnd() * 1.45, 0.5 + rnd() * 0.4); // knaster
  // Varje lampa som slocknar: ett litet glasigt plopp.
  LIGHTS_OUT.forEach((at, i) => {
    mix(b, noise(0.04, 0.006, 0.3), at, 0.9);
    mix(b, struck(1900 + rnd() * 900, [[1, 1, 0.03], [2.3, 0.4, 0.02]], 0.08, 0.001), at, 0.35 - i * 0.012);
  });
  // Mörkret: ett lågt brum i moll som sväller och tystnar tvärt före entrén.
  const drone = buf(2.2);
  for (let i = 0; i < drone.length; i++) {
    const t = i / RATE;
    const env = Math.min(1, t / 1.2) * Math.min(1, (2.2 - t) / 0.08);
    drone[i] = (Math.sin(TAU * hz(26) * t) + 0.6 * Math.sin(TAU * hz(29) * t) + 0.3 * Math.sin(TAU * hz(38) * t * (1 + 0.003 * Math.sin(TAU * 0.7 * t)))) * env * 0.32;
  }
  mix(b, drone, 3.05);
  mix(b, heartbeat(48, 0.5), 3.35, 0.8);
  mix(b, heartbeat(48, 0.6), 4.25, 0.8);
  // Ögonen öppnas: en kall, skev glimt.
  mix(b, celesta(C5 + 23, 1.2), 3.3, 0.22);
  mix(b, celesta(C5 + 24, 1.2), 3.36, 0.18);
  // Ett viskat fniss i mörkret.
  [300, 285, 270].forEach((f, i) => mix(b, heh(f, 0.1), 4.05 + i * 0.13, 0.28));
  return b;
}

const sounds = {
  // Ett lag går med: en kort skakning med bjällerkransen och en klockton.
  join: () => mix(mix(buf(0.9), shake(0.6, 18, 0.1), 0, 0.6), glock(C5 + 19, 0.8), 0.02, 0.5),

  // Ny runda: bjällror i takt och en celesta-slinga uppåt.
  jingle: () => {
    const b = buf(2.4);
    for (const [at, g] of [[0, 0.7], [0.3, 0.5], [0.45, 0.5], [0.6, 0.8]]) mix(b, shake(0.6, 22, 0.12), at, g * 0.55);
    [C5, C5 + 4, C5 + 7, C5 + 12, C5 + 16].forEach((n, i) => mix(b, celesta(n, 1.4), 0.6 + i * 0.13, 0.8));
    return mix(b, glock(C5 + 24, 1.5), 1.25, 0.5);
  },

  // Rätt svar: klockspel uppåt med en bjällerskakning.
  tada: () => {
    const b = buf(2);
    [C5 + 7, C5 + 12, C5 + 16, C5 + 19].forEach((n, i) => mix(b, glock(n, 1.4), i * 0.07, 0.8));
    mix(b, celesta(C5, 1.6), 0.28, 0.7); mix(b, celesta(C5 + 4, 1.6), 0.28, 0.5); mix(b, celesta(C5 + 7, 1.6), 0.28, 0.5);
    return mix(b, shake(0.7, 30, 0.16), 0.26, 0.45);
  },

  // Fel / utelåst: två fallande trombonstötar.
  bonk: () => {
    const b = buf(1.1);
    mix(b, brass(hz(55), 0.38, { wah: true, bright: 0.7 }), 0, 1);
    return mix(b, brass(hz(53), 0.6, { wah: true, bright: 0.7, glide: -0.06 }), 0.42, 1);
  },

  // Ingen fick rätt: den sorgsna trombonen, fyra steg ned.
  nobody: () => {
    const b = buf(2.6);
    [[55, 0.36], [54, 0.36], [53, 0.36]].forEach(([n, len], i) => mix(b, brass(hz(n), len, { wah: true, bright: 0.7 }), i * 0.42, 1));
    return mix(b, brass(hz(52), 1.3, { wah: true, bright: 0.7, glide: -0.05 }), 1.26, 1);
  },

  // Svaren stängs: ett slag på rörklockan.
  gong: () => mix(buf(3), tubular(C5 - 5, 3), 0, 1),

  // Cymbal och basslag när trumvirveln är slut.
  cymbal: () => cymbal(),

  // Ett lag har svarat: en ljus klockton.
  lockin: () => mix(mix(buf(0.8), glock(C5 + 24, 0.7), 0, 1), glock(C5 + 31, 0.5), 0.05, 0.35),

  // Joker: magiskt glitter uppåt och bjällror.
  joker: () => {
    const b = buf(2);
    [0, 4, 7, 11, 12, 16, 19, 24].forEach((n, i) => mix(b, glock(C5 + n, 0.9), i * 0.055, 0.6));
    mix(b, shake(1, 40, 0.5), 0, 0.45);
    return mix(b, celesta(C5 + 12, 1.4), 0.45, 0.6);
  },

  // 50/50: två mjuka klockor som delar på sig.
  fifty: () => mix(mix(buf(1.4), celesta(C5 + 9, 1.2), 0, 0.8), celesta(C5 + 2, 1.2), 0.18, 0.8),

  // Quizet är slut: mässingsfanfar med klockor och bjällror.
  fanfare: () => {
    const b = buf(3.3);
    const notes = [[67, 0, 0.18], [67, 0.2, 0.18], [67, 0.4, 0.18], [72, 0.6, 0.5], [76, 1.15, 0.3], [74, 1.5, 0.3], [79, 1.85, 1.4]];
    for (const [n, at, len] of notes) mix(b, brass(hz(n - 12), len, { bright: 1.1 }), at, 0.8);
    for (const [n, at, len] of notes) mix(b, brass(hz(n - 24), len, { bright: 0.8 }), at, 0.5);
    mix(b, tubular(C5 + 7, 1.45), 1.85, 0.5);
    [C5 + 19, C5 + 24, C5 + 28, C5 + 31].forEach((n, i) => mix(b, glock(n, 1.5), 1.9 + i * 0.08, 0.35));
    return mix(b, shake(1.4, 60, 1.1), 1.85, 0.35);
  },

  // Grinchen smyger in på tå (se grinchSneak).
  // Egen slump, och sedan slumpen där den gamla insmygningen lämnade den, så att ljuden efter (steal, heart …) inte ändras.
  grinch: () => {
    const after = 1178703374;
    seed = 4242;
    const b = grinchSneak();
    seed = after;
    return b;
  },

  // Stölden: ett snabbt svep, tre smygande toner ned och en duns när säcken knyts.
  steal: () => {
    const b = buf(1.5);
    const sweep = buf(0.35);
    for (let i = 0; i < sweep.length; i++) sweep[i] = (rnd() * 2 - 1) * Math.sin(Math.PI * i / sweep.length);
    const parts = [900, 1500, 2400, 3400].map((f, k) => resonate(sweep.subarray(Math.floor(k * sweep.length / 4), Math.floor((k + 1) * sweep.length / 4)), f, 600));
    let at = 0;
    for (const p of parts) { mix(b, p, at, 3); at += p.length / RATE; }
    [[64, 0.38], [61, 0.5], [58, 0.62]].forEach(([n, t0]) => mix(b, pizz(n, 0.5), t0, 0.9));
    const thud = buf(0.3);
    for (let i = 0; i < thud.length; i++) { const t = i / RATE; thud[i] = Math.sin(TAU * (70 + 60 * Math.exp(-t / 0.02)) * t) * Math.exp(-t / 0.07); }
    return mix(mix(b, thud, 0.82, 1.1), giggle().subarray(0, Math.floor(0.45 * RATE)), 0.95, 0.6);
  },

  // Hjärtat växer tre storlekar: tre allt starkare hjärtslag med ackord uppåt, sedan klockor och bjällror.
  heart: () => {
    const b = buf(3.4);
    const chords = [[60, 64, 67], [64, 67, 72], [67, 72, 76]];
    chords.forEach((ch, i) => {
      const at = i * 0.62;
      mix(b, heartbeat(50 + i * 8, 0.6 + i * 0.25), at, 1);
      ch.forEach(n => mix(b, celesta(n + 12, 1.2), at + 0.3, 0.35 + i * 0.12));
    });
    mix(b, tubular(C5 + 12, 1.6), 1.86, 0.45);
    [C5 + 12, C5 + 16, C5 + 19, C5 + 24].forEach((n, i) => mix(b, glock(n, 1.3), 1.9 + i * 0.07, 0.5));
    return mix(b, shake(1.2, 40, 0.5), 1.9, 0.4);
  },

  // Uppbyggnaden före Grinchens första entré; TV:n spelar grinch.wav när Grinchen själv kommer (efter LURK s).
  'grinch-lurk': () => grinchLurk(),

  // Förebud före Grinchens första entré: julslingan surrar till och någon fnissar tyst. Sist i listan, så att ljuden före inte ändras.
  omen: () => {
    const b = buf(1.8);
    const hum = buf(0.7);
    for (let i = 0; i < hum.length; i++) {
      const t = i / RATE;
      const flick = Math.sin(TAU * 9 * t) > -0.2 ? 1 : 0.15; // glappkontakt
      hum[i] = (Math.sin(TAU * 100 * t) * 0.6 + Math.sin(TAU * 200 * t) * 0.3 + (rnd() * 2 - 1) * 0.25) * flick * Math.sin(Math.PI * i / hum.length);
    }
    mix(b, hum, 0, 0.5);
    return mix(b, giggle().subarray(0, Math.floor(0.62 * RATE)), 0.75, 0.9);
  },

  // Nödbromsen i Vart är vi på väg: tryckluft som pyser och hjul som gnisslar mot rälsen. Sist, så att ljuden före inte ändras.
  brake: () => {
    const b = buf(1.5);
    // Gnisslet: två höga toner som darrar och sjunker lite, som stål mot stål.
    const squeal = buf(1.1);
    for (const [f0, amp] of [[2900, 0.5], [4150, 0.25]]) {
      let ph = 0;
      for (let i = 0; i < squeal.length; i++) {
        const t = i / RATE;
        const f = f0 * (1 - 0.08 * t) * (1 + 0.012 * Math.sin(TAU * 13 * t));
        ph += TAU * f / RATE;
        squeal[i] += amp * Math.sin(ph) * Math.min(1, t / 0.05) * Math.min(1, (1.1 - t) / 0.35) * (0.75 + 0.25 * Math.sin(TAU * 7 * t));
      }
    }
    mix(b, squeal, 0.02, 0.8);
    // Tryckluften: brus som pyser ut och klingar av.
    mix(b, noise(1.4, 0.45, 0.97), 0, 0.5);
    // En duns när tåget tar emot.
    const thud = buf(0.4);
    for (let i = 0; i < thud.length; i++) {
      const t = i / RATE;
      thud[i] = Math.sin(TAU * (60 + 40 * Math.exp(-t / 0.04)) * t) * Math.exp(-t / 0.12);
    }
    return mix(b, thud, 0, 0.9);
  },

  // Grinchens allra första förebud (OMEN_DARK i Grinch.tsx): lamporna slocknar en efter en, det blir tyst och mörkt,
  // två dova slag när något skymtar, ett fniss, och så tänds allt igen. Sist, så att ljuden före inte ändras.
  'omen-dark': () => {
    const b = buf(5.4);
    for (let i = 0; i < 24; i++) mix(b, struck(1900 - i * 45, [[1, 1, 0.025], [2.7, 0.5, 0.012]], 0.12), i * 0.06, 0.4);
    // Strömmen som dör: en ton som sjunker och tystnar.
    const dying = buf(1.9);
    let ph = 0;
    for (let i = 0; i < dying.length; i++) {
      const t = i / RATE;
      ph += TAU * (190 - 70 * t) / RATE;
      dying[i] = (Math.sin(ph) + 0.5 * Math.sin(2 * ph) + 0.25 * Math.sin(3 * ph)) * Math.min(1, t / 0.2) * Math.max(0, 1 - t / 1.9);
    }
    mix(b, dying, 0, 0.3);
    // Slagen har övertoner, så att de hörs även i små TV-högtalare.
    for (const [at, gain] of [[2.4, 0.6], [3.3, 1]]) {
      const hit = buf(0.9);
      let p = 0;
      for (let i = 0; i < hit.length; i++) {
        const t = i / RATE;
        p += TAU * (70 + 120 * Math.exp(-t / 0.05)) / RATE;
        hit[i] = (Math.sin(p) + 0.6 * Math.sin(2 * p) + 0.35 * Math.sin(3 * p)) * Math.exp(-t / 0.2) * Math.min(1, t / 0.004);
      }
      mix(b, hit, at, gain);
      mix(b, noise(0.5, 0.08, 0.6), at, 0.25 * gain);
    }
    mix(b, giggle().subarray(0, Math.floor(0.62 * RATE)), 3.75, 0.45);
    const on = buf(0.7);
    for (let i = 0; i < on.length; i++) {
      const t = i / RATE;
      on[i] = (Math.sin(TAU * 100 * t) + 0.6 * Math.sin(TAU * 200 * t) + 0.4 * Math.sin(TAU * 400 * t)) * (Math.sin(TAU * 7 * t) > -0.2 ? 1 : 0.1) * Math.sin(Math.PI * i / on.length);
    }
    return mix(b, on, 4.5, 0.35);
  },
};

/**
 * Ljud med egen nivå eller halv samplingstakt (så att långa filer håller sig små).
 * Uppbyggnaden är mest låga toner, och ska ligga under insmygningen (som når 0,89 i grinch.wav).
 */
const SPECIAL = { 'grinch-lurk': { peak: 0.5, half: true }, grinch: { half: true }, 'omen-dark': { half: true } };

/** Halva samplingstakten: medel av två och två värden (enkel lågpass). */
function halve(b) {
  const out = new Float32Array(Math.floor(b.length / 2));
  for (let i = 0; i < out.length; i++) out[i] = (b[2 * i] + b[2 * i + 1]) / 2;
  return out;
}

for (const [name, make] of Object.entries(sounds)) {
  const file = join(OUT, `${name}.wav`);
  const o = SPECIAL[name] ?? {};
  const b = make();
  writeFileSync(file, wav(normalize(o.half ? halve(b) : b, o.peak), o.half ? RATE / 2 : RATE));
  console.log(file);
}
