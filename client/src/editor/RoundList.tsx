import { estimateQuiz, estimateRound, TARGET_MINUTES, type RoundEstimate } from '@julquiz/shared';
import type { DraftQuiz } from './quizDraft';

export type Selection = { kind: 'quiz' } | { kind: 'round'; round: number } | { kind: 'item'; round: number; item: number };

export const TYPE_NAMES: Record<string, string> = {
  intro: 'Introtävling', nearYear: 'Närmast året', questions: 'Låt + följdfrågor', lyrics: 'Fortsätt texten', film: 'Gissa filmen',
  timeline: 'Tidslinjen', journey: 'Vart är vi på väg?', sack: 'Tomtesäcken', snippet: 'Steg-intro', thread: 'Röda tråden', final: 'Finalen',
};

/** Vad rundans saker heter, i ental och plural. */
export const itemNoun = (type: string, n: number) =>
  type === 'film' ? (n === 1 ? 'film' : 'filmer') : type === 'journey' ? (n === 1 ? 'resmål' : 'resmål') : type === 'final' ? 'fråga'
    : type === 'sack' ? (n === 1 ? 'fråga' : 'frågor') : n === 1 ? 'låt' : 'låtar';

/** "≈ 4 min · max 18 p": rundans ungefärliga tid och mesta poäng, för att se balansen. */
export const estimateText = (e: RoundEstimate) =>
  `≈ ${Math.max(1, Math.round(e.seconds / 60))} min${e.maxPoints !== undefined ? ` · max ${e.maxPoints.toLocaleString('sv-SE')} p` : ' · insats'}`;

/** Hela quizets tid, med en varning när den hamnar utanför målet. */
export function quizTimeText(quiz: DraftQuiz): { text: string; warn: boolean } {
  const { minutes, inTarget } = estimateQuiz(quiz.rounds);
  return { text: `≈ ${minutes} min${inTarget ? '' : ` – målet är ${TARGET_MINUTES.min}–${TARGET_MINUTES.max}`}`, warn: !inTarget };
}

const same = (a: Selection, b: Selection) => JSON.stringify(a) === JSON.stringify(b);

/** Vänsterspalten: quizet, rundorna och deras låtar. */
export function RoundList({ quiz, selected, onSelect, onAddRound, onMoveRound, onDeleteRound, onMoveItem, onDeleteItem }: {
  quiz: DraftQuiz; selected: Selection; onSelect: (s: Selection) => void; onAddRound: () => void;
  onMoveRound: (r: number, d: -1 | 1) => void; onDeleteRound: (r: number) => void;
  onMoveItem: (r: number, i: number, d: -1 | 1) => void; onDeleteItem: (r: number, i: number) => void;
}) {
  const time = quizTimeText(quiz);
  return (
    <nav className="tree" aria-label="Rundor och låtar">
      <button className={`tree-node tree-quiz${same(selected, { kind: 'quiz' }) ? ' on' : ''}`} onClick={() => onSelect({ kind: 'quiz' })}>
        {quiz.title || 'Namnlöst quiz'}
        <small className="muted">Quizinställningar · <span className={time.warn ? 'time-warn' : undefined}>{time.text}</span></small>
      </button>
      <ol className="tree-rounds">
        {quiz.rounds.map((r, ri) => (
          <li key={`${r.id}-${ri}`}>
            {r.pauseBefore && ri > 0 && <p className="tree-pause">⏸ Paus med ställning och Grinchen</p>}
            <div className="tree-line">
              <button className={`tree-node${same(selected, { kind: 'round', round: ri }) ? ' on' : ''}`} onClick={() => onSelect({ kind: 'round', round: ri })}>
                <span>{ri + 1}. {r.title || 'Namnlös runda'}</span>
                <small className="muted">{TYPE_NAMES[r.type] ?? r.type} · {r.items.length} {itemNoun(r.type, r.items.length)}</small>
                <small className="muted">{estimateText(estimateRound(r))}</small>
              </button>
              <span className="tree-tools">
                <button className="tool" aria-label={`Flytta runda ${ri + 1} upp`} disabled={ri === 0} onClick={() => onMoveRound(ri, -1)}>↑</button>
                <button className="tool" aria-label={`Flytta runda ${ri + 1} ner`} disabled={ri === quiz.rounds.length - 1} onClick={() => onMoveRound(ri, 1)}>↓</button>
                <button className="tool" aria-label={`Ta bort runda ${ri + 1}`} onClick={() => onDeleteRound(ri)}>✕</button>
              </span>
            </div>
            {r.items.length > 0 && (
              <ol className="tree-items">
                {r.items.map((it, ii) => (
                  <li key={`${it.id}-${ii}`} className="tree-line">
                    <button className={`tree-node tree-item${same(selected, { kind: 'item', round: ri, item: ii }) ? ' on' : ''}`}
                      onClick={() => onSelect({ kind: 'item', round: ri, item: ii })}>
                      <span>{(r.type === 'sack' ? it.questions?.[0]?.text : it.title) || `Namnlös ${itemNoun(r.type, 1)}`}</span>
                      <small className="muted">{it.artist}{it.year ? ` · ${it.year}` : ''}</small>
                    </button>
                    <span className="tree-tools">
                      <button className="tool" aria-label={`Flytta ${it.title} upp`} disabled={ii === 0} onClick={() => onMoveItem(ri, ii, -1)}>↑</button>
                      <button className="tool" aria-label={`Flytta ${it.title} ner`} disabled={ii === r.items.length - 1} onClick={() => onMoveItem(ri, ii, 1)}>↓</button>
                      <button className="tool" aria-label={`Ta bort ${it.title}`} onClick={() => onDeleteItem(ri, ii)}>✕</button>
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </li>
        ))}
      </ol>
      <button className="btn btn-quiet" onClick={onAddRound}>+ Runda</button>
    </nav>
  );
}
