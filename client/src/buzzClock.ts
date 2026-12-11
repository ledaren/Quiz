import { useEffect, useRef, useState } from 'react';

/** Introtävlingen: så många sekunder har det buzzande laget på sig att säga titeln (bara en klocka – quizmastern dömer). */
export const BUZZ_ANSWER_S = 5;
/** Så länge felbuzz-blixten står på TV:n. */
export const WRONG_FLASH_MS = 1500;

/** Klockan efter buzz, på TV:n och i det buzzande lagets mobil. */
export const buzzClockText = (left: number) => (left > 0 ? `Säg titeln – ${left}…` : 'Tiden är ute!');

/** Blixten på TV:n när ett lag buzzat fel. */
export const wrongFlashText = (name: string) => `✗ Fel, ${name}! Nu kan de andra buzza.`;

/**
 * Sekunder kvar för det buzzande laget. Klockan startar när buzzen syns (key ändras vid varje ny buzz) och
 * stannar på 0. Utan key (ingen buzz) blir svaret undefined.
 */
export function useBuzzClock(key: string | undefined): number | undefined {
  const [left, setLeft] = useState(BUZZ_ANSWER_S);
  useEffect(() => {
    if (!key) return;
    const start = Date.now();
    setLeft(BUZZ_ANSWER_S);
    const t = setInterval(() => {
      const n = Math.max(0, BUZZ_ANSWER_S - Math.floor((Date.now() - start) / 1000));
      setLeft(n);
      if (n === 0) clearInterval(t);
    }, 200);
    return () => clearInterval(t);
  }, [key]);
  return key ? left : undefined;
}

/**
 * Laget som nyss blev utelåst (felbuzz), i WRONG_FLASH_MS. Lag som redan var utelåsta när vyn laddades
 * (eller när en ny låt börjar) blixtrar inte.
 */
export function useFreshLockout(lockedOut: string[], itemKey: string): string | undefined {
  const seen = useRef<{ key: string; ids: Set<string> } | null>(null);
  const [fresh, setFresh] = useState<string | undefined>();
  const ids = lockedOut.join(',');
  useEffect(() => {
    if (!seen.current || seen.current.key !== itemKey) { seen.current = { key: itemKey, ids: new Set(lockedOut) }; return; }
    const added = lockedOut.filter(id => !seen.current!.ids.has(id));
    added.forEach(id => seen.current!.ids.add(id));
    if (added.length) setFresh(added[added.length - 1]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids, itemKey]);
  useEffect(() => {
    if (!fresh) return;
    const t = setTimeout(() => setFresh(undefined), WRONG_FLASH_MS);
    return () => clearTimeout(t);
  }, [fresh]);
  return fresh;
}
