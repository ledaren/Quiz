import type { SpotifyTokensIn } from '@julquiz/shared';

const SCOPES = 'user-read-playback-state user-modify-playback-state playlist-read-private playlist-read-collaborative';
const redirectUri = () => `${location.origin}/callback`;
const b64url = (buf: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export const getClientId = () => localStorage.getItem('julquiz:spotifyClientId') ?? import.meta.env.VITE_SPOTIFY_CLIENT_ID ?? '';

/** Startar Spotify-inloggning (PKCE). Efter inloggning kommer man tillbaka till /callback och sedan till returnPath. */
export async function startSpotifyLogin(clientId: string, returnPath: string) {
  if (!window.isSecureContext || !crypto.subtle) {
    throw new Error('Koppla Spotify från datorn (http://127.0.0.1:5173). Spotify-inloggning fungerar inte via nätverksadressen. Sedan kan du styra quizet från mobilen.');
  }
  localStorage.setItem('julquiz:spotifyClientId', clientId);
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(64)));
  localStorage.setItem('julquiz:spotifyVerifier', verifier);
  localStorage.setItem('julquiz:spotifyReturn', returnPath);
  const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  location.href = 'https://accounts.spotify.com/authorize?' + new URLSearchParams({
    client_id: clientId, response_type: 'code', redirect_uri: redirectUri(), scope: SCOPES,
    code_challenge_method: 'S256', code_challenge: challenge,
  });
}

/** Växlar koden mot token. Sparar dem i sessionStorage så att host-sidan kan skicka dem till servern. */
export async function finishSpotifyLogin(code: string): Promise<string> {
  const clientId = getClientId();
  const r = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code', code, redirect_uri: redirectUri(), client_id: clientId,
      code_verifier: localStorage.getItem('julquiz:spotifyVerifier') ?? '',
    }),
  });
  const j = await r.json();
  if (!j.access_token) throw new Error(`Spotify-inloggningen misslyckades: ${j.error_description ?? j.error ?? r.status}`);
  const tokens: SpotifyTokensIn = { accessToken: j.access_token, refreshToken: j.refresh_token, expiresAt: Date.now() + j.expires_in * 1000, expiresIn: j.expires_in, clientId };
  sessionStorage.setItem('julquiz:pendingSpotify', JSON.stringify(tokens));
  return localStorage.getItem('julquiz:spotifyReturn') ?? '/';
}

export function takePendingTokens(): SpotifyTokensIn | undefined {
  const raw = sessionStorage.getItem('julquiz:pendingSpotify');
  sessionStorage.removeItem('julquiz:pendingSpotify');
  return raw ? JSON.parse(raw) : undefined;
}
