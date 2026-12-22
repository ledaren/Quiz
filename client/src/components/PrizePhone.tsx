import type { PrizeView, TeamView } from '@julquiz/shared';
import { HOLD_MARGIN_MS, isOurTurn, useBuzzOn, usePresentationStep } from '../gala';
import { colorHex } from '../shared-ui';

/** Lagets mobil under prisutdelningen: det egna priset, från och med smällen på TV:n. */
export function PrizePhone({ view, prizes }: { view: TeamView; prizes: PrizeView }) {
  const step = usePresentationStep(prizes, view.teams.map(t => t.id), HOLD_MARGIN_MS);
  const turn = isOurTurn(step, view.teams, view.me.id);
  useBuzzOn(turn);
  // Priset kommer med vyn redan när quizmastern trycker, men laget ska se det på TV:n först.
  const prize = turn || prizes.show !== view.me.id ? prizes.given.find(p => p.teamId === view.me.id) : undefined;
  if (!prize) {
    return (
      <section className="wait" role="status">
        <h2>Kvällens priser</h2>
        <p>Titta på TV:n – ert pris kommer hit när det är er tur.</p>
      </section>
    );
  }
  return (
    <section className="wait our-turn" role="status" style={{ ['--team' as string]: colorHex(view.me.color) }}>
      <p>{turn ? 'Ni får priset' : 'Ert pris'}</p>
      <h2>{prize.title}</h2>
      <p>{prize.reason}</p>
    </section>
  );
}
