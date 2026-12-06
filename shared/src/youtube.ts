const HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be', 'www.youtu.be']);
const ID = /^[A-Za-z0-9_-]{11}$/;

/** Videons id ur en vanlig YouTube-länk (watch, youtu.be, shorts, embed). undefined om det inte är en. */
export function youtubeId(link: string): string | undefined {
  let u: URL;
  try { u = new URL(String(link ?? '').trim()); } catch { return undefined; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return undefined;
  const host = u.hostname.toLowerCase();
  if (!HOSTS.has(host)) return undefined;
  const parts = u.pathname.split('/').filter(Boolean);
  const id = host.endsWith('youtu.be') ? parts[0]
    : parts[0] === 'watch' ? u.searchParams.get('v') ?? undefined
    : parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'live' ? parts[1]
    : undefined;
  return id && ID.test(id) ? id : undefined;
}
