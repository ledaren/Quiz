import type { SpotifyDevice, SpotifyTokens } from '@julquiz/shared';

const API = 'https://api.spotify.com/v1';
const TOKEN_URL = 'https://accounts.spotify.com/api/token';
const REFRESH_MARGIN_MS = 60_000;

export interface ImportedTrack {
  spotifyId: string; spotifyUri: string; title: string; artist: string; year: number; album: string; durationMs: number;
}

const toImported = (t: any): ImportedTrack => ({
  spotifyId: t.id,
  spotifyUri: t.uri,
  title: t.name,
  artist: (t.artists ?? []).map((a: any) => a.name).join(' & '),
  year: Number(String(t.album?.release_date ?? '').slice(0, 4)) || 0,
  album: t.album?.name ?? '',
  durationMs: t.duration_ms ?? 0,
});

/** Minimal Spotify Web API-klient för uppspelning. Förnyar token själv (PKCE: bara client_id behövs). */
export class SpotifyClient {
  constructor(
    private tokens: SpotifyTokens,
    private fetchFn: typeof fetch = fetch,
    private onTokens?: (t: SpotifyTokens) => void,
  ) {}

  async play(uri: string, positionMs: number, deviceId?: string): Promise<void> {
    const q = deviceId ? `?device_id=${encodeURIComponent(deviceId)}` : '';
    const pos = Math.max(0, Math.round(positionMs));
    await this.call('PUT', `/me/player/play${q}`, { uris: [uri], position_ms: pos });
    // Spotify-appen på datorn struntar ibland i position_ms och börjar från 0:00, så hoppa dit uttryckligen.
    if (pos > 0) {
      const d = deviceId ? `&device_id=${encodeURIComponent(deviceId)}` : '';
      await this.call('PUT', `/me/player/seek?position_ms=${pos}${d}`);
    }
  }

  /**
   * Spelar en spellista blandat (bakgrundsmusiken), från `from`: en låt, eller en plats i listan när låtarna inte är
   * kända. Utan den börjar Spotify alltid med listans första låt, så då hoppar den fram en låt när blandningen är på.
   */
  async playContext(contextUri: string, deviceId?: string, from?: string | number): Promise<void> {
    const q = deviceId ? `?device_id=${encodeURIComponent(deviceId)}` : '';
    await this.call('PUT', `/me/player/play${q}`, { context_uri: contextUri, ...(from === undefined ? {} : { offset: typeof from === 'number' ? { position: from } : { uri: from } }) });
    const d = deviceId ? `&device_id=${encodeURIComponent(deviceId)}` : '';
    // Blandningen är trevlig men inte nödvändig: vissa enheter vägrar.
    await this.call('PUT', `/me/player/shuffle?state=true${d}`).catch(() => {});
    if (from === undefined) await this.call('POST', `/me/player/next${q}`).catch(() => {});
  }

  /** Enhetens volym i procent, eller undefined om den inte går att läsa. */
  async volume(): Promise<number | undefined> {
    const d = (await this.call('GET', '/me/player')) as any;
    const v = d?.device?.volume_percent;
    return typeof v === 'number' ? v : undefined;
  }

  async setVolume(percent: number, deviceId?: string, signal?: AbortSignal): Promise<void> {
    const d = deviceId ? `&device_id=${encodeURIComponent(deviceId)}` : '';
    await this.call('PUT', `/me/player/volume?volume_percent=${Math.max(0, Math.min(100, Math.round(percent)))}${d}`, undefined, signal);
  }

  /** Fortsätter där musiken pausades. */
  async resume(deviceId?: string): Promise<void> {
    const q = deviceId ? `?device_id=${encodeURIComponent(deviceId)}` : '';
    try {
      await this.call('PUT', `/me/player/play${q}`);
    } catch (e) {
      // Musiken spelar redan (någon tryckte i Spotify); då är målet nått.
      if (!/Restriction violated/i.test(String((e as Error).message))) throw e;
    }
  }

  async pause(): Promise<void> {
    try {
      await this.call('PUT', '/me/player/pause');
    } catch (e) {
      // Spotify vägrar pausa musik som redan är pausad; då är målet redan nått.
      if (!/Restriction violated/i.test(String((e as Error).message))) throw e;
    }
  }

  async devices(): Promise<SpotifyDevice[]> {
    const d = (await this.call('GET', '/me/player/devices')) as { devices?: any[] } | null;
    return (d?.devices ?? []).map(x => ({ id: x.id, name: x.name, type: x.type, isActive: !!x.is_active }));
  }

  /** Alla låtar i en spellista, alla sidor. Lokala filer, borttagna låtar och poddavsnitt hoppas över. */
  async playlistTracks(id: string): Promise<ImportedTrack[]> {
    const out: ImportedTrack[] = [];
    let next: string | null = `/playlists/${encodeURIComponent(id)}/items?limit=100`;
    while (next) {
      const page = (await this.call('GET', next)) as { items?: any[]; next?: string | null } | null;
      for (const row of page?.items ?? []) {
        const t = row?.item;
        if (t && t.type === 'track' && !t.is_local && t.id) out.push(toImported(t));
      }
      next = page?.next ?? null;
    }
    return out;
  }

  async track(id: string): Promise<ImportedTrack> {
    return toImported(await this.call('GET', `/tracks/${encodeURIComponent(id)}`));
  }

  /** Vad som spelas just nu, eller null om inget spelas. */
  /** linkedUri: låten som begärdes, när Spotify har bytt till en annan utgåva av den (relinking). */
  async playerState(): Promise<{ uri?: string; linkedUri?: string; progressMs: number; isPlaying: boolean } | null> {
    // market=from_token gör att Spotify berättar vilken låt som begärdes när den bytt utgåva (linked_from).
    const d = (await this.call('GET', '/me/player?market=from_token')) as any;
    if (!d) return null;
    return { uri: d.item?.uri, linkedUri: d.item?.linked_from?.uri, progressMs: d.progress_ms ?? 0, isPlaying: !!d.is_playing };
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

  private async call(method: string, path: string, body?: unknown, signal?: AbortSignal): Promise<unknown> {
    await this.refreshIfNeeded();
    const url = path.startsWith(API + '/') ? path : API + path; // next-länkar från Spotify är redan fullständiga
    const send = () => this.fetchFn(url, {
      method,
      headers: { Authorization: `Bearer ${this.tokens.accessToken}`, 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
    let r = await send();
    if (r.status === 401) {
      await this.refreshIfNeeded(true);
      r = await send();
    }
    const text = await r.text();
    // Vissa svar (paus, seek) har en textrad i stället för JSON.
    let data: any = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = null; }
    if (r.status === 404 && path.startsWith('/me/player')) throw new Error('Ingen aktiv Spotify-enhet – öppna Spotify och välj enhet');
    if (r.status === 401) throw new Error('Spotify-inloggningen har gått ut – koppla Spotify igen');
    if (r.status === 403) {
      const msg = String(data?.error?.message ?? '');
      if (data?.error?.reason === 'PREMIUM_REQUIRED' || /premium/i.test(msg) || !msg) throw new Error('Spotify nekade anropet (kräver Premium)');
      throw new Error(`Spotify nekade anropet: ${msg}`);
    }
    if (!r.ok) throw new Error(`Spotify-fel ${r.status}: ${data?.error?.message ?? ''}`.trim());
    return data;
  }
}
