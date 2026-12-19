import type { HostMusic, HostView } from '@julquiz/shared';

export interface MusicControls {
  /** Vad som hörs just nu, i klartext. */
  status: string;
  toggle: { label: 'Pausa' | 'Fortsätt'; event: 'host:pause' | 'host:resume'; disabled: boolean };
  /** Låten går att spela från början (samma klipp i Klippt och skuret). */
  replay: boolean;
  waiting: { on: boolean; problem?: 'spotify' | 'playlist' };
}

/** Knapparna i quizmasterns musikrad. Samma tre i alla rundor; det som inte går just nu är avstängt i stället för borta. */
export function musicControls(v: HostView, m: HostMusic): MusicControls {
  const playlist = m.what === 'playlist';
  const what = playlist ? 'Väntemusik' : m.label ?? 'Låten';
  const status = m.state === 'playing' ? `Spelar: ${what}` : m.state === 'paused' ? `Pausad: ${what}` : m.state === 'ended' ? `Klippet är slut: ${what}` : 'Ingen musik spelar';
  const inItem = v.phase === 'playing' || v.phase === 'buzzed' || v.phase === 'answering' || v.phase === 'revealed';
  const song = v.roundType === 'journey' ? v.phase !== 'revealed' && !!v.item?.steps?.[v.clueStep ?? 0]?.spotifyUri : !!v.item?.spotifyUri;
  return {
    status,
    // Pausa går att trycka även när appen tror att det är tyst: efter en omstart vet servern inte att en låt spelar.
    toggle: m.state === 'paused' ? { label: 'Fortsätt', event: 'host:resume', disabled: false } : { label: 'Pausa', event: 'host:pause', disabled: !m.spotify || m.state === 'ended' },
    replay: m.spotify && !v.intermission && inItem && song,
    waiting: { on: playlist && m.state === 'playing', ...(!m.spotify ? { problem: 'spotify' as const } : !m.playlist ? { problem: 'playlist' as const } : {}) },
  };
}
