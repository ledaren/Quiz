/**
 * Etiketterna på Närmast årets tidslinje. Allt i procent av linjens bredd.
 * Raderna: jämna ligger ovanför linjen, udda under; avståndet till linjen växer med Math.floor(lane / 2).
 */
export interface LabelSpot {
  lane: number;
  /** Etikettens mittpunkt (procent). Etiketten täcker alltid sin prick, så strecket ner till pricken når fram. */
  center: number;
}

/** Luft mellan två etiketter på samma rad, och runt den gula stapeln (procent). */
const PAD = 1;
const BAR = 1.5;

/**
 * pos är prickarnas läge, sorterade stigande; widths etiketternas bredd; correct var den gula stapeln står.
 * Etiketter hålls inom linjen (0–100). Ovanför linjen står stapeln: där flyttas en etikett åt sidan om den
 * annars skulle täcka stapeln, och går det inte läggs den under linjen.
 */
export function placeLabels(pos: number[], widths: number[], correct: number): LabelSpot[] {
  const out: LabelSpot[] = [];
  pos.forEach((p, i) => {
    const w = Math.min(widths[i] ?? 10, 100);
    const half = w / 2;
    const base = Math.min(100 - half, Math.max(half, p));
    const covers = (c: number) => c - half <= p + 1e-9 && c + half >= p - 1e-9 && c - half >= -1e-9 && c + half <= 100 + 1e-9;
    const centerFor = (lane: number): number | undefined => {
      if (lane % 2) return base;
      // Ovanför: stapeln får inte skymmas.
      if (base + half < correct - BAR || base - half > correct + BAR) return base;
      if (p < correct - BAR) { const c = Math.min(base, correct - BAR - half); return covers(c) ? c : undefined; }
      if (p > correct + BAR) { const c = Math.max(base, correct + BAR + half); return covers(c) ? c : undefined; }
      return undefined;
    };
    for (let lane = 0; ; lane++) {
      const c = centerFor(lane);
      if (c === undefined) continue;
      const clash = out.some((o, j) => o.lane === lane && Math.abs(o.center - c) < (Math.min(widths[j] ?? 10, 100) + w) / 2 + PAD);
      if (!clash) { out.push({ lane, center: c }); break; }
    }
  });
  return out;
}
