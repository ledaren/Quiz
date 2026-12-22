import { useContext } from 'react';
import type { PublicView } from '@julquiz/shared';
import type { ResultRow } from '../resultRows';
import { GrinchFigure } from './GrinchFigure';
import { GrinchStageContext } from './GrinchHeist';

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
