import { useRef, type CSSProperties } from 'react';
import type { PublicView } from '@julquiz/shared';
import { MascotFigure } from '../mascots/MascotFigure';
import { fitText } from '../resultRows';
import { colorHex, Qr, reducedMotion } from '../shared-ui';
import { Tree } from './Backdrop';
import { moves, useMoveFrom, type At, type From } from './motion';
import { spot, u } from './parts';
import { teamGap, teamXs } from './place';

/** Väntrummet: torget i julbyn. Byn ligger bakom snön och släden, skylten och lagen framför dem. */

function Cottage({ x, bottom, width, color }: { x: number; bottom: number; width: number; color: string }) {
  return (
    <svg className="rum-cottage" viewBox="0 0 170 130" style={{ left: u(x), bottom: u(bottom), width: u(width), height: u(width * 130 / 170) }}>
      <path d="M118 6h18v34h-18z" fill="#6d3b30" /><path d="M114 2h26v7h-26z" fill="#fffdf7" />
      <rect x="14" y="52" width="142" height="78" fill={color} />
      <rect x="68" y="80" width="34" height="50" fill="#2b1712" /><circle cx="94" cy="106" r="2.5" fill="#ffd35a" />
      {[24, 114].map(wx => (
        <g key={wx}>
          <rect x={wx} y="72" width="32" height="30" fill="#ffd35a" />
          <path d={`M${wx + 16} 72v30M${wx} 87h32`} stroke={color} strokeWidth="4" />
          <path d={`M${wx - 3} 102h38v5h-38z`} fill="#fffdf7" />
        </g>
      ))}
      <path d="M2 58 34 12h102l32 46Z" fill="#fffdf7" /><path d="M2 58h166l-2 6H4Z" fill="#c9dbe8" />
    </svg>
  );
}

/** Himlen, stugorna, granen, snön och gatlyktan. */
export function SquareBack() {
  return (
    <div className="rum rum-square-back" aria-hidden>
      <i className="rum-aurora" /><i className="rum-hills" />
      <Cottage x={1} bottom={11.5} width={17} color="#b5343f" />
      <Cottage x={16} bottom={13} width={12} color="#3f7fa0" />
      <Cottage x={71} bottom={13} width={12} color="#c98f33" />
      <Cottage x={88} bottom={11.5} width={14} color="#8a4a8f" />
      <i className="rum-tree-glow" /><Tree x={85.75} star />
      <div className="rum-floor rum-snow" />
      <svg className="rum-lantern" viewBox="0 0 40 160">
        <defs><radialGradient id="rum-lantern-glow"><stop offset="0" stopColor="#ffd35a" stopOpacity=".6" /><stop offset="1" stopColor="#ffd35a" stopOpacity="0" /></radialGradient></defs>
        <circle cx="20" cy="28" r="60" fill="url(#rum-lantern-glow)" />
        <path d="M17 44h6v116h-6z" fill="#26211f" /><path d="M8 12h24l-4 32H12z" fill="#ffd35a" /><path d="M4 12 20 0l16 12z" fill="#26211f" />
      </svg>
    </div>
  );
}

/** Bokstävernas bredd i em i Rammetto One, mätta i webbläsaren och avrundade uppåt. Koderna har varken I eller O. */
const LETTER_EM: Record<string, number> = {
  A: 1.04, B: .93, C: .75, D: .89, E: .7, F: .65, G: .85, H: .89, J: .78, K: .96, L: .65, M: 1.11,
  N: .9, P: .86, Q: .99, R: .94, S: .71, T: .8, U: .86, V: .9, W: 1.31, X: .94, Y: .84, Z: .91,
};

/** Rumskoden så stor den får plats på skyltens 22,5 u. .04 är bokstavsmellanrummet i .rum-code. */
const codeSize = (code: string) => Math.floor(10 * Math.min(5.7, 22.4 / [...code].reduce((sum, c) => sum + (LETTER_EM[c] ?? 1.31) + .04, 0))) / 10;

/** Adressen på en rad så länge den går att läsa från soffan, annars med /join på nästa rad. */
function addressSize(host: string): number {
  const one = 22 / ((host.length + 5) * .54);
  return one >= 1.4 ? Math.min(1.9, one) : fitText(`${host} /join`, 1.9, 22, 2);
}

/** Lagen som ska kliva in. Första gången torget ritas är known tomt: då står alla redan på plats. */
export const arrivals = (known: ReadonlySet<string> | undefined, ids: readonly string[]): string[] =>
  known ? ids.filter(id => !known.has(id)) : [];

/** Nya lag sedan förra ändringen. Svaret hålls kvar tills lagen ändras igen, så att en omritning inte bryter rörelsen. */
function useArrivals(ids: string[]): string[] {
  const seen = useRef<{ key: string; known: ReadonlySet<string>; fresh: string[] }>(undefined);
  const key = ids.join();
  if (seen.current?.key !== key) seen.current = { key, known: new Set(ids), fresh: arrivals(seen.current?.known, ids) };
  return seen.current.fresh;
}

function SquareTeam({ view, team, x, fresh }: { view: PublicView; team: PublicView['teams'][number]; x: number; fresh: boolean }) {
  const count = view.teams.length;
  const at: At = { x, bottom: 5.2, size: 14 };
  const moved = useMoveFrom(`torget/${view.code}/${team.id}`, count, at);
  const walksIn = fresh && !reducedMotion();
  // again: nästa flytt får då det andra animationsnamnet och startar om (se moves).
  const from: From | undefined = walksIn ? { ...at, x: 112, again: true } : moved;
  const width = teamGap(count) - 1;
  // Ett långt namn får två rader. De är lägre, så att skylten under laget ryms i bilden.
  const size = Math.max(fitText(team.name, 1.9, width - 2.6, 1, .62, 1.1), fitText(team.name, 1.5, width - 2.6, 2, .62, 1.1));
  return (
    <li className={`rum-team${moves(from)}${walksIn ? ' rum-arrives' : ''}${team.connected ? '' : ' rum-dim'}`} style={{ ...spot(at, from), '--team': colorHex(team.color) } as CSSProperties}>
      <div className="rum-body">
        <i className="rum-shade" />
        <div className="rum-fig mf-live" aria-hidden>{team.mascot ? <MascotFigure id={team.mascot} /> : <span className="rum-unknown">?</span>}</div>
      </div>
      <b className="rum-name" style={{ maxWidth: u(width), fontSize: u(size) }}>{team.name}</b>
    </li>
  );
}

/** Titeln, skylten med QR-koden och lagen i snön. */
export function SquareFront({ view, joinBase }: { view: PublicView; joinBase: string }) {
  const host = joinBase.replace(/^https?:\/\//, '');
  const xs = teamXs(view.teams.length);
  const fresh = useArrivals(view.teams.map(t => t.id));
  return (
    <div className="rum rum-square-front">
      <h1 className="rum-quiz-title" style={{ fontSize: u(fitText(view.quizTitle, 4.4, 92, 1, .8)) }}>{view.quizTitle}</h1>
      <i className="rum-post" style={{ left: u(29) }} /><i className="rum-post" style={{ left: u(68.8) }} />
      <section className="rum-board">
        <div className="rum-qr"><Qr text={`${joinBase}/join/${view.code}`} size={350} /></div>
        <div className="rum-join">
          <p>Skanna och var med!</p>
          <p className="rum-join-step">Eller gå till</p>
          <p className="rum-address" style={{ fontSize: u(addressSize(host)) }}>{host}<wbr />/join</p>
          <p className="rum-join-step">och skriv</p>
          <p className="rum-code" style={{ fontSize: u(codeSize(view.code)) }}>{view.code}</p>
        </div>
      </section>
      <i className="rum-snowcap" />
      {xs.length > 0
        ? <ul className="rum-square-teams">{view.teams.map((t, i) => <SquareTeam key={t.id} view={view} team={t} x={xs[i]!} fresh={fresh.includes(t.id)} />)}</ul>
        : <p className="rum-waiting">Väntar på lagen…<small>(högst 5 lag)</small></p>}
    </div>
  );
}
