import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, ApiError, savePendingSpotify, type EditorStatus, type QuizDoc } from '../editorApi';
import { moveItem, updateItem, updateRound, type DraftQuiz, type DraftRound } from '../editor/quizDraft';
import { AutoSaver, type SaveState } from '../editor/autosave';
import { RoundList, type Selection } from '../editor/RoundList';
import { selectionFor } from '../editor/problemTarget';
import { RoundForm } from '../editor/RoundForm';
import { ItemForm } from '../editor/ItemForm';
import { Balance } from '../editor/Balance';
import { downloadQuiz, SpotifyPanel, startQuiz } from './EditorHome';
import { playlistUri } from '@julquiz/shared';

const SAVE_DELAY_MS = 800;
const POWERUP_NAMES: Record<string, string> = { joker: 'Joker', fifty: '50/50' };

export default function Editor() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const [quiz, setQuiz] = useState<DraftQuiz>();
  const [problems, setProblems] = useState<string[]>([]);
  const [save, setSave] = useState<SaveState>('saved');
  const [saveError, setSaveError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [selected, setSelected] = useState<Selection>({ kind: 'quiz' });
  const [spotify, setSpotify] = useState(false);
  const [pin, setPin] = useState('');
  const [startError, setStartError] = useState('');

  const saver = useRef<AutoSaver<DraftQuiz>>(undefined);
  const unsaved = useRef(false);
  // Quizet som det är just nu, för ändringar som kommer senare (en uppladdad bild, en hämtad låt).
  const latest = useRef<DraftQuiz>(undefined);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const st = await api<EditorStatus>('GET', '/api/editor/status');
        if (!st.authed) return nav('/editor', { replace: true });
        if (await savePendingSpotify()) st.spotify = true;
        const doc = await api<QuizDoc>('GET', `/api/quizzes/${id}`);
        if (!live) return;
        const q = doc.quiz as unknown as DraftQuiz;
        q.rounds = Array.isArray(q.rounds) ? q.rounds : [];
        saver.current = new AutoSaver<DraftQuiz>(
          (quiz, baseUpdated, opts) => api('PUT', `/api/quizzes/${id}`, { quiz, baseUpdated }, opts),
          doc.updated,
          (state, info) => {
            unsaved.current = state !== 'saved';
            setSave(state);
            if (info?.problems) setProblems(info.problems);
            if (state === 'error') {
              if (info?.error instanceof ApiError && info.error.status === 401) return void nav('/editor');
              setSaveError((info?.error as Error)?.message ?? '');
            }
          },
          SAVE_DELAY_MS,
        );
        latest.current = q;
        setQuiz(q); setProblems(doc.problems); setSpotify(st.spotify);
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) return nav('/editor', { replace: true });
        setLoadError((e as Error).message);
      }
    })();
    // Lämnar man sidan i appen skickas det osparade ändå.
    return () => { live = false; saver.current?.dispose(); };
  }, [id, nav]);

  // Varna om man stänger fliken innan allt är sparat.
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (unsaved.current) e.preventDefault(); };
    addEventListener('beforeunload', warn);
    return () => removeEventListener('beforeunload', warn);
  }, []);

  const change = (q: DraftQuiz) => {
    latest.current = q;
    setQuiz(q);
    saver.current?.change(q);
  };
  const setRound = (ri: number, r: DraftRound) => change({ ...quiz!, rounds: quiz!.rounds.map((x, i) => (i === ri ? r : x)) });

  if (!quiz) return <main className="page"><p className={loadError ? 'error' : 'muted'}>{loadError || 'Laddar quizet…'}</p>{loadError && <Link className="link" to="/editor">Till quizlistan</Link>}</main>;

  const addRound = () => {
    const used = new Set(quiz.rounds.map(r => r.id));
    let n = quiz.rounds.length + 1;
    while (used.has(`r${n}`)) n++;
    change({ ...quiz, rounds: [...quiz.rounds, { id: `r${n}`, type: 'nearYear', title: `Runda ${quiz.rounds.length + 1}`, items: [] }] });
    setSelected({ kind: 'round', round: quiz.rounds.length });
  };
  const deleteRound = (ri: number) => {
    const r = quiz.rounds[ri];
    if (r.items.length && !confirm(`Ta bort rundan "${r.title}" med ${r.items.length} låtar?`)) return;
    change({ ...quiz, rounds: quiz.rounds.filter((_, i) => i !== ri) });
    setSelected({ kind: 'quiz' });
  };
  const moveRound = (ri: number, d: -1 | 1) => {
    change({ ...quiz, rounds: moveItem(quiz.rounds, ri, d) });
    setSelected({ kind: 'round', round: Math.min(Math.max(ri + d, 0), quiz.rounds.length - 1) });
  };
  const moveSong = (ri: number, ii: number, d: -1 | 1) => {
    const r = quiz.rounds[ri];
    setRound(ri, { ...r, items: moveItem(r.items, ii, d) });
    setSelected({ kind: 'item', round: ri, item: Math.min(Math.max(ii + d, 0), r.items.length - 1) });
  };
  const deleteSong = (ri: number, ii: number) => {
    const r = quiz.rounds[ri];
    setRound(ri, { ...r, items: r.items.filter((_, i) => i !== ii) });
    setSelected({ kind: 'round', round: ri });
  };

  const round = selected.kind !== 'quiz' ? quiz.rounds[selected.round] : undefined;
  const item = selected.kind === 'item' ? round?.items[selected.item] : undefined;

  const start = async () => {
    setStartError('');
    if (!(await saver.current?.flushNow())) return setStartError('Quizet är inte sparat – rätta felet ovan innan du startar');
    try { await startQuiz(id, pin, nav); } catch (e) { setStartError((e as Error).message); }
  };

  return (
    <main className="page page-wide editor">
      <div className="host-bar">
        <Link className="link" to="/editor">← Alla quiz</Link>
        <h1 className="editor-title">{quiz.title || 'Namnlöst quiz'}</h1>
        <span className={`save save-${save}`} role="status">
          {{ saved: 'Sparat', pending: 'Ändrat…', saving: 'Sparar…', conflict: 'Inte sparat', error: 'Inte sparat' }[save]}
        </span>
      </div>

      {save === 'conflict' && (
        <div className="error banner" role="alert">
          Quizet har ändrats i en annan flik – ladda om. Dina senaste ändringar här sparas inte.
          <button className="btn" onClick={() => location.reload()}>Ladda om</button>
        </div>
      )}
      {save === 'error' && (
        <div className="error banner" role="alert">
          Kunde inte spara: {saveError}
          <button className="btn" onClick={() => void saver.current?.flushNow()}>Försök igen</button>
        </div>
      )}

      {problems.length > 0 ? (
        <details className="panel problems-panel" open={problems.length <= 6}>
          <summary>{problems.length} {problems.length === 1 ? 'sak' : 'saker'} att rätta innan quizet kan startas</summary>
          <ul className="problems">
            {problems.map(p => (
              <li key={p}><button className="problem-link" onClick={() => { const s = selectionFor(p); if (s) setSelected(s); }}>{p}</button></li>
            ))}
          </ul>
        </details>
      ) : <p className="ready" role="status">Quizet är klart att spela.</p>}

      <div className="editor-cols">
        <RoundList quiz={quiz} selected={selected} onSelect={setSelected} onAddRound={addRound}
          onMoveRound={moveRound} onDeleteRound={deleteRound} onMoveItem={moveSong} onDeleteItem={deleteSong} />
        <div className="editor-detail">
          {selected.kind === 'quiz' || !round ? (
            <>
              <section className="panel form-grid">
                <h2>Quizet</h2>
                <label className="field"><span>Namn</span><input value={quiz.title} onChange={e => change({ ...quiz, title: e.target.value })} /></label>
                <div className="settings">
                  {Object.entries(POWERUP_NAMES).map(([k, name]) => (
                    <label key={k} className="field">
                      <span>{name} per lag</span>
                      <input type="number" min={0} step={1} value={quiz.powerups?.[k] ?? ''} placeholder="1" onChange={e => {
                        const p = { ...(quiz.powerups ?? {}) };
                        if (e.target.value === '') delete p[k]; else p[k] = Number(e.target.value);
                        change({ ...quiz, powerups: p });
                      }} />
                    </label>
                  ))}
                </div>
                <label className="field">
                  <span>Bakgrundsmusik (valfri): länk till en Spotify-spellista. Spelas blandat och lägre i lobbyn, pausen och efter slutet.</span>
                  <input value={quiz.backgroundMusic ?? ''} placeholder="https://open.spotify.com/playlist/…" onChange={e => {
                    const { backgroundMusic: _old, ...rest } = quiz;
                    const t = e.target.value;
                    // Länken sparas som URI; det som inte är en spellista sparas som det är, så att problemlistan visar det.
                    change(t.trim() ? { ...rest, backgroundMusic: playlistUri(t) ?? t } : rest);
                  }} />
                </label>
                <div className="row">
                  <button className="btn btn-quiet" onClick={() => void downloadQuiz(id).catch(e => setStartError(e.message))}>Exportera JSON</button>
                </div>
              </section>
              <Balance quiz={quiz} />
              <section className="panel">
                <h2>Starta quizet</h2>
                <form className="row" onSubmit={e => { e.preventDefault(); void start(); }}>
                  <label className="field">
                    <span>Välj en PIN (4–8 siffror) så att bara du kan styra quizet</span>
                    <input inputMode="numeric" value={pin} aria-label="PIN" onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 8))} />
                  </label>
                  <button className="btn" disabled={pin.length < 4 || problems.length > 0}>Starta quiz</button>
                </form>
                {problems.length > 0 && <p className="muted">Rätta problemen ovan först.</p>}
                {startError && <p className="error" role="alert">{startError}</p>}
              </section>
              <SpotifyPanel connected={spotify} />
            </>
          ) : item ? (
            <ItemForm key={`${selected.kind}-${round.id}-${item.id}`} item={item} type={round.type} snippetSteps={round.settings?.snippetSteps as number[] | undefined} cluePoints={round.settings?.cluePoints as number[] | undefined}
              onChange={fn => change(updateItem(latest.current!, { id: round.id, at: selected.round }, { id: item.id, at: (selected as { item: number }).item }, fn))} />
          ) : (
            <RoundForm key={round.id} round={round} isFirst={selected.round === 0} isLast={selected.round === quiz.rounds.length - 1} onChange={r => change(updateRound(latest.current!, { id: round.id, at: selected.round }, typeof r === 'function' ? r : () => r))} />
          )}
        </div>
      </div>
    </main>
  );
}
