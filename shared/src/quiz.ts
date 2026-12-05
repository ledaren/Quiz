import type { Item, Quiz, Round, RoundType } from './types';

const ROUND_TYPES: RoundType[] = ['year'];
const DEFAULT_SETTINGS = { closestPoints: 1, exactBonus: 2, answerSeconds: 30 };

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, what: string): string => {
  if (typeof v !== 'string' || !v.trim()) throw new Error(`${what} saknas eller är inte text`);
  return v;
};
const num = (v: unknown, what: string): number => {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`${what} saknas eller är inte ett tal`);
  return v;
};

function validateItem(v: unknown, where: string): Item {
  if (!isObj(v)) throw new Error(`${where}: låten är inte ett objekt`);
  const spotifyUri = str(v.spotifyUri, `${where}: spotifyUri`);
  if (!spotifyUri.startsWith('spotify:track:')) throw new Error(`${where}: spotifyUri måste börja med spotify:track:`);
  const item: Item = {
    id: str(v.id, `${where}: id`),
    spotifyUri,
    title: str(v.title, `${where}: title`),
    artist: str(v.artist, `${where}: artist`),
    year: Math.trunc(num(v.year, `${where}: år (year)`)),
    startMs: v.startMs === undefined ? 0 : num(v.startMs, `${where}: startMs`),
  };
  if (v.clipMs !== undefined) item.clipMs = num(v.clipMs, `${where}: clipMs`);
  return item;
}

function validateRound(v: unknown, idx: number): Round {
  const where = `Runda ${idx + 1}`;
  if (!isObj(v)) throw new Error(`${where} är inte ett objekt`);
  if (!ROUND_TYPES.includes(v.type as RoundType)) throw new Error(`${where}: okänd rundtyp "${String(v.type)}"`);
  if (!Array.isArray(v.items) || v.items.length === 0) throw new Error(`${where}: items saknas eller är tom`);
  const s = isObj(v.settings) ? v.settings : {};
  return {
    id: str(v.id, `${where}: id`),
    type: v.type as RoundType,
    title: str(v.title, `${where}: title`),
    items: v.items.map((it, i) => validateItem(it, `${where}, låt ${i + 1}`)),
    settings: {
      closestPoints: s.closestPoints === undefined ? DEFAULT_SETTINGS.closestPoints : num(s.closestPoints, `${where}: closestPoints`),
      exactBonus: s.exactBonus === undefined ? DEFAULT_SETTINGS.exactBonus : num(s.exactBonus, `${where}: exactBonus`),
      answerSeconds: s.answerSeconds === undefined ? DEFAULT_SETTINGS.answerSeconds : num(s.answerSeconds, `${where}: answerSeconds`),
    },
  };
}

/** Validerar inläst quiz-JSON. Kastar Error med svensk text vid fel. */
export function validateQuiz(json: unknown): Quiz {
  if (!isObj(json)) throw new Error('Quizet måste vara ett JSON-objekt');
  if (!Array.isArray(json.rounds) || json.rounds.length === 0) throw new Error('Quizet har inga rundor');
  return {
    id: str(json.id, 'Quizets id'),
    title: str(json.title, 'Quizets title'),
    rounds: json.rounds.map(validateRound),
  };
}
