import { DEFAULT_NEAR_SCALE, type NearStep } from '@julquiz/shared';
import type { ImportedTrack } from '../editorApi';

/** Ett utkast får vara ofullständigt; servern listar vad som saknas. */
export interface DraftQuestion { id: string; text?: string; answer?: string; points?: number; wrong?: string; wrongs?: string[] }
/** Vart är vi på väg: ett steg med ledtråd och valfri låt. */
export interface DraftStep { clue: string; spotifyUri?: string; startMs: number; song?: string; image?: string }
export interface DraftItem {
  id: string; spotifyUri?: string; title: string; artist: string; year?: number; album?: string;
  startMs?: number; clipMs?: number; pauseMs?: number; questions?: DraftQuestion[];
  /** Fortsätt texten: raden före tystnaden (valfri) */
  lineBefore?: string;
  /** Gissa filmen */
  image?: string;
  /** YouTube-länk som kan visas på TV:n */
  video?: string;
  /** Vart är vi på väg: 2–5 steg */
  steps?: DraftStep[];
  /** Steg-intro och Gissa filmen: andra titlar som också godkänns */
  accept?: string[];
  /** Gissa filmen: den valda låtens namn (etikett i editorn) */
  song?: string;
  /** Röda tråden: ordet i titeln eller artisten som avslöjar tråden (valfritt) */
  threadWord?: string;
}
export type DraftSettings = Record<string, number | boolean | number[] | NearStep[]>;
export interface DraftRound {
  id: string; type: string; title: string; items: DraftItem[];
  settings?: DraftSettings;
  /** Finalen: kategorin lagen satsar på */
  category?: string;
  /** Röda tråden: vad låtarna har gemensamt, och andra svar som också godkänns */
  thread?: string;
  threadAccept?: string[];
  /** Paus med ställning (och Grinchen) innan rundan börjar */
  pauseBefore?: boolean;
}
export interface DraftQuiz { id: string; title: string; rounds: DraftRound[]; powerups?: Record<string, number>; backgroundMusic?: string }

/** "1:05", "0:07.5" eller "42" (sekunder) → millisekunder. Annat → undefined. */
export function parseTime(text: string): number | undefined {
  const m = text.trim().match(/^(?:(\d+):([0-5]\d)|(\d+))(?:\.(\d))?$/);
  if (!m) return undefined;
  const secs = m[1] !== undefined ? Number(m[1]) * 60 + Number(m[2]) : Number(m[3]);
  return secs * 1000 + (m[4] ? Number(m[4]) * 100 : 0);
}

/** Millisekunder → "m:ss" med tiondel om den inte är noll. */
export function formatTime(ms: number): string {
  const tenths = Math.round(ms / 100);
  const secs = Math.floor(tenths / 10);
  const t = tenths % 10;
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}${t ? `.${t}` : ''}`;
}

/** Lägger till importerade låtar sist i rundan. Id = Spotify-id, dubbletter får -2, -3 … */
export function addTracks<R extends { items: DraftItem[] }>(round: R, tracks: ImportedTrack[]): R {
  const used = new Set(round.items.map(i => i.id));
  const items = [...round.items];
  for (const t of tracks) {
    let id = t.spotifyId;
    for (let n = 2; used.has(id); n++) id = `${t.spotifyId}-${n}`;
    used.add(id);
    items.push({ id, spotifyUri: t.spotifyUri, title: t.title, artist: t.artist, year: t.year, album: t.album, startMs: 0 });
  }
  return { ...round, items };
}

/** Lägger till en tom film sist i rundan (Gissa filmen), med standardfrågan. */
export function addFilm<R extends { items: DraftItem[] }>(round: R): R {
  const used = new Set(round.items.map(i => i.id));
  let n = 1;
  while (used.has(`f${n}`)) n++;
  return { ...round, items: [...round.items, { id: `f${n}`, title: '', artist: '', questions: [{ id: 'q1', text: 'Vilken film?', answer: '' }] }] };
}

/** Lägger till en tom fråga sist i Tomtesäcken: en flervalsfråga och ingen låt. */
export function addSackQuestion<R extends { items: DraftItem[] }>(round: R): R {
  const used = new Set(round.items.map(i => i.id));
  let n = 1;
  while (used.has(`s${n}`)) n++;
  return { ...round, items: [...round.items, { id: `s${n}`, title: '', artist: '', questions: [{ id: 'q1', text: '', answer: '', wrongs: ['', '', ''] }] }] };
}

/** Rundtyperna i editorns ordning. */
export const TYPE_ORDER = ['intro', 'nearYear', 'questions', 'lyrics', 'film', 'timeline', 'journey', 'sack', 'snippet', 'thread', 'final'] as const;

/** Typerna en runda kan få: finalen bara för sista rundan (eller om den redan är final). */
export function typeOptions(isLast: boolean, current: string): string[] {
  return TYPE_ORDER.filter(t => t !== 'final' || isLast || current === 'final');
}

export const MIN_STEPS = 2;
export const MAX_STEPS = 5;
const emptyStep = (): DraftStep => ({ clue: '', startMs: 0 });

/** Lägger till ett tomt resmål med två steg sist i rundan (Vart är vi på väg). */
export function addJourney<R extends { items: DraftItem[] }>(round: R): R {
  const used = new Set(round.items.map(i => i.id));
  let n = 1;
  while (used.has(`j${n}`)) n++;
  return { ...round, items: [...round.items, { id: `j${n}`, title: '', artist: '', steps: [emptyStep(), emptyStep()] }] };
}

/** Ett steg till, högst fem. */
export function addStep(item: DraftItem): DraftItem {
  const steps = item.steps ?? [];
  return steps.length >= MAX_STEPS ? item : { ...item, steps: [...steps, emptyStep()] };
}

/** Tar bort ett steg, men aldrig under två. */
export function removeStep(item: DraftItem, index: number): DraftItem {
  const steps = item.steps ?? [];
  return steps.length <= MIN_STEPS ? item : { ...item, steps: steps.filter((_, i) => i !== index) };
}

export const LYRICS_QUESTION = 'Hur fortsätter texten?';

/** En ny tom fråga med ledigt id. Flervalsfrågor får tre tomma felaktiga alternativ. */
export function newQuestion(type: string, existing: DraftQuestion[]): DraftQuestion {
  const used = new Set(existing.map(q => q.id));
  let n = existing.length + 1;
  while (used.has(`q${n}`)) n++;
  return { id: `q${n}`, text: type === 'lyrics' ? LYRICS_QUESTION : '', answer: '', ...(type === 'questions' || type === 'sack' ? { wrongs: ['', '', ''] } : {}) };
}

/** Byter rundtyp. Finalen får tom kategori och exakt ett item med en fråga; andra typer tappar kategorin. */
export function changeType(round: DraftRound, type: string): DraftRound {
  const { category: _drop, ...rest } = round;
  if (type !== 'final') return { ...rest, type };
  const first = round.items[0];
  const item: DraftItem = first
    ? { ...first, questions: first.questions?.length ? [first.questions[0]] : [newQuestion('final', [])] }
    : { id: 'f1', title: '', artist: '', questions: [newQuestion('final', [])] };
  return { ...rest, type, category: round.category ?? '', items: [item] };
}

/** Vad som försvinner om rundan görs om till final (frågan till quizmastern), eller inget om allt ryms. */
export function finalLoss(round: DraftRound): string | undefined {
  const [one, many] = ({ film: ['film', 'filmer'], journey: ['resmål', 'resmål'], sack: ['fråga', 'frågor'] } as Record<string, string[]>)[round.type] ?? ['låt', 'låtar'];
  const items = round.items.length - 1;
  const questions = (round.items[0]?.questions?.length ?? 0) - 1;
  const parts = [
    ...(items > 0 ? [`${items} ${items === 1 ? one : many}`] : []),
    ...(questions > 0 ? [`${questions} ${questions === 1 ? 'följdfråga' : 'följdfrågor'}`] : []),
  ];
  return parts.length ? `Göra om rundan till final? Finalen har bara en fråga, så ${parts.join(' och ')} tas bort.` : undefined;
}

/** Byter ut ett element med visst id. Platsen provas först, så att två element med samma id inte blandas ihop. */
function updateById<T extends { id: string }>(list: T[], id: string, at: number, fn: (x: T) => T): T[] {
  const i = list[at]?.id === id ? at : list.findIndex(x => x.id === id);
  return i < 0 ? list : list.map((x, j) => (j === i ? fn(x) : x));
}

/** Ändrar en runda i quizet som det ser ut nu. Finns rundan inte kvar händer inget. */
export const updateRound = (quiz: DraftQuiz, round: { id: string; at: number }, fn: (r: DraftRound) => DraftRound): DraftQuiz =>
  ({ ...quiz, rounds: updateById(quiz.rounds, round.id, round.at, fn) });

/** Ändrar en låt i quizet som det ser ut nu. Finns låten inte kvar händer inget. */
export const updateItem = (quiz: DraftQuiz, round: { id: string; at: number }, item: { id: string; at: number }, fn: (i: DraftItem) => DraftItem): DraftQuiz =>
  updateRound(quiz, round, r => ({ ...r, items: updateById(r.items, item.id, item.at, fn) }));

/** Lägger på ändringar; undefined tar bort fältet. */
export function patched<T extends object>(x: T, patch: Partial<T>): T {
  const next = { ...x, ...patch };
  for (const k of Object.keys(patch) as (keyof T)[]) if (patch[k] === undefined) delete next[k];
  return next;
}

/** "10, 8, 6" → [10, 8, 6]. Tomt eller något som inte är tal → undefined (standardstegen gäller). */
export function parseCluePoints(text: string): number[] | undefined {
  const parts = text.split(',').map(p => p.trim()).filter(Boolean);
  if (!parts.length || parts.some(p => !/^\d+$/.test(p))) return undefined;
  return parts.map(Number);
}

/** Flyttar ett element ett steg upp (-1) eller ner (+1). Vid kanten händer inget. */
export function moveItem<T>(list: T[], index: number, delta: -1 | 1): T[] {
  const to = index + delta;
  if (index < 0 || index >= list.length || to < 0 || to >= list.length) return list;
  const out = [...list];
  [out[index], out[to]] = [out[to], out[index]];
  return out;
}

/** Ändrar en rad i Närmast årets poängskala. En tom ruta lämnar raden halvfärdig (editorn visar problemet);
 *  raden tas bort först när båda rutorna är tomma. En ny rad läggs sist. */
export function setNearStep(settings: DraftSettings | undefined, index: number, field: keyof NearStep, raw: string): DraftSettings {
  const scale: Partial<NearStep>[] = ((settings?.nearScale as Partial<NearStep>[] | undefined) ?? DEFAULT_NEAR_SCALE).map(r => ({ ...r }));
  if (index >= scale.length) {
    if (raw.trim() !== '') scale.push({ within: 0, points: 0, [field]: Number(raw) });
  } else if (raw.trim() === '') {
    delete scale[index][field];
    if (scale[index].within === undefined && scale[index].points === undefined) scale.splice(index, 1);
  } else scale[index][field] = Number(raw);
  return { ...settings, nearScale: scale as NearStep[] };
}
