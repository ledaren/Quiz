import type { PublicView } from '@julquiz/shared';
import { u } from './parts';

/** Rundans plats bakom figurerna: samma under presentationen som under spelet. Introtävlingen har en scen, Närmast året en frusen sjö, Resan en by om natten, Film en biosalong och Fortsätt texten en kyrka, Tidslinjen en låg kulle under ljusslingan, övriga ett golv i rundans färg. */
export function Backdrop({ type }: { type: PublicView['roundType'] }) {
  return (
    <div className="rum-place" aria-hidden>
      {type === 'intro' && <><i className="rum-cone" /><i className="rum-cone" /><i className="rum-cone" /></>}
      {type === 'journey' && <><i className="rum-aurora" /><i className="rum-hills" /></>}
      {type === 'film' && <><i className="rum-curtain" /><i className="rum-curtain rum-curtain-right" /></>}
      {type === 'lyrics' && [3, 21, 70, 88].map(x => <i key={x} className="rum-window" style={{ left: u(x) }} />)}
      <div className={`rum-floor${type === 'intro' ? ' rum-planks' : type === 'journey' ? ' rum-snow' : type === 'nearYear' ? ' rum-ice' : type === 'timeline' ? ' rum-earth' : ''}`} />
    </div>
  );
}
