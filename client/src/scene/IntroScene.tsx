import { useRef, type CSSProperties } from 'react';
import type { PublicView } from '@julquiz/shared';
import { BUZZ_ANSWER_S, buzzClockText, useBuzzClock, useFreshLockout } from '../buzzClock';
import { QuizmasterFigure } from '../mascots/Quizmaster';
import { fitText, resultRows, type ResultRow } from '../resultRows';
import { Backdrop } from './Backdrop';
import { useMoveFrom, type At } from './motion';
import { Bubble, ScenePill, SceneTeam, Roll, Sign, spot, u, type SceneProps } from './parts';
import { teamGap, teamXs } from './place';

type Team = PublicView['teams'][number];
/** Var ett lag står, hur stort podiet är och hur mycket plats namnet har. */
interface Stand { at: At; pod: { w: number; h: number; bottom: number }; name: number }

const QM: At = { x: 38, bottom: 3, size: 27 };
const QM_OFF: At = { x: -16, bottom: 3, size: 27 };

/** Lagen på rad bakom sina podier. Vid buzz kliver ett lag fram och de andra hamnar längst ut, hälften på varje sida. */
function stands(view: PublicView, big: string[]): Stand[] {
  const n = view.teams.length;
  const buzz = view.phase === 'buzzed' ? view.buzzTeamId : undefined;
  if (!buzz) {
    const xs = teamXs(n);
    return view.teams.map((t, i) => ({ at: { x: xs[i]!, bottom: 8, size: big.includes(t.id) ? 19 : 16 }, pod: { w: 15, h: 8, bottom: 3 }, name: Math.min(14.4, teamGap(n) - 1) }));
  }
  const others = view.teams.filter(t => t.id !== buzz);
  const left = Math.ceil(others.length / 2);
  return view.teams.map(t => {
    if (t.id === buzz) return { at: { x: 62, bottom: 8.5, size: 25 }, pod: { w: 22, h: 9, bottom: 2 }, name: 20 };
    const i = others.indexOf(t);
    const x = i < left ? [8, 21.5][i]! : [93, 79.5][others.length - 1 - i]!;
    return { at: { x, bottom: 9, size: 11 }, pod: { w: 12.6, h: 6, bottom: 6 }, name: 12 };
  });
}

/** Snön i ansiktet på laget som buzzat fel. */
const Splat = () => (
  <svg className="rum-splat" viewBox="0 0 100 92" aria-hidden>
    <path fill="#fff" d="M50 3c9-3 14 5 21 6 8 1 15 4 16 13 1 7 9 11 8 20-1 7-5 11-5 18 0 9-8 13-15 16-7 2-11 10-20 10-8 0-12-6-20-7C26 78 16 77 13 68c-2-7-9-11-8-20 1-7 6-10 6-18 0-9 7-14 15-16C34 12 41 6 50 3Z" />
    <path fill="none" stroke="#b9d4ea" strokeWidth="5" strokeLinecap="round" d="M24 58c14 17 38 17 52 0" />
    <circle fill="#fff" cx="5" cy="10" r="5" /><circle fill="#fff" cx="95" cy="7" r="4" /><circle fill="#fff" cx="97" cy="84" r="5" />
  </svg>
);

function IntroTeam({ view, team, stand, row, step, out, thrown }: {
  view: PublicView; team: Team; stand: Stand; row?: ResultRow; step: number; out: boolean; thrown: boolean;
}) {
  const { at, pod } = stand;
  const from = useMoveFrom(`${view.roundNo}-${view.itemNo}-${team.id}`, step, at);
  const buzzed = view.phase === 'buzzed';
  const mine = buzzed && view.buzzTeamId === team.id;
  const won = row?.verdict === 'right';
  return (
    <div className={`rum-stand${mine ? ' rum-buzzed' : ''}${thrown && !row ? ' rum-hit' : ''}`}>
      <SceneTeam team={team} at={at} from={from} nameWidth={stand.name}
        mood={won ? 'cheer' : !row && (out || (buzzed && !mine)) ? 'dim' : undefined}
        base={
          <div className="rum-pod" aria-hidden style={{ width: u(pod.w), height: u(pod.h), bottom: u(pod.bottom - at.bottom) }}>
            <i className={`rum-button${mine || won ? ' rum-lit' : ''}`} />
          </div>
        }
        front={out && !row && <>
          <Splat />
          {thrown && <i className="rum-snowball" aria-hidden style={{ '--from': u((at.x < 50 ? -8 : 108) - at.x) } as CSSProperties} />}
        </>}>
        {row ? <>
          {row.verdict !== 'none' && <Bubble tone={won ? 'ok' : 'wrong'} text={row.answer} width={24} />}
          <ScenePill view={view} row={row} />
        </> : out && !buzzed && <Bubble tone="wrong" text="Ute den här låten" />}
      </SceneTeam>
    </div>
  );
}

/** Introtävlingen: lagen står på en scen bakom varsin knapp, och den som buzzar får strålkastarljuset och mikrofonen. */
export function IntroScene({ view, hold }: SceneProps) {
  const item = `${view.roundNo}-${view.itemNo}`;
  const buzzTeam = view.phase === 'buzzed' ? view.teams.find(t => t.id === view.buzzTeamId) : undefined;
  const reveal = !hold && view.phase === 'revealed' ? view.reveal : undefined;
  const rows = reveal ? resultRows(view) : [];
  // Vinnaren växer, men inte när raden om Grinchen ska få plats ovanför.
  const places = stands(view, rows.filter(r => r.verdict === 'right' && !r.grinch).map(r => r.teamId));
  // Varje buzz och varje fel är ett steg framåt. Trumvirveln står kvar på samma platser.
  const step = reveal ? 99 : view.lockedOut.length * 2 + (buzzTeam ? 1 : 0);

  // Snöbollen flyger när blixten har släckts, och ligger därför kvar längre än hooken minns.
  const fresh = useFreshLockout(view.lockedOut, item);
  const thrown = useRef(new Set<string>());
  if (fresh) thrown.current.add(`${item}-${fresh}`);

  const left = useBuzzClock(buzzTeam && `${item}-${buzzTeam.id}-${view.lockedOut.length}`) ?? BUZZ_ANSWER_S;
  const qmFrom = useMoveFrom(`${item}-quizmaster`, step, buzzTeam ? QM : QM_OFF);
  const title = buzzTeam ? `${buzzTeam.name} buzzade!` : view.lockedOut.length ? 'Fel! Musiken fortsätter' : 'Vilken låt är det?';

  return (
    <>
      <Backdrop type="intro" />
      {reveal ? <Sign kicker={reveal.winners.length ? undefined : 'Ingen kunde den!'} title={reveal.title} sub={`${reveal.artist}, ${reveal.year}`} />
        : hold ? <Roll />
        : (
          <div className="rum-top">
            <h1 className="rum-title" style={{ fontSize: u(fitText(title, 5.2, 80, 1, .68)) }}>{title}</h1>
            {buzzTeam ? <p className={`rum-clock${left === 0 ? ' rum-clock-out' : ''}`} role="timer">{buzzClockText(left)}</p>
              : <div className="rum-eq" aria-hidden>{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</div>}
          </div>
        )}
      {buzzTeam && (
        <div className={`rum-team${qmFrom ? ' rum-moves' : ''}`} style={spot(QM, qmFrom)} aria-hidden>
          <div className="rum-mic"><QuizmasterFigure pose="mic" /></div>
        </div>
      )}
      {view.teams.map((t, i) => (
        <IntroTeam key={t.id} view={view} team={t} stand={places[i]!} row={rows[i]} step={step}
          out={view.lockedOut.includes(t.id)} thrown={thrown.current.has(`${item}-${t.id}`)} />
      ))}
    </>
  );
}
