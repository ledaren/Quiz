import { useContext, type ReactNode } from 'react';
import type { PublicView } from '@julquiz/shared';
import { colorHex, TeamDot } from '../shared-ui';
import { fitText, resultRows, type ResultRow } from '../resultRows';
import { GrinchFigure } from './GrinchFigure';
import { GrinchStageContext, boardDelay, verdictDelay } from './GrinchHeist';

/** Svarskolumnens bredd i tavlans enhet, med tavlan i full bredd respektive bredvid en bild eller ledtrådar. */
const ANSWER_W = 44;
const ANSWER_W_NARROW = 36;
const NAME_W = 25;

/** Väntar laget fortfarande på Grinchen? Före den visas vad laget självt fick. */
function useGrinchWait(view: PublicView, teamId: string) {
  const stage = useContext(GrinchStageContext);
  return stage === 'before' || (stage === 'taken' && view.reveal?.grinch?.targetId !== teamId);
}

/** Lagets poängbricka. Grinchens arm letar upp den med data-team. */
export function ResultPill({ view, row, delay }: { view: PublicView; row: ResultRow; delay: number }) {
  const waiting = useGrinchWait(view, row.teamId);
  const pill = (waiting && row.before) || row.pill;
  const swapped = !!row.before && !waiting;
  return (
    <em key={swapped ? 'efter' : 'egna'} data-team={row.teamId} className={`rb-pill${pill.loot ? ' rb-pill-loot' : ''}${pill.struck ? ' rb-pill-struck' : ''}${pill.text ? '' : ' rb-pill-wait'}`} aria-hidden={!pill.text} aria-label={pill.label}
      style={{ animationDelay: swapped ? '0s' : `${delay}ms` }}>
      {pill.struck && <s>{pill.struck}</s>} {pill.text}
    </em>
  );
}

/** Raden om Grinchen. Den tar plats från början, så att inget hoppar när den kommer. */
export function LootLine({ view, row }: { view: PublicView; row: ResultRow }) {
  const waiting = useGrinchWait(view, row.teamId);
  return row.grinch ? <span className={`rb-loot${row.grinch.heart ? ' rb-loot-heart' : ''}${waiting ? ' rb-loot-wait' : ''}`} aria-hidden={waiting}><GrinchFigure heart={row.grinch.heart} />{row.grinch.text}</span> : null;
}

/**
 * Resultattavlan: TV:ns facit ser likadant ut i alla rundor. En rad per lag med svaret, rätt eller fel och poängen.
 * Måtten räknas i --u (skärmens bredd eller höjd, den som är trängst), så att raderna fyller TV:n utan att krocka.
 */
export function ResultBoard({ view, rows = resultRows(view), narrow = false }: { view: PublicView; rows?: ResultRow[]; narrow?: boolean }) {
  const width = narrow ? ANSWER_W_NARROW : ANSWER_W;
  // Närmast året: rätt år faller ner på linjen först, sedan kommer lagens rader.
  // Film och låttext: raderna står redan där, och domarna kommer när rummet har hunnit jämföra med facit.
  const wait = view.phase === 'revealed' ? boardDelay(view.roundType) : 0;
  const late = view.phase === 'revealed' && verdictDelay(view.roundType) > 0;
  return (
    <ol className={`rb${narrow ? ' rb-narrow' : ''}${late ? ' rb-late' : ''}`}>
      {rows.map((row, i) => {
        const team = view.teams.find(t => t.id === row.teamId);
        if (!team) return null;
        const u = (n: number) => `calc(var(--u) * ${n})`;
        // Tilläggsraden ("efter 3 s") står efter svaret och tar av samma bredd. Får den inte plats hamnar den under.
        const room = width - (row.sub ? Math.min(width / 2, row.sub.length * 0.95) : 0);
        const answer = row.parts ? row.parts.map(p => p.text).join(' · ') : row.answer;
        // Fyra eller fem lag bredvid en bild: raderna är låga, så ett svar på två rader får mindre text.
        const answerSize = narrow && rows.length > 3 && !row.parts
          ? Math.max(fitText(answer, 2.6, room, 1), Math.min(1.8, fitText(answer, 1.8, room, 2)))
          : fitText(answer, narrow ? 2.6 : 2.9, room, 2);
        return (
          <li key={team.id} className={`rb-row rb-${row.verdict}`} style={{ ['--team' as string]: colorHex(team.color), ['--d' as string]: `${wait + i * 120}ms`, animationDelay: `${wait + i * (late ? 120 : 90)}ms` }}>
            <TeamDot team={team} />
            <span className="rb-name" style={{ fontSize: u(fitText(team.name, narrow ? 1.7 : 2.2, narrow ? width : NAME_W)) }}>{team.name}</span>
            <span className="rb-answer" style={{ fontSize: u(answerSize) }}>
              {row.parts
                ? row.parts.map((p, n) => <span key={n} className={`rb-part${p.mark === '✗' ? ' rb-part-no' : ''}`}>{p.mark && <b>{p.mark}</b>} {p.text}</span>)
                : <span className="rb-text">{row.answer}</span>}
              {row.sub && <small className="rb-sub">{row.sub}</small>}
            </span>
            <ResultPill view={view} row={row} delay={wait + (late ? 0 : 350) + i * 120} />
            <LootLine view={view} row={row} />
          </li>
        );
      })}
    </ol>
  );
}

/** Facitscenen: rätt svar stort överst, resultattavlan under och vid behov en bild eller ledtrådar bredvid den. */
export function RevealScene({ view, top, kicker, answer, song, aside, children, rows }: {
  view: PublicView; top?: ReactNode; kicker?: ReactNode; answer?: string; song?: ReactNode; aside?: ReactNode; children?: ReactNode; rows?: ResultRow[];
}) {
  // Många lag och något mer än svaret ovanför: lägre rader, så att scenen ryms utan att krympas.
  const tight = view.teams.length > 3 && !!(kicker || children);
  return (
    <div className={`screen-center rb-scene${tight ? ' rb-tight' : ''}`}>
      {top}
      {kicker && <p className="rb-kicker">{kicker}</p>}
      {answer && <h1 className="rb-facit" style={{ fontSize: `calc(var(--u) * ${fitText(answer, tight ? 4.4 : 6, 90, answer.length > 60 ? 2 : 1, 0.8, 2.2)})` }}>{answer}</h1>}
      {song && <p className="rb-song">{song}</p>}
      {children}
      {aside ? <div className="rb-cols"><div className="rb-aside">{aside}</div><ResultBoard view={view} rows={rows} narrow /></div> : <ResultBoard view={view} rows={rows} />}
    </div>
  );
}
