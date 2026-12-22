import { type ReactNode, type Ref, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { PublicView, TeamView } from '@julquiz/shared';
import { colorHex, fitName, reducedMotion, TeamDot } from '../shared-ui';
import type { Cue } from '../sfx';
import { BULB_COLORS, PLUCK_ORDER, bulbAt } from '../components/Festive';
import { GrinchArm, GrinchFigure } from './GrinchFigure';
import { HEART_MS } from './GrinchHeist';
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
const AGAIN_MS = 7500;

/**
 * TV:n: ett Grinch-ögonblick. Tar hela skärmen några sekunder och försvinner sedan helt; under spelet står
 * ingen Grinch-skylt kvar. Figuren, en rubrik som stämplas in, och det som hör till.
 */
function GrinchScene({ title, children, className = '', onClick, heart = false, out }: {
  title: string; children?: ReactNode; className?: string; onClick?: () => void; heart?: boolean; /** När scenen tonar ut (ms) */ out?: number;
}) {
  return (
    <div className={`grinch-scene ${className}${reducedMotion() ? ' grinch-still' : ''}`} role="status" onClick={onClick}
      style={out ? { ['--out' as string]: `${out}ms` } : undefined}>
      <GrinchFigure className="grinch-scene-figure" heart={heart} />
      <p className="grinch-scene-title">{title}</p>
      {children}
    </div>
  );
}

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
  // Den uträknade textfyllningen är en fast färg som annars skulle ärvas av text med egen färg.
  row.style.setProperty('-webkit-text-fill-color', 'currentcolor');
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
 * sedan smyger Grinchen in och reglerna står kvar tills quizmastern trycker Fortsätt. Senare pauser: några sekunders
 * helskärm som säger att någon har blivit Grinchen – med de misstänkta lagen, lika stora och i samma ordning, när den är hemlig.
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
  const close = () => { setShown(undefined); onDismiss?.(); };
  if (!shown.first) {
    const teams = (shown.hidden ? shown.suspects : [shown.teamId]).flatMap(id => view.teams.filter(t => t.id === id));
    return (
      <GrinchScene className="grinch-scene-again" onClick={close}
        title={!shown.hidden && shown.again ? 'Grinchen stannar kvar!' : 'Någon har blivit Grinchen!'}>
        <p className="grinch-scene-text">{shown.hidden ? 'Det är ett av de här lagen:' : shown.again ? 'Det är fortfarande' : 'Det är'}</p>
        <ul className="grinch-cards">
          {teams.map(t => <li key={t.id}><TeamDot team={t} /> {t.name}</li>)}
        </ul>
        {shown.hidden && <p className="grinch-scene-text">Vem? Det är hemligt.</p>}
      </GrinchScene>
    );
  }
  const name = team?.name ?? '?';
  return (
    <div className={`grinch-entrance grinch-first${still ? ' grinch-still' : ''}`} role="status"
      style={{ ['--team' as string]: colorHex(team?.color ?? ''), ['--wait' as string]: `${LURK_S}s`, ['--stamp' as string]: `${STAMP_S}s` }}
      onClick={close}>
      {lurk && <GrinchLurk />}
      <div className="grinch-dark" aria-hidden />
      {lurk && <GrinchEyes eyes={eyes} look={victim?.look} />}
      {lurk && victim && <GrinchSpot victim={victim} />}
      <GrinchFigure className="grinch-sneak" full />
      <div className="grinch-words">
        <p className="grinch-kicker">Vem är det som smyger där…?</p>
        <p className="grinch-title">Grinchen är här!</p>
        <p className="grinch-team" style={{ fontSize: fitName(name, 6, 44) }}>{name}</p>
        {/* Hjärtat står inte här: det ska komma som en överraskning första gången det växer (raden vid facit förklarar). */}
        <ul className="grinch-rules">
          <li>Laget som ligger sist blir Grinchen fram till nästa paus.</li>
          <li>😈 En gång får Grinchen <strong>stjäla</strong>: välj ett lag före en låt och ta allt de får på den.</li>
        </ul>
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

/** Hur länge stöldscenen står på TV:n. Kortare medan lagen svarar: då täcker den frågan och klockan går. */
export const stealMs = (phase: PublicView['phase']) => (phase === 'answering' ? 3200 : 5000);

/**
 * TV:n när Grinchen stjäl: en namnskylt med ett frågetecken står mitt på skärmen, en lurvig arm far in,
 * griper den och drar ut den ur bild (i takt med steal.wav). Stölden är hemlig: vilket lag det gäller visar sig vid facit.
 */
export function GrinchSteal({ view }: { view: PublicView }) {
  const seen = useRef(view.effect?.id);
  // Hur länge den visas; 0 = syns inte.
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const e = view.effect;
    if (!e || e.id === seen.current) return;
    seen.current = e.id;
    if (e.kind === 'steal') setShown(stealMs(view.phase));
  }, [view.effect]);
  // Egen effekt: varje utsändning ger en ny view.effect, och dess städning fick timern att försvinna.
  useEffect(() => {
    if (!shown) return;
    const t = setTimeout(() => setShown(0), shown);
    return () => clearTimeout(t);
  }, [shown]);
  if (!shown) return null;
  return (
    <div className={`grinch-scene grinch-steal${reducedMotion() ? ' grinch-still' : ''}`} role="status" style={{ ['--out' as string]: `${shown - 500}ms` }}>
      <div className="grinch-steal-top" aria-hidden>
        <GrinchFigure className="grinch-scene-figure" />
        <div className="grinch-steal-grab">
          <span className="grinch-steal-tag">?</span>
          <GrinchArm />
        </div>
      </div>
      <div className="grinch-steal-words">
        <p className="grinch-scene-title">Grinchen har valt ett offer!</p>
        <p className="grinch-scene-text">Vem? Det visar sig vid facit.</p>
      </div>
    </div>
  );
}

/**
 * Grinchens förebud på TV:n innan den har visat sig. flicker: lamporna slocknar en efter en, och i mörkret skymtar
 * något två gånger (den första gången ska folk haja till, men inte kunna säga vad de såg). eyes: ögon som tittar fram
 * ur ett mörkt hörn. hand: en hand som smyger fram och skruvar loss en lampa.
 */
export type OmenKind = 'flicker' | 'eyes' | 'hand';

/** Grinchen plockar högst så här många lampor ur slingan. */
const MAX_PLUCKED = PLUCK_ORDER.length;

/** Vilket förebud TV:n visar vid n:te facit (räknat från 1) – allt tydligare: mörker, ögon, sedan en hand varannan gång. */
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
const OMEN_MS: Record<OmenKind, number> = { flicker: 5200, eyes: 4600, hand: 3600 };

/** Hur länge "Och svaret är…" ska stå när ett förebud visas mitt i den: hela förebudet, och sedan facit. */
export const omenHoldMs = (kind: OmenKind | undefined, holdMs: number) => (kind ? Math.max(holdMs, OMEN_START_MS + OMEN_MS[kind]) : holdMs);

/**
 * Grinchens förebud innan den har visat sig första gången (med minst två lag, utanför finalen och utan video).
 * TV:n anropar atReveal vid varje nytt facit den ser hända. Förebudet börjar mitt i "Och svaret är…" (som
 * förlängs så att det hinns med), när alla tittar på TV:n. Varje förebud lämnar ett spår som ligger kvar
 * tills Grinchen kommer: snöiga fotspår längs nederkanten, och en grön tuss där en lampa plockats.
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
  // Skuggan skymtar först långt bort och sedan nära. Helt svart: luvan och säcken kan lika gärna vara tomtens.
  if (omen === 'flicker') return (
    <div className="omen-dark" aria-hidden>
      <div className="omen-dark-room" />
      <div className="omen-flash omen-flash-far"><GrinchFigure full className="omen-shadow" /></div>
      <div className="omen-flash omen-flash-near"><GrinchFigure full className="omen-shadow" /></div>
    </div>
  );
  if (omen === 'eyes') return <div className="grinch-omen-eyes" aria-hidden><GrinchEyes /></div>;
  if (omen !== 'hand') return null;
  const b = bulbAt(PLUCK_ORDER[plucked - 1]);
  return (
    <div className="grinch-omen-reach" aria-hidden>
      <div className="grinch-omen-arm" style={{ left: `${(b.x - 1.4).toFixed(2)}vw`, top: `${(b.y * 0.045 - 4).toFixed(2)}vw`, ['--from' as string]: `${(103 - b.x).toFixed(2)}vw` }}>
        <GrinchArm />
        {/* Lampan följer med i handen när den lossnat. */}
        <i className="omen-bulb" style={{ background: BULB_COLORS[PLUCK_ORDER[plucked - 1] % BULB_COLORS.length] }} />
      </div>
    </div>
  );
}

/** Så många fotspår lämnar varje förebud, och så många får det plats längs nederkanten. */
const STEPS = 3, MAX_STEPS = 15;

/** Ett avtryck av en snöig, hårig fot med långa tår, på väg åt vänster, med lite snö som rasat av bredvid. */
function Footprint() {
  return (
    <svg viewBox="0 0 90 40" className="grinch-step-print">
      <path d="M86 21c0 6-5 10-12 10-8 0-13-4-21-4-9 0-14 5-22 4-7-1-9-7-8-13 1-7 6-11 13-11 9 0 14 4 22 4 7 0 10-3 17-2 7 1 11 6 11 12z" />
      <path d="M22 11C15 4 7 3 4 6c-2 3 3 6 9 8zM19 18C11 15 3 16 2 20c0 4 8 4 16 3zM21 27c-7 1-13 5-12 8 2 3 9 1 15-3z" />
      <path d="M40 35l3-2 2 3-3 1zM62 5l3-1 1 3-3 1zM74 35l2-1 2 2-3 1zM30 3l2-1 1 2-2 1z" />
    </svg>
  );
}

/**
 * TV:n: spåren efter Grinchens förebud ligger kvar tills Grinchen visar sig – snöiga fotspår som smyger in
 * från högerkanten, ett steg i taget, och kommer längre in för varje förebud. Den som missade själva förebudet ser spåren.
 */
export function GrinchTraces({ view, traces }: { view: PublicView; traces: number }) {
  if (!traces || view.grinchShows > 0 || view.standings) return null;
  const steps = Math.min(traces * STEPS, MAX_STEPS);
  return (
    <div className="grinch-steps" aria-hidden>
      {Array.from({ length: steps }, (_, i) => (
        // De första stegen tas i mörkret och syns när lamporna tänds igen; de andra ett i taget när förebudet är över.
        <span key={i} className={`grinch-step${i % 2 ? ' grinch-step-alt' : ''}`}
          style={{ right: `${(1 + i * 5.2).toFixed(1)}vw`, animationDelay: `${(i < STEPS ? 3.5 : 2.6) + (i % STEPS) * 0.4}s` }}>
          <Footprint />
        </span>
      ))}
    </div>
  );
}

/** Hur länge TV:n visar vem som var Grinchen innan resultattavlan kommer. */
export const UNVEIL_MS = 4000;

const ROLL_MS = 1500;
/** Väntan före facit, i ms. Tidslinjen visar lagens gissningar under tiden, och de ska hinna ses. */
export const rollFor = (roundType: PublicView['roundType']): number => (roundType === 'timeline' ? 3500 : ROLL_MS);

/**
 * Hur länge facit väntar efter att quizmastern tryckt: först "Och svaret är…" (med trumvirvel, eller så länge ett
 * förebud pågår), sedan Grinchens helskärm om den slog till på låten. TV:n och mobilerna räknar likadant, så att mobilen aldrig berättar före TV:n.
 */
export function facitWait(cues: readonly Cue[], view: Pick<PublicView, 'reveal' | 'roundType'>, rollMs: number, omen?: OmenKind): { roll: number; unveil: number } {
  const revealed = cues.includes('tada') || cues.includes('nobody');
  // Tidslinjen visar alltid lagens gissningar före facit, även på låtarna som inte får trumvirvel.
  const holds = cues.includes('drumroll') || (revealed && view.roundType === 'timeline');
  // Förebudet skymmer lagens gissningar på tidslinjen, så de får stå kvar en stund efter det.
  const extra = holds && omen ? rollMs - ROLL_MS : 0;
  const roll = holds || (revealed && omen) ? omenHoldMs(omen, holds ? rollMs : 0) + extra : 0;
  return { roll, unveil: revealed && view.reveal?.grinch?.targetId ? UNVEIL_MS : 0 };
}

/**
 * TV:n vid facit, före resultattavlan: vem som var Grinchen och vem den gick på. Svaret har inte visats än, så
 * om stölden gav något sägs inte här – det visar armen på tavlan.
 */
export function GrinchUnveil({ view }: { view: PublicView }) {
  const r = view.reveal?.grinch;
  if (!r?.targetId) return null;
  const victim = nameOf(view, r.targetId);
  return (
    <GrinchScene className="grinch-scene-unveil" title={`${nameOf(view, r.teamId)} ${view.grinch?.unmasked ? 'var Grinchen!' : 'slog till!'}`}>
      <p className="grinch-scene-text">Offret är <strong>{victim}</strong>. Finns det några poäng att ta?</p>
    </GrinchScene>
  );
}

/** TV:n när Grinchens hjärta växer, en stund efter att resultattavlan visat att laget vann låten ensamt. */
export function GrinchHeartScene({ view }: { view: PublicView }) {
  const r = view.reveal?.grinch;
  if (r?.heart === undefined) return null;
  const who = nameOf(view, r.teamId);
  return (
    <GrinchScene heart className="grinch-scene-heart" title="Grinchens hjärta växer!" out={HEART_MS - 500}>
      <p className="grinch-scene-text">{view.grinch?.unmasked ? <>Det var <strong>{who}</strong> som var Grinchen. De</> : <strong>{who}</strong>} vann låten ensamma:
        {' '}<strong>dubbla poäng</strong>, och de stjäl inte mer.</p>
    </GrinchScene>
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
export function GrinchBar({ view, act, waiting = false }: { view: TeamView; act: Act; /** TV:n har inte visat facit än */ waiting?: boolean }) {
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { setPicking(false); setError(''); }, [view.phase, view.itemNo]);
  const g = view.grinch;
  if (!g || waiting || view.final || view.phase === 'lobby' || view.phase === 'finished') return null;
  const me = view.me.id;
  const r = view.phase === 'revealed' ? view.reveal?.grinch : undefined;

  if (g.teamId !== me) {
    if (r?.targetId === me && r.stolen) return <p className="grinch-banner grinch-robbed" role="status"><GrinchFigure />Grinchen {nameOf(view, r.teamId)} stal {fmtPts(r.stolen, false)} poäng från er!</p>;
    // Stölden är hemlig till facit: alla andra lag vet bara att Grinchen har slagit till (och, om Grinchen är hemlig, inte ens vem).
    if (g.steal?.current && view.phase !== 'revealed') return <p className="grinch-banner grinch-robbed"><GrinchFigure />{g.teamId ? `Grinchen ${nameOf(view, g.teamId)}` : 'Grinchen'} har valt ett offer på den här {unitWord(view.roundType, 'steal')}… är det ni?</p>;
    if (g.hidden && view.phase !== 'revealed') return <p className="grinch-banner grinch-other"><GrinchFigure />Grinchen gömmer sig bland {suspectNames(view, g.suspects, me)}…</p>;
    return null;
  }
  // Hjärtat: hela beskedet vid facit där det växte, sedan bara en liten påminnelse.
  if (g.heart) return r?.heart
    ? <p className="grinch-banner grinch-banner-heart"><GrinchFigure heart />Ert hjärta har vuxit tre storlekar! Ni stjäl inte längre.</p>
    : <p className="grinch-banner grinch-banner-heart grinch-banner-small" aria-label="Grinchens hjärta har vuxit">💚</p>;
  if (r?.targetId) return <p className="grinch-banner"><GrinchFigure />{r.stolen ? `Ni stal ${fmtPts(r.stolen, false)} poäng från ${nameOf(view, r.targetId)}!` : `${nameOf(view, r.targetId)} fick inga poäng – stölden gick tomhänt.`}</p>;
  if (g.steal?.current) return <p className="grinch-banner"><GrinchFigure />Ni stjäl från {nameOf(view, g.steal.targetId)} på den här {unitWord(view.roundType, 'steal')} – det är hemligt tills facit.</p>;
  // Efter stölden: inte presens ("ni stjäl"), som om Grinchen stjäl igen.
  if (g.steal) return <p className="grinch-banner"><GrinchFigure />Stölden är gjord – ni kan inte stjäla mer före nästa paus.</p>;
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
      {g.canSteal && !picking && <button type="button" className="btn btn-grinch" onClick={() => setPicking(true)}>Stjäl på den här {unitWord(view.roundType, 'steal')}</button>}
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
