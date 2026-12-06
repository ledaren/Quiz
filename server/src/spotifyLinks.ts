export type SpotifyLink = { kind: 'playlist' | 'track'; id: string };

const WEB = /^https?:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(playlist|track)\/([A-Za-z0-9]+)(?:[/?#].*)?$/;
const URI = /^spotify:(playlist|track):([A-Za-z0-9]+)$/;

/** Tolkar en Spotify-länk eller URI till en spellista eller låt. */
export function parseSpotifyLink(text: string): SpotifyLink | undefined {
  const m = text.trim().match(WEB) ?? text.trim().match(URI);
  return m ? { kind: m[1] as SpotifyLink['kind'], id: m[2] } : undefined;
}
