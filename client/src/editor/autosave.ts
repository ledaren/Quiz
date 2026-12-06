export type SaveState = 'saved' | 'pending' | 'saving' | 'conflict' | 'error';
export type SaveFn<Q> = (quiz: Q, baseUpdated: number, opts: { keepalive?: boolean }) => Promise<{ updated: number; problems: string[] }>;
export interface SaveInfo { problems?: string[]; error?: unknown }

/**
 * Sparar utkastet en stund efter senaste ändringen. En sparning i taget, alltid mot senast kända version,
 * så att servern kan neka en sparning från en gammal flik (409). Efter en krock sparas inget mer.
 */
export class AutoSaver<Q> {
  private latest?: Q;
  private dirty = false;
  private blocked = false;
  private timer?: ReturnType<typeof setTimeout>;
  private current?: Promise<void>;
  private disposed = false;

  constructor(private save: SaveFn<Q>, private base: number, private onState: (s: SaveState, info?: SaveInfo) => void, private delay = 800) {}

  change(quiz: Q) {
    this.latest = quiz;
    if (this.blocked) return;
    this.dirty = true;
    this.onState('pending');
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.run(), this.delay);
  }

  /** Sparar allt som är osparat nu. Sant om allt är sparat efteråt. */
  async flushNow(): Promise<boolean> {
    clearTimeout(this.timer);
    await this.current;
    await this.run();
    return !this.dirty && !this.blocked;
  }

  /** När sidan lämnas: skicka det som är osparat ändå (keepalive överlever att sidan stängs). */
  dispose() {
    clearTimeout(this.timer);
    this.disposed = true;
    const send = () => {
      if (!this.dirty || this.blocked || this.latest === undefined) return;
      this.dirty = false;
      void this.save(this.latest, this.base, { keepalive: true }).catch(() => {});
    };
    if (this.current) void this.current.then(send); else send();
  }

  private run(): Promise<void> {
    if (this.current) return this.current;
    this.current = (async () => {
      while (this.dirty && !this.blocked && this.latest !== undefined) {
        this.dirty = false;
        this.onState('saving');
        try {
          const r = await this.save(this.latest, this.base, this.disposed ? { keepalive: true } : {});
          this.base = r.updated;
          this.onState(this.dirty ? 'pending' : 'saved', { problems: r.problems });
        } catch (error) {
          this.dirty = true;
          if ((error as { status?: number }).status === 409) {
            this.blocked = true;
            this.onState('conflict', { error });
          } else this.onState('error', { error });
          return;
        }
      }
    })().finally(() => { this.current = undefined; });
    return this.current;
  }
}
