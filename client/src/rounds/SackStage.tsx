import { useContext, useEffect, useState, type ReactNode } from 'react';
import type { PublicView } from '@julquiz/shared';
import { colorHex } from '../shared-ui';
import { fitText, resultRows } from '../resultRows';
import { ChoiceBoard, symbolFor } from './choices';
import { GrinchStageContext } from './GrinchHeist';
import { LootLine, ResultPill } from './ResultBoard';
import { listNames, SACK_FACIT_MS, sackFigureState, valueNext, valueNow } from './Sack';
import { SackFigure } from './SackFigure';

/** Vad scenen visar: frågan, facit, valet i mobilerna eller vad lagen valde. Aldrig två av dem samtidigt. */
type Step = 'question' | 'facit' | 'choosing' | 'chosen';

/** Rubriken när alla har valt. */
export function chosenTitle(view: PublicView): string {
  const choosers = view.teams.filter(t => view.sack?.[t.id]?.canChoose);
  const going = choosers.filter(t => view.sack![t.id].status === 'in');
  if (!going.length) return choosers.length > 1 ? 'Alla stannar!' : `${choosers[0]?.name ?? 'Laget'} stannar!`;
  if (going.length === 1) return `${going[0].name} fortsätter!`;
  if (going.length === choosers.length) return 'Alla fortsätter!';
  return `${['Två', 'Tre', 'Fyra'][going.length - 2] ?? going.length} lag fortsätter!`;
}

function Sacks({ view, step }: { view: PublicView; step: Step }) {
  const rows = step === 'question' ? [] : resultRows(view);
  const grinch = view.reveal?.grinch;
  const loot = rows.find(r => r.grinch);
  // Grinchen får bara det laget tar hem. Fortsätter laget i stället finns det inget att ta.
  const saved = step === 'chosen' && grinch?.targetId && view.sack?.[grinch.targetId]?.status === 'in' ? view.teams.find(t => t.id === grinch.targetId)?.name : undefined;
  const top = Math.max(1, (view.sackLadder ?? []).reduce((a, b) => a + b, 0));
  const bubble = (id: string): [string, string] | undefined => {
    const s = view.sack?.[id];
    const row = rows.find(r => r.teamId === id);
    if (step === 'question') return view.answeredTeamIds.includes(id) ? ['done', 'Har svarat ✓'] : s?.status === 'in' ? ['wait', 'Svarar …'] : undefined;
    // Lag som redan är ute och inte svarar får ingen bubbla: säcken säger allt.
    if (step === 'facit' && row?.verdict === 'none' && !s?.burst) return undefined;
    if (step === 'facit') return s?.ghost ? ['right', '👻 Rätt för äran'] : row && [row.verdict === 'right' ? 'right' : 'wrong', `${row.verdict === 'right' ? '✓' : '✗'} ${row.answer}`];
    if (!s?.canChoose) return undefined;
    if (step === 'choosing') return s.chose ? ['done', 'Har valt ✓'] : ['wait', 'Väljer …'];
    return s.status === 'in' ? ['go', 'Fortsätter!'] : ['done', 'Stannar'];
  };
  return <>
    {saved ? <p className="sack-loot sack-saved">{saved} fortsätter, så Grinchen fick inga poäng.</p>
      : loot && step !== 'choosing' && <div className="sack-loot"><LootLine view={view} row={loot} /></div>}
    <ul className="sacks" style={{ ['--n' as string]: view.teams.length }}>
      {view.teams.map(t => {
        const s = view.sack?.[t.id];
        const pot = s?.pot ?? 0;
        const state = sackFigureState(s, step === 'chosen');
        const row = rows.find(r => r.teamId === t.id);
        const b = bubble(t.id);
        const w = view.teams.length > 4 ? 16.5 : 19;
        return (
          <li key={t.id} className="sack-team" style={{ ['--team' as string]: colorHex(t.color), ['--grow' as string]: String(0.88 + 0.2 * Math.min(1, pot / top)) }}>
            <span className="sack-top">
              {b && <span key={b[1]} className={`sack-bubble sack-b-${b[0]}`} style={{ fontSize: `calc(var(--u) * ${fitText(b[1], 1.7, w - 2, 2)})` }}>{b[1]}</span>}
              {/* Grinchens arm letar upp brickan, så den finns bara hos lagen Grinchen rör. */}
              {step === 'facit' && row && (row.before || grinch?.targetId === t.id) && <ResultPill view={view} row={row} delay={0} />}
            </span>
            <span key={state} className={`sack-body sack-body-${state}${s?.burst || s?.canChoose ? ' sack-fresh' : ''}`} role="img" aria-label={state === 'burst' ? 'Säcken är tom' : `${pot} poäng ${state === 'tied' ? 'i hamn' : 'i säcken'}`}><SackFigure mascot={t.mascot} pot={pot} state={state} /></span>
            <span className="sack-label" style={{ fontSize: `calc(var(--u) * ${fitText(t.name, 1.9, w, 2)})` }}>{t.name}</span>
          </li>
        );
      })}
    </ul>
  </>;
}

const Scene = ({ view, step, children }: { view: PublicView; step: Step; children: ReactNode }) => (
  <div className={`screen-center sack-scene sack-at-${step}`}>
    <div className="sack-head" key={step}>{children}</div>
    <Sacks view={view} step={step} />
  </div>
);

/** TV:n: frågan, alternativen och säckarna medan lagen svarar. */
export function SackScreen({ view }: { view: PublicView }) {
  const q = view.questions?.[0];
  return (
    <Scene view={view} step="question">
      {/* "Fråga N av M" står redan i studioskylten. */}
      <p className="sack-kicker">Rätt svar ger +{valueNow(view)} p i säcken</p>
      {q && <h1 className="sack-q" style={{ fontSize: `calc(var(--u) * ${fitText(q.text, 3.7, 88, 2)})` }}>{q.text}</h1>}
      {q && <ChoiceBoard q={q} />}
    </Scene>
  );
}

/** TV:n vid svaret: först facit, sedan Grinchen och sist valet i mobilerna. Valen visas när alla har valt. */
export function SackFacit({ view }: { view: PublicView }) {
  const grinchDone = useContext(GrinchStageContext) === 'after';
  const [asked, setAsked] = useState(false);
  useEffect(() => {
    if (!grinchDone) { setAsked(false); return; }
    const t = setTimeout(() => setAsked(true), SACK_FACIT_MS);
    return () => clearTimeout(t);
  }, [grinchDone]);
  const q = view.questions?.[0];
  const a = q ? view.reveal?.questionAnswers?.[q.id] ?? '' : '';
  const answer = q ? `${symbolFor(q, a)} ${a}`.trim() : '';
  const choosers = Object.values(view.sack ?? {}).some(r => r.canChoose);
  const step: Step = !asked || !choosers ? 'facit' : view.sackChoosing ? 'choosing' : 'chosen';
  if (step === 'facit') {
    // När Grinchen är med behövs plats för brickan och raden om stölden. Säckarna ska inte krympa.
    const k = view.reveal?.grinch?.targetId ? 0.8 : 1;
    return (
      <Scene view={view} step={step}>
        {q && <h1 className="sack-q" style={{ fontSize: `calc(var(--u) * ${fitText(q.text, 3.2 * k, 88, 2)})` }}>{q.text}</h1>}
        {q && <p className="sack-sign" style={{ fontSize: `calc(var(--u) * ${fitText(answer, 3.6 * k, 80, 2, 0.8)})` }}>{answer}</p>}
      </Scene>
    );
  }
  const next = valueNext(view);
  if (step === 'choosing') {
    return (
      <Scene view={view} step={step}>
        <h1 className="sack-title">Stanna eller fortsätta?</h1>
        <p className="sack-how">Titta i mobilen och välj. Ta den tid ni behöver.</p>
        <p className="sack-kicker">Nästa fråga: rätt ger +{next} p, fel tömmer säcken.</p>
      </Scene>
    );
  }
  const going = view.teams.filter(t => view.sack?.[t.id]?.canChoose && view.sack[t.id].status === 'in');
  const title = chosenTitle(view);
  return (
    <Scene view={view} step={step}>
      <h1 className="sack-title" style={{ fontSize: `calc(var(--u) * ${fitText(title, 5, 88, 2, 0.8)})` }}>{title}</h1>
      <p className="sack-how">{going.length ? `${view.itemNo + 1 >= view.itemCount ? 'Sista frågan' : 'Nästa fråga'}: +${next} p eller tom säck.` : `${listNames(view.teams.filter(t => view.sack?.[t.id]?.canChoose).map(t => t.name))} tar hem sina poäng.`}</p>
    </Scene>
  );
}
