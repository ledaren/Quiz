import { useEffect, useRef, useState } from 'react';
import { POWERUP_KINDS, type PowerupKind, type PublicView, type TeamView } from '@julquiz/shared';
import { CardFace } from '../components/CardFace';
import { colorHex } from '../shared-ui';
import { nextUnit, unitWord } from '../taskText';

type Act = (action: Record<string, unknown>) => Promise<unknown>;

export const LABEL: Record<PowerupKind, string> = { joker: 'Joker', fifty: '50/50' };
const HELP: Record<PowerupKind, string> = {
  joker: 'Dubbla poäng på {joker}',
  fifty: 'En hemlig ledtråd på den här {fifty}',
};

/** Förklaringen av power-ups som lagen ser i lobbyn. */
export const POWERUP_INTRO: [PowerupKind, string][] = [
  ['joker', 'Dubbla poäng på en låt. Ta den innan låten börjar: när rundan presenteras eller när facit visas.'],
  ['fifty', 'En hemlig ledtråd: rätt decennium, två svarsalternativ eller begynnelsebokstäver.'],
];

/** Poäng med svensk decimal och tecken, t.ex. "+2,5" eller "−3". */
export function fmtPts(n: number, sign = true): string {
  const abs = Math.abs(n).toLocaleString('sv-SE');
  if (!sign) return n < 0 ? `−${abs}` : abs;
  return n < 0 ? `−${abs}` : `+${abs}`;
}

const nameOf = (v: PublicView, id?: string) => v.teams.find(t => t.id === id)?.name ?? '?';

/** Vad en joker som tas nu gäller: "första låten" i rundintrot, annars "nästa låt". */
const jokerTarget = (v: Pick<PublicView, 'phase' | 'roundType'>) =>
  v.phase === 'roundIntro' ? `första ${unitWord(v.roundType, 'first')}` : nextUnit(v.roundType);

/** Lagets joker i ord: den som gäller nu, eller den som väntar på nästa låt. */
export function jokerStatus(v: Pick<PublicView, 'phase' | 'roundType' | 'jokers' | 'nextJokers' | 'final'>, teamId: string): string | undefined {
  if (v.phase === 'lobby' || v.phase === 'finished' || v.final) return undefined;
  if (v.nextJokers.includes(teamId)) return `Joker på ${nextUnit(v.roundType)} – dubbla poäng`;
  if (!v.jokers.includes(teamId)) return undefined;
  if (v.phase === 'roundIntro') return `Joker på ${jokerTarget(v)} – dubbla poäng`;
  const here = v.roundType === 'journey' ? 'det här resmålet' : `den här ${unitWord(v.roundType, 'first')}`;
  return `Joker på ${here} – dubbla poäng`;
}

/** Överst i mobilen: om laget kör joker. */
export function PowerupStatus({ view }: { view: TeamView }) {
  const text = jokerStatus(view, view.me.id);
  return text ? <p className="joker-on">🃏 {text}</p> : null;
}

/** Rundans ord i texten: "låten", "frågan", "bilden" eller "ledtråden" (i flervalet gäller 50/50 bara frågan som visas). */
const perQuestion = (view: Pick<PublicView, 'phase' | 'roundType'>, text: string) =>
  text.replace('{joker}', jokerTarget(view)).replace('{fifty}', unitWord(view.roundType, 'fifty'));

const CONFIRM: Record<PowerupKind, string> = {
  joker: 'Använda jokern på {joker}? Ni får dubbla poäng där, och valet går inte att ångra.',
  fifty: 'Använda 50/50 på den här {fifty}? Bara ni ser ledtråden.',
};

const noCards = (v: TeamView) => v.phase === 'lobby' || v.phase === 'finished' || v.roundType === 'final';
const cardsOf = (v: TeamView) => v.powerups[v.me.id] ?? { joker: 0, fifty: 0 };

/** Kortet laget kan spela just nu. Jokern tas mellan låtarna och 50/50 under dem, så det är aldrig fler än ett. */
export function usableCard(view: TeamView): PowerupKind | undefined {
  if (noCards(view)) return undefined;
  const left = cardsOf(view);
  if (left.joker > 0 && !view.jokerOff) return 'joker';
  const live = view.phase === 'playing' || view.phase === 'answering';
  // 50/50 finns inte i Vart är vi på väg, och i Tomtesäcken bara för lag som är kvar i säcken.
  // Servern säger när den inte kan ge poäng (utelåst, redan gissat eller svarat).
  const inSack = !view.sack || view.sack[view.me.id]?.status === 'in';
  return left.fifty > 0 && live && view.roundType !== 'journey' && !view.myFifty && !view.fiftyOff && inSack ? 'fifty' : undefined;
}

/** Varför kortet inte går att spela just nu. */
export function cardNote(view: TeamView, kind: PowerupKind): string {
  if (kind === 'fifty' && view.myFifty) return 'Används nu';
  if (cardsOf(view)[kind] <= 0) return 'Förbrukad';
  if (kind === 'joker') return view.jokerOff ?? '';
  if (view.roundType === 'journey') return 'Går inte att använda i den här rundan';
  if (view.fiftyOff) return view.fiftyOff;
  if (view.roundType === 'sack' && view.sack?.[view.me.id]?.status !== 'in') return 'Bara för lag som är kvar i säcken';
  return `Går att ta medan ${view.roundType === 'film' ? 'bilden visas' : view.roundType === 'sack' ? 'frågan visas' : 'låten spelar'}`;
}

/** Överst i mobilen: kortet som går att spela nu, stort och lysande. Bekräftelsen skyddar mot feltryck i stressen. */
export function PowerupHand({ view, act }: { view: TeamView; act: Act }) {
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState('');
  const kind = usableCard(view);
  useEffect(() => { setConfirm(false); setError(''); }, [kind, view.phase, view.itemNo, view.clueStep]);
  if (noCards(view)) return null;
  const use = () => {
    setError('');
    act({ type: 'usePowerup', kind })
      .then(() => setConfirm(false))
      .catch(e => setError((e as Error).message));
  };
  const count = kind ? cardsOf(view)[kind] : 0;
  return (
    <>
      <FiftyHint view={view} />
      {kind && (
        <section className="powerups" aria-label="Kort ni kan spela nu">
          <button type="button" className={`powerup powerup-${kind}`} aria-expanded={confirm} onClick={() => setConfirm(c => !c)}>
            <CardFace kind={kind} />
            <span className="powerup-text">
              <b className="powerup-name">{LABEL[kind]}{count > 1 ? ` ×${count}` : ''}</b>
              <span>{perQuestion(view, HELP[kind])}</span>
              {view.cardRoundsLeft === 1 && <strong className="powerup-last">Sista rundan ni kan ta den!</strong>}
            </span>
          </button>
          {confirm && (
            <div className="powerup-confirm" role="group" aria-label={`Bekräfta ${LABEL[kind]}`}>
              <p>{perQuestion(view, CONFIRM[kind])}</p>
              <div className="row">
                <button type="button" className="btn" onClick={use}>Ja, använd {LABEL[kind].toLowerCase()}</button>
                <button type="button" className="btn btn-quiet" onClick={() => setConfirm(false)}>Avbryt</button>
              </div>
            </div>
          )}
          {error && <p className="error" role="alert">{error}</p>}
        </section>
      )}
    </>
  );
}

/** Nederst i mobilen: korten som inte går att spela just nu, dämpade och med varför. */
export function PowerupRest({ view }: { view: TeamView }) {
  if (noCards(view)) return null;
  const usable = usableCard(view);
  return (
    <ul className="powerup-rest" aria-label="Era andra kort">
      {POWERUP_KINDS.filter(k => k !== usable).map(k => (
        <li key={k}><CardFace kind={k} /><span><b>{LABEL[k]}</b> {cardNote(view, k)}</span></li>
      ))}
    </ul>
  );
}

/** Ledtråden från 50/50 (alternativen för textfrågor visas i svarsformuläret). */
function FiftyHint({ view }: { view: TeamView }) {
  const h = view.myFifty;
  if (!h || (view.phase !== 'playing' && view.phase !== 'answering' && view.phase !== 'buzzed')) return null;
  if (h.decade !== undefined) return <p className="fifty-hint">50/50: låten är från {h.decade}-talet</p>;
  if (h.initials) return <p className="fifty-hint">50/50: titeln börjar på <strong>{h.initials.title}</strong> och har {h.initials.words} ord</p>;
  // Alternativen och deras förklaring står vid frågan i svarsformuläret.
  if (h.options) return null;
  if (h.hidden) return <p className="fifty-hint">50/50: två fel alternativ är borttagna</p>;
  return null;
}

/** Finalens insats, före svaren öppnas. */
export function WagerForm({ view, act }: { view: TeamView; act: Act }) {
  const max = view.myMaxWager ?? 0;
  const [amount, setAmount] = useState(String(view.myWager ?? 0));
  const [error, setError] = useState('');
  // Insatsen läggs på kategorin i rundintrot och låses när frågan visas.
  const open = view.phase === 'roundIntro';
  if (!view.final || !open) {
    return view.final && (view.phase === 'playing' || view.phase === 'answering')
      ? <p className="wager-locked">Ni satsade {view.myWager ?? 0} poäng</p> : null;
  }
  const submit = () => {
    setError('');
    act({ type: 'placeWager', amount: Number(amount) }).catch(e => setError((e as Error).message));
  };
  const score = view.teams.find(t => t.id === view.me.id)?.score ?? 0;
  const bet = Math.min(Number(amount) || 0, max);
  return (
    <form className="panel wager" onSubmit={e => { e.preventDefault(); submit(); }}>
      <label className="field">
        <span>Ni kan satsa 0–{max} poäng{max > Math.max(Math.floor(score), 0) ? ` (ni har under ${max} p men får ändå satsa ${max})` : ''}</span>
        <input inputMode="numeric" value={amount} onChange={e => setAmount(e.target.value.replace(/\D/g, ''))} aria-label="Insats" />
      </label>
      <div className="wager-quick" role="group" aria-label="Snabbval">
        {([['Inget', 0], ['Hälften', Math.floor(max / 2)], ['Allt', max]] as const).map(([label, n]) => (
          <button key={label} type="button" className={`verdict${amount === String(n) ? ' on' : ''}`} aria-pressed={amount === String(n)} onClick={() => setAmount(String(n))}>{label} ({n})</button>
        ))}
      </div>
      <p className="wager-outcome" aria-live="polite">
        <span className="ok">Rätt: {fmtPts(score, false)} → {fmtPts(score + bet, false)}</span>
        <span className="nok">Fel: {fmtPts(score, false)} → {fmtPts(score - bet, false)}</span>
      </p>
      <p className="muted wager-standing">{standingText(view)}</p>
      <button className={`btn btn-big${Number(amount) === view.myWager ? ' btn-done' : ''}`} disabled={amount === '' || Number(amount) > max || Number(amount) === view.myWager}>
        {view.myWager !== undefined && Number(amount) === view.myWager ? `${view.myWager} poäng satsat ✓` : `Satsa ${amount || 0} poäng`}
      </button>
      <p className="sent">{view.myWager !== undefined ? `Insats: ${view.myWager} poäng. Ni kan ändra tills frågan visas.` : `Ni har inte satsat än. Satsar ni inget är insatsen 0 – era ${fmtPts(score, false)} p ligger kvar.`}</p>
      {error && <p className="error" role="alert">{error}</p>}
    </form>
  );
}

/** Lagets läge inför finalen: "Ni leder med 4 p före Tomtarna" eller "Ni ligger 3:a, 6 p efter Tomtarna". */
export function standingText(view: Pick<TeamView, 'teams' | 'me'>): string {
  const me = view.teams.find(t => t.id === view.me.id);
  const best = view.teams.filter(t => t.id !== view.me.id).sort((a, b) => b.score - a.score)[0];
  if (!me || !best) return '';
  if (me.score > best.score) return `Ni leder med ${fmtPts(me.score - best.score, false)} p före ${best.name}.`;
  if (me.score === best.score) return `Ni delar ledningen med ${best.name}.`;
  const place = view.teams.filter(t => t.score > me.score).length + 1;
  return `Ni ligger ${place}:a, ${fmtPts(best.score - me.score, false)} p efter ${best.name}.`;
}

/** TV: kort effekt när en power-up används. Visar inte effekter som hänt innan sidan öppnades. */
export function ScreenEffect({ view }: { view: PublicView }) {
  const seen = useRef<number | undefined>(view.effect?.id);
  const [shown, setShown] = useState<PublicView['effect'] & { on?: string }>();
  useEffect(() => {
    const e = view.effect;
    if (!e || e.id === seen.current) return;
    seen.current = e.id;
    if (e.kind === 'steal') return; // Grinchens stöld har en egen scen (GrinchSteal)
    // Vilken låt jokern gäller sparas med effekten: spelet kan gå vidare medan den visas.
    setShown({ ...e, on: jokerTarget(view) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.effect]);
  // Egen effekt: varje utsändning ger en ny view.effect, och dess städning fick timern att försvinna.
  useEffect(() => {
    if (!shown) return;
    const t = setTimeout(() => setShown(undefined), 3000);
    return () => clearTimeout(t);
  }, [shown]);
  if (!shown) return null;
  const who = nameOf(view, shown.teamId);
  // Två rader: ett långt lagnamn får aldrig tränga undan vad som händer.
  const what = shown.kind === 'steal' ? `stjäl från ${nameOf(view, shown.targetId)}!`
    : shown.kind === 'joker' ? `kör joker på ${shown.on}!`
    : 'tar 50/50';
  const color = colorHex(view.teams.find(t => t.id === shown.teamId)?.color ?? '');
  return (
    <div className={`screen-effect effect-${shown.kind}`} role="status" style={{ ['--team' as string]: color }}>
      <span className="effect-icon" aria-hidden>{shown.kind === 'steal' ? '😈' : shown.kind === 'joker' ? '🃏' : '½'}</span>
      <span className="effect-text"><span>{who}</span> <span>{what}</span></span>
    </div>
  );
}
