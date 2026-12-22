import type { PublicView } from '@julquiz/shared';
import { colorHex, TeamDot, teamLabel } from '../shared-ui';
import { useFreshLockout, wrongFlashText } from '../buzzClock';
import { RevealScene } from './ResultBoard';
import { SackFacit, SackScreen } from './SackStage';
import { SnippetScreen } from './Snippet';
import { ThreadSong, ThreadSongFacit } from './Thread';

const nameOf = (v: PublicView, id: string) => v.teams.find(t => t.id === id);
const Eq = ({ small }: { small?: boolean }) => <div className={`equalizer${small ? ' equalizer-small' : ''}`} aria-hidden><span /><span /><span /><span /><span /></div>;

/** TV-vyn medan en låt spelas, för grentyper utöver årtal. Returnerar null om standardvyn ska visas. */
/** Nedräkningen visas inte här utan i studioskylten överst (StageHead i Screen.tsx). */
export function ScreenPlaying({ view }: { view: PublicView }) {
  const t = view.roundType;
  if (t === 'sack' && view.phase === 'answering') return <SackScreen view={view} />;
  if (t === 'thread' && (view.phase === 'playing' || view.phase === 'answering') && view.thread) return <ThreadSong view={view} eq={<Eq small />} answered={<Answered view={view} />} />;
  if (t === 'snippet' && view.phase === 'playing') return <SnippetScreen view={view} eq={<Eq small />} answered={<Answered view={view} ids={view.clueGuessedTeamIds} />} />;
  return null;
}

/** TV:n: blixten efter en felbuzz, så att rummet ser vad som hände och vet att de andra får buzza. */
export function WrongBuzzFlash({ view }: { view: PublicView }) {
  const fresh = useFreshLockout(view.roundType === 'intro' ? view.lockedOut : [], `${view.roundNo}-${view.itemNo}`);
  if (!fresh || view.roundType !== 'intro') return null;
  const team = nameOf(view, fresh);
  return <div className="wrong-flash" role="status" style={{ ['--team' as string]: colorHex(team?.color ?? '') }}><p>{wrongFlashText(team?.name ?? '?')}</p></div>;
}

/** TV-vyns facit, i alla rundor utom finalen: rätt svar överst och lagen på resultattavlan. */
export function ScreenReveal({ view }: { view: PublicView }) {
  const r = view.reveal!;
  const t = view.roundType;
  const artist = `${r.artist} (${r.year})`;
  if (t === 'sack') return <SackFacit view={view} />;
  if (t === 'thread' && view.thread) return <ThreadSongFacit view={view} />;
  if (t === 'snippet') return <RevealScene view={view} answer={r.title} song={artist} />;
  return null;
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
