import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { PublicView } from '@julquiz/shared';
import { Sleigh } from '../components/Sleigh';
import { colorHex } from '../shared-ui';
import { fitBlock, fitText, resultRows, type ResultRow } from '../resultRows';
import { clueStepPoints } from '../rounds/TeamRound';
import { lastClueWarning } from '../taskText';
import { Backdrop } from './Backdrop';
import { moves, useMoveFrom, type At, type From } from './motion';
import { Bubble, Roll, ScenePill, SceneTeam, Sign, u, type SceneProps } from './parts';
import { groupSpots } from './place';
import { clearRide, houseXs, landings } from './village';

type Team = PublicView['teams'][number];

const ROOF = 14.2;
const HOUSE_W = 17;
const SLEIGH_W = 30;
const SLEIGH_Y = 26;
/** Vid facit landar släden lite lägre, så att poängen på kälken går fri från resmålets skylt. */
const SLEIGH_Y_FACIT = 22;
/** Så högt upp på kälken sitter lagen när skylten ”Inget svar” ska synas under dem. */
const SEAT_UP = 2.4;
/** Lagen på taken är mindre än på kälken, så att deras bubblor går fria från släden ovanför. */
const ROOF_MAX = 8.5;
/** Plats för främre radens poäng när två rader lag jublar på samma tak. */
const CROWD_LIFT = 2.9;
const RIDER = 6.4;
const SEAT = 4.6;
/** Vid facit sitter de som aldrig gissade glesare, så att deras poäng får plats. */
const SEAT_FACIT = 8.5;
const ROPE = 1.5;
/** Så långt utanför bilden renarna får nosa när släden är långt bort i byn. */
const NOSE_OUT = 4;
const FASADER = ['#b5343f', '#c98f33', '#3f7fa0', '#8a4a8f', '#4a9160'];

/** Ett hus med ledtrådens värde på taket. */
function House({ x, points, color }: { x: number; points: number; color: string }) {
  return (
    <svg className="rum-house" viewBox="0 0 170 102" style={{ left: u(x - HOUSE_W / 2), width: u(HOUSE_W) }} aria-hidden>
      <rect x="14" y="40" width="142" height="62" fill={color} />
      <rect x="69" y="58" width="32" height="44" fill="#2b1712" />
      {[26, 114].map(wx => (
        <g key={wx}>
          <rect x={wx} y="56" width="30" height="26" fill="#ffd35a" />
          <path d={`M${wx + 15} 56v26M${wx} 69h30`} stroke={color} strokeWidth="4" />
        </g>
      ))}
      <path d="M2 46 32 2h106l30 44Z" fill="#fffdf7" />
      <path d="M2 46h166l-2 5H4Z" fill="#c9dbe8" />
      <rect x="46" y="11" width="78" height="30" rx="8" fill="#23784f" />
      <text x="85" y="34" textAnchor="middle" className="rum-house-points">{points} p</text>
    </svg>
  );
}

/** Släden med kälken bakom. Kälken har en plats per lag, och laget som bromsar lämnar sin plats tom. */
function Ride({ at, y, from, sled, label }: { at: number; y: number; from?: From; sled: number; label?: string }) {
  const width = sled + ROPE + SLEIGH_W;
  const style = {
    left: u(at - sled / 2), width: u(width), bottom: u(y),
    // Från kälkens framkant: vid facit blir kälken kortare, men släden sitter kvar på samma ställe.
    ...(from && { '--dx': u(from.x + from.size / 2 - at - sled / 2), '--dy': u(y - from.bottom), '--ds': 1 }),
  } as CSSProperties;
  return (
    <div className={`rum-ride${moves(from)}`} style={style} aria-hidden>
      <i className={`rum-sled${label ? ' rum-sled-sign' : ''}`} style={{ width: u(sled) }}>{label}</i>
      <i className="rum-rope" style={{ left: u(sled - .6), width: u(ROPE + 3) }} />
      <div className="rum-sleigh" style={{ width: u(SLEIGH_W) }}><Sleigh driver="quizmaster" /></div>
    </div>
  );
}

/** Kälkens mitt: över husen i tur och ordning, men aldrig så långt att släden försvinner ur bilden. */
function rideAt(houses: number[], step: number, sled: number, facit?: { riders: number; roofs: { x: number; half: number }[] }) {
  const lo = 1 + sled / 2;
  const hi = 100 + NOSE_OUT - SLEIGH_W - ROPE - sled / 2;
  const last = houses.length - 1;
  const first = Math.min(Math.max(houses[0] ?? 50, lo), hi);
  const end = Math.min(Math.max(houses[last] ?? 50, lo), hi);
  const x = last > 0 ? first + (end - first) * Math.min(step, last) / last : first;
  return facit ? clearRide(Math.min(Math.max(x, lo), hi), facit.riders, SEAT_FACIT, facit.roofs, lo, hi) : x;
}

/** Vart är vi på väg: vilka lag som drar i bromsen och på hur många poäng, men inte vad de gissade. */
function Brakes({ view }: { view: PublicView }) {
  const steps = view.clueGuessSteps ?? {};
  const seen = useRef<Set<string> | null>(null);
  const [banner, setBanner] = useState<{ id: string; n: number } | null>(null);
  const key = `${view.roundNo}-${view.itemNo}`;
  const lastKey = useRef(key);
  useEffect(() => {
    const ids = Object.keys(steps);
    // Första visningen (eller nytt resmål): ingen skylt för lag som redan har bromsat.
    if (!seen.current || lastKey.current !== key) { seen.current = new Set(ids); lastKey.current = key; return; }
    const fresh = ids.filter(id => !seen.current!.has(id));
    fresh.forEach(id => seen.current!.add(id));
    if (!fresh.length) return;
    setBanner(b => ({ id: fresh[fresh.length - 1]!, n: (b?.n ?? 0) + 1 }));
  }, [steps, key]);
  useEffect(() => {
    if (!banner) return;
    const t = setTimeout(() => setBanner(null), 3000);
    return () => clearTimeout(t);
  }, [banner]);
  const who = banner && view.teams.find(t => t.id === banner.id);
  if (!who) return null;
  const text = `${who.name} drog i bromsen på ${clueStepPoints(view, steps[who.id]!)} p!`;
  return (
    <p key={banner!.n} className="brake-banner rum-brake" role="status" style={{ ['--team' as string]: colorHex(who.color), fontSize: u(fitText(text, 2.2, 84, 1, .7)) }}>
      {text}
    </p>
  );
}

/** Så högt får ledtrådens text bli: rutan ska sluta ovanför släden och lagen på kälken. */
const CLUE_H = 10.9;

/** Ledtråden, stor och ensam. Var i resan vi är står i rubrikraden, så att hela rutan är till för texten. Har den en bild står bilden bredvid, eller ensam om texten saknas. */
function Clue({ view }: { view: PublicView }) {
  const step = view.clueStep ?? 0;
  const text = (view.clues ?? [])[step] ?? '';
  const image = view.clueImages?.[step] ?? undefined;
  const warning = lastClueWarning(view);
  return (
    <div className="rum-top rum-clue">
      {warning ? <p className="rum-clue-head rum-clue-last" role="status">{warning}</p>
        : <p className="rum-clue-head">Ledtråd {step + 1} av {view.clueCount} · {view.cluePointsNow} p</p>}
      <div className="rum-clue-row" key={`${view.itemNo}-${step}`}>
        {text && <div className="rum-clue-box">
          <p className="rum-clue-text" style={{ fontSize: u(fitBlock(text, 3.6, image ? 60 : 84, CLUE_H)) }}>{text}</p>
        </div>}
        {image && <img className="rum-clue-image" src={image} alt={`Bild till ledtråd ${step + 1}`} />}
      </div>
    </div>
  );
}

/** Ett lag i byn: på kälken, på taket eller i snön. */
function Villager({ view, team, at, step, where, row, roofWidth, shared }: {
  view: PublicView; team: Team; at: At; step: number; where: 'sled' | 'roof' | 'snow'; row?: ResultRow; roofWidth: number;
  /** Flera lag på taket: bubblan är gemensam och ritas av scenen. Vid facit säger skylten redan svaret. */
  shared: boolean;
}) {
  const from = useMoveFrom(`${view.roundNo}-${view.itemNo}-${team.id}`, step, at);
  if (where === 'snow' && row) {
    const sign = `✗ ${team.name}: ${row.answer}`;
    return (
      <div className={from ? 'rum-falling' : undefined}>
        <SceneTeam team={team} at={at} from={from} mood="fallen"
          front={<>
            <i className="rum-drift" aria-hidden />
            <b className="rum-snow-sign" style={{ fontSize: u(fitText(sign, 1.7, 12.5, 2, .6, 1.05)) }}><span aria-hidden>✗ </span>{team.name}: {row.answer}</b>
          </>}>
          <ScenePill view={view} row={row} />
        </SceneTeam>
      </div>
    );
  }
  const marker = where === 'sled' ? 'rum-trailer-team' : 'rum-roof-team';
  return (
    <div className={`${marker}${row && shared ? ' rum-crowd' : ''}`}>
      <SceneTeam team={team} at={at} from={from} mood={row?.verdict === 'right' ? 'cheer' : undefined}>
        {row ? <>
          {where === 'roof' && !shared && <Bubble tone="ok" mark="✓" text={row.answer} width={roofWidth} />}
          <ScenePill view={view} row={row} />
        </> : where === 'roof' && !shared && <Bubble tone="ok" text="Gissat ✓" width={roofWidth} />}
      </SceneTeam>
    </div>
  );
}

/** Vart är vi på väg: Quizmastern kör släden över en by, ett hus per ledtråd, med lagen på kälken bakom. */
export function JourneyScene({ view, hold }: SceneProps) {
  const reveal = !hold && view.phase === 'revealed' ? view.reveal : undefined;
  const rows = reveal ? resultRows(view) : [];
  const clueStep = view.clueStep ?? 0;
  const count = Math.max(view.clueCount ?? 0, (view.clues ?? []).length, 1);
  const houses = houseXs(count);
  const steps = view.clueGuessSteps ?? {};
  const guesses = reveal?.clueGuesses ?? {};

  // Vid facit ligger de som gissat fel i snön. Ett lag utan gissning i facit har aldrig lämnat kälken.
  const where = (t: Team): 'sled' | 'roof' | 'snow' => {
    const g = reveal ? guesses[t.id] : undefined;
    if (reveal) return !g ? 'sled' : g.verdict === 'right' ? 'roof' : 'snow';
    return steps[t.id] !== undefined ? 'roof' : 'sled';
  };
  const stepOf = (t: Team) => reveal ? guesses[t.id]?.step ?? steps[t.id] ?? 0 : steps[t.id] ?? 0;

  const riders = view.teams.filter(t => where(t) === 'sled');
  const seat = reveal ? SEAT_FACIT : SEAT;
  const seats = reveal ? Math.max(riders.length, 1) : view.teams.length;
  const sled = (seats - 1) * seat + RIDER + 2;
  const rideY = reveal ? SLEIGH_Y_FACIT : SLEIGH_Y;
  const cheering = houses.map((x, i) => ({ x, n: view.teams.filter(t => where(t) === 'roof' && Math.min(stepOf(t), count - 1) === i).length })).filter(h => h.n);
  const rideX = rideAt(houses, clueStep, sled, reveal && {
    riders: riders.length, roofs: cheering.map(h => ({ x: h.x, half: h.n > 1 ? Math.min(h.n, 3) * Math.min(ROOF_MAX, 19 / Math.min(h.n, 3)) / 2 : 5 })),
  });
  const rideFrom = useMoveFrom(`${view.roundNo}-${view.itemNo}-sleigh`, reveal ? clueStep + .5 : clueStep, { x: rideX, bottom: rideY, size: sled });

  // Taken: alla lag som står på samma tak delar på det.
  const roofs = new Map<number, Team[]>();
  // Lagen som ramlar landar i den ordning lagen står i, var och en från sitt eget tak.
  const fallen = view.teams.filter(t => where(t) === 'snow');
  const landed = landings(fallen.map(t => houses[Math.min(stepOf(t), count - 1)]!));

  const places = view.teams.map((t, i) => {
    const w = where(t);
    if (w === 'sled') {
      const k = reveal ? riders.indexOf(t) : i;
      return { w, at: { x: rideX - sled / 2 + 1 + RIDER / 2 + k * seat, bottom: rideY + (reveal ? SEAT_UP : 1.2), size: RIDER }, step: reveal ? 20 : clueStep };
    }
    if (w === 'snow') return { w, at: { x: landed[fallen.indexOf(t)]!, bottom: -.9, size: 14 }, step: 20 };
    const s = Math.min(stepOf(t), count - 1);
    const on = roofs.get(s) ?? [];
    on.push(t);
    roofs.set(s, on);
    return { w, at: { x: 0, bottom: ROOF, size: 0 }, step: reveal ? 20 : 10, roof: s };
  });
  // Platserna på taken räknas när alla som står där är kända.
  const roofWidth = new Map<number, number>();
  const shared: { x: number; bottom: number }[] = [];
  const robbed = reveal?.grinch?.targetId;
  for (const [s, on] of roofs) {
    // Laget som Grinchen tog från står längst bak, där raden om stölden får plats ovanför.
    if (on.length > 1) on.sort((a, b) => Number(a.id === robbed) - Number(b.id === robbed));
    const spots = groupSpots(houses[s]!, on.length, 19, ROOF_MAX, reveal ? CROWD_LIFT : undefined);
    // Bubblorna får lika mycket plats som lagen bredvid varandra på taket.
    roofWidth.set(s, on.length > 1 ? Math.min(ROOF_MAX, 19 / Math.min(on.length, 3)) - .4 : 11);
    on.forEach((t, k) => {
      const p = places[view.teams.indexOf(t)]!;
      p.at = { x: spots[k]!.x, bottom: ROOF + spots[k]!.rise, size: spots[k]!.size };
    });
    if (on.length > 1) shared.push({ x: houses[s]!, bottom: ROOF + Math.max(...spots.map(p => p.rise + p.size)) + .4 });
  }

  return (
    <>
      <Backdrop type="journey" />
      {houses.map((x, i) => <House key={i} x={x} points={clueStepPoints(view, i)} color={FASADER[i % FASADER.length]!} />)}
      {reveal ? <Sign kicker="Vi är framme i" title={reveal.title} />
        : hold ? <Roll />
        : <><Clue view={view} /><Brakes view={view} /></>}
      <Ride at={rideX} y={rideY} from={rideFrom} sled={sled} label={reveal && riders.length ? 'Inget svar' : undefined} />
      {view.teams.map((t, i) => {
        const p = places[i]!;
        const roof = 'roof' in p ? p.roof : undefined;
        return <Villager key={t.id} view={view} team={t} at={p.at} step={p.step} where={p.w} row={rows[i]}
          roofWidth={roof !== undefined ? roofWidth.get(roof)! : 10} shared={roof !== undefined && roofs.get(roof)!.length > 1} />;
      })}
      {!reveal && shared.map(b => (
        <div key={b.x} className="rum-shared" style={{ left: u(b.x), bottom: u(b.bottom) }}><Bubble tone="ok" text="Gissat ✓" width={11} /></div>
      ))}
    </>
  );
}
