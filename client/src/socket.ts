import { io, type Socket } from 'socket.io-client';
import { useEffect, useState } from 'react';
import type { ClientToServer, ServerToClient } from '@julquiz/shared';

export const socket: Socket<ServerToClient, ClientToServer> = io({ transports: ['websocket'] });

/** Skickar ett event och väntar på ack. Kastar Error med serverns svenska text vid fel. */
export function call<T = {}>(event: keyof ClientToServer, payload: unknown, timeoutMs = 8000): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('Ingen kontakt med servern')), timeoutMs);
    (socket.emit as any)(event, payload, (res: any) => {
      clearTimeout(t);
      if (res?.ok) resolve(res as T);
      else reject(new Error(res?.error ?? 'Okänt fel'));
    });
  });
}

/** Skillnad mellan serverns och den här enhetens klocka (ms), för nedräkningar. */
export let clockOffset = 0;

/** Senaste vy från servern. */
export function useView<T>(): T | undefined {
  const [view, setView] = useState<T>();
  useEffect(() => {
    const h = (v: any) => {
      if (typeof v?.serverNow === 'number') clockOffset = v.serverNow - Date.now();
      setView(v as T);
    };
    socket.on('view', h);
    return () => { socket.off('view', h); };
  }, []);
  return view;
}

/** Kör fn vid anslutning och vid varje återanslutning. */
export function useOnConnect(fn: () => void, deps: unknown[]) {
  useEffect(() => {
    if (socket.connected) fn();
    socket.on('connect', fn);
    return () => { socket.off('connect', fn); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

export function useConnected() {
  const [c, setC] = useState(socket.connected);
  useEffect(() => {
    const on = () => setC(true), off = () => setC(false);
    socket.on('connect', on); socket.on('disconnect', off);
    return () => { socket.off('connect', on); socket.off('disconnect', off); };
  }, []);
  return c;
}
