declare global {
  interface Window { YT?: any; onYouTubeIframeAPIReady?: () => void }
}

let apiPromise: Promise<any> | undefined;
/** Laddar YouTubes IFrame-API en gång. */
export function loadYouTubeApi(): Promise<any> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  apiPromise ??= new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev?.(); resolve(window.YT); };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => { apiPromise = undefined; reject(new Error('YouTube gick inte att nå')); };
    document.head.appendChild(s);
  });
  return apiPromise;
}

/** code: YouTubes felkod, eller -1 om inget svar kom i tid. */
export type ProbeResult = { ok: true } | { ok: false; code: number };

/**
 * Provar att spela videon tyst i en dold spelare, som TV:n gör. YouTube säger först när den
 * ska spelas om ägaren stoppar inbäddning (fel 101/150), så det räcker inte att den laddar.
 */
export function probeVideo(YT: any, el: unknown, videoId: string, timeoutMs = 10_000): Promise<ProbeResult> {
  return new Promise(resolve => {
    let player: any;
    let done = false;
    const finish = (r: ProbeResult) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try { player?.destroy(); } catch { /* redan borta */ }
      resolve(r);
    };
    const timer = setTimeout(() => finish({ ok: false, code: -1 }), timeoutMs);
    player = new YT.Player(el, {
      videoId,
      width: 320, height: 180,
      playerVars: { autoplay: 0, controls: 0, playsinline: 1 },
      events: {
        onReady: (e: any) => { e.target.mute(); e.target.playVideo(); },
        onStateChange: (e: any) => { if (e.data === YT.PlayerState.PLAYING) finish({ ok: true }); },
        onError: (e: any) => finish({ ok: false, code: Number(e?.data) || 0 }),
      },
    });
  });
}
