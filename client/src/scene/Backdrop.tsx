import type { PublicView } from '@julquiz/shared';
import { u } from './parts';

export const Tree = ({ x, star }: { x: number; star?: boolean }) => (
  <svg className="rum-tree" style={{ left: u(x - 7.5) }} viewBox="0 0 150 200">
    <path d="M66 176h18v24H66z" fill="#6b3f1f" />
    <path d="M75 2 112 66H98l32 50h-14l30 62H4l30-62H20l32-50H38z" fill="#1f6d49" />
    <path d="M48 66q27 16 54 0M32 120q43 24 86 0" fill="none" stroke="#ffd34d" strokeWidth="5" />
    <circle cx="66" cy="46" r="6" fill="#ff5a66" /><circle cx="96" cy="98" r="6" fill="#6cb6ff" /><circle cx="52" cy="106" r="6" fill="#ffd34d" /><circle cx="92" cy="156" r="6" fill="#ff5a66" />
    {star && <path d="m75-6 5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#ffd34d" />}
  </svg>
);

/** Rundans plats bakom figurerna: samma under presentationen som under spelet. Introtävlingen har en scen, Närmast året en frusen sjö, Resan en by om natten, Film en biosalong och Fortsätt texten en kyrka, Tidslinjen en låg kulle under ljusslingan, Låt + följdfrågor två granar, Steg-intro snö under trappan, Röda tråden en timmerstuga med trasmatta, övriga ett golv i rundans färg. */
export function Backdrop({ type }: { type: PublicView['roundType'] }) {
  return (
    <div className="rum-place" aria-hidden>
      {type === 'intro' && <><i className="rum-cone" /><i className="rum-cone" /><i className="rum-cone" /></>}
      {type === 'journey' && <><i className="rum-aurora" /><i className="rum-hills" /></>}
      {type === 'film' && <><i className="rum-curtain" /><i className="rum-curtain rum-curtain-right" /></>}
      {type === 'lyrics' && [3, 21, 70, 88].map(x => <i key={x} className="rum-window" style={{ left: u(x) }} />)}
      {type === 'questions' && [21.5, 78.5].map(x => <Tree key={x} x={x} />)}
      {type === 'thread' && <i className="rum-logs" />}
      <div className={`rum-floor${type === 'intro' || type === 'thread' ? ' rum-planks' : type === 'journey' || type === 'questions' || type === 'snippet' ? ' rum-snow' : type === 'nearYear' ? ' rum-ice' : type === 'timeline' ? ' rum-earth' : ''}`} />
      {type === 'thread' && <i className="rum-rug" />}
    </div>
  );
}
