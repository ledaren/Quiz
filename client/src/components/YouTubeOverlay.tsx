import { useEffect, useRef, useState } from 'react';

declare global {
  interface Window { YT?: any; onYouTubeIframeAPIReady?: () => void }
}

let apiPromise: Promise<any> | undefined;
/** Laddar YouTubes IFrame-API en gång. */
function loadApi(): Promise<any> {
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

const LOAD_TIMEOUT_MS = 15_000;
const GIVE_UP_MS = 5_000;

/** Videon i helskärm på TV:n. onEnded anropas när den är slut, eller med YouTubes felkod när den inte gick att spela. */
export function YouTubeOverlay({ youtubeId, onEnded }: { youtubeId: string; onEnded: (error?: number) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const ended = useRef(onEnded);
  ended.current = onEnded;

  useEffect(() => {
    let player: any;
    let done = false;
    let giveUp: ReturnType<typeof setTimeout> | undefined;
    const fail = (code = 0) => {
      if (done) return;
      done = true;
      setFailed(true);
      giveUp = setTimeout(() => ended.current(code), GIVE_UP_MS);
    };
    const timeout = setTimeout(() => fail(), LOAD_TIMEOUT_MS);
    loadApi().then(YT => {
      if (done || !host.current) return;
      player = new YT.Player(host.current, {
        videoId: youtubeId,
        width: '100%', height: '100%',
        playerVars: { autoplay: 1, controls: 0, rel: 0, playsinline: 1, modestbranding: 1 },
        events: {
          onReady: (e: any) => { clearTimeout(timeout); e.target.playVideo(); },
          onStateChange: (e: any) => { if (e.data === YT.PlayerState.ENDED && !done) { done = true; ended.current(); } },
          onError: (e: any) => { clearTimeout(timeout); fail(Number(e?.data) || 0); },
        },
      });
    }).catch(() => { clearTimeout(timeout); fail(); });
    return () => {
      done = true;
      clearTimeout(timeout); clearTimeout(giveUp);
      try { player?.destroy(); } catch { /* redan borta */ }
    };
  }, [youtubeId]);

  return (
    <div className="video-overlay" role="dialog" aria-label="Video">
      {failed ? <p className="screen-sub">Videon gick inte att spela</p> : <div className="video-frame"><div ref={host} /></div>}
    </div>
  );
}
