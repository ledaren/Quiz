import type { PowerupKind } from '@julquiz/shared';

const MARK: Record<PowerupKind, string> = { joker: '★', fifty: '½' };

/** Jokern och 50/50 som spelkort. Samma kort i mobilen och på TV:n, så att lagen känner igen dem. Storleken följer texten. */
export function CardFace({ kind }: { kind: PowerupKind }) {
  return <span className={`spelkort spelkort-${kind}`} aria-hidden><b>{MARK[kind]}</b></span>;
}
