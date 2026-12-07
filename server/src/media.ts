import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };
const MIME: Record<string, string> = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif' };
export const MEDIA_FILE = /^[a-f0-9]{64}\.(jpg|png|webp|gif)$/;
const DATA_URL = /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/;

export class MediaError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

/** Sparar en bild under ett namn byggt från innehållet och returnerar dess adress. */
export function saveImage(dir: string, buf: Buffer, mime: string): string {
  const ext = EXT[mime.split(';')[0].trim().toLowerCase()];
  if (!ext) throw new MediaError('Bara bilder (jpeg, png, webp eller gif)', 415);
  if (buf.length > MAX_IMAGE_BYTES) throw new MediaError('Bilden är större än 5 MB', 413);
  if (buf.length === 0) throw new MediaError('Bilden är tom', 400);
  const file = `${createHash('sha256').update(buf).digest('hex')}.${ext}`;
  mkdirSync(dir, { recursive: true });
  const path = join(dir, file);
  if (!existsSync(path)) writeFileSync(path, buf);
  return `/media/${file}`;
}

/** Läser en sparad bild; undefined om namnet är ogiltigt eller filen saknas. */
export function readImage(dir: string, file: string): { buf: Buffer; mime: string } | undefined {
  if (!MEDIA_FILE.test(file)) return undefined;
  const path = join(dir, file);
  if (!existsSync(path)) return undefined;
  return { buf: readFileSync(path), mime: MIME[file.split('.').pop()!] };
}

/** Byter image på ett objekt med fn, om det har en. */
function mapImage(o: unknown, fn: (image: string) => string): unknown {
  if (!o || typeof o !== 'object' || typeof (o as any).image !== 'string') return o;
  return { ...(o as object), image: fn((o as any).image) };
}

/** Går igenom alla items (och Vart är vi på väg-stegen) i quizets rundor och byter image med fn. */
function mapImages(quiz: unknown, fn: (image: string) => string): unknown {
  if (!quiz || typeof quiz !== 'object' || Array.isArray(quiz)) return quiz;
  const q = quiz as Record<string, unknown>;
  if (!Array.isArray(q.rounds)) return quiz;
  return {
    ...q,
    rounds: q.rounds.map(r => {
      if (!r || typeof r !== 'object' || !Array.isArray((r as any).items)) return r;
      return {
        ...(r as object),
        items: (r as any).items.map((it: unknown) => {
          const out = mapImage(it, fn);
          if (!out || typeof out !== 'object' || !Array.isArray((out as any).steps)) return out;
          return { ...(out as object), steps: (out as any).steps.map((st: unknown) => mapImage(st, fn)) };
        }),
      };
    }),
  };
}

/** Inbäddade bilder (data-URL) sparas som filer och ersätts med sin adress. */
export function externalizeImages(quiz: unknown, dir: string): unknown {
  return mapImages(quiz, image => {
    const m = image.match(DATA_URL);
    return m ? saveImage(dir, Buffer.from(m[2], 'base64'), m[1]) : image;
  });
}

/** Sparade bilder bäddas in som data-URL, så att exporterad JSON innehåller dem. */
export function embedImages(quiz: unknown, dir: string): unknown {
  return mapImages(quiz, image => {
    const img = image.startsWith('/media/') ? readImage(dir, image.slice(7)) : undefined;
    return img ? `data:${img.mime};base64,${img.buf.toString('base64')}` : image;
  });
}
