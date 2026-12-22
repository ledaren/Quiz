/** Väntemusikens låtar som en kortlek: alla spelas en gång innan leken blandas om. */
export class TrackDeck {
  private left: string[] = [];
  private last?: string;
  private readonly tracks: string[];

  constructor(tracks: string[], private readonly random: () => number = Math.random) {
    this.tracks = [...new Set(tracks)];
  }

  next(): string | undefined {
    if (!this.left.length) {
      const deck = [...this.tracks];
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(this.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      // Den nya omgången börjar aldrig med låten som just spelades.
      if (deck.length > 1 && deck[0] === this.last) deck.push(deck.shift()!);
      this.left = deck;
    }
    this.last = this.left.shift();
    return this.last;
  }
}
