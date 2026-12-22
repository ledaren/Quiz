import type { PublicView } from '@julquiz/shared';
import { QuizmasterFigure } from '../mascots/Quizmaster';
import { fitText } from '../resultRows';
import { RULE_TEXT } from '../rounds/TeamRound';
import { jokerHint } from '../taskText';
import { SceneLayer, u } from './parts';
import { Backdrop } from './Backdrop';

/** Rundans presentation: Quizmastern åker in på skateboarden och visar skylten med namnet, vad man gör och hur man får poäng. */
export function RoundSign({ view }: { view: PublicView }) {
  const jokersOf = (id: string) => view.powerups[id]?.joker ?? 0;
  const jokers = Math.max(0, ...view.teams.map(t => jokersOf(t.id)));
  const holders = view.teams.filter(t => jokersOf(t.id) > 0).map(t => t.name);
  const rule = RULE_TEXT[view.roundType ?? ''] ?? '';
  const title = view.roundTitle ?? '';
  const lastChance = view.cardRoundsLeft === 1 && view.roundNo !== 1 && holders.length > 0;
  return (
    <SceneLayer view={view}>
      {/* Säckens presentation har säckens egen snö som golv. */}
      {view.roundType !== 'sack' && <Backdrop type={view.roundType} />}
      <p className="rum-round">Runda {view.roundNo} av {view.roundCount}</p>
      <div className="rum-host" aria-hidden><QuizmasterFigure /></div>
      <div className="rum-rules">
        <h1 style={{ fontSize: u(fitText(title, 4.2, 45, 2, .72)) }}>{title}</h1>
        <p className="rum-rule" style={{ fontSize: u(fitText(rule, 2.4, 45, 5)) }}>{rule}</p>
        {view.roundType === 'timeline' && view.startYear && <p className="rum-rule">Första lampan: <strong>{view.startYear}</strong>.</p>}
        {view.scoring && <ul>{view.scoring.split(' · ').map(p => <li key={p}>{p}</li>)}</ul>}
        {jokers > 0 && <p className={`rum-joker${lastChance ? ' rum-joker-last' : ''}`}>{jokerHint(view, jokers, holders)}</p>}
      </div>
    </SceneLayer>
  );
}
