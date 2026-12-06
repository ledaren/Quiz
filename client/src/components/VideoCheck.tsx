import { useEffect, useRef, useState } from 'react';
import { youtubeErrorText } from '@julquiz/shared';
import { loadYouTubeApi, probeVideo, type ProbeResult } from '../youtubeApi';

/** Svar per video, så att samma länk bara provas en gång per besök i editorn. */
const results = new Map<string, Promise<ProbeResult>>();

/** Provar att videon går att spela inbäddad, som på TV:n, och säger till om YouTube stoppar den. */
export function VideoCheck({ youtubeId }: { youtubeId: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [result, setResult] = useState<ProbeResult | 'checking'>('checking');

  useEffect(() => {
    let alive = true;
    setResult('checking');
    // Vänta en stund, så att länken inte provas medan den skrivs.
    const t = setTimeout(() => {
      let p = results.get(youtubeId);
      if (!p) {
        const el = document.createElement('div');
        host.current?.appendChild(el);
        p = loadYouTubeApi().then(YT => probeVideo(YT, el, youtubeId), () => ({ ok: false, code: -1 }) as ProbeResult);
        p.then(r => { el.remove(); if (!r.ok && r.code === -1) results.delete(youtubeId); });
        results.set(youtubeId, p);
      }
      void p.then(r => { if (alive) setResult(r); });
    }, 600);
    return () => { alive = false; clearTimeout(t); };
  }, [youtubeId]);

  return (
    <>
      <div ref={host} className="video-probe" aria-hidden="true" />
      {result === 'checking' && <small className="muted">Kontrollerar att videon går att spela på TV:n…</small>}
      {result !== 'checking' && result.ok && <small className="muted">Videon går att spela på TV:n.</small>}
      {result !== 'checking' && !result.ok && (
        <small className="error">{result.code === -1 ? 'Kunde inte kontrollera videon just nu (är datorn ute på nätet?).' : youtubeErrorText(result.code || undefined)}</small>
      )}
    </>
  );
}
