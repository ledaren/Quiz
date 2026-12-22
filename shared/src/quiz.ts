import { youtubeId } from './youtube';
import { POWERUP_KINDS, type Item, type JourneyStep, type NearStep, type Powerups, type Question, type Quiz, type Round, type RoundType } from './types';

const ROUND_TYPES: RoundType[] = ['intro', 'questions', 'lyrics', 'timeline', 'film', 'nearYear', 'journey', 'final', 'sack', 'snippet', 'thread'];
const CATEGORY_MAX_LEN = 80;
export const DEFAULT_CLUE_POINTS = [10, 8, 6, 4, 2];
export const DEFAULT_SACK_POINTS = [1, 2, 3, 4, 5];
export const DEFAULT_SNIPPET_STEPS = [1000, 3000, 6000, 12000];
// Varje klipp till kostar ett poäng, så att det alltid lönar sig att våga gissa ett steg tidigare.
export const DEFAULT_SNIPPET_POINTS = [4, 3, 2, 1];
const CLUE_MAX_LEN = 160;
export const DEFAULT_NEAR_SCALE: NearStep[] = [{ within: 0, points: 5 }, { within: 2, points: 3 }, { within: 5, points: 1 }];
const YEAR_MIN = 1900, YEAR_MAX = 2030;
/** Svarstiden en runda får om quizet inte anger någon. */
export const defaultAnswerSeconds = (type: string) =>
  type === 'lyrics' ? 40 : type === 'final' || type === 'timeline' || type === 'film' ? 45 : type === 'questions' ? 20 : 30;
/** Poängen en fråga ger om den inte anger någon: flerval 2, film 3, fortsätt texten 4, finalen 1 (den spelar om insatsen). */
export const defaultQuestionPoints = (type: string) => (type === 'questions' ? 2 : type === 'film' ? 3 : type === 'lyrics' ? 4 : 1);
export const DEFAULT_CARD_POINTS = 3;

export const LYRICS_DEFAULT_QUESTION = 'Hur fortsätter texten?';
export const THREAD_QUESTION = 'Vilken låt är det?';
export const DEFAULT_THREAD_POINTS = 3;
const THREAD_MAX_LEN = 80;
export const FILM_DEFAULT_QUESTION = 'Vilken film?';
/** Bild sparad på servern. */
export const IMAGE_PATH = /^\/media\/[a-f0-9]{64}\.(jpg|png|webp|gif)$/;
/** Bild inbäddad i exporterad JSON. */
export const DATA_IMAGE = /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, what: string): string => {
  if (typeof v !== 'string' || !v.trim()) throw new Error(`${what} saknas`);
  return v;
};
const num = (v: unknown, what: string): number => {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`${what} saknas eller är inte ett tal`);
  return v;
};
const optNum = (v: unknown, what: string, dflt: number) => (v === undefined ? dflt : num(v, what));
const optBool = (v: unknown, what: string, dflt: boolean) => {
  if (v === undefined) return dflt;
  if (typeof v !== 'boolean') throw new Error(`${what} ska vara true eller false`);
  return v;
};
const nonNeg = (v: unknown, what: string, dflt: number) => {
  const n = optNum(v, what, dflt);
  if (n < 0) throw new Error(`${what} får inte vara negativ`);
  return n;
};

const WRONGS_MISSING = 'Följdfrågor behöver tre felaktiga alternativ (wrongs).';

/** Flerval: exakt tre felaktiga alternativ, alla olika och skilda från rätt svar. */
function validateWrongs(v: unknown, answer: string, w: string): string[] {
  if (!Array.isArray(v) || v.length !== 3 || v.some(x => typeof x !== 'string' || !x.trim())) throw new Error(`${w}: ${WRONGS_MISSING}`);
  const wrongs = v.map(x => (x as string).trim());
  const keys = [answer, ...wrongs].map(x => x.trim().toLowerCase());
  if (new Set(keys).size !== 4) throw new Error(`${w}: de fyra alternativen måste vara olika`);
  return wrongs;
}

function validateQuestion(v: unknown, idx: number, where: string, defaultText?: string, multipleChoice = false, defaultPoints = 1): Question {
  const w = `${where}, fråga ${idx + 1}`;
  if (!isObj(v)) throw new Error(`${w} är inte ett objekt`);
  if (multipleChoice) {
    const answer = str(v.answer, `${w}: rätt svar (answer)`);
    return {
      id: v.id === undefined ? `q${idx + 1}` : str(v.id, `${w}: id`),
      text: str(v.text, `${w}: frågetext (text)`),
      answer: answer.trim(),
      // Flervalet ger 2 p per fråga som standard, så att rundan väger lika tungt som de andra.
      points: optNum(v.points, `${w}: points`, defaultQuestionPoints('questions')),
      wrongs: validateWrongs(v.wrongs, answer, w),
    };
  }
  return {
    id: v.id === undefined ? `q${idx + 1}` : str(v.id, `${w}: id`),
    text: v.text === undefined && defaultText ? defaultText : str(v.text, `${w}: frågetext (text)`),
    answer: str(v.answer, `${w}: rätt svar (answer)`),
    points: optNum(v.points, `${w}: points`, defaultPoints),
    ...(v.wrong === undefined ? {} : { wrong: str(v.wrong, `${w}: fel alternativ (wrong)`) }),
  };
}

function validateNearScale(v: unknown, where: string): NearStep[] {
  if (v === undefined) return DEFAULT_NEAR_SCALE.map(r => ({ ...r }));
  if (!Array.isArray(v) || v.length === 0 || v.length > 5) throw new Error(`${where}: poängskalan (nearScale) ska ha 1–5 rader`);
  return v.map((r, i) => {
    if (!isObj(r)) throw new Error(`${where}: rad ${i + 1} i poängskalan är inte ett objekt`);
    const within = num(r.within, `${where}: poängskalan rad ${i + 1}, within`);
    const points = num(r.points, `${where}: poängskalan rad ${i + 1}, points`);
    if (!Number.isInteger(within) || within < 0) throw new Error(`${where}: poängskalan rad ${i + 1}: antal år måste vara ett heltal 0 eller större`);
    if (points < 0) throw new Error(`${where}: poängskalan rad ${i + 1}: poängen får inte vara negativ`);
    return { within, points };
  }).sort((a, b) => a.within - b.within);
}

/** Sliderns intervall. Utan egna värden vidgas 1950–2025 så att rundans låtar ryms. */
function sliderRange(s: Record<string, unknown>, items: Item[], where: string, check: boolean): { sliderMin: number; sliderMax: number } {
  const clamp = (y: number) => Math.min(YEAR_MAX, Math.max(YEAR_MIN, y));
  const years = check ? items.map(i => i.year) : [];
  const lo = years.length ? Math.floor(Math.min(...years) / 10) * 10 : 1950;
  const hi = years.length ? Math.ceil(Math.max(...years) / 10) * 10 : 2025;
  const sliderMin = s.sliderMin === undefined ? clamp(Math.min(1950, lo)) : Math.trunc(num(s.sliderMin, `${where}: sliderMin`));
  const sliderMax = s.sliderMax === undefined ? clamp(Math.max(2025, hi)) : Math.trunc(num(s.sliderMax, `${where}: sliderMax`));
  if (sliderMin < YEAR_MIN || sliderMax > YEAR_MAX) throw new Error(`${where}: slidern måste ligga inom ${YEAR_MIN}–${YEAR_MAX}`);
  if (sliderMin >= sliderMax) throw new Error(`${where}: sliderns från-år måste vara före till-året`);
  if (check && (s.sliderMin !== undefined || s.sliderMax !== undefined)) {
    // Låtar utanför 1900–2030 kan ändå bara gissas till kanten, så de jämförs klämda (då blir omvalidering av ett sparat quiz en no-op).
    const out = items.find(i => clamp(i.year) < sliderMin || clamp(i.year) > sliderMax);
    if (out) throw new Error(`${where}: låt "${out.title}" (${out.year}) ligger utanför sliderns ${sliderMin}–${sliderMax}`);
  }
  return { sliderMin, sliderMax };
}

/** Rundtyper som har tagits bort, med vad som ersätter dem. */
const REMOVED_TYPES: Record<string, string> = {
  year: 'Rundtypen Vilket år finns inte längre – använd Närmast året eller Tidslinjen.',
  clues: 'Ledtrådar finns inte längre – använd Vart är vi på väg.',
};
const FINAL_FLAG_REMOVED = 'final: true finns inte längre – lägg till en runda av typen Finalen sist.';

function validatePowerups(v: unknown): Powerups {
  const p = isObj(v) ? v : {};
  const out = {} as Powerups;
  for (const k of POWERUP_KINDS) {
    const n = optNum(p[k], `powerups.${k}`, 1);
    if (!Number.isInteger(n) || n < 0) throw new Error(`powerups.${k} måste vara ett heltal 0 eller större`);
    out[k] = n;
  }
  return out;
}

function validateItem(v: unknown, where: string, type: RoundType): Item {
  if (!isObj(v)) throw new Error(`${where}: låten är inte ett objekt`);
  const item = type === 'film' ? validateFilm(v, where) : type === 'journey' ? validateJourney(v, where) : type === 'final' ? validateFinal(v, where) : type === 'sack' ? validateSack(v, where) : validateSong(v, where, type);
  if (v.video !== undefined && v.video !== '') {
    if (typeof v.video !== 'string' || !youtubeId(v.video)) throw new Error(`${where}: video är inte en YouTube-länk`);
    item.video = v.video.trim();
  }
  return item;
}

function validateSong(v: Record<string, unknown>, where: string, type: RoundType): Item {
  const spotifyUri = str(v.spotifyUri, `${where}: spotifyUri`);
  if (!spotifyUri.startsWith('spotify:track:')) throw new Error(`${where}: spotifyUri måste börja med spotify:track:`);
  const item: Item = {
    id: str(v.id, `${where}: id`),
    spotifyUri,
    title: str(v.title, `${where}: titel (title)`),
    artist: str(v.artist, `${where}: artist (artist)`),
    year: Math.trunc(num(v.year, `${where}: år (year)`)),
    startMs: optNum(v.startMs, `${where}: startMs`, 0),
  };
  if (v.clipMs !== undefined) item.clipMs = num(v.clipMs, `${where}: clipMs`);

  if (type === 'questions' || type === 'lyrics') {
    if (!Array.isArray(v.questions) || v.questions.length === 0) throw new Error(`${where}: frågor (questions) saknas`);
    if (type === 'lyrics' && v.questions.length !== 1) throw new Error(`${where}: fortsätt texten ska ha exakt en fråga`);
    item.questions = v.questions.map((q, i) => validateQuestion(q, i, where, type === 'lyrics' ? LYRICS_DEFAULT_QUESTION : undefined, type === 'questions', defaultQuestionPoints(type)));
    const ids = new Set(item.questions.map(q => q.id));
    if (ids.size !== item.questions.length) throw new Error(`${where}: två frågor har samma id`);
  }
  if (type === 'snippet' || type === 'thread') addAccept(item, v.accept, where);
  if (type === 'thread' && typeof v.threadWord === 'string' && v.threadWord.trim()) {
    const word = v.threadWord.trim();
    if (!`${item.title}\n${item.artist}`.toLowerCase().includes(word.toLowerCase())) throw new Error(`${where}: ordet "${word}" finns varken i titeln eller artisten`);
    item.threadWord = word;
  }
  if (type === 'lyrics') {
    item.pauseMs = num(v.pauseMs, `${where}: paustid (pauseMs)`);
    if (item.pauseMs <= item.startMs) throw new Error(`${where}: pauseMs måste vara efter startMs`);
    if (typeof v.lineBefore === 'string' && v.lineBefore.trim()) item.lineBefore = v.lineBefore.trim().slice(0, 200);
  }
  return item;
}

function optUri(v: unknown, where: string): string | undefined {
  if (v === undefined || v === '') return undefined;
  const uri = str(v, `${where}: spotifyUri`);
  if (!uri.startsWith('spotify:track:')) throw new Error(`${where}: spotifyUri måste börja med spotify:track:`);
  return uri;
}

/** Finalen: en fråga med fritt svar och en valfri låt. */
function validateFinal(v: Record<string, unknown>, where: string): Item {
  if (!Array.isArray(v.questions) || v.questions.length !== 1) throw new Error(`${where}: finalen har exakt en fråga (questions)`);
  const item: Item = {
    id: str(v.id, `${where}: id`),
    title: typeof v.title === 'string' ? v.title : '',
    artist: typeof v.artist === 'string' ? v.artist : '',
    year: v.year === undefined ? 0 : Math.trunc(num(v.year, `${where}: år (year)`)),
    startMs: optNum(v.startMs, `${where}: startMs`, 0),
    questions: [validateQuestion(v.questions[0], 0, where)],
  };
  const uri = optUri(v.spotifyUri, where);
  if (uri) item.spotifyUri = uri;
  // Andra svar som också räknas som rätt.
  addAccept(item, v.accept, where);
  return item;
}

/** Tomtesäcken: en flervalsfråga och en valfri låt. */
function validateSack(v: Record<string, unknown>, where: string): Item {
  if (!Array.isArray(v.questions) || v.questions.length !== 1) throw new Error(`${where}: varje steg i Tomtesäcken har exakt en fråga (questions)`);
  const item: Item = {
    id: str(v.id, `${where}: id`),
    title: typeof v.title === 'string' ? v.title : '',
    artist: typeof v.artist === 'string' ? v.artist : '',
    year: v.year === undefined ? 0 : Math.trunc(num(v.year, `${where}: år (year)`)),
    startMs: optNum(v.startMs, `${where}: startMs`, 0),
    questions: [validateQuestion(v.questions[0], 0, where, undefined, true)],
  };
  const uri = optUri(v.spotifyUri, where);
  if (uri) item.spotifyUri = uri;
  return item;
}

/** Vart är vi på väg: resmålet (title) och 2–5 steg med ledtråd och valfri låt. */
function validateJourney(v: Record<string, unknown>, where: string): Item {
  if (!Array.isArray(v.steps) || v.steps.length < 2 || v.steps.length > 5) throw new Error(`${where}: ett resmål behöver 2–5 steg (steps)`);
  const steps = v.steps.map((raw, i) => {
    const st = isObj(raw) ? raw : {};
    const clue = typeof st.clue === 'string' ? st.clue.trim() : '';
    if (!clue) throw new Error(`${where}: ledtråd ${i + 1} är tom`);
    if (clue.length > CLUE_MAX_LEN) throw new Error(`${where}: ledtråd ${i + 1} får vara högst ${CLUE_MAX_LEN} tecken`);
    const step: JourneyStep = { clue, startMs: optNum(st.startMs, `${where}, steg ${i + 1}: startMs`, 0) };
    const uri = optUri(st.spotifyUri, `${where}, steg ${i + 1}`);
    if (uri) step.spotifyUri = uri;
    if (typeof st.song === 'string' && st.song.trim()) step.song = st.song.trim();
    if (st.image !== undefined && st.image !== '') {
      if (typeof st.image !== 'string' || !(IMAGE_PATH.test(st.image) || DATA_IMAGE.test(st.image))) throw new Error(`${where}: ledtråd ${i + 1}: bilden är ogiltig`);
      step.image = st.image;
    }
    return step;
  });
  const item: Item = {
    id: str(v.id, `${where}: id`),
    title: str(v.title, `${where}: resmålet (title)`),
    artist: typeof v.artist === 'string' ? v.artist : '',
    year: v.year === undefined ? 0 : Math.trunc(num(v.year, `${where}: år (year)`)),
    startMs: 0,
    steps,
  };
  // Andra namn på resmålet som också räknas som rätt (t.ex. NYC).
  addAccept(item, v.accept, where);
  return item;
}

function validateCluePoints(v: unknown, where: string): number[] {
  if (v === undefined) return [...DEFAULT_CLUE_POINTS];
  const ok = Array.isArray(v) && v.length >= 1 && v.length <= 6 && v.every(p => typeof p === 'number' && Number.isInteger(p) && p > 0);
  if (!ok) throw new Error(`${where}: poängstegen (cluePoints) ska vara 1–6 positiva heltal, t.ex. 10, 8, 6, 4, 2`);
  return [...(v as number[])];
}

function validateSackPoints(v: unknown, where: string): number[] {
  if (v === undefined) return [...DEFAULT_SACK_POINTS];
  const ok = Array.isArray(v) && v.length >= 1 && v.length <= 10 && v.every(p => typeof p === 'number' && Number.isInteger(p) && p > 0);
  if (!ok) throw new Error(`${where}: säckens poäng (sackPoints) ska vara 1–10 positiva heltal, t.ex. 1, 2, 3, 4, 5`);
  return [...(v as number[])];
}

function validateSnippetSteps(v: unknown, where: string): number[] {
  if (v === undefined) return [...DEFAULT_SNIPPET_STEPS];
  const ok = Array.isArray(v) && v.length >= 2 && v.length <= 6
    && v.every(p => typeof p === 'number' && Number.isInteger(p) && p >= 500 && p <= 60000)
    && v.every((p, i) => i === 0 || p > (v[i - 1] as number));
  if (!ok) throw new Error(`${where}: klippen (snippetSteps) ska vara 2–6 allt längre längder i ms (0,5–60 s), t.ex. 1000, 3000, 6000, 12000`);
  return [...(v as number[])];
}

function validateSnippetPoints(v: unknown, where: string): number[] {
  if (v === undefined) return [...DEFAULT_SNIPPET_POINTS];
  const ok = Array.isArray(v) && v.length >= 1 && v.length <= 6 && v.every(p => typeof p === 'number' && Number.isInteger(p) && p > 0);
  if (!ok) throw new Error(`${where}: stegens poäng (snippetPoints) ska vara 1–6 positiva heltal, t.ex. 4, 3, 2, 1`);
  return [...(v as number[])];
}

/** Steg-intro, Röda tråden och filmrundan: andra titlar som också godkänns. */
function addAccept(item: Item, v: unknown, where: string) {
  const accept = acceptList(v, where);
  if (accept.length) item.accept = accept;
}

function acceptList(v: unknown, where: string): string[] {
  if (v === undefined) return [];
  if (!Array.isArray(v) || !v.every(a => typeof a === 'string')) throw new Error(`${where}: accept ska vara en lista med titlar`);
  return v.map(a => (a as string).trim()).filter(Boolean);
}

function validateFilm(v: Record<string, unknown>, where: string): Item {
  const image = v.image;
  if (typeof image !== 'string' || !(IMAGE_PATH.test(image) || DATA_IMAGE.test(image))) throw new Error(`${where}: bild (image) saknas eller är ogiltig`);
  if (!Array.isArray(v.questions) || v.questions.length === 0) throw new Error(`${where}: frågor (questions) saknas`);
  const item: Item = {
    id: str(v.id, `${where}: id`),
    image,
    title: str(v.title, `${where}: filmens namn (title)`),
    artist: '',
    year: 0,
    startMs: optNum(v.startMs, `${where}: startMs`, 0),
    // Filmen ger 3 p som standard (ungefär 2 p per minut, som de andra rundorna).
    questions: v.questions.map((q, i) => validateQuestion(q, i, where, FILM_DEFAULT_QUESTION, false, defaultQuestionPoints('film'))),
  };
  // Valfri låt från filmen, som spelas (på sänkt volym) medan lagen diskuterar.
  const uri = optUri(v.spotifyUri, where);
  if (uri) item.spotifyUri = uri;
  if (uri && typeof v.song === 'string' && v.song.trim()) item.song = v.song.trim();
  addAccept(item, v.accept, where);
  if (new Set(item.questions!.map(q => q.id)).size !== item.questions!.length) throw new Error(`${where}: två frågor har samma id`);
  return item;
}

function validateRound(v: unknown, idx: number, itemProblems?: string[]): Round {
  const where = `Runda ${idx + 1}`;
  if (!isObj(v)) throw new Error(`${where} är inte ett objekt`);
  if (typeof v.type === 'string' && REMOVED_TYPES[v.type]) throw new Error(`${where}: ${REMOVED_TYPES[v.type]}`);
  // Sparade rum har final: true på finalrundan (sätts nedan), och de måste gå att läsa in igen efter en omstart.
  if (v.final === true && v.type !== 'final') throw new Error(`${where}: ${FINAL_FLAG_REMOVED}`);
  if (!ROUND_TYPES.includes(v.type as RoundType)) throw new Error(`${where}: okänd rundtyp "${String(v.type)}"`);
  const type = v.type as RoundType;
  if (!Array.isArray(v.items) || v.items.length === 0) throw new Error(`${where}: lägg till låtar`);
  if (type === 'timeline' && v.items.length < 2) throw new Error(`${where}: tidslinjen behöver minst 2 låtar (första är startkortet)`);
  if (type === 'final' && v.items.length !== 1) throw new Error(`${where}: finalen har exakt en fråga – lägg den i ett enda item`);
  if (type === 'sack' && v.items.length < 2) throw new Error(`${where}: Tomtesäcken behöver minst två frågor`);
  if (type === 'thread' && (v.items.length < 3 || v.items.length > 6)) throw new Error(`${where}: Röda tråden behöver 3–6 låtar`);
  if (type === 'journey' && v.items.length > 8) throw new Error(`${where}: Vart är vi på väg behöver 1–8 resmål`);
  const itemWord = type === 'journey' ? 'resmål' : type === 'film' ? 'film' : type === 'sack' ? 'fråga' : 'låt';
  const s = isObj(v.settings) ? v.settings : {};
  const round: Round = {
    id: str(v.id, `${where}: id`),
    type,
    title: str(v.title, `${where}: rubrik (title)`),
    items: v.items.flatMap((it, i) => {
      if (!itemProblems) return [validateItem(it, `${where}, ${itemWord} ${i + 1}`, type)];
      try { return [validateItem(it, `${where}, ${itemWord} ${i + 1}`, type)]; } catch (e) { itemProblems.push((e as Error).message); return []; }
    }),
    settings: {
      answerSeconds: optNum(s.answerSeconds, `${where}: answerSeconds`, defaultAnswerSeconds(type)),
      correctPoints: optNum(s.correctPoints, `${where}: correctPoints`, 3),
      artistBonus: nonNeg(s.artistBonus, `${where}: artistBonus`, 1),
      wrongPenalty: nonNeg(s.wrongPenalty, `${where}: wrongPenalty`, 1),
      cardPoints: optNum(s.cardPoints, `${where}: cardPoints`, DEFAULT_CARD_POINTS),
      nearScale: validateNearScale(s.nearScale, where),
      closestBonus: nonNeg(s.closestBonus, `${where}: closestBonus`, 1),
      fullHouseBonus: nonNeg(s.fullHouseBonus, `${where}: fullHouseBonus`, 1),
      wagerFloor: nonNeg(s.wagerFloor, `${where}: wagerFloor`, 5),
      openOnPlay: optBool(s.openOnPlay, `${where}: openOnPlay`, true),
      sliderMin: 0,
      sliderMax: 0,
      cluePoints: validateCluePoints(s.cluePoints, where),
      sackPoints: validateSackPoints(s.sackPoints, where),
      snippetSteps: validateSnippetSteps(s.snippetSteps, where),
      snippetPoints: validateSnippetPoints(s.snippetPoints, where),
      threadPoints: nonNeg(s.threadPoints, `${where}: threadPoints`, DEFAULT_THREAD_POINTS),
    },
  };
  Object.assign(round.settings, sliderRange(s, round.items, where, type === 'nearYear'));
  if (v.pauseBefore !== undefined && typeof v.pauseBefore !== 'boolean') throw new Error(`${where}: pauseBefore ska vara true eller false`);
  // Före första rundan finns ingen ställning att visa.
  if (v.pauseBefore === true && idx > 0) round.pauseBefore = true;
  if (type === 'thread') {
    const thread = typeof v.thread === 'string' ? v.thread.trim() : '';
    if (!thread) throw new Error(`${where}: den röda tråden (thread) saknas – vad har låtarna gemensamt?`);
    if (thread.length > THREAD_MAX_LEN) throw new Error(`${where}: den röda tråden får vara högst ${THREAD_MAX_LEN} tecken`);
    round.thread = thread;
    const accept = acceptList(v.threadAccept, where);
    if (accept.length) round.threadAccept = accept;
    // Titeln är låtens fråga: svaren skrivs, rättas och döms som annan fritext.
    for (const it of round.items) it.questions = [{ id: 'titel', text: THREAD_QUESTION, answer: it.title, points: round.settings.correctPoints }];
  }
  if (type === 'final') {
    const category = typeof v.category === 'string' ? v.category.trim() : '';
    if (!category) throw new Error(`${where}: kategori (category) saknas`);
    if (category.length > CATEGORY_MAX_LEN) throw new Error(`${where}: kategorin får vara högst ${CATEGORY_MAX_LEN} tecken`);
    round.category = category;
    round.final = true;
  }
  return round;
}

/** Spellistans URI från en länk (open.spotify.com/playlist/…) eller URI; undefined om det inte är en spellista. */
export function playlistUri(text: string): string | undefined {
  const t = text.trim();
  const m = t.match(/^https?:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?playlist\/([A-Za-z0-9]+)(?:[/?#].*)?$/) ?? t.match(/^spotify:playlist:([A-Za-z0-9]+)$/);
  return m ? `spotify:playlist:${m[1]}` : undefined;
}

function validateMusic(v: unknown): string | undefined {
  if (v === undefined || v === '') return undefined;
  const uri = typeof v === 'string' ? playlistUri(v) : undefined;
  if (!uri) throw new Error('Bakgrundsmusiken måste vara en Spotify-spellista (länk eller spotify:playlist:…)');
  return uri;
}

/** Validerar inläst quiz-JSON. Kastar Error med svensk text vid fel. */
export function validateQuiz(json: unknown): Quiz {
  if (!isObj(json)) throw new Error('Quizet måste vara ett JSON-objekt');
  if (!Array.isArray(json.rounds) || json.rounds.length === 0) throw new Error('Quizet har inga rundor');
  const quiz: Quiz = {
    id: str(json.id, 'Quizets id'),
    title: str(json.title, 'Quizets namn (title)'),
    rounds: json.rounds.map((r, i) => validateRound(r, i)),
    powerups: validatePowerups(json.powerups),
  };
  const music = validateMusic(json.backgroundMusic);
  if (music) quiz.backgroundMusic = music;
  if (quiz.rounds.slice(0, -1).some(r => r.final)) throw new Error('Bara sista rundan kan vara final');
  return quiz;
}

/** Listar alla problem i ett (möjligen ofärdigt) quiz. Tom lista = giltigt. */
export function quizProblems(json: unknown): string[] {
  if (!isObj(json)) return ['Quizet måste vara ett JSON-objekt'];
  const problems: string[] = [];
  const attempt = (f: () => unknown) => { try { f(); } catch (e) { problems.push((e as Error).message); } };
  attempt(() => str(json.id, 'Quizets id'));
  attempt(() => str(json.title, 'Quizets namn (title)'));
  attempt(() => validatePowerups(json.powerups));
  attempt(() => validateMusic(json.backgroundMusic));
  if (!Array.isArray(json.rounds) || json.rounds.length === 0) {
    problems.push('Quizet har inga rundor');
    return problems;
  }
  json.rounds.forEach((r, i) => attempt(() => validateRound(r, i, problems)));
  if (json.rounds.slice(0, -1).some(r => isObj(r) && r.type === 'final')) problems.push('Bara sista rundan kan vara final');
  return problems;
}
