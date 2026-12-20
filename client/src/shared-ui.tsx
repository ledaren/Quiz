import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { mascotEmoji, type Team } from '@julquiz/shared';
import { clockOffset } from './socket';

export const TEAM_COLORS = [
  { id: 'lingon', name: 'Lingon', hex: '#D4313F' },
  { id: 'gran', name: 'Gran', hex: '#3FA46A' },
  { id: 'saffran', name: 'Saffran', hex: '#F2B233' },
  { id: 'pepparkaka', name: 'Pepparkaka', hex: '#B86B3A' },
  { id: 'frost', name: 'Frost', hex: '#5AA9DD' },
];
/** Användaren vill ha så lite rörelse som möjligt. */
export const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export const colorHex = (id: string) => TEAM_COLORS.find(c => c.id === id)?.hex ?? '#ccc';

/** Sekunder kvar till serverns deadline, uppdateras varje kvartssekund. */
export function useSecondsLeft(deadline?: number) {
  const calc = () => (deadline ? Math.max(0, Math.ceil((deadline - (Date.now() + clockOffset)) / 1000)) : undefined);
  const [left, setLeft] = useState(calc);
  useEffect(() => {
    setLeft(calc());
    if (!deadline) return;
    const t = setInterval(() => setLeft(calc()), 250);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deadline]);
  return left;
}

/** Är klockslaget (serverns klocka) kvar att vänta på? Räknas vid varje ritning, så att inget hinner blinka till före. */
export function useBefore(until?: number): boolean {
  const [, redraw] = useState(0);
  useEffect(() => {
    const ms = (until ?? 0) - (Date.now() + clockOffset);
    if (ms <= 0) return;
    const t = setTimeout(() => redraw(n => n + 1), ms + 20);
    return () => clearTimeout(t);
  }, [until]);
  return until !== undefined && Date.now() + clockOffset < until;
}

export function Qr({ text, size = 240 }: { text: string; size?: number }) {
  const [src, setSrc] = useState<string>();
  useEffect(() => {
    QRCode.toDataURL(text, { margin: 1, width: size * 2, color: { dark: '#0E3A2C', light: '#FFFDF7' } }).then(setSrc);
  }, [text, size]);
  return src ? <img className="qr" src={src} width={size} height={size} alt={`QR-kod till ${text}`} /> : null;
}

export function TeamDot({ team }: { team: Pick<Team, 'color' | 'connected'> & { mascot?: string } }) {
  const pet = mascotEmoji(team.mascot);
  return <span className={`dot${pet ? ' dot-mascot' : ''}${team.connected ? '' : ' dot-off'}`} style={{ background: colorHex(team.color) }} aria-hidden>{pet}</span>;
}

/** Lagets namn med maskoten framför, för chippar och taggar. */
export const teamLabel = (t: { name: string; mascot?: string }) => (t.mascot ? `${mascotEmoji(t.mascot)} ${t.name}` : t.name);

const LOOPBACK = ['127.0.0.1', 'localhost', '[::1]'];

/** Adressen mobilerna ska använda. På 127.0.0.1 (dev på datorn) frågar vi servern om datorns nätverksadress. */
export function useJoinBase() {
  const [base, setBase] = useState(import.meta.env.VITE_PUBLIC_URL ?? location.origin);
  useEffect(() => {
    if (import.meta.env.VITE_PUBLIC_URL || !LOOPBACK.includes(location.hostname)) return;
    fetch('/api/lan').then(r => r.json()).then(j => {
      if (j.address) setBase(`${location.protocol}//${j.address}${location.port ? `:${location.port}` : ''}`);
    }).catch(() => {});
  }, []);
  return base;
}

/** Display-typsnittets ungefärliga teckenbredd i em (Rammetto One är brett). */
const DISPLAY_EM = 0.8;

/**
 * Teckenstorlek för ett lagnamn i jättestorlek på TV:n: högst `maxVw`, men aldrig bredare än `widthVw` (~88 % av skärmen).
 * Namn med mellanslag får radbrytas till två rader, så det längsta ordet (eller halva namnet) avgör.
 */
export function fitName(name: string, maxVw: number, widthVw = 88): string {
  const longest = Math.max(...name.split(/\s+/).map(w => w.length), Math.ceil(name.length / 2), 1);
  return `min(${maxVw}vw, ${(widthVw / (longest * DISPLAY_EM)).toFixed(2)}vw)`;
}
