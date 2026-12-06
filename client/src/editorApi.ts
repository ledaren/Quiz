import { takePendingTokens } from './spotifyAuth';

const TOKEN_KEY = 'julquiz:editorToken';

export const editorToken = () => localStorage.getItem(TOKEN_KEY) ?? '';
export const setEditorToken = (t: string) => localStorage.setItem(TOKEN_KEY, t);
export const clearEditorToken = () => localStorage.removeItem(TOKEN_KEY);

/** Fel från editorns API. status 401 betyder att man måste logga in igen. */
export class ApiError extends Error {
  constructor(message: string, public status: number, public problems?: string[]) { super(message); }
}

/** Anropar editorns API med sessionsnyckeln. 401 loggar ut. */
export async function api<T = unknown>(method: string, path: string, body?: unknown, opts: { keepalive?: boolean } = {}): Promise<T> {
  const token = editorToken();
  let r: Response;
  try {
    r = await fetch(path, {
      method,
      headers: { ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
      ...(opts.keepalive ? { keepalive: true } : {}),
    });
  } catch {
    throw new ApiError('Servern svarar inte – kontrollera att den är igång', 0);
  }
  const j = await r.json().catch(() => ({})) as any;
  if (r.status === 401) clearEditorToken();
  if (!r.ok) throw new ApiError(j.error ?? `Fel ${r.status}`, r.status, j.problems);
  return j as T;
}

/** Laddar upp en bild och returnerar dess adress (/media/…). */
export async function uploadImage(file: Blob): Promise<string> {
  const token = editorToken();
  let r: Response;
  try {
    r = await fetch('/api/media', { method: 'POST', headers: { 'content-type': file.type, ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: file });
  } catch {
    throw new ApiError('Servern svarar inte – kontrollera att den är igång', 0);
  }
  const j = await r.json().catch(() => ({})) as any;
  if (r.status === 401) clearEditorToken();
  if (!r.ok) throw new ApiError(r.status === 413 ? 'Bilden är större än 5 MB' : j.error ?? `Fel ${r.status}`, r.status);
  return j.url as string;
}

export interface EditorStatus { setup: boolean; authed: boolean; spotify: boolean }
export interface QuizSummary { id: string; title: string; updated: number; roundCount: number; problems: number }
export interface QuizDoc { id: string; quiz: Record<string, unknown>; updated: number; problems: string[] }
export interface ImportedTrack { spotifyId: string; spotifyUri: string; title: string; artist: string; year: number; album: string; durationMs: number }

/** Efter Spotify-inloggning: gör den till editorns gemensamma koppling. Sant om det fanns en att spara. */
export async function savePendingSpotify(): Promise<boolean> {
  const tokens = takePendingTokens();
  if (!tokens) return false;
  await api('POST', '/api/editor/spotify', { tokens });
  return true;
}
