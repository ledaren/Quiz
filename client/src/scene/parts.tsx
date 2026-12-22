import { createContext, useContext, type CSSProperties, type ReactNode } from 'react';
import type { PublicView } from '@julquiz/shared';
import { colorHex } from '../shared-ui';
import { MascotFigure } from '../mascots/MascotFigure';
import { fitText, type ResultRow } from '../resultRows';
import { LootLine, ResultPill } from '../rounds/ResultBoard';
import { boardDelay } from '../rounds/GrinchHeist';
import { moves, type At, type From } from './motion';
import { teamGap } from './place';

export type Tone = 'ok' | 'wrong' | 'wait' | 'neutral';
export type Mark = '✓' | '✗' | '½';
export interface SceneProps { view: PublicView; hold?: boolean }

export const u = (n: number) => `calc(var(--u) * ${Number(n.toFixed(3))})`;

/** Hur brett ett lagnamn får vara: det ska aldrig nå grannens. */
const NameWidth = createContext(18);

/** Rundans plats: ett eget lager över hela TV:n, 100 × 56,25 u mot nederkanten. Det krymps aldrig. */
export function SceneLayer({ view, children }: { view: PublicView; children: ReactNode }) {
  return (
    <div className={`rum rum-${view.roundType}`}>
      <NameWidth.Provider value={teamGap(view.teams.length) - 1}>{children}</NameWidth.Provider>
    </div>
  );
}

/**
 * Bubblans teckenstorlek. Luften på sidorna (.9em) räknas med: korta svar står på en rad,
 * och ett ord delas bara om det är längre än bubblan rymmer i den minsta storleken.
 */
function bubbleSize(text: string, width: number): number {
  const fits = (chars: number) => width / (chars * .6 + 1.8);
  const one = fits(text.length);
  const word = fits(Math.max(1, ...text.split(/[\s–-]+/).map(w => w.length)));
  const size = one >= 1.4 ? one : Math.max(1.3, fits(text.length / 1.7));
  return Math.max(1.05, Math.floor(Math.min(1.9, word, size) * 100) / 100);
}

/** En gissning får högst tre rader i bubblan. Mobilen tillåter 120 tecken. */
export const shorten = (text: string, width: number) => {
  const max = Math.floor((width / .63 - 3) * 1.7);
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
};

/** Pratbubblan ovanför ett lag. */
export function Bubble({ tone, mark, text, sub, width = 17 }: { tone: Tone; mark?: Mark; text: string; sub?: string; width?: number }) {
  return (
    <div className={`rum-bub rum-bub-${tone}`} style={{ maxWidth: u(width), fontSize: u(bubbleSize(mark ? `${mark} ${text}` : text, width)) }}>
      {mark && <b className="rum-mark">{mark} </b>}{text}
      {sub && <small>{sub}</small>}
    </div>
  );
}

/** Slutplatsen, och förra platsen om figuren ska glida därifrån. */
export const spot = (at: At, from?: At) => ({
  left: u(at.x - at.size / 2), bottom: u(at.bottom), width: u(at.size), '--size': u(at.size),
  ...(from && { '--dx': u(from.x - at.x), '--dy': u(at.bottom - from.bottom), '--ds': Number((from.size / at.size).toFixed(3)) }),
}) as CSSProperties;

/**
 * Ett lag på scenen. Yttersta rutan står på slutplatsen; from låter den glida dit från förra platsen.
 * base är det laget står bakom (till exempel ett podium) front det som ligger framför figuren (till exempel snö)
 * och barnen hamnar ovanför huvudet.
 */
export function SceneTeam({ team, at, from, mood, base, front, nameWidth, children }: {
  team: PublicView['teams'][number]; at: At; from?: From; mood?: 'cheer' | 'dim' | 'fallen'; base?: ReactNode; front?: ReactNode; nameWidth?: number; children?: ReactNode;
}) {
  const gap = useContext(NameWidth);
  const width = nameWidth ?? gap;
  const style = { ...spot(at, from), '--team': colorHex(team.color) } as CSSProperties;
  return (
    <div className={`rum-team${moves(from)}${mood === 'dim' ? ' rum-dim' : mood === 'fallen' ? ' rum-fallen' : ''}`} style={style}>
      <div className="rum-body">
        <div className={`rum-fig mf-live${mood === 'cheer' ? ' gala-cheer' : ''}`} aria-hidden><MascotFigure id={team.mascot ?? ""} /></div>
        {base}
      </div>
      {front}
      <b className="rum-name" style={{ maxWidth: u(width), fontSize: u(fitText(team.name, 1.75, width - 1.2, 1, .62, 1.1)) }}>{team.name}</b>
      {children && <div className="rum-over">{children}</div>}
    </div>
  );
}

/** Lagets poäng vid facit, med raden om Grinchen under. */
export function ScenePill({ view, row }: { view: PublicView; row: ResultRow }) {
  return (
    <div className={`rum-pill rb-${row.verdict}`}>
      <ResultPill view={view} row={row} delay={boardDelay(view.roundType)} />
      <LootLine view={view} row={row} />
    </div>
  );
}

/** Lagets svar som bubbla. Tecknet säger samma sak som färgen. */
export function verdictBubble(row: ResultRow): { tone: Tone; mark?: Mark; text: string; sub?: string } {
  const [tone, mark] = ({ right: ['ok', '✓'], half: ['ok', '½'], wrong: ['wrong', '✗'], none: ['neutral'], open: ['neutral'] } as Record<ResultRow['verdict'], [Tone, Mark?]>)[row.verdict];
  return { tone, ...(mark && { mark }), text: row.answer, ...(row.sub && { sub: row.sub }) };
}

/** Skylten med det rätta svaret. head är en egen rad ovanför. */
export function Sign({ head, kicker, title, sub, small }: { head?: ReactNode; kicker?: string; title: string; sub?: string; small?: boolean }) {
  // Två rader får vara lägre, så att skylten inte når ner till lagen.
  const one = fitText(title, small ? 2.6 : 4, 76, 1, .68);
  const size = Math.max(one, fitText(title, small ? 2.6 : 3.2, 76, 2, .68));
  return (
    <div className="rum-top">
      {head}
      {kicker && <p className="rum-kicker">{kicker}</p>}
      <div className="rum-sign" style={{ fontSize: u(size) }}>
        {title}
        {sub && <small>{sub}</small>}
      </div>
    </div>
  );
}

/** Trumvirveln före facit. */
export function Roll({ text = 'Och svaret är…' }: { text?: string }) {
  return (
    <div className="rum-top rum-roll" role="status">
      <h1 className="rum-title">{text}</h1>
      <div className="drum" aria-hidden />
    </div>
  );
}
