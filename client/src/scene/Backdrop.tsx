import type { PublicView } from '@julquiz/shared';

/** Rundans plats bakom figurerna: samma under presentationen som under spelet. Introtävlingen har en scen, Resan en by om natten, övriga ett golv i rundans färg. */
export function Backdrop({ type }: { type: PublicView['roundType'] }) {
  return (
    <div className="rum-place" aria-hidden>
      {type === 'intro' && <><i className="rum-cone" /><i className="rum-cone" /><i className="rum-cone" /></>}
      {type === 'journey' && <><i className="rum-aurora" /><i className="rum-hills" /></>}
      <div className={`rum-floor${type === 'intro' ? ' rum-planks' : type === 'journey' ? ' rum-snow' : ''}`} />
    </div>
  );
}
