import { useEffect, useRef, useState } from 'react';
import type { PowerupKind, PublicView, TeamView } from '@julquiz/shared';
import { colorHex } from '../shared-ui';

type Act = (action: Record<string, unknown>) => Promise<unknown>;

const LABEL: Record<PowerupKind, string> = { joker: 'Joker', blocker: 'Blockera', fifty: '50/50' };
const HELP: Record<PowerupKind, string> = {
  joker: 'dubbla poäng hela rundan. Används nu, innan första låten.',
  blocker: 'välj ett lag som inte får svara på den här låten.',
  fifty: 'en hemlig ledtråd till er på den här låten.',
};

/** Förklaringen av power-ups som lagen ser i lobbyn. */
export const POWERUP_INTRO: [string, string][] = [
  ['Joker', 'Dubbla poäng en hel runda. Tryck innan rundans första låt.'],
  ['Blockera', 'Stoppa ett annat lag från att svara på en låt.'],
  ['50/50', 'En hemlig ledtråd: rätt decennium, två svarsalternativ eller begynnelsebokstäver.'],
];

/** Poäng med svensk decimal och tecken, t.ex. "+2,5" eller "−3". */
export function fmtPts(n: number, sign = true): string {
  const abs = Math.abs(n).toLocaleString('sv-SE');
  if (!sign) return n < 0 ? `−${abs}` : abs;
  return n < 0 ? `−${abs}` : `+${abs}`;
}

const nameOf = (v: PublicView, id?: string) => v.teams.find(t => t.id === id)?.name ?? '?';

/** Överst i mobilen: om laget är blockerat eller kör joker. */
export function PowerupStatus({ view }: { view: TeamView }) {
  const me = view.me.id;
  const blockedBy = view.blocked[me];
  if (view.phase === 'lobby' || view.phase === 'finished') return null;
  return (
    <>
      {blockedBy && <p className="blocked-banner">⛔ Blockerade av {nameOf(view, blockedBy)} – ni får vänta till {view.roundType === 'journey' ? 'nästa ledtråd' : view.roundType === 'snippet' ? 'nästa klipp' : view.roundType === 'sack' || view.roundType === 'questions' ? 'nästa fråga' : 'nästa låt'}.</p>}
      {view.jokers.includes(me) && !view.final && <p className="joker-on">🃏 Joker aktiv – dubbla poäng den här rundan</p>}
    </>
  );
}

/** I flervalet gäller 50/50 bara frågan som visas. */
const perQuestion = (view: { roundType: string }, text: string, kind: PowerupKind) =>
  ((kind === 'fifty' && view.roundType === 'questions') || view.roundType === 'sack' ? text.replace('den här låten', 'den här frågan')
    // Steg-intro: blockeringen gäller bara klippet som spelas, inte hela låten.
    : kind === 'blocker' && view.roundType === 'snippet' ? text.replace('den här låten', 'det här klippet') : text);

const CONFIRM: Record<'joker' | 'fifty', string> = {
  joker: 'Använda jokern nu? Ni får dubbla poäng hela rundan, och den går inte att ångra.',
  fifty: 'Använda 50/50 på den här låten? Bara ni ser ledtråden.',
};

/** Lagets power-up-knappar, med förklaring, bekräftelse och blockeringsväljare. Ligger under svaret, så att ingen trycker fel i stressen. */
export function PowerupBar({ view, act }: { view: TeamView; act: Act }) {
  const [picking, setPicking] = useState(false);
  const [confirm, setConfirm] = useState<'joker' | 'fifty'>();
  const [error, setError] = useState('');
  const me = view.me.id;
  const left = view.powerups[me] ?? { joker: 0, blocker: 0, fifty: 0 };
  const live = view.phase === 'playing' || view.phase === 'answering';
  const blockedBy = view.blocked[me];
  useEffect(() => { setPicking(false); setConfirm(undefined); setError(''); }, [view.phase, view.itemNo, view.clueStep]);
  // Vart är vi på väg och Steg-intro: en gissning per låt, blockeringen gäller ett steg i taget.
  const clues = view.roundType === 'journey';
  const stepped = clues || view.roundType === 'snippet';
  const lastClue = stepped && (view.clueStep ?? 0) >= (view.clueCount ?? 1) - 1;
  // I Tomtesäcken kan lag som lämnat säcken fortfarande blockera dem som är kvar, men inte ta 50/50.
  const inSack = (id: string) => !view.sack || view.sack[id]?.status === 'in';

  const can: Record<PowerupKind, boolean> = {
    joker: view.phase === 'roundIntro' && !view.final && !view.jokers.includes(me),
    blocker: live && !blockedBy && !lastClue,
    fifty: live && !blockedBy && !clues && !view.myFifty && inSack(me),
  };
  const use = (kind: PowerupKind, targetId?: string) => {
    setError('');
    act({ type: 'usePowerup', kind, ...(targetId ? { targetId } : {}) })
      .then(() => { setPicking(false); setConfirm(undefined); })
      .catch(e => setError((e as Error).message));
  };
  if (view.phase === 'lobby' || view.phase === 'finished' || view.roundType === 'final') return null;
  // I Vart är vi på väg går det inte att blockera ett lag som redan gissat (de förlorar då inget).
  const targets = view.teams.filter(t => t.id !== me && !view.blocked[t.id] && !(stepped && view.clueGuessedTeamIds.includes(t.id)) && inSack(t.id));
  const usable = (['joker', 'blocker', 'fifty'] as PowerupKind[]).filter(k => can[k] && left[k] > 0);

  return (
    <section className="powerups" aria-label="Power-ups">
      <div className="powerup-row">
        {(['joker', 'blocker', 'fifty'] as PowerupKind[]).map(k => (
          <button key={k} type="button" className={`powerup powerup-${k}`} disabled={!can[k] || left[k] <= 0}
            aria-label={`${LABEL[k]}, ${left[k]} kvar`} aria-pressed={k === 'blocker' ? picking : k === confirm}
            onClick={() => (k === 'blocker' ? (setPicking(p => !p), setConfirm(undefined)) : (setConfirm(c => (c === k ? undefined : k)), setPicking(false)))}>
            <span className="powerup-name">{LABEL[k]}</span>
            <span className="powerup-left" aria-label={`${left[k]} kvar`}>{left[k]}</span>
          </button>
        ))}
      </div>
      {!picking && !confirm && usable.length > 0 && (
        <ul className="powerup-help">{usable.map(k => <li key={k}><strong>{LABEL[k]}:</strong> {perQuestion(view, HELP[k], k)}</li>)}</ul>
      )}
      {confirm && (
        <div className="powerup-confirm" role="group" aria-label={`Bekräfta ${LABEL[confirm]}`}>
          <p>{perQuestion(view, CONFIRM[confirm], confirm)}</p>
          <div className="row">
            <button type="button" className="btn" onClick={() => use(confirm)}>Ja, använd {LABEL[confirm].toLowerCase()}</button>
            <button type="button" className="btn btn-quiet" onClick={() => setConfirm(undefined)}>Avbryt</button>
          </div>
        </div>
      )}
      {picking && (
        <div className="block-picker" role="group" aria-label="Välj lag att blockera">
          <p className="muted">{clues ? 'Laget får inte gissa på den här ledtråden.' : stepped ? 'Laget får inte gissa på det här klippet.' : perQuestion(view, 'Lagets svar tas bort och de får inte svara på den här låten.', 'blocker')}</p>
          {targets.length === 0 && <p className="muted">Inget lag att blockera.</p>}
          {targets.map(t => (
            <button key={t.id} type="button" className="btn" style={{ background: colorHex(t.color) }} onClick={() => use('blocker', t.id)}>Blockera {t.name}</button>
          ))}
          <button type="button" className="btn btn-quiet" onClick={() => setPicking(false)}>Avbryt</button>
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      {!blockedBy && <FiftyHint view={view} />}
    </section>
  );
}

/** Ledtråden från 50/50 (alternativen för textfrågor visas i svarsformuläret). */
function FiftyHint({ view }: { view: TeamView }) {
  const h = view.myFifty;
  if (!h || (view.phase !== 'playing' && view.phase !== 'answering' && view.phase !== 'buzzed')) return null;
  if (h.decade !== undefined) return <p className="fifty-hint">50/50: låten är från {h.decade}-talet</p>;
  if (h.initials) return <p className="fifty-hint">50/50: titeln börjar på <strong>{h.initials.title}</strong> och har {h.initials.words} ord</p>;
  if (h.options) return <p className="fifty-hint">50/50: välj ett av alternativen nedan</p>;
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
        <span>Ni kan satsa 0–{max} poäng{max > Math.max(Math.floor(score), 0) ? ' (alla får satsa minst så mycket)' : ''}</span>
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
      <p className="sent">{view.myWager !== undefined ? `Insats: ${view.myWager} poäng. Ni kan ändra tills frågan visas.` : 'Ingen insats ännu – utan insats står ni på 0.'}</p>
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
  const [shown, setShown] = useState<PublicView['effect']>();
  useEffect(() => {
    const e = view.effect;
    if (!e || e.id === seen.current) return;
    seen.current = e.id;
    if (e.kind === 'steal') return; // Grinchens stöld har en egen scen (GrinchSteal)
    setShown(e);
    const t = setTimeout(() => setShown(undefined), 3000);
    return () => clearTimeout(t);
  }, [view.effect]);
  if (!shown) return null;
  const who = nameOf(view, shown.teamId);
  const text = shown.kind === 'steal' ? `${who} stjäl från ${nameOf(view, shown.targetId)}!`
    : shown.kind === 'joker' ? `${who} kör joker!`
    : shown.kind === 'blocker' ? `${who} blockerar ${nameOf(view, shown.targetId)}!`
    : `${who} tar 50/50`;
  const color = colorHex(view.teams.find(t => t.id === shown.teamId)?.color ?? '');
  return (
    <div className={`screen-effect effect-${shown.kind}`} role="status" style={{ ['--team' as string]: color }}>
      <span className="effect-icon" aria-hidden>{shown.kind === 'steal' ? '😈' : shown.kind === 'joker' ? '🃏' : shown.kind === 'blocker' ? '⛔' : '½'}</span>
      <span className="effect-text">{text}</span>
    </div>
  );
}
