import { DEFAULT_NEAR_SCALE, type NearStep } from '@julquiz/shared';
import type { ImportedTrack } from '../editorApi';

/** Ett utkast får vara ofullständigt; servern listar vad som saknas. */
export interface DraftQuestion { id: string; text?: string; answer?: string; points?: number; wrong?: string }
export interface DraftItem {
  id: string; spotifyUri?: string; title: string; artist: string; year?: number; album?: string;
  startMs?: number; clipMs?: number; pauseMs?: number; questions?: DraftQuestion[];
  /** Gissa filmen */
  image?: string;
  /** YouTube-länk som kan visas på TV:n */
  video?: string;
  /** Ledtrådar: en rad per steg */
  clues?: string[];
}
export type DraftSettings = Record<string, number | number[] | NearStep[]>;
export interface DraftRound {
  id: string; type: string; title: string; items: DraftItem[];
  settings?: DraftSettings; thread?: string; final?: boolean;
}
export interface DraftQuiz { id: string; title: string; rounds: DraftRound[]; powerups?: Record<string, number> }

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

/** Lägger till en tom rebus sist i rundan (Ledtrådar). */
export function addClue<R extends { items: DraftItem[] }>(round: R): R {
  const used = new Set(round.items.map(i => i.id));
  let n = 1;
  while (used.has(`c${n}`)) n++;
  return { ...round, items: [...round.items, { id: `c${n}`, title: '', artist: '', clues: [] }] };
}

/** En ledtråd per rad; raderna trimmas och tomma rader tas bort. */
export function cluesFromText(text: string): string[] {
  return text.split(/\n/).map(l => l.trim()).filter(Boolean);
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
