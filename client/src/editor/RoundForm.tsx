import { useState } from 'react';
import { api, type ImportedTrack } from '../editorApi';
import { DEFAULT_CLUE_POINTS, DEFAULT_NEAR_SCALE, type NearStep } from '@julquiz/shared';
import { addClue, addFilm, addTracks, parseCluePoints, setNearStep, type DraftRound } from './quizDraft';
import { TYPE_NAMES } from './RoundList';

const FINAL_TYPES = ['questions', 'lyrics', 'year', 'timeline'];

/** Inställningar som rundtypen använder, med spelets standardvärden. */
const SLIDER = [
  { key: 'sliderMin', label: 'Slidern från år (tomt = automatiskt)', dflt: 1950 },
  { key: 'sliderMax', label: 'Slidern till år (tomt = automatiskt)', dflt: 2025 },
];
const SETTINGS: Record<string, { key: string; label: string; dflt: number; finalOnly?: boolean }[]> = {
  year: [
    { key: 'answerSeconds', label: 'Svarstid (sekunder)', dflt: 30 },
    { key: 'closestPoints', label: 'Poäng till närmast', dflt: 1 },
    { key: 'exactBonus', label: 'Bonus för exakt år', dflt: 2 },
    { key: 'yearTolerance', label: 'Finalen: så många år fel räknas som rätt', dflt: 0, finalOnly: true },
    ...SLIDER,
  ],
  nearYear: [{ key: 'answerSeconds', label: 'Svarstid (sekunder)', dflt: 30 }, ...SLIDER],
  intro: [{ key: 'correctPoints', label: 'Poäng för rätt', dflt: 2 }],
  questions: [{ key: 'answerSeconds', label: 'Svarstid (sekunder)', dflt: 60 }],
  lyrics: [{ key: 'answerSeconds', label: 'Svarstid (sekunder)', dflt: 60 }],
  thread: [{ key: 'maxPoints', label: 'Poäng för rätt under första låten (minus 1 per låt)', dflt: 0 }],
  film: [{ key: 'answerSeconds', label: 'Svarstid (sekunder)', dflt: 60 }],
  timeline: [
    { key: 'answerSeconds', label: 'Svarstid (sekunder)', dflt: 30 },
    { key: 'cardPoints', label: 'Poäng per rätt placerat kort', dflt: 1 },
  ],
};

export function RoundForm({ round, isLast, onChange }: { round: DraftRound; isLast: boolean; onChange: (r: DraftRound) => void }) {
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ error?: string; info?: string }>({});
  const settings = round.settings ?? {};
  const setSetting = (key: string, raw: string) => {
    const next = { ...settings };
    if (raw === '') delete next[key]; else next[key] = Number(raw);
    onChange({ ...round, settings: next });
  };
  const canFinal = isLast && FINAL_TYPES.includes(round.type);

  const importLink = async () => {
    setBusy(true); setMsg({});
    try {
      const { tracks } = await api<{ tracks: ImportedTrack[] }>('POST', '/api/editor/import', { link });
      onChange(addTracks(round, tracks));
      setLink('');
      setMsg({ info: tracks.length ? `${tracks.length} ${tracks.length === 1 ? 'låt' : 'låtar'} tillagda sist i rundan` : 'Spellistan hade inga låtar att importera' });
    } catch (e) { setMsg({ error: (e as Error).message }); } finally { setBusy(false); }
  };

  return (
    <section className="panel form-grid">
      <h2>Runda</h2>
      <label className="field">
        <span>Typ</span>
        <select value={round.type} onChange={e => {
          const type = e.target.value;
          // Årtal finns bara som final; en vanlig årsrunda är Närmast året.
          onChange({ ...round, type, ...(type === 'year' ? { final: true } : FINAL_TYPES.includes(type) ? {} : { final: undefined }) });
        }}>
          {Object.entries(TYPE_NAMES).filter(([k]) => k !== 'year' || isLast || round.type === 'year').map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      <label className="field">
        <span>Rubrik</span>
        <input value={round.title} onChange={e => onChange({ ...round, title: e.target.value })} />
      </label>
      {round.type === 'thread' && (
        <label className="field">
          <span>Röda tråden (svaret lagen ska gissa)</span>
          <input value={round.thread ?? ''} onChange={e => onChange({ ...round, thread: e.target.value })} />
        </label>
      )}
      {canFinal && (
        <label className="check">
          <input type="checkbox" checked={!!round.final} onChange={e => onChange({ ...round, final: e.target.checked || undefined })} />
          Finalrunda: lagen satsar poäng före varje låt
        </label>
      )}
      {round.type === 'year' && !round.final && (
        <p className="error">Årtal används bara som final. Välj <strong>Närmast året</strong> för en vanlig årsrunda – där får alla lag poäng efter hur nära de kommer.</p>
      )}
      {!canFinal && round.final && <p className="error">Bara sista rundan av typen årtal, frågor, fortsätt texten eller tidslinje kan vara final.</p>}
      <div className="settings">
        {(SETTINGS[round.type] ?? []).filter(s => !s.finalOnly || round.final).map(s => (
          <label key={s.key} className="field">
            <span>{s.label}</span>
            <input type="number" min={0} value={(settings[s.key] as number | undefined) ?? ''} placeholder={s.key === 'maxPoints' ? 'antal låtar' : String(s.dflt)}
              onChange={e => setSetting(s.key, e.target.value)} />
          </label>
        ))}
      </div>
      {round.type === 'nearYear' && <ScaleFields round={round} onChange={onChange} />}
      {round.type === 'clues' && <CluePointsField round={round} onChange={onChange} />}
      {round.type === 'clues' ? (
        <div className="import">
          <p className="muted">Lägg till en rebus i taget: svaret och en ledtråd per rad. En låt till facit är valfri.</p>
          <button className="btn" onClick={() => onChange(addClue(round))}>+ Lägg till rebus</button>
        </div>
      ) : round.type === 'film' ? (
        <div className="import">
          <p className="muted">Lägg till en film i taget och klistra in en skärmdump från filmen.</p>
          <button className="btn" onClick={() => onChange(addFilm(round))}>+ Lägg till film</button>
        </div>
      ) : <form className="import" onSubmit={e => { e.preventDefault(); void importLink(); }}>
        <label className="field">
          <span>Importera låtar från en Spotify-spellista eller låtlänk</span>
          <div className="row">
            <input value={link} onChange={e => setLink(e.target.value)} placeholder="https://open.spotify.com/playlist/…" aria-label="Spotify-länk" />
            <button className="btn" disabled={busy || !link.trim()}>{busy ? 'Importerar…' : 'Importera'}</button>
          </div>
        </label>
        {msg.error && <p className="error" role="alert">{msg.error}</p>}
        {msg.info && <p className="muted" role="status">{msg.info}</p>}
      </form>}
    </section>
  );
}

/** Ledtrådar: poängen per ledtrådssteg som en kommaseparerad rad. Texten hålls lokalt så att man kan skriva klart. */
function CluePointsField({ round, onChange }: { round: DraftRound; onChange: (r: DraftRound) => void }) {
  const saved = round.settings?.cluePoints as number[] | undefined;
  const [text, setText] = useState(saved ? saved.join(', ') : '');
  const bad = text.trim() !== '' && !parseCluePoints(text);
  const set = (raw: string) => {
    setText(raw);
    const pts = parseCluePoints(raw);
    const { cluePoints: _drop, ...rest } = round.settings ?? {};
    if (raw.trim() === '') onChange({ ...round, settings: rest });
    else if (pts) onChange({ ...round, settings: { ...rest, cluePoints: pts } });
  };
  return (
    <label className="field">
      <span>Poäng per ledtråd (första, andra, …; sista värdet gäller resten)</span>
      <input value={text} onChange={e => set(e.target.value)} placeholder={DEFAULT_CLUE_POINTS.join(', ')} aria-invalid={bad} />
      {bad && <small className="error">Skriv heltal med komma emellan, t.ex. 10, 8, 6, 4, 2.</small>}
    </label>
  );
}

/** Närmast årets poängskala: "Inom N år ger P poäng", tre rader. */
function ScaleFields({ round, onChange }: { round: DraftRound; onChange: (r: DraftRound) => void }) {
  const scale = (round.settings?.nearScale as NearStep[] | undefined) ?? DEFAULT_NEAR_SCALE;
  const rows = [0, 1, 2].map(i => scale[i]);
  const set = (i: number, field: keyof NearStep, raw: string) => onChange({ ...round, settings: setNearStep(round.settings, i, field, raw) });
  const reset = () => {
    const { nearScale: _drop, ...rest } = round.settings ?? {};
    onChange({ ...round, settings: rest });
  };
  return (
    <fieldset className="scale">
      <legend>Poängskala</legend>
      {rows.map((r, i) => (
        <div key={i} className="scale-row">
          Inom <input type="number" min={0} aria-label={`Rad ${i + 1}: antal år`} value={r?.within ?? ''} onChange={e => set(i, 'within', e.target.value)} /> år
          ger <input type="number" min={0} aria-label={`Rad ${i + 1}: poäng`} value={r?.points ?? ''} onChange={e => set(i, 'points', e.target.value)} /> poäng
        </div>
      ))}
      <p className="muted">0 år betyder exakt rätt. Första raden som täcker avståndet gäller.</p>
      {round.settings?.nearScale !== undefined && <button type="button" className="btn-mini" onClick={reset}>Återställ</button>}
    </fieldset>
  );
}
