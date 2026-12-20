import { createContext, useLayoutEffect, useState } from 'react';
import type { PublicView } from '@julquiz/shared';
import { fmtPts } from './Powerups';
import { GrinchArm } from './GrinchFigure';

/**
 * Grinchens ögonblick på resultattavlan. 'before': tavlan visar vad lagen själva fick. 'taken': armen har ryckt
 * poängen från offret. 'after': Grinchens lag har fått dem (eller hjärtat har växt), och tavlan visar slutläget.
 */
export type GrinchStage = 'before' | 'taken' | 'after';
export const GrinchStageContext = createContext<GrinchStage>('after');

/** Från att armen far in tills den rycker, i takt med steal.wav (smäller till 0,4 s in). */
const YANK_MS = 450;
/** Från att armen far in tills bytet landar hos Grinchens lag. */
const DROP_MS = 2050;
/** Hela armens spel, med vägen ut efter att den släppt bytet. */
export const HEIST_MS = 2800;
/** Hjärtats helskärm. */
export const HEART_MS = 4400;

/** Film och låttext: så länge står facit bredvid lagens svar innan domarna och poängen kommer, i ms. */
export const verdictDelay = (roundType: PublicView['roundType']): number => (roundType === 'film' || roundType === 'lyrics' ? 1600 : 0);

/** Från att tavlan visas tills poängen börjar komma, i ms. Närmast året och tidslinjen: året faller på plats först. */
export const boardDelay = (roundType: PublicView['roundType']): number => (roundType === 'nearYear' || roundType === 'timeline' ? 1300 : verdictDelay(roundType));

/**
 * Tiderna för Grinchens ögonblick, i ms från att resultattavlan visas: när det börjar, när offret blir av med
 * poängen och när allt är klart. Lagen hinner läsa svaret och sina egna poäng först. Mobilerna räknar likadant,
 * så att de aldrig berättar före TV:n.
 */
export function grinchBeat(view: Pick<PublicView, 'reveal' | 'roundType'>): { kind: 'heist' | 'heart'; at: number; taken: number; done: number } | undefined {
  const g = view.reveal?.grinch;
  if (!g) return undefined;
  const rows = boardDelay(view.roundType);
  if (g.heart !== undefined) {
    const at = rows + 2400;
    return { kind: 'heart', at, taken: at + HEART_MS, done: at + HEART_MS };
  }
  if (!g.targetId) return undefined;
  const at = rows + 2200;
  return { kind: 'heist', at, taken: at + YANK_MS, done: at + (g.stolen ? DROP_MS : YANK_MS) };
}

type Spot = { x: number; y: number };

/** Mitten på lagets poängbricka på skärmen. */
function pillSpot(teamId: string): Spot | undefined {
  const el = document.querySelector<HTMLElement>(`.rb-pill[data-team="${CSS.escape(teamId)}"]`);
  if (!el) return undefined;
  const r = el.getBoundingClientRect();
  if (!r.width) return undefined;
  // Scenen krymps med zoom. Äldre webbläsare (före Chrome 128) mäter då i scenens egna mått, inte skärmens.
  let z = 1;
  const modern = 'currentCSSZoom' in document.documentElement;
  if (!modern) for (let p: HTMLElement | null = el; p; p = p.parentElement) z *= Number(p.style.zoom) || 1;
  return { x: (r.left + r.width / 2) * z, y: (r.top + r.height / 2) * z };
}

/**
 * TV:n: den gröna armen far in från höger, rycker loss offrets poäng från resultattavlan och kommer tillbaka
 * med dem till Grinchens lag. Fick offret inga poäng griper den i tomma luften.
 */
export function GrinchHeist({ view }: { view: PublicView }) {
  const g = view.reveal?.grinch;
  const [spots, setSpots] = useState<{ from: Spot; to?: Spot }>();
  useLayoutEffect(() => {
    if (!g?.targetId) return;
    const from = pillSpot(g.targetId);
    if (from) setSpots({ from, to: pillSpot(g.teamId) });
    // Mäts en gång, när armen far in: raderna byter inte plats under rycket.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!g?.targetId || !spots) return null;
  const loot = g.stolen ? <span className="rb-pill heist-loot">{fmtPts(g.stolen)}</span> : null;
  return (
    <div className="heist" aria-hidden>
      <div className="heist-spot" style={{ left: spots.from.x, top: spots.from.y }}>
        <div className="grinch-heist-in"><div className="grinch-heist-yank">{loot && <div className="heist-carry">{loot}</div>}<GrinchArm /></div></div>
      </div>
      {loot && spots.to && (
        <div className="heist-spot heist-give" style={{ left: spots.to.x, top: spots.to.y }}>
          <div className="grinch-heist-bring"><div className="heist-carry">{loot}</div><GrinchArm /></div>
        </div>
      )}
    </div>
  );
}
