import { type Ref, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { PublicView, TeamView } from '@julquiz/shared';
import { colorHex, fitName, reducedMotion } from '../shared-ui';
import { bulbAt, BULBS } from '../components/Festive';
import { fmtPts } from './Powerups';
import { unitWord } from '../taskText';

type Act = (action: Record<string, unknown>) => Promise<unknown>;
const nameOf = (v: PublicView, id?: string) => v.teams.find(t => t.id === id)?.name ?? '?';
/** De misstänkta lagen som text, "A, B och er" (me blir "er"). */
export function suspectsText(names: string[]): string {
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} och ${names[names.length - 1]}`;
}
const suspectNames = (v: PublicView, ids: string[] = [], me?: string) =>
  suspectsText([...ids.filter(id => id !== me).map(id => nameOf(v, id)), ...(me && ids.includes(me) ? ['er'] : [])]);

/** Lurviga tofsar runt huvudet (inte under luvan): spetsiga trianglar längs en ellips, omväxlande långa. */
function furTufts(cx: number, cy: number, rx: number, ry: number, from: number, to: number, step: number): string {
  const pt = (deg: number, r: number) => {
    const a = (deg * Math.PI) / 180;
    return `${(cx + Math.cos(a) * rx * r).toFixed(1)} ${(cy + Math.sin(a) * ry * r).toFixed(1)}`;
  };
  let d = '';
  for (let deg = from, i = 0; deg <= to; deg += step, i++) {
    const tip = i % 3 === 0 ? 1.2 : i % 3 === 1 ? 1.1 : 1.15;
    const lean = i % 2 ? 3 : -3;
    d += `M${pt(deg - step * 0.6, 0.9)} L${pt(deg + lean, tip)} L${pt(deg + step * 0.6, 0.9)} Z `;
  }
  return d;
}
const HEAD_FUR = furTufts(104, 140, 72, 64, -28, 208, 11);
const BODY_FUR = furTufts(104, 238, 96, 40, 192, 348, 10);
const BELLY_FUR = furTufts(104, 292, 84, 42, 12, 168, 13);

/** Ett smalt, lurvigt ben med spetsig tåsko (tån åt höger), från höften (hx, hy). side: vilket ben, för stegen i theme.css. */
function Leg({ hx, hy, side }: { hx: number; hy: number; side: 'l' | 'r' }) {
  const leg = `M${hx} ${hy} C${hx - 5} ${hy + 24} ${hx - 4} ${hy + 46} ${hx} ${hy + 66}`;
  const foot = `M${hx - 8} ${hy + 62} C${hx + 2} ${hy + 72} ${hx + 18} ${hy + 80} ${hx + 34} ${hy + 78} C${hx + 40} ${hy + 76} ${hx + 40} ${hy + 70} ${hx + 34} ${hy + 72} C${hx + 22} ${hy + 86} ${hx - 2} ${hy + 86} ${hx - 10} ${hy + 72} Z`;
  return (
    <g className={`grinch-leg grinch-leg-${side}`} style={{ transformOrigin: `${hx}px ${hy}px` }}>
      <path d={leg} stroke="#5A8226" strokeWidth="17" fill="none" strokeLinecap="round" />
      <path d={leg} stroke="#6E9A2F" strokeWidth="11" fill="none" strokeLinecap="round" />
      <path d={`M${hx - 7} ${hy + 20} l-6 -2 M${hx + 6} ${hy + 34} l6 -1 M${hx - 6} ${hy + 48} l-6 1`} stroke="#5A8226" strokeWidth="3" strokeLinecap="round" />
      <path d={foot} fill="#D4313F" stroke="#8E1D27" strokeWidth="3" strokeLinejoin="round" />
      <circle cx={hx + 38} cy={hy + 70} r="5" fill="#FFFDF7" />
    </g>
  );
}

/** Quizets egen julsura figur: grön och lurvig, med sned flin, tomteluva på sned och en stulen julklappssäck över axeln. */
/** full: hela kroppen med mage, ben och tåskor (entrén, där han tassar in); annars bara bysten. */
export function GrinchFigure({ className = '', heart = false, full = false }: { className?: string; heart?: boolean; full?: boolean }) {
  return (
    <svg className={`grinch-figure ${className}`} viewBox={full ? '-66 -14 276 420' : '-66 -14 276 258'} aria-hidden>
      {full && (
        <g className="grinch-lower">
          <Leg hx={82} hy={318} side="l" />
          <Leg hx={124} hy={318} side="r" />
          <path d={BELLY_FUR} fill="#5A8226" />
          <path d="M22 230 C10 280 34 330 104 332 C174 330 198 280 186 230 Z" fill="#6E9A2F" />
          <path d="M60 262 l-4 10 M92 284 l0 10 M132 268 l3 10 M150 300 l2 9 M74 306 l-2 9" stroke="#4E7420" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {/* säcken över axeln, med stulen julklapp och polkagris i öppningen */}
      <g className="grinch-sack">
        <path d="M26 30 L34 2 C36 -10 52 -10 53 2" stroke="#FFFDF7" strokeWidth="7" fill="none" strokeLinecap="round" />
        <path d="M26 30 L34 2 C36 -10 52 -10 53 2" stroke="#D4313F" strokeWidth="7" fill="none" strokeDasharray="5 5" />
        <g transform="rotate(-14 10 22)">
          <rect x="-2" y="8" width="24" height="22" rx="2" fill="#3FA46A" />
          <path d="M10 8 V30 M-2 19 H22" stroke="#F2B233" strokeWidth="4" />
          <path d="M10 8 C4 0 -2 2 2 7 Z M10 8 C16 0 22 2 18 7 Z" fill="#F2B233" />
        </g>
        <path d="M-6 40 C-2 26 34 22 44 34 C48 42 40 50 30 50 C14 52 -4 52 -6 40 Z" fill="#B07A40" stroke="#6E4520" strokeWidth="3" />
        <path d="M4 50 C6 62 8 72 6 80 L36 84 C32 72 32 60 34 48 Z" fill="#9C6A36" stroke="#6E4520" strokeWidth="3" />
        <path d="M2 64 C12 58 28 60 38 66" stroke="#E8D7A0" strokeWidth="6" fill="none" strokeLinecap="round" />
        <path d="M-50 176 C-68 128 -46 82 2 76 C26 72 44 80 52 96 C70 128 62 176 34 200 C4 222 -38 214 -50 176 Z" fill="#9C6A36" stroke="#6E4520" strokeWidth="3" />
        <path d="M-36 112 C-28 104 -14 100 -4 102 M-44 150 C-30 140 -12 138 4 142 M-30 186 C-14 180 4 182 18 190" stroke="#6E4520" strokeWidth="3" fill="none" opacity=".7" />
        <path d="M-26 126 l20 -5 l4 20 l-20 5 Z" fill="#C49A5C" stroke="#6E4520" strokeWidth="2" strokeDasharray="3 3" />
      </g>
      {/* axlar och kropp, lurviga */}
      <path d={BODY_FUR} fill="#5A8226" />
      <path d="M8 244 C12 214 52 198 104 200 C156 198 196 214 200 244 Z" fill="#6E9A2F" />
      {/* armen upp till säckens hals, och handen som håller i den */}
      <path d="M40 222 C8 196 -4 134 16 76" stroke="#5A8226" strokeWidth="26" fill="none" strokeLinecap="round" />
      <path d="M40 222 C8 196 -4 134 16 76" stroke="#6E9A2F" strokeWidth="19" fill="none" strokeLinecap="round" />
      <path d="M4 150 l-9 -2 M2 124 l-9 -4 M8 100 l-8 -6" stroke="#5A8226" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="18" cy="68" rx="16" ry="13" fill="#6E9A2F" stroke="#5A8226" strokeWidth="3" />
      <path d="M8 60 C4 66 6 74 12 76 M18 58 C14 64 16 74 22 76 M28 60 C24 66 26 74 31 74" stroke="#4E7420" strokeWidth="3" fill="none" strokeLinecap="round" />
      {/* luvan */}
      <path d="M58 62 C70 18 128 4 170 30 C182 38 188 54 184 70 C160 54 120 50 58 62 Z" fill="#D4313F" />
      <path d="M170 30 C186 40 196 60 190 86" stroke="#D4313F" strokeWidth="14" fill="none" strokeLinecap="round" />
      <circle cx="190" cy="92" r="12" fill="#FFFDF7" />
      {/* huvudet: tofsar runt om, sedan ansiktet */}
      <path d={HEAD_FUR} fill="#5A8226" />
      <path d="M48 84 C30 96 26 128 36 150 C28 156 30 166 40 164 C50 192 80 206 104 206 C134 206 162 190 170 160 C180 162 182 150 172 146 C182 122 176 96 160 84 C126 70 84 70 48 84 Z" fill="#6E9A2F" />
      {/* lurv i ansiktet: kinder, panna och haka */}
      <path d="M40 136 l10 4 M38 146 l11 2 M42 156 l10 0 M168 132 l-10 4 M170 142 l-11 2 M166 152 l-10 0 M90 196 l4 8 M104 198 l0 9 M118 196 l-4 8 M84 88 l4 7 M100 86 l1 8 M116 86 l-1 8 M130 88 l-3 7"
        stroke="#4E7420" strokeWidth="3" strokeLinecap="round" />
      <path d="M50 66 C90 50 150 50 190 70 L186 84 C146 66 94 66 54 82 Z" fill="#FFFDF7" />
      {/* ögonbryn och ögon */}
      {/* buskiga, sura ögonbryn */}
      <path d="M52 104 C66 96 84 98 98 112 C86 106 70 104 52 104 Z M110 112 C124 96 144 92 158 100 C142 100 126 104 110 112 Z"
        fill="#2E4413" stroke="#2E4413" strokeWidth="8" strokeLinejoin="round" />
      <path d="M58 100 l-2 -6 M70 97 l0 -6 M82 100 l2 -6 M128 98 l-2 -6 M140 95 l0 -6 M152 97 l2 -6" stroke="#2E4413" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="78" cy="124" rx="15" ry="10" fill="#F2D23A" />
      <ellipse cx="132" cy="122" rx="15" ry="10" fill="#F2D23A" />
      <circle cx="82" cy="125" r="5" fill="#B0161E" />
      <circle cx="136" cy="123" r="5" fill="#B0161E" />
      <path d="M62 118 C72 114 88 114 94 120 M116 118 C124 112 140 112 148 116" stroke="#5A8226" strokeWidth="5" fill="none" />
      {/* näsa och flin */}
      <path d="M100 132 C96 142 106 146 112 140" stroke="#2E4413" strokeWidth="4" fill="none" strokeLinecap="round" />
      {heart
        ? <path d="M70 160 C88 178 126 178 144 160" stroke="#2E4413" strokeWidth="6" fill="none" strokeLinecap="round" />
        : <path d="M58 150 C80 176 130 178 158 146 C140 160 96 166 58 150 Z" fill="#2E4413" />}
      {!heart && <path d="M80 160 L86 168 L92 162 L100 170 L108 163 L116 169 L124 161 L132 165" stroke="#F4F0C8" strokeWidth="3" fill="none" />}
      {/* hjärtat växer på bröstet, så att det inte täcker leendet */}
      {heart && <g transform="translate(40 34)"><path d="M100 196 C86 182 78 176 84 168 C90 162 98 166 100 172 C102 166 110 162 116 168 C122 176 114 182 100 196 Z" fill="#E43B5A" stroke="#FFFDF7" strokeWidth="2" className="grinch-heart" /></g>}
    </svg>
  );
}

/** Hur länge uppbyggnaden före Grinchens första entré pågår (s). Samma som LURK i client/scripts/make-sfx.mjs. */
const LURK_S = 5.5;
/** När lagnamnet stämplas in på TV:n vid första entrén, räknat från att Grinchen börjar smyga in (s). */
const STAMP_S = 6.2;
/** När mobilerna får Grinch-beskedet vid första entrén: först när stämpeln (0,5 s) har landat på TV:n. */
export const NOTE_AT_S = LURK_S + STAMP_S + 0.4;
/** När lamporna i julslingan slocknar (s), i den ordning OUT_ORDER anger. Samma tider som i make-sfx.mjs. */
const LIGHTS_OUT = [1.5, 1.72, 1.9, 2.05, 2.2, 2.32, 2.44, 2.55, 2.66, 2.76, 2.86, 2.95, 3.03, 3.1];
const OUT_ORDER = [5, 11, 2, 8, 0, 13, 6, 3, 10, 1, 12, 7, 4, 9];
const LURK_BULBS = ['#E8B04A', '#C8413B', '#3E8E5C', '#5B8BD4', '#D46FA8'];

/** Hur länge TV:ns senare entréer pågår. Den första, med reglerna, står kvar tills pausen slutar (eller någon klickar). */
const AGAIN_MS = 9000;

/**
 * Uppbyggnaden före första entrén: julslingan fladdrar och rummet mörknar, lamporna slocknar en efter en,
 * och i mörkret öppnas ett par gula ögon som spanar, blinkar och smalnar. Sedan kommer Grinchen.
 */
function GrinchLurk() {
  const sag = (x: number) => 8 + 22 * Math.sin((x / 1000) * Math.PI * 4) ** 2;
  const wire = Array.from({ length: 101 }, (_, i) => `${i === 0 ? 'M' : 'L'}${i * 10} ${sag(i * 10).toFixed(1)}`).join(' ');
  return (
    <>
      <div className="grinch-dim" aria-hidden />
      <svg className="grinch-lights" viewBox="0 0 1000 70" aria-hidden>
        <path d={wire} className="grinch-lights-wire" />
        {OUT_ORDER.map((_, i) => {
          const x = 30 + i * (940 / (OUT_ORDER.length - 1));
          const y = sag(x);
          const out = LIGHTS_OUT[OUT_ORDER.indexOf(i)];
          return (
            <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
              <rect x="-4" y="0" width="8" height="7" rx="1.5" fill="#3d4a3f" />
              <ellipse cx="0" cy="18" rx="7.5" ry="12" className="grinch-bulb"
                style={{ color: LURK_BULBS[i % LURK_BULBS.length], ['--k' as string]: (i * 7) % 5, ['--out' as string]: `${out}s` }} />
            </g>
          );
        })}
      </svg>
    </>
  );
}

/** Ett par gula ögon i mörkret, samma som Grinchens egna. look: vart pupillerna till sist stannar (viewBox-enheter). */
function GrinchEyes({ eyes, look }: { eyes?: Ref<SVGSVGElement>; look?: { x: number; y: number } }) {
  return (
    <svg ref={eyes} className="grinch-eyes" viewBox="0 0 160 50" aria-hidden
      style={look ? { ['--lx' as string]: `${look.x.toFixed(1)}px`, ['--ly' as string]: `${look.y.toFixed(1)}px` } : undefined}>
      <g className="grinch-eyes-lids">
        <ellipse cx="38" cy="25" rx="26" ry="16" fill="#F2D23A" />
        <ellipse cx="122" cy="25" rx="26" ry="16" fill="#F2D23A" />
        <g className="grinch-eyes-look">
          <circle cx="42" cy="26" r="8" fill="#B0161E" />
          <circle cx="126" cy="26" r="8" fill="#B0161E" />
        </g>
        <path d="M8 12 C24 4 50 6 66 20 M94 20 C110 6 136 4 152 12" stroke="#050905" strokeWidth="8" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
}

type Victim = { left: number; top: number; scale: number; look: { x: number; y: number }; row: HTMLElement };

/**
 * Var står Grinch-lagets rad i ställningen under entrén, och åt vilket håll ska ögonen titta för att se den?
 * Raden kopieras, så att den kan lysas upp ovanpå mörkret precis där den står.
 */
function findVictim(teamId: string, eyes: Element | null): Victim | undefined {
  const el = document.querySelector<HTMLElement>(`.standings [data-team="${CSS.escape(teamId)}"]`);
  const r = el?.getBoundingClientRect();
  if (!el || !r?.width || !el.offsetWidth) return undefined;
  const row = el.cloneNode(true) as HTMLElement;
  row.removeAttribute('aria-hidden');
  // Kopian står utanför ställningen: ta med radens uträknade stil (storlek, typsnitt, bakgrund), så att den ser likadan ut.
  const cs = getComputedStyle(el);
  for (const prop of Array.from(cs)) row.style.setProperty(prop, cs.getPropertyValue(prop));
  const look = { x: 0, y: 0 };
  const e = eyes?.getBoundingClientRect();
  if (e?.width) {
    const dx = r.left + r.width / 2 - (e.left + e.width / 2), dy = r.top + r.height / 2 - (e.top + e.height / 2);
    const len = Math.hypot(dx, dy) || 1;
    look.x = (10 * dx) / len;
    look.y = (6 * dy) / len;
  }
  return { left: r.left, top: r.top, scale: r.width / el.offsetWidth, look, row };
}

/** Grinch-lagets rad i ställningen, upplyst i mörkret när ögonen har hittat den. */
function GrinchSpot({ victim }: { victim: Victim }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const b = box.current;
    if (!b) return;
    b.replaceChildren(victim.row);
    return () => { b.replaceChildren(); };
  }, [victim]);
  return <div ref={box} className="grinch-spot" aria-hidden style={{ left: victim.left, top: victim.top, transform: `scale(${victim.scale})` }} />;
}

/**
 * TV:n: Grinchens entré i pausen. Första gången: julslingan fladdrar och slocknar, ögon i mörkret,
 * sedan smyger Grinchen in och reglerna står kvar tills quizmastern trycker Fortsätt. Senare pauser: en kortare entré som visar vilket lag som tar över.
 * onArrive: när Grinchen själv smyger in efter uppbyggnaden (TV:n spelar då grinch-ljudet).
 * onDismiss: när någon klickar bort scenen (TV:n tystar då entréns ljud).
 */
export function GrinchEntrance({ view, onArrive, onDismiss }: { view: PublicView; onArrive?: () => void; onDismiss?: () => void }) {
  const seen = useRef(view.grinch?.shows ?? 0);
  const [shown, setShown] = useState<{ teamId?: string; first: boolean; hidden: boolean; again: boolean; suspects: string[] }>();
  useEffect(() => {
    const g = view.grinch;
    if (!g || g.shows <= seen.current) {
      // Ångra tog tillbaka entrén: scenen försvinner, och nästa entré får spelas igen.
      seen.current = g?.shows ?? 0;
      if (!g) setShown(undefined);
      return;
    }
    seen.current = g.shows;
    if (!view.intermission) return; // Fortsätt utan entré: ingen scen
    setShown({ teamId: g.teamId, first: g.shows === 1, hidden: g.hidden, again: !!g.again, suspects: g.suspects ?? [] });
  }, [view.grinch, view.intermission]);
  const still = reducedMotion();
  const lurk = !!shown?.first && !still;
  // Ögonen letar längs ställningen och stannar på laget som ligger sist.
  const eyes = useRef<SVGSVGElement>(null);
  const [victim, setVictim] = useState<Victim>();
  useLayoutEffect(() => {
    setVictim(lurk && shown?.teamId ? findVictim(shown.teamId, eyes.current) : undefined);
  }, [lurk, shown]);
  useEffect(() => {
    if (!shown || shown.first) return;
    const t = setTimeout(() => setShown(undefined), AGAIN_MS);
    return () => clearTimeout(t);
  }, [shown]);
  const arrive = useRef(onArrive);
  arrive.current = onArrive;
  useEffect(() => {
    if (!shown?.first || still) return;
    const t = setTimeout(() => arrive.current?.(), LURK_S * 1000);
    return () => clearTimeout(t);
  }, [shown, still]);
  // Pausen tar slut: scenen försvinner med den.
  useEffect(() => { if (!view.intermission) setShown(undefined); }, [view.intermission]);
  if (!shown) return null;
  const team = view.teams.find(t => t.id === shown.teamId);
  const name = shown.hidden ? '???' : team?.name ?? '?';
  // Senare pauser: Grinchen byter lag, stannar kvar – eller gömmer sig i hemlighet bland lagen i nedre halvan.
  const kicker = shown.first ? 'Vem är det som smyger där…?' : shown.hidden ? 'Grinchen har bytt skepnad…' : shown.again ? 'Grinchen trivs där den är…' : 'Grinchen byter lag…';
  const title = shown.first ? 'Grinchen är här!' : shown.hidden ? 'Grinchen gömmer sig!' : shown.again ? 'Grinchen stannar kvar' : 'Grinchen tar över';
  return (
    <div className={`grinch-entrance${shown.first ? ' grinch-first' : ''}${still ? ' grinch-still' : ''}`} role="status"
      style={{ ['--team' as string]: shown.hidden ? 'var(--grinch-dark)' : colorHex(team?.color ?? ''), ['--wait' as string]: `${LURK_S}s`, ['--stamp' as string]: `${STAMP_S}s` }}
      onClick={() => { setShown(undefined); onDismiss?.(); }}>
      {lurk && <GrinchLurk />}
      <div className="grinch-dark" aria-hidden />
      {lurk && <GrinchEyes eyes={eyes} look={victim?.look} />}
      {lurk && victim && <GrinchSpot victim={victim} />}
      <GrinchFigure className="grinch-sneak" full />
      <div className="grinch-words">
        <p className="grinch-kicker">{kicker}</p>
        <p className="grinch-title">{title}</p>
        <p className="grinch-team" style={{ fontSize: fitName(name, 6, 44) }}>{name}</p>
        {shown.hidden && (
          <p className="grinch-suspects">
            Någon av <strong>{suspectsText(shown.suspects.map(id => nameOf(view, id)))}</strong> är Grinchen. Bara de själva vet vem – tills Grinchen slår till.
          </p>
        )}
        {shown.first && (
          // Hjärtat står inte här: det ska komma som en överraskning första gången det växer (banderollen vid facit förklarar).
          <ul className="grinch-rules">
            <li>Laget som ligger sist blir Grinchen fram till nästa paus.</li>
            <li>😈 En gång får Grinchen <strong>stjäla</strong>: välj ett lag före en låt och ta allt de får på den.</li>
          </ul>
        )}
      </div>
    </div>
  );
}

/** TV:n i en paus utan Grinch, fast det har funnits en: varför den inte kommer. */
export function GrinchAway({ view }: { view: PublicView }) {
  if (!view.grinchAway) return null;
  return (
    <div className="grinch-away" role="status">
      <GrinchFigure />
      <p>{view.grinchAway === 'final'
        ? 'Grinchen har gått hem – i finalen gäller bara kunskap.'
        : 'Alla ligger lika – Grinchen sover den här pausen. 😴'}</p>
    </div>
  );
}

/** TV:n under spelet: Grinchen kikar fram i hörnet med lagets namn. */
export function GrinchPeek({ view, inHead }: { view: PublicView; inHead?: boolean }) {
  const g = view.grinch;
  if (!g || view.final || view.intermission || view.phase === 'lobby' || view.phase === 'finished') return null;
  if (view.phase === 'revealed' && view.reveal?.grinch) return null; // banderollen vid facit berättar redan
  const team = view.teams.find(t => t.id === g.teamId);
  // Stölden är hemlig till facit: då saknas targetId, och TV:n säger bara att Grinchen har valt ett offer.
  const text = g.heart ? 'har fått ett hjärta' : g.steal?.current ? (g.steal.targetId ? `stjäl från ${nameOf(view, g.steal.targetId)}` : 'har valt ett offer…') : g.steal ? 'har stulit' : 'kan stjäla';
  // Hemlig Grinch: bara misstänkta lag, inget namn.
  const who = g.teamId ? team?.name ?? '?' : 'Grinchen';
  const hiding = !g.teamId && !g.steal?.current ? `gömmer sig bland ${suspectsText((g.suspects ?? []).map(id => nameOf(view, id)))}` : text;
  return (
    <div className={`grinch-peek${inHead ? ' grinch-peek-head' : ''}${g.heart ? ' grinch-peek-heart' : ''}`} style={{ ['--team' as string]: g.teamId ? colorHex(team?.color ?? '') : 'var(--grinch)' }}>
      <GrinchFigure heart={g.heart} />
      <span className="grinch-peek-text"><strong>{who}</strong> {g.teamId ? text : hiding}</span>
    </div>
  );
}

/** Grinchens långa, lurviga arm med en klohand, som sträcker sig in från vänster. */
function GrinchArm() {
  return (
    <svg className="grinch-arm" viewBox="0 0 600 120" preserveAspectRatio="xMaxYMid meet" aria-hidden>
      <path d="M-20 70 C160 58 330 74 492 60" stroke="#5A8226" strokeWidth="40" fill="none" strokeLinecap="round" />
      <path d="M-20 70 C160 58 330 74 492 60" stroke="#6E9A2F" strokeWidth="30" fill="none" strokeLinecap="round" />
      <path d="M60 50 l-8 -12 M130 48 l-6 -13 M200 52 l-4 -13 M270 54 l-6 -12 M340 52 l-4 -13 M410 48 l-6 -12 M95 88 l-6 12 M240 90 l-4 12 M380 86 l-6 12"
        stroke="#5A8226" strokeWidth="5" strokeLinecap="round" />
      <ellipse cx="510" cy="60" rx="30" ry="25" fill="#6E9A2F" stroke="#5A8226" strokeWidth="4" />
      {/* tre långa fingrar med krökta klor, och en tumme */}
      <path d="M528 44 C556 28 580 30 590 44 M532 60 C562 54 584 60 592 74 M526 76 C552 82 568 94 572 108 M498 40 C500 22 512 14 524 18"
        stroke="#5A8226" strokeWidth="13" fill="none" strokeLinecap="round" />
      <path d="M528 44 C556 28 580 30 590 44 M532 60 C562 54 584 60 592 74 M526 76 C552 82 568 94 572 108 M498 40 C500 22 512 14 524 18"
        stroke="#6E9A2F" strokeWidth="8" fill="none" strokeLinecap="round" />
      <path d="M590 44 l6 8 M592 74 l4 9 M572 108 l-2 9" stroke="#2E4413" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

/** Hur länge stöldscenen står på TV:n. */
const STEAL_MS = 5200;

/**
 * TV:n när Grinchen stjäl: en namnskylt med ett frågetecken står mitt på skärmen, en lurvig arm far in,
 * griper den och drar ut den ur bild (i takt med steal.wav). Stölden är hemlig: vilket lag det gäller visar sig vid facit.
 */
export function GrinchSteal({ view }: { view: PublicView }) {
  const seen = useRef(view.effect?.id);
  const [shown, setShown] = useState<{ teamId?: string }>();
  useEffect(() => {
    const e = view.effect;
    if (!e || e.id === seen.current) return;
    seen.current = e.id;
    if (e.kind !== 'steal') return;
    // teamId saknas när Grinchen är hemlig: då vet TV:n inte heller vem som stjäl.
    setShown({ teamId: e.teamId });
  }, [view.effect]);
  // Egen effekt: varje utsändning ger en ny view.effect, och dess städning fick timern att försvinna.
  useEffect(() => {
    if (!shown) return;
    const t = setTimeout(() => setShown(undefined), STEAL_MS);
    return () => clearTimeout(t);
  }, [shown]);
  if (!shown) return null;
  return (
    <div className={`grinch-steal${reducedMotion() ? ' grinch-still' : ''}`} role="status"
      style={{ ['--team' as string]: shown.teamId ? colorHex(view.teams.find(t => t.id === shown.teamId)?.color ?? '') : 'var(--grinch)' }}>
      <div className="grinch-steal-grab" aria-hidden>
        <span className="grinch-steal-tag grinch-steal-secret">?</span>
        <GrinchArm />
      </div>
      <div className="grinch-steal-words">
        <p className="grinch-steal-title">😈 {shown.teamId ? nameOf(view, shown.teamId) : 'Grinchen'} har valt ett offer…</p>
        <p className="grinch-steal-sub">{shown.teamId
          ? `Någon blir av med allt den får på den här ${unitWord(view.roundType, 'steal')}. Vem? Det visar sig vid facit.`
          : `Någon blir av med allt den får på den här ${unitWord(view.roundType, 'steal')}. Vem – och vem är Grinchen? Det visar sig vid facit.`}</p>
      </div>
    </div>
  );
}

/** Grinchens förebud på TV:n innan den har visat sig: julslingan fladdrar, ögon i ett hörn, en hand som plockar en lampa. */
export type OmenKind = 'flicker' | 'eyes' | 'hand';

/** Grinchen plockar högst så här många lampor ur slingan. */
const MAX_PLUCKED = 4;

/** Vilket förebud TV:n visar vid n:te facit (räknat från 1) – allt tydligare: fladder, ögon, sedan en hand varannan gång. */
export function omenAt(n: number): OmenKind | undefined {
  if (n === 2) return 'flicker';
  if (n === 3) return 'eyes';
  if (n >= 5 && n < 5 + 2 * MAX_PLUCKED && n % 2 === 1) return 'hand';
  return undefined;
}

/**
 * Förebudet vid det här facit, om det blir något. Räknas ur vyn, så att TV:n och mobilerna är överens om hur
 * länge svaret dröjer även när någon av dem har laddats om mitt i spelet.
 */
export function omenFor(view: Pick<PublicView, 'revealCount' | 'grinchShows' | 'final' | 'video'> & { teams: unknown[] }): OmenKind | undefined {
  if (view.grinchShows > 0 || view.final || view.teams.length < 2 || view.video) return undefined;
  return omenAt(view.revealCount);
}

/** Förebudet börjar en kort stund in i "Och svaret är…", när alla tittar på TV:n. */
export const OMEN_START_MS = 400;
const OMEN_MS: Record<OmenKind, number> = { flicker: 1800, eyes: 3000, hand: 2000 };

/** Hur länge "Och svaret är…" ska stå när ett förebud visas mitt i den: hela förebudet, och sedan facit. */
export const omenHoldMs = (kind: OmenKind | undefined, holdMs: number) => (kind ? Math.max(holdMs, OMEN_START_MS + OMEN_MS[kind]) : holdMs);

/**
 * Grinchens förebud innan den har visat sig första gången (med minst två lag, utanför finalen och utan video).
 * TV:n anropar atReveal vid varje nytt facit den ser hända. Förebudet börjar mitt i "Och svaret är…" (som
 * förlängs så att det hinns med), när alla tittar på TV:n. Varje förebud lämnar ett spår som ligger kvar
 * tills Grinchen kommer: fotspår längs nederkanten, och en grön tuss där en lampa plockats.
 */
export function useGrinchOmen(onOmen?: (kind: OmenKind) => void) {
  const pluckedRef = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [omen, setOmen] = useState<OmenKind>();
  const [plucked, setPlucked] = useState(0);
  const [traces, setTraces] = useState(0);
  const cb = useRef(onOmen);
  cb.current = onOmen;
  const stop = () => { timers.current.forEach(clearTimeout); timers.current = []; setOmen(undefined); };
  useEffect(() => stop, []);
  /** Ett nytt facit: vilket förebud som visas (det startar av sig självt), eller undefined. */
  const atReveal = (view: PublicView): OmenKind | undefined => {
    const kind = omenFor(view);
    if (!kind || reducedMotion() || (kind === 'hand' && pluckedRef.current >= MAX_PLUCKED)) return undefined;
    stop();
    timers.current.push(setTimeout(() => {
      if (kind === 'hand') setPlucked(pluckedRef.current += 1);
      setOmen(kind);
      setTraces(n => n + 1);
      cb.current?.(kind);
    }, OMEN_START_MS));
    timers.current.push(setTimeout(() => setOmen(undefined), OMEN_START_MS + OMEN_MS[kind]));
    return kind;
  };
  return { omen, plucked, traces, atReveal, cancel: stop };
}

/** TV:n: förebudet som pågår. Julslingans fladder och den plockade lampan ritas av Garland. */
export function GrinchOmen({ omen, plucked }: { omen?: OmenKind; plucked: number }) {
  if (omen === 'flicker') return <div className="grinch-omen-dim" aria-hidden />;
  if (omen === 'eyes') return <div className="grinch-omen-eyes" aria-hidden><GrinchEyes /></div>;
  if (omen !== 'hand') return null;
  const b = bulbAt(BULBS - plucked);
  return (
    <div className="grinch-omen-reach" aria-hidden>
      <div className="grinch-omen-arm" style={{ left: `${(b.x - 1.4).toFixed(2)}vw`, top: `${(b.y * 0.045 - 4).toFixed(2)}vw`, ['--from' as string]: `${(103 - b.x).toFixed(2)}vw` }}>
        <GrinchArm />
      </div>
    </div>
  );
}

/** Högst så här många fotspår längs nederkanten (två per förebud). */
const MAX_STEPS = 8;

/** Ett grönt tassavtryck: trampdyna, tre tår med klor, tårna åt vänster. */
function Footprint() {
  return (
    <svg viewBox="0 0 60 34" className="grinch-step-print">
      <path d="M56 17c0 6-6 10-14 10-6 0-11-2-14-5-2-2-2-8 0-10 3-3 8-5 14-5 8 0 14 4 14 10z" />
      <ellipse cx="17" cy="6.5" rx="5" ry="3.6" />
      <ellipse cx="14" cy="17" rx="5.5" ry="3.8" />
      <ellipse cx="17" cy="27.5" rx="5" ry="3.6" />
      <path d="M12.5 5.5 5 2.5M9 17H1M12.5 28.5 5 31.5" className="grinch-step-claw" />
    </svg>
  );
}

/**
 * TV:n: spåren efter Grinchens förebud ligger kvar tills Grinchen visar sig – gröna fotspår som smyger in
 * från högerkanten, två till för varje förebud. Den som missade själva förebudet ser spåren efteråt.
 */
export function GrinchTraces({ view, traces }: { view: PublicView; traces: number }) {
  if (!traces || view.grinchShows > 0 || view.standings) return null;
  const steps = Math.min(traces * 2, MAX_STEPS);
  return (
    <div className="grinch-steps" aria-hidden>
      {Array.from({ length: steps }, (_, i) => (
        <span key={i} className={`grinch-step${i % 2 ? ' grinch-step-alt' : ''}`}
          style={{ right: `${1.5 + i * 4.2}vw`, animationDelay: `${(i % 2) * 0.35}s` }}>
          <Footprint />
        </span>
      ))}
    </div>
  );
}

/** TV:n vid facit: vad Grinchen fick ihop på låten. */
/** Hur många mynt som flyger från det bestulna laget till Grinchens säck. */
const LOOT_COINS = 6;

/**
 * TV:n vid facit: vad Grinchen fick ihop på låten. Vid en stöld flyger mynt i en båge från det bestulna laget
 * in i Grinchens säck, och sedan poppar poängen upp vid Grinchen. Vid hjärtat slår det tre slag i takt med ljudet
 * och poängen stiger ur hjärtat.
 */
export function GrinchResult({ view }: { view: PublicView }) {
  const r = view.reveal?.grinch;
  const box = useRef<HTMLDivElement>(null);
  const from = useRef<HTMLElement>(null);
  const to = useRef<HTMLDivElement>(null);
  const [flight, setFlight] = useState<{ x: number; y: number; dx: number; dy: number }>();
  const show = !!r && view.phase === 'revealed';
  const stolen = show && !!r!.stolen;
  // Mät var det bestulna lagets namn och Grinchens säck står, så att mynten flyger mellan dem.
  useLayoutEffect(() => {
    if (!stolen || !box.current || !from.current || !to.current || reducedMotion()) { setFlight(undefined); return; }
    const b = box.current.getBoundingClientRect();
    const f = from.current.getBoundingClientRect();
    const t = to.current.getBoundingClientRect();
    const x = f.left + f.width / 2 - b.left, y = f.top + f.height / 2 - b.top;
    setFlight({ x, y, dx: t.left + t.width * 0.3 - b.left - x, dy: t.top + t.height * 0.55 - b.top - y });
  }, [stolen, r?.targetId, r?.stolen]);
  if (!show) return null;
  const who = nameOf(view, r!.teamId);
  const heart = r!.heart !== undefined;
  return (
    <div ref={box} className={`grinch-result${heart ? ' grinch-result-heart' : ''}${flight ? ' grinch-result-loot' : ''}`} role="status">
      <div ref={to} className="grinch-result-who">
        <GrinchFigure heart={heart} />
        {heart && <span className="grinch-pts grinch-pts-heart" aria-hidden>+{fmtPts(r!.heart!, false)}</span>}
        {flight && <span className="grinch-pts" aria-hidden>+{fmtPts(r!.stolen!, false)}</span>}
      </div>
      <p>
        {view.grinch?.unmasked && <span className="grinch-unmask">Det var <strong>{who}</strong> som var Grinchen! </span>}
        {heart ? <>Grinchen vann låten – och hjärtat växte tre storlekar! <strong>{who}</strong> får <em>{fmtPts(r!.heart!)}</em> extra och stjäl inte mer</>
          : r!.stolen ? <><strong>{who}</strong> stal <em>{fmtPts(r!.stolen, false)}</em> poäng från <strong ref={from} className="grinch-robbed-name">{nameOf(view, r!.targetId)}</strong></>
          : <><strong>{who}</strong> försökte stjäla från {nameOf(view, r!.targetId)} – men fick ingenting!</>}
      </p>
      {flight && Array.from({ length: LOOT_COINS }, (_, i) => (
        <span key={i} className="grinch-coin" aria-hidden
          style={{ left: flight.x, top: flight.y, ['--dx' as string]: `${flight.dx}px`, ['--dy' as string]: `${flight.dy}px`, ['--i' as string]: i }}>
          <span>★</span>
        </span>
      ))}
      {flight && <span className="grinch-minus" aria-hidden style={{ left: flight.x, top: flight.y }}>−{fmtPts(r!.stolen!, false)}</span>}
    </div>
  );
}

/**
 * Hur Grinchen stjäl, sagt direkt till Grinchen: knappen och vad den ger. I pausen (utan rundtyp) vet mobilen inte
 * vad nästa runda är, så där står det utan "låt" eller "fråga".
 */
export function grinchHow(t?: PublicView['roundType']): string {
  if (!t) return 'En gång före nästa paus: tryck på Stjäl-knappen i mobilen och välj ett lag – ni får allt de får den gången.';
  const u = unitWord(t, 'steal');
  return `En gång före nästa paus: tryck ”Stjäl på den här ${u}” och välj ett lag – ni får allt de får på ${u}.`;
}

/** Stöldvalet: laget med poängen och placeringen vid förra pausen ("Tomtarna · 31 p · leder"). */
export function stealLabel(name: string, at?: { score: number; place: number }): string {
  if (!at) return name;
  return `${name} · ${fmtPts(at.score, false)} p · ${at.place === 1 ? 'leder' : `${at.place}:${at.place === 2 ? 'a' : 'e'}`}`;
}

/** Mobilen: Grinchens läge för laget och stöldknappen. */
export function GrinchBar({ view, act }: { view: TeamView; act: Act }) {
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { setPicking(false); setError(''); }, [view.phase, view.itemNo]);
  const g = view.grinch;
  if (!g || view.final || view.phase === 'lobby' || view.phase === 'finished') return null;
  const me = view.me.id;
  const r = view.phase === 'revealed' ? view.reveal?.grinch : undefined;

  if (g.teamId !== me) {
    if (r?.targetId === me && r.stolen) return <p className="grinch-banner grinch-robbed">😈 Grinchen {nameOf(view, r.teamId)} stal {fmtPts(r.stolen, false)} poäng från er!</p>;
    // Stölden är hemlig till facit: alla andra lag vet bara att Grinchen har slagit till (och, om Grinchen är hemlig, inte ens vem).
    if (g.steal?.current && view.phase !== 'revealed') return <p className="grinch-banner grinch-robbed">😈 {g.teamId ? `Grinchen ${nameOf(view, g.teamId)}` : 'Grinchen'} har valt ett offer på den här {unitWord(view.roundType, 'steal')}… är det ni?</p>;
    if (g.hidden && view.phase !== 'revealed') return <p className="grinch-banner grinch-other">😈 Grinchen gömmer sig bland {suspectNames(view, g.suspects, me)}…</p>;
    return null;
  }
  // Hjärtat: hela beskedet vid facit där det växte, sedan bara en liten påminnelse.
  if (g.heart) return r?.heart
    ? <p className="grinch-banner grinch-banner-heart">💚 Ert hjärta har vuxit tre storlekar! Ni stjäl inte längre.</p>
    : <p className="grinch-banner grinch-banner-heart grinch-banner-small" aria-label="Grinchens hjärta har vuxit">💚</p>;
  if (r?.targetId) return <p className="grinch-banner">{r.stolen ? `😈 Ni stal ${fmtPts(r.stolen, false)} poäng från ${nameOf(view, r.targetId)}!` : `😈 ${nameOf(view, r.targetId)} fick inga poäng – stölden gick tomhänt.`}</p>;
  if (g.steal?.current) return <p className="grinch-banner">😈 Ni stjäl från {nameOf(view, g.steal.targetId)} på den här {unitWord(view.roundType, 'steal')} – det är hemligt tills facit.</p>;
  // Efter stölden: inte presens ("ni stjäl"), som om Grinchen stjäl igen.
  if (g.steal) return <p className="grinch-banner">😈 Stölden är gjord – ni kan inte stjäla mer före nästa paus.</p>;
  const steal = (targetId: string) => {
    setError('');
    act({ type: 'grinchSteal', targetId }).then(() => setPicking(false)).catch(e => setError((e as Error).message));
  };
  return (
    <section className="grinch-panel" aria-label="Grinchen">
      <div className="grinch-panel-head">
        <GrinchFigure />
        <div>
          <p className="grinch-panel-title">{g.hidden ? 'Ni är Grinchen – i hemlighet!' : 'Ni är Grinchen!'}</p>
          <p className="muted">{grinchHow(view.roundType)}{g.hidden ? ' Ingen vet att det är ni förrän facit.' : ''}</p>
        </div>
      </div>
      {g.lastChance && !picking && <p className="grinch-last">⏳ Sista chansen – nästa paus kommer efter den här {unitWord(view.roundType, 'steal')}!</p>}
      {g.canSteal && !picking && <button type="button" className="btn btn-grinch" onClick={() => setPicking(true)}>Stjäl på den här {unitWord(view.roundType, 'steal')} 😈</button>}
      {!g.canSteal && <p className="muted">Stölden väljs innan låten avgörs – vänta på nästa låt.</p>}
      {picking && (
        <div className="block-picker" role="group" aria-label="Välj lag att stjäla från">
          <p className="muted">Ni får allt laget får på den här {unitWord(view.roundType, 'steal')}, och de får inget. Får de inga poäng går ni tomhänta.{g.pauseStandings ? ' Poängen är från förra pausen.' : ''}</p>
          {view.teams.filter(t => t.id !== me).map(t => (
            <button key={t.id} type="button" className="btn" style={{ background: colorHex(t.color) }} onClick={() => steal(t.id)}>Stjäl från {stealLabel(t.name, g.pauseStandings?.[t.id])}</button>
          ))}
          <button type="button" className="btn btn-quiet" onClick={() => setPicking(false)}>Avbryt</button>
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}

/**
 * Ska mobilen vänta med Grinch-beskedet tills Grinchen syns på TV:n? Bara vid första entrén, när mobilen
 * själv såg den släppas in (inte om sidan laddades efteråt), och inte utan rörelse (då hoppar TV:n över uppbyggnaden).
 */
export function holdGrinchNote(showsAtLoad: number, shows: number | undefined, still: boolean): boolean {
  return shows === 1 && showsAtLoad < 1 && !still;
}

/** Hur länge Grinch-lagets mobil visar Grinchen när namnet har stämplats in på TV:n; de andra mobilerna tonar bara upp. */
const PHONE_ME_MS = 4000;
const PHONE_LIFT_MS = 900;

/**
 * Mobilen vid första entrén: mörkret och ett par gula ögon, samtidigt som på TV:n. Alla lag ser exakt samma sak,
 * så ingen vet vem det blir förrän namnet står på TV:n.
 */
function PhoneDark({ lift = false }: { lift?: boolean }) {
  return (
    <div className={`phone-dark${lift ? ' phone-dark-lift' : ''}`} aria-hidden>
      <GrinchEyes />
      <p className="phone-dark-text">Titta på TV:n…</p>
    </div>
  );
}

/** Mobilen i pausen: blev laget Grinchen? Vid första entrén först när lagnamnet har stämplats in på TV:n. */
export function GrinchPauseNote({ view }: { view: TeamView }) {
  const g = view.grinch;
  const atLoad = useRef(g?.shows ?? 0);
  const hold = holdGrinchNote(atLoad.current, g?.shows, reducedMotion());
  const mine = !!g && g.teamId === view.me.id;
  const mineRef = useRef(mine);
  mineRef.current = mine;
  const [waited, setWaited] = useState(false);
  const [lift, setLift] = useState(false);
  useEffect(() => {
    setWaited(false); // Ångra och nytt insläpp: vänta igen
    setLift(false);
    if (!hold) return;
    const t = setTimeout(() => {
      setWaited(true);
      setLift(true);
      // Grinch-laget känner det i handen (där mobilen kan vibrera).
      if (mineRef.current) navigator.vibrate?.([90, 60, 90, 60, 400]);
    }, NOTE_AT_S * 1000);
    const u = setTimeout(() => setLift(false), NOTE_AT_S * 1000 + (mineRef.current ? PHONE_ME_MS : PHONE_LIFT_MS));
    return () => { clearTimeout(t); clearTimeout(u); };
  }, [hold]);
  if (!g || !view.intermission) return null;
  if (hold && !waited) return <PhoneDark />;
  const overlay = lift && (mine
    ? (
      <div className="phone-grinch-me" role="status">
        <GrinchFigure />
        <p className="phone-grinch-me-title">Ni är Grinchen!</p>
      </div>
    )
    : <PhoneDark lift />);
  const rule = 'En gång före nästa paus kan Grinchen ta allt ett lag får på en låt.';
  return <>{overlay}{mine
    ? <p className="grinch-banner">{g.hidden
      ? `😈 Ni är Grinchen – i hemlighet! Ingen annan vet. ${grinchHow()}`
      : `😈 Ni är Grinchen! ${grinchHow()}`}</p>
    : (
      <p className="grinch-banner grinch-other">
        {g.hidden ? `😈 Grinchen gömmer sig bland ${suspectNames(view, g.suspects, view.me.id)}…` : `😈 Grinchen är ${nameOf(view, g.teamId)}.`}
        <span className="grinch-other-rule">{rule}</span>
      </p>
    )}</>;
}
