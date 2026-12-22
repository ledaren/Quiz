import { useEffect, useRef, type ReactNode } from 'react';
import type { PublicView } from '@julquiz/shared';
import { useFinalIntro } from '../finalIntro';
import { MascotFigure } from '../mascots/MascotFigure';
import { fitText } from '../resultRows';
import { fmtPts } from '../rounds/Powerups';
import { colorHex, reducedMotion } from '../shared-ui';
import type { Cue } from '../sfx';
import { taskText } from '../taskText';
import { leftText } from './Ending';

/** Display-typsnittet är brett: ungefär 0,8 em per tecken. */
const DISPLAY = 0.8;
const PLACE: Record<number, string> = { 1: 'Etta', 2: 'Tvåa', 3: 'Trea', 4: 'Fyra', 5: 'Femma' };
const u = (n: number) => `calc(${n} * var(--u))`;

/** Ett lag på sitt podium, med figuren ovanpå. */
function Pall({ team, height, cls = '', above, mark, children }: {
  team: PublicView['teams'][number]; height: number; cls?: string; above?: ReactNode; mark?: ReactNode; children: ReactNode;
}) {
  return (
    <li className={`fin-pall ${cls}`} data-team={team.id} style={{ ['--team' as string]: colorHex(team.color) }}>
      {above}
      <div className="fin-figure mf-live">{team.mascot && <MascotFigure id={team.mascot} />}</div>
      <div className="fin-pod" style={{ height: u(height) }}>
        <span className="fin-name" style={{ fontSize: u(fitText(team.name, 1.75, 15, 2, DISPLAY, 1)) }}>{team.name}</span>
        <strong className="fin-score">{children}</strong>
        {mark}
      </div>
    </li>
  );
}

/** Lagen från vänster till höger i hela finalen: sista platsen först och ledaren längst till höger. */
const inOrder = (view: PublicView) => [...view.teams].sort((a, b) => a.score - b.score || a.name.localeCompare(b.name, 'sv'));

const Check = ({ label }: { label: string }) => <span className="fin-check" role="img" aria-label={label}>✓</span>;

const Spotlights = () => <div className="gala-spots" aria-hidden><i /><i /></div>;

/**
 * Finalens presentation: lagen kliver upp på podierna, sista platsen först och ledaren sist, och sedan visas kategorin.
 * play: false när TV:n laddades om, då står allt på plats direkt.
 */
export function FinalIntro({ view, play, sound }: { view: PublicView; play: boolean; sound(c: Cue): void }) {
  const teams = inOrder(view);
  const step = useFinalIntro(play && !reducedMotion(), teams.length);
  const shown = step.stage === 'dark' ? 0 : step.stage === 'team' ? step.team + 1 : teams.length;

  const out = useRef(sound);
  out.current = sound;
  const last = teams.length;
  const { stage } = step;
  useEffect(() => {
    if (stage === 'team') out.current(shown === last ? 'cymbal' : 'swoosh');
    if (stage === 'stakes') out.current('gong');
  }, [stage, shown, last]);

  const category = view.category ?? '';
  const wagered = view.wageredTeamIds;
  return (
    <div className="fin" role="status">
      <div className="fin-pulse" aria-hidden />
      <Spotlights />
      {stage === 'dark' && (
        <div className="fin-dark">
          <p className="fin-sub">Nu återstår bara en fråga</p>
          <h1 className="fin-slam">Finalen</h1>
        </div>
      )}
      {stage === 'team' && <p className="fin-title">Finalen</p>}
      {stage === 'stakes' && (
        <div className="fin-head">
          <h1 className="fin-slam fin-gold">Allt står på spel</h1>
          <p className="fin-sub">Satsa inget, lite eller alla era poäng</p>
        </div>
      )}
      {stage === 'category' && (
        <div className="fin-head">
          <p className="fin-sub">Sista frågan handlar om</p>
          <h1 className="fin-slam fin-gold" style={{ fontSize: u(fitText(category, 8, 90, 2, DISPLAY)) }}>{category}</h1>
          <p className="fin-note">{wagered.length === teams.length ? 'Alla lag har satsat' : `${wagered.length} av ${teams.length} lag har satsat`}</p>
        </div>
      )}
      <ol className="fin-row">
        {teams.map((t, i) => (
          <Pall key={t.id} team={t} height={9 + i * 1.7} cls={i >= shown ? 'fin-out' : stage === 'stakes' ? 'gala-cheer' : 'gala-lit'}
            mark={stage === 'category' && wagered.includes(t.id) && <Check label="Har satsat" />}>
            {fmtPts(t.score, false)} p
          </Pall>
        ))}
      </ol>
    </div>
  );
}

/**
 * Finalens fråga: samma scen som presentationen. Bocken på pallen visar vilka som satsat och sedan, när svarstiden
 * börjat, vilka som svarat. hold: trumvirveln innan svaren visas.
 */
export function FinalQuestion({ view, hold }: { view: PublicView; hold?: boolean }) {
  const teams = inOrder(view);
  const over = view.phase === 'playing' && view.answersOpened;
  const wagering = view.phase === 'playing' && !over;
  const done = wagering ? view.wageredTeamIds : view.answeredTeamIds;
  const text = taskText(view);
  return (
    <div className="fin" role="status">
      <Spotlights />
      <div key={hold ? 'hold' : over ? 'over' : 'question'} className="fin-head fin-ask">
        {hold ? <><h1 className="fin-slam fin-mid">Nu avgörs finalen…</h1><div className="drum" aria-hidden /></>
          : over ? <><p className="fin-sub">Tiden är ute!</p><h1 className="fin-slam fin-gold">Svaren är inne</h1><p className="fin-note">Quizmastern rättar, snart kommer facit.</p></>
          : <>
            <h1 className="fin-slam" style={{ fontSize: u(fitText(text, 5, 88, 3, 0.7, 2.2)) }}>{text}</h1>
            <p className="fin-note">{done.length} av {teams.length} lag {wagering ? 'har satsat' : 'är klara'}</p>
          </>}
      </div>
      <ol className="fin-row">
        {teams.map(t => (
          <Pall key={t.id} team={t} height={12} mark={!hold && done.includes(t.id) && <Check key={String(wagering)} label={wagering ? 'Har satsat' : 'Har svarat'} />}>
            {fmtPts(t.score, false)} p
          </Pall>
        ))}
      </ol>
    </div>
  );
}

const Envelope = () => (
  <svg className="fin-envelope" viewBox="0 0 120 80" aria-hidden>
    <rect x="3" y="3" width="114" height="74" rx="8" fill="#fff3d6" stroke="#b98d5d" strokeWidth="4" />
    <path d="M5 8L60 46L115 8" fill="none" stroke="#b98d5d" strokeWidth="4" />
    <circle cx="60" cy="46" r="13" fill="#d4313f" />
  </svg>
);

function RevealHead({ view }: { view: PublicView }) {
  const r = view.finalReveal!;
  if (r.stage === 'answers') {
    return <><p className="fin-question">{view.questions?.[0]?.text ?? taskText(view)}</p><h1 className="fin-slam fin-mid">Så svarade lagen</h1></>;
  }
  if (r.stage === 'facit') {
    const answer = view.finalAnswer ?? '';
    return <><p className="fin-sub">Rätt svar</p><h1 className="fin-slam fin-right" style={{ fontSize: u(fitText(answer, 7, 90, 2, DISPLAY)) }}>{answer}</h1></>;
  }
  if (r.stage === 'wagers') return <><h1 className="fin-slam fin-mid">Men hur mycket satsade de?</h1><p className="fin-sub">Kuverten öppnas nu</p></>;
  if (r.stage === 'duel') return <><h1 className="fin-slam fin-gold">{leftText(r.left?.length ?? 0)}</h1><p className="fin-sub">Vem har mest nu?</p></>;
  const w = r.teams.find(t => t.teamId === r.now)?.opened;
  const team = view.teams.find(t => t.id === r.now);
  if (!w || !team) return null;
  const title = `${PLACE[w.place] ?? `Plats ${w.place}`}: ${team.name}`;
  return (
    <>
      <h1 className="fin-slam" style={{ fontSize: u(fitText(title, 6, 90, 2, DISPLAY)) }}>{title}</h1>
      {/* Med lägsta insats kan ett lag satsa mer än det har, då vore "av" konstigt. */}
      <p className="fin-sub">{w.wager === 0 ? 'Satsade ingenting' : `Satsade ${fmtPts(w.wager, false)}${w.before >= w.wager ? ` av ${fmtPts(w.before, false)}` : ' poäng'}`}</p>
    </>
  );
}

/**
 * Finalens avslöjande: allas svar, rätt svar, kuverten med insatserna och sedan ett öppnat kuvert i taget nerifrån.
 * De sista lagen hålls hemliga tills quizmastern visar vinnaren. Lagen står kvar på samma podium hela vägen.
 */
export function FinalReveal({ view }: { view: PublicView }) {
  const r = view.finalReveal;
  if (!r) return null;
  const { stage } = r;
  const envelopes = stage !== 'answers' && stage !== 'facit';
  return (
    <div className="fin" role="status">
      <Spotlights />
      <div key={`${stage}-${r.now ?? ''}`} className="fin-head"><RevealHead view={view} /></div>
      <ol className="fin-row">
        {r.teams.map(row => {
          const team = view.teams.find(t => t.id === row.teamId);
          if (!team) return null;
          const text = row.answer || 'Inget svar';
          const cls = stage === 'facit' && row.correct ? 'gala-cheer' : stage === 'duel' && row.opened ? 'fin-dim' : '';
          return (
            <Pall key={team.id} team={team} height={12} cls={cls} mark={envelopes && !row.opened && <Envelope />} above={(
              <p className={`fin-answer${row.correct === undefined ? '' : row.correct ? ' fin-ok' : ' fin-bad'}`} style={{ fontSize: u(fitText(text, 1.75, 14, 3, 0.62, 1.1)) }}>
                {row.correct !== undefined && <b role="img" aria-label={row.correct ? 'Rätt' : 'Fel'}>{row.correct ? '✓ ' : '✗ '}</b>}{text}
              </p>
            )}>
              <span key={row.opened ? 'after' : 'before'} className={row.opened ? 'fin-new' : undefined}>{fmtPts(row.opened?.after ?? team.score, false)} p</span>
            </Pall>
          );
        })}
      </ol>
    </div>
  );
}
