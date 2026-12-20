import { useEffect, useRef, useState } from 'react';
import { POWERUP_KINDS, type PowerupKind, type PublicView, type TeamView } from '@julquiz/shared';
import { colorHex } from '../shared-ui';
import { nextUnit, unitWord } from '../taskText';

type Act = (action: Record<string, unknown>) => Promise<unknown>;

const LABEL: Record<PowerupKind, string> = { joker: 'Joker', fifty: '50/50' };
const HELP: Record<PowerupKind, string> = {
  joker: 'dubbla poäng på {joker}.',
  fifty: 'en hemlig ledtråd till er på den här {fifty}.',
};

/** Förklaringen av power-ups som lagen ser i lobbyn. */
export const POWERUP_INTRO: [string, string][] = [
  ['Joker', 'Dubbla poäng på en låt. Ta den innan låten börjar: när rundan presenteras eller när facit visas.'],
  ['50/50', 'En hemlig ledtråd: rätt decennium, två svarsalternativ eller begynnelsebokstäver.'],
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

const CONFIRM: Record<'joker' | 'fifty', string> = {
  joker: 'Använda jokern på {joker}? Ni får dubbla poäng där, och valet går inte att ångra.',
  fifty: 'Använda 50/50 på den här {fifty}? Bara ni ser ledtråden.',
};

/** Lagets power-up-knappar, med förklaring och bekräftelse. Ligger under svaret, så att ingen trycker fel i stressen. */
export function PowerupBar({ view, act }: { view: TeamView; act: Act }) {
  const [confirm, setConfirm] = useState<'joker' | 'fifty'>();
  const [error, setError] = useState('');
  const me = view.me.id;
  const left = view.powerups[me] ?? { joker: 0, fifty: 0 };
  const live = view.phase === 'playing' || view.phase === 'answering';
  useEffect(() => { setConfirm(undefined); setError(''); }, [view.phase, view.itemNo, view.clueStep]);
  // 50/50 finns inte i Vart är vi på väg, och i Tomtesäcken bara för lag som är kvar i säcken.
  const clues = view.roundType === 'journey';
  const inSack = (id: string) => !view.sack || view.sack[id]?.status === 'in';

  const can: Record<PowerupKind, boolean> = {
    joker: !view.jokerOff,
    // Servern säger när 50/50 inte kan ge poäng (utelåst, redan gissat eller svarat, ute ur säcken).
    fifty: live && !clues && !view.myFifty && !view.fiftyOff && inSack(me),
  };
  const use = (kind: PowerupKind) => {
    setError('');
    act({ type: 'usePowerup', kind })
      .then(() => setConfirm(undefined))
      .catch(e => setError((e as Error).message));
  };
  if (view.phase === 'lobby' || view.phase === 'finished' || view.roundType === 'final') return null;
  const usable = POWERUP_KINDS.filter(k => can[k] && left[k] > 0);

  return (
    <section className="powerups" aria-label="Power-ups">
      <div className="powerup-row">
        {POWERUP_KINDS.map(k => (
          <button key={k} type="button" className={`powerup powerup-${k}`} disabled={!can[k] || left[k] <= 0}
            aria-label={`${LABEL[k]}, ${left[k]} kvar`} aria-pressed={k === confirm}
            onClick={() => setConfirm(c => (c === k ? undefined : k))}>
            <span className="powerup-name">{LABEL[k]}</span>
            <span className="powerup-left" aria-label={`${left[k]} kvar`}>{left[k]}</span>
          </button>
        ))}
      </div>
      {!confirm && usable.length > 0 && (
        <ul className="powerup-help">{usable.map(k => <li key={k}><strong>{LABEL[k]}:</strong> {perQuestion(view, HELP[k])}</li>)}</ul>
      )}
      {/* Säcken: jokern går att ta först när laget valt att köra vidare. */}
      {!confirm && left.joker > 0 && view.sack?.[me]?.canChoose && view.sack[me].status === 'stayed' && (
        <p className="powerup-help"><strong>Joker:</strong> fortsätter ni kan ni ta den på nästa fråga.</p>
      )}
      {confirm && (
        <div className="powerup-confirm" role="group" aria-label={`Bekräfta ${LABEL[confirm]}`}>
          <p>{perQuestion(view, CONFIRM[confirm])}</p>
          <div className="row">
            <button type="button" className="btn" onClick={() => use(confirm)}>Ja, använd {LABEL[confirm].toLowerCase()}</button>
            <button type="button" className="btn btn-quiet" onClick={() => setConfirm(undefined)}>Avbryt</button>
          </div>
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <FiftyHint view={view} />
    </section>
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
