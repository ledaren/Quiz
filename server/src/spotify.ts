import type { SpotifyDevice, SpotifyTokens } from '@julquiz/shared';

const API = 'https://api.spotify.com/v1';
const TOKEN_URL = 'https://accounts.spotify.com/api/token';
const REFRESH_MARGIN_MS = 60_000;

/** Minimal Spotify Web API-klient för uppspelning. Förnyar token själv (PKCE: bara client_id behövs). */
export class SpotifyClient {
  constructor(
    private tokens: SpotifyTokens,
    private fetchFn: typeof fetch = fetch,
    private onTokens?: (t: SpotifyTokens) => void,
  ) {}

  async play(uri: string, positionMs: number, deviceId?: string): Promise<void> {
    const q = deviceId ? `?device_id=${encodeURIComponent(deviceId)}` : '';
    await this.call('PUT', `/me/player/play${q}`, { uris: [uri], position_ms: Math.max(0, Math.round(positionMs)) });
  }

  /** Fortsätter där musiken pausades. */
  async resume(deviceId?: string): Promise<void> {
    const q = deviceId ? `?device_id=${encodeURIComponent(deviceId)}` : '';
    await this.call('PUT', `/me/player/play${q}`);
  }

  async pause(): Promise<void> {
    await this.call('PUT', '/me/player/pause');
  }

  async devices(): Promise<SpotifyDevice[]> {
    const d = (await this.call('GET', '/me/player/devices')) as { devices?: any[] } | null;
    return (d?.devices ?? []).map(x => ({ id: x.id, name: x.name, type: x.type, isActive: !!x.is_active }));
  }

  private refreshing?: Promise<void>;

  private async refreshIfNeeded(force = false) {
    if (!force && this.tokens.expiresAt > Date.now() + REFRESH_MARGIN_MS) return;
    // Samtidiga anrop delar på en och samma förnyelse (refresh-token kan bara användas en gång).
    this.refreshing ??= this.refresh().finally(() => { this.refreshing = undefined; });
    await this.refreshing;
  }

  private async refresh() {
    const r = await this.fetchFn(TOKEN_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: this.tokens.refreshToken, client_id: this.tokens.clientId }).toString(),
    });
    const j = (await r.json().catch(() => ({}))) as any;
    if (!r.ok || !j.access_token) throw new Error('Spotify-inloggningen har gått ut – koppla Spotify igen');
    this.tokens = {
      ...this.tokens,
      accessToken: j.access_token,
      refreshToken: j.refresh_token ?? this.tokens.refreshToken,
      expiresAt: Date.now() + (j.expires_in ?? 3600) * 1000,
    };
    this.onTokens?.(this.tokens);
  }

  private async call(method: string, path: string, body?: unknown): Promise<unknown> {
    await this.refreshIfNeeded();
    const send = () => this.fetchFn(API + path, {
      method,
      headers: { Authorization: `Bearer ${this.tokens.accessToken}`, 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    let r = await send();
    if (r.status === 401) {
      await this.refreshIfNeeded(true);
      r = await send();
    }
    const text = await r.text();
    const data = text ? JSON.parse(text) : null;
    if (r.status === 404 && path.startsWith('/me/player')) throw new Error('Ingen aktiv Spotify-enhet – öppna Spotify och välj enhet');
    if (r.status === 401) throw new Error('Spotify-inloggningen har gått ut – koppla Spotify igen');
    if (r.status === 403) throw new Error('Spotify nekade anropet (kräver Premium)');
    if (!r.ok) throw new Error(`Spotify-fel ${r.status}: ${data?.error?.message ?? ''}`.trim());
    return data;
  }
}
