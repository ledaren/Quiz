import { useContext, type ReactNode } from 'react';
import type { PublicView } from '@julquiz/shared';
import { colorHex, TeamDot } from '../shared-ui';
import { fitText, resultRows, type ResultRow } from '../resultRows';
import { GrinchFigure } from './GrinchFigure';
import { GrinchStageContext } from './GrinchHeist';
import { revealMarks, TimelineList } from './TeamRound';

/** Svarskolumnens bredd i tavlans enhet, med tavlan i full bredd respektive bredvid en bild eller ledtrådar. */
const ANSWER_W = 44;
const ANSWER_W_NARROW = 36;
const NAME_W = 25;

/**
 * Resultattavlan: TV:ns facit ser likadant ut i alla rundor. En rad per lag med svaret, rätt eller fel och poängen.
 * Måtten räknas i --u (skärmens bredd eller höjd, den som är trängst), så att raderna fyller TV:n utan att krocka.
 */
export function ResultBoard({ view, rows = resultRows(view), narrow = false }: { view: PublicView; rows?: ResultRow[]; narrow?: boolean }) {
  const width = narrow ? ANSWER_W_NARROW : ANSWER_W;
  // Närmast året: rätt år faller ner på linjen först, sedan kommer lagens rader.
  const wait = view.roundType === 'nearYear' ? 1300 : 0;
  // Innan Grinchen varit framme visar tavlan vad lagen själva fick. Dess rad tar plats från början, så att inget hoppar.
  const stage = useContext(GrinchStageContext);
  return (
    <ol className={`rb${narrow ? ' rb-narrow' : ''}`}>
      {rows.map((row, i) => {
        const team = view.teams.find(t => t.id === row.teamId);
        if (!team) return null;
        const u = (n: number) => `calc(var(--u) * ${n})`;
        // Tilläggsraden ("efter 3 s") står efter svaret och tar av samma bredd. Får den inte plats hamnar den under.
        const room = width - (row.sub ? Math.min(width / 2, row.sub.length * 0.95) : 0);
        const robbed = view.reveal?.grinch?.targetId === team.id;
        const waiting = stage === 'before' || (stage === 'taken' && !robbed);
        const pill = (waiting && row.before) || row.pill;
        const swapped = !!row.before && !waiting;
        const cards = view.roundType === 'timeline' ? (view.timelines[team.id]?.length ?? 0) + 1 : 0;
        const answer = row.parts ? row.parts.map(p => p.text).join(' · ') : row.answer;
        // Fyra eller fem lag bredvid en bild: raderna är låga, så ett svar på två rader får mindre text.
        const answerSize = narrow && rows.length > 3 && !row.parts
          ? Math.max(fitText(answer, 2.6, room, 1), Math.min(1.8, fitText(answer, 1.8, room, 2)))
          : fitText(answer, narrow ? 2.6 : 2.9, room, 2);
        return (
          <li key={team.id} className={`rb-row rb-${row.verdict}`} style={{ ['--team' as string]: colorHex(team.color), animationDelay: `${wait + i * 90}ms` }}>
            <TeamDot team={team} />
            <span className="rb-name" style={{ fontSize: u(fitText(team.name, narrow ? 1.7 : 2.2, narrow ? width : NAME_W)) }}>{team.name}</span>
            <span className="rb-answer" style={{ fontSize: u(cards ? Math.min(2.2, width / (cards * 3.5)) : answerSize) }}>
              {view.roundType === 'timeline' && view.reveal
                ? <TimelineList years={view.timelines[team.id] ?? []} {...revealMarks(view.reveal, team.id)} />
                : row.parts
                  ? row.parts.map((p, n) => <span key={n} className={`rb-part${p.mark === '✗' ? ' rb-part-no' : ''}`}><b>{p.mark}</b> {p.text}</span>)
                  : <span className="rb-text">{row.answer}</span>}
              {row.sub && <small className="rb-sub">{row.sub}</small>}
            </span>
            <em key={swapped ? 'efter' : 'egna'} data-team={team.id} className={`rb-pill${pill.loot ? ' rb-pill-loot' : ''}${pill.struck ? ' rb-pill-struck' : ''}`} aria-label={pill.label}
              style={{ animationDelay: swapped ? '0s' : `${wait + 350 + i * 120}ms` }}>
              {pill.struck && <s>{pill.struck}</s>} {pill.text}
            </em>
            {row.grinch && <span className={`rb-loot${row.grinch.heart ? ' rb-loot-heart' : ''}${waiting ? ' rb-loot-wait' : ''}`} aria-hidden={waiting}><GrinchFigure heart={row.grinch.heart} />{row.grinch.text}</span>}
          </li>
        );
      })}
    </ol>
  );
}

/** Facitscenen: rätt svar stort överst, resultattavlan under och vid behov en bild eller ledtrådar bredvid den. */
export function RevealScene({ view, kicker, answer, song, aside, children, rows }: {
  view: PublicView; kicker?: ReactNode; answer?: string; song?: ReactNode; aside?: ReactNode; children?: ReactNode; rows?: ResultRow[];
}) {
  // Många lag och något mer än svaret ovanför: lägre rader, så att scenen ryms utan att krympas.
  const tight = view.teams.length > 3 && !!(kicker || children);
  return (
    <div className={`screen-center rb-scene${tight ? ' rb-tight' : ''}`}>
      {kicker && <p className="rb-kicker">{kicker}</p>}
      {answer && <h1 className="rb-facit" style={{ fontSize: `calc(var(--u) * ${fitText(answer, tight ? 4.4 : 6, 90, answer.length > 60 ? 2 : 1, 0.8, 2.2)})` }}>{answer}</h1>}
      {song && <p className="rb-song">{song}</p>}
      {children}
      {aside ? <div className="rb-cols"><div className="rb-aside">{aside}</div><ResultBoard view={view} rows={rows} narrow /></div> : <ResultBoard view={view} rows={rows} />}
    </div>
  );
}
