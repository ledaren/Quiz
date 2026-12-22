import type { PublicView } from '@julquiz/shared';
import { colorHex, teamLabel } from '../shared-ui';
import { useFreshLockout, wrongFlashText } from '../buzzClock';

const nameOf = (v: PublicView, id: string) => v.teams.find(t => t.id === id);

/** TV:n: blixten efter en felbuzz, så att rummet ser vad som hände och vet att de andra får buzza. */
export function WrongBuzzFlash({ view }: { view: PublicView }) {
  const fresh = useFreshLockout(view.roundType === 'intro' ? view.lockedOut : [], `${view.roundNo}-${view.itemNo}`);
  if (!fresh || view.roundType !== 'intro') return null;
  const team = nameOf(view, fresh);
  return <div className="wrong-flash" role="status" style={{ ['--team' as string]: colorHex(team?.color ?? '') }}><p>{wrongFlashText(team?.name ?? '?')}</p></div>;
}

/** Lagen som chips; de i ids lyser (har svarat, gissat eller satsat). */
export function Answered({ view, ids = view.answeredTeamIds }: { view: PublicView; ids?: string[] }) {
  return (
    <div className="answered">
      {view.teams.map(t => (
        <span key={t.id} className={`chip${ids.includes(t.id) ? ' chip-on' : ''}`} style={{ ['--team' as string]: colorHex(t.color) }}>{teamLabel(t)}</span>
      ))}
    </div>
  );
}
