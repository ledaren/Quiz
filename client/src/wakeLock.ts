import { useEffect } from 'react';

export interface Sentinel { release(): Promise<void>; addEventListener(type: 'release', fn: () => void): void }
export interface WakeLockApi { request(type: 'screen'): Promise<Sentinel> }
export interface VisibilityDoc {
  visibilityState: string;
  addEventListener(type: 'visibilitychange', fn: () => void): void;
  removeEventListener(type: 'visibilitychange', fn: () => void): void;
}

/**
 * Håller skärmen vaken tills den returnerade funktionen anropas.
 * Webbläsaren släpper låset när sidan göms (annan app, skärmen släckt för hand), så det tas igen när sidan syns.
 */
export function holdWakeLock(api: WakeLockApi, doc: VisibilityDoc): () => void {
  let lock: Sentinel | undefined;
  let asking = false;
  let stopped = false;
  const take = () => {
    if (stopped || lock || asking || doc.visibilityState !== 'visible') return;
    asking = true;
    api.request('screen').then(l => {
      asking = false;
      if (stopped) { void l.release().catch(() => {}); return; }
      lock = l;
      l.addEventListener('release', () => { if (lock === l) lock = undefined; });
    }).catch(() => { asking = false; /* t.ex. batterisparläge: skärmen får släckas som vanligt */ });
  };
  take();
  doc.addEventListener('visibilitychange', take);
  return () => {
    stopped = true;
    doc.removeEventListener('visibilitychange', take);
    void lock?.release().catch(() => {});
  };
}

/**
 * Håller mobilens skärm vaken medan active är sant, så att laget kan buzza och svara utan att låsa upp telefonen.
 * Gör ingenting där webbläsaren saknar stöd (då gäller telefonens vanliga skärmsläckning).
 */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    const api = (navigator as unknown as { wakeLock?: WakeLockApi }).wakeLock;
    if (!active || !api) return;
    return holdWakeLock(api, document);
  }, [active]);
}
