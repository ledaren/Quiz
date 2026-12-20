import { useEffect, useRef, useState } from 'react';
import { cluePointsAt, DEFAULT_CLUE_POINTS, DEFAULT_SNIPPET_STEPS, youtubeId } from '@julquiz/shared';
import { api, uploadImage, type ImportedTrack } from '../editorApi';
import { addStep, formatTime, MAX_STEPS, MIN_STEPS, newQuestion, patched, removeStep, type DraftItem, type DraftQuestion, type DraftStep } from './quizDraft';
import { TimeField } from './TimeField';
import { VideoCheck } from '../components/VideoCheck';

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

type Run = (fn: () => Promise<void>) => Promise<void>;
type SetItem = (patch: Partial<DraftItem> | ((it: DraftItem) => Partial<DraftItem>)) => void;

/** Laddar upp en vald eller inklistrad bild och lämnar adressen till onChange. */
function useImageUpload(run: Run, setInfo: (s: string) => void, setError: (s: string) => void, onChange: (url: string) => void) {
  const [uploading, setUploading] = useState(false);
  const take = (file?: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { setError('Välj en bild (jpeg, png, webp eller gif)'); return; }
    setUploading(true);
    void run(async () => { onChange(await uploadImage(file)); setInfo('Bilden är sparad'); }).finally(() => setUploading(false));
  };
  const onPaste = (e: React.ClipboardEvent) => {
    const f = [...e.clipboardData.items].find(i => i.kind === 'file' && i.type.startsWith('image/'))?.getAsFile();
    if (f) { e.preventDefault(); e.stopPropagation(); take(f); }
  };
  return { uploading, take, onPaste };
}

/** Bildruta i editorn: välj fil eller klistra in (Ctrl+V) när rutan eller ett fält i den har fokus. */
function ImageField({ image, alt, empty, upload, onRemove }: {
  image?: string; alt: string; empty: string; upload: ReturnType<typeof useImageUpload>; onRemove?: () => void;
}) {
  const { uploading, take, onPaste } = upload;
  return (
    <div className="film-image" tabIndex={-1} onPaste={onPaste}>
      {image ? <img src={image} alt={alt} /> : <p className="muted">{empty}</p>}
      <label className="btn btn-quiet">
        {uploading ? 'Laddar upp…' : image ? 'Byt bild' : 'Välj bild'}
        <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={e => take(e.target.files?.[0])} />
      </label>
      {image && onRemove && <button className="btn btn-quiet" onClick={onRemove}>Ta bort bilden</button>}
    </div>
  );
}

/** Ett steg i Vart är vi på väg: en inklistrad bild var som helst i steget hamnar på just det steget. */
function JourneyStepBox({ legend, clue, image, n, run, setInfo, setError, onImage, children }: {
  legend: string; clue: React.ReactNode; image?: string; n: number; run: Run; setInfo: (s: string) => void; setError: (s: string) => void;
  onImage: (url?: string) => void; children: React.ReactNode;
}) {
  const upload = useImageUpload(run, setInfo, setError, onImage);
  return (
    <fieldset className="question journey-step" onPaste={upload.onPaste}>
      <legend>{legend}</legend>
      {clue}
      <ImageField image={image} alt={`Bild till ledtråd ${n}`} empty="Valfri bild – klistra in (Ctrl+V) eller välj en fil." upload={upload} onRemove={() => onImage(undefined)} />
      {children}
    </fieldset>
  );
}

export function ItemForm({ item, type, onChange, snippetSteps, cluePoints }: { item: DraftItem; type: string; onChange: (update: (i: DraftItem) => DraftItem) => void; snippetSteps?: number[]; cluePoints?: number[] }) {
  const player = usePlayer();
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  useEffect(() => { setError(''); setInfo(''); }, [item.id]);
  const run = async (fn: () => Promise<void>) => {
    setError(''); setInfo('');
    try { await fn(); } catch (e) { setError((e as Error).message); }
  };
  // Ändringen läggs på låten som den ser ut när den kommer: en uppladdad bild får inte skriva över det som skrivits under tiden.
  const set: SetItem = patch => onChange(it => patched(it, typeof patch === 'function' ? patch(it) : patch));
  const start = item.startMs ?? 0;
  const lyrics = type === 'lyrics';
  const film = type === 'film';
  const choice = type === 'questions';
  const snippet = type === 'snippet';
  const hasQuestions = choice || lyrics || film;
  const filmUpload = useImageUpload(run, setInfo, setError, image => set({ image }));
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
  const addQuestion = () => set({ questions: [...questions, newQuestion(type, questions)] });
  const setWrong = (i: number, k: number, text: string) => {
    const wrongs = [...(questions[i].wrongs ?? ['', '', ''])];
    wrongs[k] = text;
    setQuestion(i, { wrongs });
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
          {lyrics && (
            <label className="field"><span>Raden före (valfri – TV:n visar den medan lagen svarar)</span>
              <input value={item.lineBefore ?? ''} onChange={e => set({ lineBefore: e.target.value || undefined })} placeholder="Nu tändas tusen juleljus" maxLength={200} />
            </label>
          )}
          {questions.map((q, i) => (
            <fieldset key={q.id} className="question">
              {!lyrics && (
                <label className="field"><span>Fråga {i + 1}</span>
                  <input value={q.text ?? ''} onChange={e => setQuestion(i, { text: e.target.value })} placeholder="Vem sjunger?" />
                </label>
              )}
              <div className="settings">
                <label className="field"><span>Rätt svar</span><input value={q.answer ?? ''} onChange={e => setQuestion(i, { answer: e.target.value })} /></label>
                {choice ? [0, 1, 2].map(k => (
                  <label key={k} className="field"><span>Fel alternativ {k + 1}</span><input value={q.wrongs?.[k] ?? ''} onChange={e => setWrong(i, k, e.target.value)} /></label>
                )) : <label className="field"><span>Fel alternativ (för 50/50)</span><input value={q.wrong ?? ''} onChange={e => setQuestion(i, { wrong: e.target.value })} /></label>}
                <label className="field"><span>Poäng</span>
                  <input type="number" min={0} step={0.5} value={q.points ?? ''} placeholder={choice ? '2' : film ? '3' : lyrics ? '4' : '1'}
                    onChange={e => setQuestion(i, { points: e.target.value === '' ? undefined : Number(e.target.value) })} />
                </label>
              </div>
              {!lyrics && <button className="btn btn-quiet" onClick={() => set({ questions: questions.filter((_, j) => j !== i) })}>Ta bort frågan</button>}
            </fieldset>
          ))}
          {(!lyrics || questions.length === 0) && <button className="btn btn-quiet" onClick={addQuestion}>+ {lyrics ? 'Facit' : 'Fråga'}</button>}
        </div>
  );

  const playAt = (uri: string, ms: number) => void run(() => player.play(uri, ms));
  const pause = () => void run(() => player.pause());
  const status = <>{error && <p className="error" role="alert">{error}</p>}{info && <p className="muted" role="status">{info}</p>}</>;

  if (type === 'journey') {
    return <JourneyForm item={item} set={set} run={run} playAt={playAt} pause={pause} setInfo={setInfo} setError={setError} videoField={videoField} status={status} cluePoints={cluePoints ?? DEFAULT_CLUE_POINTS} />;
  }

  if (type === 'final') {
    const q = questions[0] ?? newQuestion('final', []);
    return (
      <section className="panel form-grid">
        <h2>Finalfrågan</h2>
        <label className="field"><span>Fråga</span><input value={q.text ?? ''} onChange={e => set({ questions: [{ ...q, text: e.target.value }] })} placeholder="Vilken film…?" /></label>
        <label className="field"><span>Rätt svar</span><input value={q.answer ?? ''} onChange={e => set({ questions: [{ ...q, answer: e.target.value }] })} /></label>
        <AcceptField item={item} set={set} placeholder="T.ex. ett annat namn eller en vanlig förkortning" what="svaret" />
        <fieldset className="question">
          <legend>Låt medan lagen svarar (valfri – annars spelar bakgrundsmusiken lågt)</legend>
          <SongPicker uri={item.spotifyUri} label={item.spotifyUri ? `${item.artist} – ${item.title}` : ''} run={run} setInfo={setInfo}
            onPick={t => set({ spotifyUri: t.spotifyUri, title: t.title, artist: t.artist, year: t.year, album: t.album, startMs: 0 })}
            onClear={() => set({ spotifyUri: undefined, title: '', artist: '', year: undefined, album: undefined, startMs: undefined })}
            play={() => playAt(item.spotifyUri ?? '', start)} pause={pause} />
          {item.spotifyUri && <TimeField label="Start" value={start} onChange={ms => set({ startMs: ms ?? 0 })} />}
        </fieldset>
        {videoField}
        {status}
      </section>
    );
  }

  if (type === 'sack') {
    const q = questions[0] ?? newQuestion('sack', []);
    const setQ = (patch: Partial<DraftQuestion>) => set({ questions: [{ ...q, ...patch }] });
    const wrongs = q.wrongs ?? ['', '', ''];
    return (
      <section className="panel form-grid">
        <h2>Fråga i Tomtesäcken</h2>
        <label className="field"><span>Fråga</span><input value={q.text ?? ''} onChange={e => setQ({ text: e.target.value })} placeholder="Vem sjunger Last Christmas?" /></label>
        <div className="settings">
          <label className="field"><span>Rätt svar</span><input value={q.answer ?? ''} onChange={e => setQ({ answer: e.target.value })} /></label>
          {[0, 1, 2].map(k => (
            <label key={k} className="field"><span>Fel alternativ {k + 1}</span>
              <input value={wrongs[k] ?? ''} onChange={e => setQ({ wrongs: wrongs.map((w, j) => (j === k ? e.target.value : w)) })} />
            </label>
          ))}
        </div>
        <fieldset className="question">
          <legend>Låt medan lagen svarar (valfri)</legend>
          <SongPicker uri={item.spotifyUri} label={item.spotifyUri ? `${item.artist} – ${item.title}` : ''} run={run} setInfo={setInfo}
            onPick={t => set({ spotifyUri: t.spotifyUri, title: t.title, artist: t.artist, year: t.year, album: t.album, startMs: 0 })}
            onClear={() => set({ spotifyUri: undefined, title: '', artist: '', year: undefined, album: undefined, startMs: undefined })}
            play={() => playAt(item.spotifyUri ?? '', start)} pause={pause} />
          {item.spotifyUri && <TimeField label="Start" value={start} onChange={ms => set({ startMs: ms ?? 0 })} />}
        </fieldset>
        {videoField}
        {status}
      </section>
    );
  }

  if (film) {
    return (
      <section className="panel form-grid" onPaste={filmUpload.onPaste}>
        <h2>Film</h2>
        <ImageField image={item.image} alt="Bilden från filmen" empty="Ingen bild ännu. Klistra in en skärmdump (Ctrl+V) eller välj en fil." upload={filmUpload} />
        <label className="field"><span>Filmens namn (visas i facit)</span><input value={item.title} onChange={e => set({ title: e.target.value })} /></label>
        <AcceptField item={item} set={set} />
        <fieldset className="question">
          <legend>Låt från filmen (valfri) – spelas lågt i stället för bakgrundsmusiken</legend>
          <SongPicker uri={item.spotifyUri} label={item.song ?? ''} run={run} setInfo={setInfo}
            onPick={t => set({ spotifyUri: t.spotifyUri, song: `${t.artist} – ${t.title}`, startMs: 0 })}
            onClear={() => set({ spotifyUri: undefined, song: undefined, startMs: undefined })}
            play={() => playAt(item.spotifyUri ?? '', start)} pause={pause} />
          {item.spotifyUri && <TimeField label="Start" value={start} onChange={ms => set({ startMs: ms ?? 0 })} />}
        </fieldset>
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
          <small className="muted">Året då just den här inspelningen kom ut – för en cover alltså coverns år, inte sångens.</small>
          {item.album && <small className="muted">Från albumet "{item.album}". Är det en samlingsskiva, rätta till inspelningens eget år.</small>}
        </label>
      </div>

      <div className="listen">
        <div className="row">
          <button className="btn" onClick={() => void run(() => player.play(item.spotifyUri ?? "", start))}>Spela från start</button>
          <button className="btn btn-quiet" onClick={() => void run(() => player.pause())}>Pausa</button>
          {!snippet && (lyrics ? item.pauseMs !== undefined : item.clipMs !== undefined) && (
            <button className="btn btn-quiet" onClick={() => void run(() => player.play(item.spotifyUri ?? "", start, lyrics ? (item.pauseMs ?? 0) - start : item.clipMs))}>
              Provlyssna som i quizet
            </button>
          )}
        </div>
        <div className="settings">
          <TimeField label="Start" value={item.startMs ?? 0} onChange={ms => set({ startMs: ms ?? 0 })}>
            <button className="btn btn-quiet" onClick={() => void here(ms => set({ startMs: ms }), 'Start')}>Starta här</button>
          </TimeField>
          {snippet ? null : lyrics ? (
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
        {snippet && (
          <div className="row" role="group" aria-label="Provlyssna klippen">
            <span className="muted">Provlyssna som i quizet:</span>
            {(snippetSteps ?? DEFAULT_SNIPPET_STEPS).map((ms, i) => (
              <button key={i} className="btn btn-quiet" onClick={() => void run(() => player.play(item.spotifyUri ?? '', start, ms))}>
                Steg {i + 1} ({String(ms / 1000).replace('.', ',')} s)
              </button>
            ))}
          </div>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        {info && <p className="muted" role="status">{info}</p>}
      </div>

      {(snippet || type === 'thread') && <AcceptField item={item} set={set} />}
      {type === 'thread' && <ThreadWordField item={item} set={set} />}
      {videoField}
      {questionFields}
    </section>
  );
}

/** Steg-intro och Gissa filmen: andra titlar som också räknas som rätt, en per rad. Texten hålls lokalt så att man kan skriva klart. */
function AcceptField({ item, set, placeholder = 'T.ex. en svensk titel eller en vanlig förkortning', what = 'titeln' }: {
  item: DraftItem; set: SetItem; placeholder?: string; what?: string;
}) {
  return <AcceptLines value={item.accept} onChange={accept => set({ accept })} placeholder={placeholder} what={what} />;
}

/** Röda tråden: ordet som stryks under när tråden avslöjas. Det måste stå i titeln eller artisten. */
function ThreadWordField({ item, set }: { item: DraftItem; set: SetItem }) {
  const word = item.threadWord?.trim().toLowerCase();
  const bad = !!word && !`${item.title}\n${item.artist}`.toLowerCase().includes(word);
  return (
    <label className="field">
      <span>Ordet som avslöjar tråden (valfritt) – stryks under på TV:n när tråden visas</span>
      <input value={item.threadWord ?? ''} onChange={e => set({ threadWord: e.target.value.trim() ? e.target.value : undefined })} placeholder="T.ex. Purple" aria-invalid={bad} />
      {bad && <small className="error">Ordet måste stå i låtens titel eller artist.</small>}
    </label>
  );
}

/** Svar som också godkänns, ett per rad: för en låt, en film eller den röda tråden. */
export function AcceptLines({ value, onChange, placeholder, what }: { value?: string[]; onChange: (list: string[] | undefined) => void; placeholder: string; what: string }) {
  const [text, setText] = useState((value ?? []).join('\n'));
  const change = (raw: string) => {
    setText(raw);
    const list = raw.split('\n').map(s => s.trim()).filter(Boolean);
    onChange(list.length ? list : undefined);
  };
  return (
    <label className="field">
      <span>Godkänn också (ett svar per rad, frivilligt)</span>
      <textarea rows={2} value={text} onChange={e => change(e.target.value)} placeholder={placeholder} />
      <small className="muted">Gissningar rättas automatiskt mot {what} och raderna här. Stora och små bokstäver, skiljetecken, "the" och små stavfel spelar ingen roll. Du kan alltid ändra domen under quizet.</small>
    </label>
  );
}

/** Hämtar en låt från en Spotify-länk, eller visar den valda med spela, pausa och ta bort. */
function SongPicker({ uri, label, run, setInfo, onPick, onClear, play, pause }: {
  uri?: string; label: string; run: (fn: () => Promise<void>) => Promise<void>; setInfo: (s: string) => void;
  onPick: (t: ImportedTrack) => void; onClear: () => void; play: () => void; pause: () => void;
}) {
  const [link, setLink] = useState('');
  const take = () => run(async () => {
    const { tracks } = await api<{ tracks: ImportedTrack[] }>('POST', '/api/editor/import', { link });
    const t = tracks[0];
    if (!t) throw new Error('Hittade ingen låt i länken');
    onPick(t);
    setLink('');
    setInfo(`Låten är vald: ${t.artist} – ${t.title}`);
  });
  if (uri) {
    return (
      <>
        <p>{label || 'Vald låt'} <span className="muted">{uri}</span></p>
        <div className="row">
          <button className="btn" onClick={play}>Spela från start</button>
          <button className="btn btn-quiet" onClick={pause}>Pausa</button>
          <button className="btn btn-quiet" onClick={onClear}>Ta bort låten</button>
        </div>
      </>
    );
  }
  return (
    <form className="row" onSubmit={e => { e.preventDefault(); if (link.trim()) void take(); }}>
      <input value={link} onChange={e => setLink(e.target.value)} placeholder="https://open.spotify.com/track/…" aria-label="Spotify-låtlänk" />
      <button className="btn" disabled={!link.trim()}>Välj låt</button>
    </form>
  );
}

/** Vart är vi på väg: resmålet och 2–5 steg, vart och ett med ledtråd, valfri bild, valfri låt och starttid. */
/** Hur svår en ledtråd ska vara, efter dess plats i trappan (första = svårast). */
export function clueHint(i: number, count: number): string {
  const HINTS = ['riktigt svår – bara experten kan', 'svår', 'lagom', 'lätt', 'nästan självklar'];
  if (count <= 1) return HINTS[0];
  return HINTS[Math.round((i / (count - 1)) * (HINTS.length - 1))];
}

function JourneyForm({ item, set, run, playAt, pause, setInfo, setError, videoField, status, cluePoints }: {
  item: DraftItem; set: SetItem; run: (fn: () => Promise<void>) => Promise<void>;
  playAt: (uri: string, ms: number) => void; pause: () => void; setInfo: (s: string) => void; setError: (s: string) => void;
  videoField: React.ReactNode; status: React.ReactNode; cluePoints: number[];
}) {
  const steps = item.steps ?? [];
  const setStep = (i: number, patch: Partial<DraftStep>) => {
    set(it => ({ steps: (it.steps ?? []).map((st, j) => (j === i ? patched(st, patch) : st)) }));
  };
  return (
    <section className="panel form-grid">
      <h2>Resmål</h2>
      <label className="field"><span>Resmålet (svaret, visas vid facit)</span><input value={item.title} onChange={e => set({ title: e.target.value })} placeholder="Rom" /></label>
      <AcceptField item={item} set={set} placeholder="T.ex. NYC eller ett annat namn på platsen" what="resmålet" />
      <p className="muted">Den första ledtråden ska vara riktigt svår – 10 poäng ska bara den som verkligen kan ta. Sedan blir det lättare steg för steg, och den sista är nästan självklar. Musiken spelar hela vägen: stegets egen låt om det har en, annars quizets bakgrundsmusik lågt.</p>
      {steps.map((st, i) => (
        <JourneyStepBox key={i} n={i + 1} image={st.image} run={run} setInfo={setInfo} setError={setError} onImage={image => setStep(i, { image })}
          legend={`Ledtråd ${i + 1} av ${steps.length} · ${cluePointsAt(cluePoints, i)} p – ${clueHint(i, steps.length)}`}
          clue={<label className="field"><span>Ledtråd (högst 160 tecken)</span>
            <input value={st.clue} maxLength={160} onChange={e => setStep(i, { clue: e.target.value })} aria-invalid={!st.clue.trim()} />
          </label>}>
          <p className="muted">Låt under steget (valfri, behöver inte ha med resmålet att göra)</p>
          <SongPicker uri={st.spotifyUri} label={st.song ?? ''} run={run} setInfo={setInfo}
            onPick={t => setStep(i, { spotifyUri: t.spotifyUri, song: `${t.artist} – ${t.title}`, startMs: 0 })}
            onClear={() => setStep(i, { spotifyUri: undefined, song: undefined, startMs: 0 })}
            play={() => playAt(st.spotifyUri ?? '', st.startMs)} pause={pause} />
          {st.spotifyUri && <div className="settings">
            <TimeField label="Start" value={st.startMs} onChange={ms => setStep(i, { startMs: ms ?? 0 })} />
          </div>}
          {steps.length > MIN_STEPS && <button className="btn btn-quiet" onClick={() => set(removeStep(item, i))}>Ta bort steget</button>}
        </JourneyStepBox>
      ))}
      {steps.length < MAX_STEPS && <button className="btn btn-quiet" onClick={() => set(addStep(item))}>+ Lägg till steg</button>}
      {videoField}
      <p className="muted">Videon kan bara visas efter facit i Vart är vi på väg.</p>
      {status}
    </section>
  );
}
