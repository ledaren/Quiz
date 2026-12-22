import { itemNet, type PublicView } from '@julquiz/shared';
import { clueStepPoints } from './rounds/TeamRound';
import { symbolFor } from './rounds/choices';
import { fmtPts } from './rounds/Powerups';
import { secs } from './rounds/Snippet';
import { yearWinLabel } from './taskText';

export type Verdict = 'right' | 'half' | 'wrong' | 'none';
type Mark = '✓' | '½' | '✗' | '';

/** Ett lags rad på resultattavlan: vad laget svarade, om det var rätt och vad det gav. */
export interface ResultRow {
  teamId: string;
  verdict: Verdict;
  /** Lagets svar. Tomt svar skrivs ut ("Inget svar"), så att ingen tror att det försvann. */
  answer: string;
  /** Flera frågor i samma låt: ett svar per fråga, med bock eller kryss. */
  parts?: { mark: Mark; text: string }[];
  /** Liten rad under svaret: "efter 3 s", "2 år fel". */
  sub?: string;
  /** Pillret längst ut. `struck` är poängen som Grinchen tog. */
  pill: { text: string; struck?: string; label: string; loot?: true };
  /** Pillret innan Grinchen har varit framme: det laget själv fick. Saknas när Grinchen inte rörde laget. */
  before?: ResultRow['pill'];
  /** Grinchens rad längst ner: hos det bestulna laget, eller hos Grinchen själv när hjärtat växte. */
  grinch?: { text: string; heart: boolean };
}

const MARK: Record<Verdict, string> = { right: '✓', half: '½', wrong: '✗', none: '' };
const WORD: Record<Verdict, string> = { right: 'rätt', half: 'halvrätt', wrong: 'fel', none: 'inget svar' };

/**
 * "✓ +3", "½ +1,5", "✗ 0". Har Grinchen tagit poängen står de överstrukna med det laget fick kvar bredvid,
 * och Grinchens eget lag får hela summan med bytet eller hjärtat inräknat.
 */
export function resultPill(view: PublicView, teamId: string, verdict: Verdict): ResultRow['pill'] {
  const own = view.reveal?.points?.[teamId] ?? 0;
  const penalty = view.reveal?.penalties?.[teamId];
  const { stolen, loot, heart } = itemNet(view.reveal?.grinch, teamId, own);
  if (loot || heart) {
    const sum = own + (penalty ?? 0) + loot + heart;
    const total = sum ? fmtPts(sum) : '0';
    return { text: total, loot: true, label: `${total} poäng, varav ${fmtPts(loot || heart, false)} ${loot ? 'stulna' : 'för hjärtat'}` };
  }
  if (penalty) return { text: `✗ ${fmtPts(penalty)}`, label: `fel, ${fmtPts(penalty)} poäng` };
  if (stolen) {
    const left = own - stolen;
    const text = left ? fmtPts(left) : '0';
    return { text, struck: fmtPts(own), label: `${fmtPts(own)} poäng, Grinchen tog ${fmtPts(stolen, false)}, kvar ${fmtPts(left, false)}` };
  }
  const joker = own > 0 && view.jokers.includes(teamId) && !view.final ? ' 🃏' : '';
  const pts = own ? fmtPts(own) : '0';
  return { text: `${MARK[verdict]} ${pts}${joker}`.trim(), label: `${WORD[verdict]}, ${pts} poäng${joker ? ' med joker' : ''}` };
}

/** Pillret innan Grinchen varit framme, för lagen den rör. */
function pillBefore(view: PublicView, teamId: string, verdict: Verdict): ResultRow['pill'] | undefined {
  const n = itemNet(view.reveal?.grinch, teamId, 0);
  if (!view.reveal || !(n.stolen || n.loot || n.heart)) return undefined;
  return resultPill({ ...view, reveal: { ...view.reveal, grinch: undefined } }, teamId, verdict);
}

/** Raden om Grinchen på resultattavlan, hos laget den gäller. */
export function grinchLine(view: PublicView, teamId: string): ResultRow['grinch'] {
  const g = view.reveal?.grinch;
  if (!g) return undefined;
  const who = view.teams.find(t => t.id === g.teamId)?.name ?? '?';
  const unmasked = !!view.grinch?.unmasked;
  if (g.heart !== undefined && g.teamId === teamId) {
    return { text: `${unmasked ? `Det var ${who} som var Grinchen! ` : ''}Grinchens hjärta växte: ${fmtPts(g.heart)} p extra. De stjäl inte mer.`, heart: true };
  }
  if (g.targetId !== teamId) return undefined;
  const did = g.stolen ? `tog ${fmtPts(g.stolen, false)} poäng.` : 'försökte stjäla, men här fanns inga poäng att ta.';
  return { text: unmasked ? `Det var ${who} som var Grinchen! De ${did}` : `Grinchen ${who} ${did}`, heart: false };
}

/** Svaret på den aktuella frågan (Låt + följdfrågor) innan låtens facit: rätt eller fel, poängen kommer efter låtens sista fråga. */
export function questionRows(view: PublicView): ResultRow[] {
  const qr = view.questionReveal;
  const q = view.questions?.find(x => x.id === qr?.questionId);
  if (!qr) return [];
  return view.teams.map(t => {
    const pick = qr.picks[t.id];
    const verdict: Verdict = pick === undefined ? 'none' : pick === qr.answer ? 'right' : 'wrong';
    return { teamId: t.id, verdict, answer: pick === undefined ? 'Inget svar' : `${q ? symbolFor(q, pick) : ''} ${pick}`.trim(), pill: { text: MARK[verdict] || '–', label: WORD[verdict] } };
  });
}

/** Alla lags rader vid facit, i lagens egen ordning: samma lag står på samma plats hela kvällen. */
export function resultRows(view: PublicView): ResultRow[] {
  const r = view.reveal;
  if (!r) return [];
  const qs = view.questions ?? [];
  return view.teams.map(({ id }): ResultRow => {
    const pts = r.points?.[id] ?? 0;
    const row = (verdict: Verdict, answer: string, more: Partial<ResultRow> = {}): ResultRow => ({ teamId: id, verdict, answer, pill: resultPill(view, id, verdict), before: pillBefore(view, id, verdict), grinch: grinchLine(view, id), ...more });
    switch (view.roundType) {
      case 'intro':
        if (r.winners.includes(id)) return row('right', view.buzzArtist ? 'Tog titeln och artisten' : 'Buzzade och tog den');
        if (view.lockedOut.includes(id) || r.penalties?.[id]) return row('wrong', 'Buzzade fel');
        return row('none', 'Buzzade inte');
      case 'snippet':
      case 'journey': {
        const g = r.clueGuesses?.[id];
        if (!g) return row('none', 'Ingen gissning');
        const sub = view.roundType === 'snippet' ? `efter ${secs(view.snippetSteps?.[g.step] ?? 0)}` : `ledtråd ${g.step + 1} · ${clueStepPoints(view, g.step)} p`;
        return row(g.verdict === 'right' ? 'right' : 'wrong', g.text, { sub });
      }
      case 'timeline':
        if (r.placements?.[id] === undefined) return row('none', 'Inget svar');
        return r.winners.includes(id) ? row('right', 'Rätt plats') : row('wrong', 'Fel plats');
      case 'nearYear': {
        const guess = r.answers[id];
        if (guess === undefined) return row('none', 'Ingen gissning');
        const off = guess === r.year ? '' : `${Math.abs(guess - r.year)} år fel`;
        const best = guess === r.year || r.closest?.includes(id) ? yearWinLabel(guess, r.year) : '';
        return row(pts ? 'right' : 'wrong', String(guess), { sub: [best, off].filter(Boolean).join(' ') });
      }
      case 'sack': {
        const q = qs[0];
        const pick = q && r.texts?.[id]?.[q.id];
        const s = view.sack?.[id];
        const verdict: Verdict = !pick ? 'none' : pick === r.questionAnswers?.[q.id] ? 'right' : 'wrong';
        const pot = s?.status === 'bust' ? 0 : s?.pot ?? 0;
        // Säcken betalas ut när den tas hem, så pillret visar vad som ligger i den.
        // Har Grinchen rört poängen är det den uträkningen som gäller; säcken är då det som stod där innan.
        const touched = !!pillBefore(view, id, verdict);
        return row(verdict, pick ? `${symbolFor(q, pick)} ${pick}` : 'Inget svar', {
          [touched ? 'before' : 'pill']: { text: `${fmtPts(pot, false)} p`, label: `${WORD[verdict]}, ${fmtPts(pot, false)} poäng i säcken` },
        });
      }
      default: {
        const single = qs.length <= 1;
        const judged = qs.map(q => {
          const text = r.texts?.[id]?.[q.id]?.trim();
          const j = r.judgments?.[id]?.[q.id];
          const v: Verdict = !text ? 'none' : j === 'half' ? 'half' : j === 'right' || (view.roundType === 'questions' && text === r.questionAnswers?.[q.id]) ? 'right' : 'wrong';
          // Följdfrågorna: svaren har redan visats ett i taget, så här räcker bocken eller krysset.
          if (view.roundType === 'questions' && !single) return { v, text: '' };
          return { v, text: text ? (view.roundType === 'questions' ? `${symbolFor(q, text)} ${text}`.trim() : text) : single ? 'Inget svar' : '–' };
        });
        if (single) return row(judged[0]?.v ?? 'none', judged[0]?.text ?? 'Inget svar');
        if (judged.every(j => j.v === 'none')) return row('none', 'Inget svar');
        const verdict: Verdict = judged.some(j => j.v === 'right' || j.v === 'half') ? 'right' : 'wrong';
        const n = judged.filter(j => j.v === 'right').length;
        return row(verdict, `${n} av ${judged.length} rätt`, {
          parts: judged.map(j => ({ mark: (MARK[j.v] || '✗') as Mark, text: j.text })),
          ...(r.fullHouse?.includes(id) ? { sub: '🎉 Fullt hus!' } : {}),
        });
      }
    }
  });
}

/**
 * Teckenstorlek (i tavlans enhet --u) som får plats på `width` enheter: det längsta ordet ryms alltid på en rad,
 * och texten får högst `lines` rader. Figtree är ungefär 0,58 em bred per tecken, Rammetto One 0,8.
 */
export function fitText(text: string, max: number, width: number, lines = 2, em = 0.58, min = 1.3): number {
  const longest = Math.max(1, ...text.split(/[\s–-]+/).map(w => w.length));
  const byWord = width / (longest * em);
  // Raderna fylls sällan helt, så räkna med 85 %.
  const byLength = (width * lines * 0.85) / (Math.max(1, text.length) * em);
  const one = text.length * em * max <= width ? max : byLength;
  return Number(Math.max(min, Math.min(max, byWord, one)).toFixed(2));
}

/**
 * Största teckenstorleken där hela stycket ryms på både bredden och höjden (i --u). Raderna bryts ord för ord,
 * som på skärmen, så att en ruta aldrig växer ner över det som ligger under. Rammetto One är ungefär 0,7 em per tecken.
 */
export function fitBlock(text: string, max: number, width: number, height: number, em = .7, line = 1.15, min = 1.6): number {
  const words = text.split(/\s+/).map(w => w.length);
  const fits = (size: number) => {
    const room = width / (size * em);
    let rows = 1;
    let row = 0;
    for (const w of words) {
      if (w > room) return false;
      if (row && row + 1 + w > room) { rows++; row = w; } else row += (row ? 1 : 0) + w;
    }
    return rows * size * line <= height;
  };
  for (let size = max; size > min; size = Number((size - .05).toFixed(2))) if (fits(size)) return size;
  return min;
}

/** Rundans namn i resans rubrikrad, i em: högst 18 tecken i full storlek ryms bredvid raden om ledtråden, längre namn krymper. */
export const headTitleEm = (title: string): number => 1.35 * Math.min(1, 18 / Math.max(1, title.length));
