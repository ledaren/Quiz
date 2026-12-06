import { useEffect, useRef, useState } from 'react';
import { youtubeId } from '@julquiz/shared';
import { api, uploadImage, type ImportedTrack } from '../editorApi';
import { cluesFromText, formatTime, type DraftItem, type DraftQuestion } from './quizDraft';
import { TimeField } from './TimeField';
import { VideoCheck } from '../components/VideoCheck';

const LYRICS_QUESTION = 'Hur fortsätter texten?';

/** Spelaren i editorn: spela, pausa och läs av var låten är. */
function usePlayer() {
  const stopTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(stopTimer.current), []);
  return {
    play: async (uri: string, ms: number, stopAfterMs?: number) => {
      clearTimeout(stopTimer.current);
      await api('POST', '/api/editor/play', { uri, positionMs: ms });
      if (stopAfterMs !== undefined && stopAfterMs > 0) {
        stopTimer.current = setTimeout(() => { void api('POST', '/api/editor/pause').catch(() => {}); }, stopAfterMs);
      }
    },
    pause: async () => { clearTimeout(stopTimer.current); await api('POST', '/api/editor/pause'); },
    position: async (uri: string) => {
      const p = await api<{ uri?: string; progressMs: number }>('GET', '/api/editor/position');
      if (p.uri !== uri) throw new Error('Spela låten först – Spotify spelar en annan låt just nu');
      return p.progressMs;
    },
  };
}

export function ItemForm({ item, type, onChange }: { item: DraftItem; type: string; onChange: (i: DraftItem) => void }) {
  const player = usePlayer();
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  useEffect(() => { setError(''); setInfo(''); }, [item.id]);
  const run = async (fn: () => Promise<void>) => {
    setError(''); setInfo('');
    try { await fn(); } catch (e) { setError((e as Error).message); }
  };
  const set = (patch: Partial<DraftItem>) => {
    const next = { ...item, ...patch };
    for (const k of Object.keys(patch) as (keyof DraftItem)[]) if (patch[k] === undefined) delete next[k];
    onChange(next);
  };
  const start = item.startMs ?? 0;
  const lyrics = type === 'lyrics';
  const film = type === 'film';
  const hasQuestions = type === 'questions' || lyrics || film;
  const [uploading, setUploading] = useState(false);
  const takeImage = (file?: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { setError('Välj en bild (jpeg, png, webp eller gif)'); return; }
    setUploading(true);
    void run(async () => { set({ image: await uploadImage(file) }); setInfo('Bilden är sparad'); }).finally(() => setUploading(false));
  };
  const questions = item.questions ?? [];

  const setQuestion = (i: number, patch: Partial<DraftQuestion>) => {
    const qs = questions.map((q, j) => {
      if (j !== i) return q;
      const n = { ...q, ...patch };
      for (const k of Object.keys(patch) as (keyof DraftQuestion)[]) if (patch[k] === undefined || patch[k] === '') delete n[k];
      return n;
    });
    set({ questions: qs });
  };
  const addQuestion = () => {
    const used = new Set(questions.map(q => q.id));
    let n = questions.length + 1;
    while (used.has(`q${n}`)) n++;
    set({ questions: [...questions, { id: `q${n}`, text: lyrics ? LYRICS_QUESTION : '', answer: '' }] });
  };
  const here = (apply: (ms: number) => void, what: string) => run(async () => {
    const ms = await player.position(item.spotifyUri ?? '');
    apply(ms);
    setInfo(`${what}: ${formatTime(ms)}`);
  });

  const videoBad = !!item.video?.trim() && !youtubeId(item.video);
  const videoField = (
    <label className="field">
      <span>Video (YouTube-länk, valfri) – visas på TV:n när du trycker "Visa video"</span>
      <input value={item.video ?? ''} onChange={e => set({ video: e.target.value.trim() ? e.target.value : undefined })} placeholder="https://youtu.be/…" aria-invalid={videoBad} />
      {videoBad && <small className="error">Det här är inte en YouTube-länk. Klistra in länken från YouTubes Dela-knapp.</small>}
      {!videoBad && item.video?.trim() && <VideoCheck youtubeId={youtubeId(item.video)!} />}
    </label>
  );
  const questionFields = hasQuestions && (
        <div className="questions">
          <h3>{lyrics ? 'Facit' : 'Frågor'}</h3>
          {questions.map((q, i) => (
            <fieldset key={q.id} className="question">
              {!lyrics && (
                <label className="field"><span>Fråga {i + 1}</span>
                  <input value={q.text ?? ''} onChange={e => setQuestion(i, { text: e.target.value })} placeholder="Vem sjunger?" />
                </label>
              )}
              <div className="settings">
                <label className="field"><span>Rätt svar</span><input value={q.answer ?? ''} onChange={e => setQuestion(i, { answer: e.target.value })} /></label>
                <label className="field"><span>Fel alternativ (för 50/50)</span><input value={q.wrong ?? ''} onChange={e => setQuestion(i, { wrong: e.target.value })} /></label>
                <label className="field"><span>Poäng</span>
                  <input type="number" min={0} step={0.5} value={q.points ?? ''} placeholder="1"
                    onChange={e => setQuestion(i, { points: e.target.value === '' ? undefined : Number(e.target.value) })} />
                </label>
              </div>
              {!lyrics && <button className="btn btn-quiet" onClick={() => set({ questions: questions.filter((_, j) => j !== i) })}>Ta bort frågan</button>}
            </fieldset>
          ))}
          {(!lyrics || questions.length === 0) && <button className="btn btn-quiet" onClick={addQuestion}>+ {lyrics ? 'Facit' : 'Fråga'}</button>}
        </div>
  );

  if (type === 'clues') return <ClueForm item={item} set={set} run={run} play={() => void run(() => player.play(item.spotifyUri ?? '', start))}
    pause={() => void run(() => player.pause())} videoField={videoField} error={error} info={info} setInfo={setInfo} />;

  if (film) {
    return (
      <section className="panel form-grid" onPaste={e => {
        const f = [...e.clipboardData.items].find(i => i.kind === 'file' && i.type.startsWith('image/'))?.getAsFile();
        if (f) { e.preventDefault(); takeImage(f); }
      }}>
        <h2>Film</h2>
        <div className="film-image">
          {item.image ? <img src={item.image} alt="Bilden från filmen" /> : <p className="muted">Ingen bild ännu. Klistra in en skärmdump (Ctrl+V) eller välj en fil.</p>}
          <label className="btn btn-quiet">
            {uploading ? 'Laddar upp…' : item.image ? 'Byt bild' : 'Välj bild'}
            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={e => takeImage(e.target.files?.[0])} />
          </label>
        </div>
        <label className="field"><span>Filmens namn (visas i facit)</span><input value={item.title} onChange={e => set({ title: e.target.value })} /></label>
        {videoField}
        {error && <p className="error" role="alert">{error}</p>}
        {info && <p className="muted" role="status">{info}</p>}
        {questionFields}
      </section>
    );
  }

  return (
    <section className="panel form-grid">
      <h2>Låt</h2>
      <div className="settings">
        <label className="field"><span>Titel</span><input value={item.title} onChange={e => set({ title: e.target.value })} /></label>
        <label className="field"><span>Artist</span><input value={item.artist} onChange={e => set({ artist: e.target.value })} /></label>
        <label className="field">
          <span>År</span>
          <input type="number" value={item.year ?? ''} onChange={e => set({ year: e.target.value === '' ? undefined : Number(e.target.value) })} />
          {item.album && <small className="muted">Från albumet "{item.album}". Är det en samlingsskiva, rätta till låtens eget år.</small>}
        </label>
      </div>

      <div className="listen">
        <div className="row">
          <button className="btn" onClick={() => void run(() => player.play(item.spotifyUri ?? "", start))}>Spela från start</button>
          <button className="btn btn-quiet" onClick={() => void run(() => player.pause())}>Pausa</button>
          {(lyrics ? item.pauseMs !== undefined : item.clipMs !== undefined) && (
            <button className="btn btn-quiet" onClick={() => void run(() => player.play(item.spotifyUri ?? "", start, lyrics ? (item.pauseMs ?? 0) - start : item.clipMs))}>
              Provlyssna som i quizet
            </button>
          )}
        </div>
        <div className="settings">
          <TimeField label="Start" value={item.startMs ?? 0} onChange={ms => set({ startMs: ms ?? 0 })}>
            <button className="btn btn-quiet" onClick={() => void here(ms => set({ startMs: ms }), 'Start')}>Starta här</button>
          </TimeField>
          {lyrics ? (
            <TimeField label="Paus (där texten ska fortsättas)" value={item.pauseMs} optional onChange={ms => set({ pauseMs: ms })}>
              <button className="btn btn-quiet" onClick={() => void here(ms => set({ pauseMs: ms }), 'Paus')}>Pausa här</button>
            </TimeField>
          ) : (
            <TimeField label="Klipplängd (tom = spela tills du går vidare)" value={item.clipMs} optional onChange={ms => set({ clipMs: ms })}>
              <button className="btn btn-quiet" onClick={() => void here(ms => {
                if (ms <= start) throw new Error('Klipp efter starten');
                set({ clipMs: ms - start });
              }, 'Klipp vid')}>Klipp här</button>
            </TimeField>
          )}
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        {info && <p className="muted" role="status">{info}</p>}
      </div>

      {videoField}
      {questionFields}
    </section>
  );
}

/** Ledtrådar: svaret, en ledtråd per rad och en valfri låt som spelas vid facit. */
function ClueForm({ item, set, run, play, pause, videoField, error, info, setInfo }: {
  item: DraftItem; set: (p: Partial<DraftItem>) => void; run: (fn: () => Promise<void>) => Promise<void>;
  play: () => void; pause: () => void; videoField: React.ReactNode; error: string; info: string; setInfo: (s: string) => void;
}) {
  // Texten hålls lokalt, så att en ny tom rad finns kvar medan man skriver nästa ledtråd.
  const [text, setText] = useState((item.clues ?? []).join('\n'));
  const [link, setLink] = useState('');
  const count = cluesFromText(text).length;
  const takeSong = () => run(async () => {
    const { tracks } = await api<{ tracks: ImportedTrack[] }>('POST', '/api/editor/import', { link });
    const t = tracks[0];
    if (!t) throw new Error('Hittade ingen låt i länken');
    set({ spotifyUri: t.spotifyUri, artist: t.artist, year: t.year, album: t.album, startMs: item.startMs ?? 0 });
    setLink('');
    setInfo(`Låten är vald: ${t.artist} – ${t.title}`);
  });
  return (
    <section className="panel form-grid">
      <h2>Rebus</h2>
      <label className="field"><span>Svaret (visas vid facit)</span><input value={item.title} onChange={e => set({ title: e.target.value })} placeholder="Tomten är far till alla barnen" /></label>
      <label className="field">
        <span>Ledtrådar – en rad per steg, den lättaste sist ({count} av 2–6)</span>
        <textarea rows={6} value={text} onChange={e => { setText(e.target.value); set({ clues: cluesFromText(e.target.value) }); }}
          placeholder={'🎅 ❤️ 👨‍👧‍👦\n🎬 1999\nTomten är …'} aria-invalid={count < 2 || count > 6} />
        <small className="muted">Flaggor (🇸🇪) visas som bokstäver i Windows – välj andra emoji om TV:n drivs av en Windows-dator.</small>
      </label>
      <fieldset className="question">
        <legend>Låt vid facit (valfri)</legend>
        {item.spotifyUri ? <>
          <p>{item.artist || 'Okänd artist'}{item.year ? ` (${item.year})` : ''} <span className="muted">{item.spotifyUri}</span></p>
          <div className="row">
            <button className="btn" onClick={play}>Spela från start</button>
            <button className="btn btn-quiet" onClick={pause}>Pausa</button>
            <button className="btn btn-quiet" onClick={() => set({ spotifyUri: undefined, artist: '', year: undefined, album: undefined, startMs: undefined, clipMs: undefined })}>Ta bort låten</button>
          </div>
          <TimeField label="Start" value={item.startMs ?? 0} onChange={ms => set({ startMs: ms ?? 0 })} />
        </> : (
          <form className="row" onSubmit={e => { e.preventDefault(); if (link.trim()) void takeSong(); }}>
            <input value={link} onChange={e => setLink(e.target.value)} placeholder="https://open.spotify.com/track/…" aria-label="Spotify-låtlänk" />
            <button className="btn" disabled={!link.trim()}>Välj låt</button>
          </form>
        )}
      </fieldset>
      {videoField}
      <p className="muted">Videon kan bara visas efter facit i Ledtrådar.</p>
      {error && <p className="error" role="alert">{error}</p>}
      {info && <p className="muted" role="status">{info}</p>}
    </section>
  );
}
