import { useState } from 'react';
import { api, type ImportedTrack } from '../editorApi';
import { addFilm, addTracks, type DraftRound } from './quizDraft';
import { TYPE_NAMES } from './RoundList';

const FINAL_TYPES = ['questions', 'lyrics', 'year', 'timeline'];

/** Inställningar som rundtypen använder, med spelets standardvärden. */
const SETTINGS: Record<string, { key: string; label: string; dflt: number; finalOnly?: boolean }[]> = {
  year: [
    { key: 'answerSeconds', label: 'Svarstid (sekunder)', dflt: 30 },
    { key: 'closestPoints', label: 'Poäng till närmast', dflt: 1 },
    { key: 'exactBonus', label: 'Bonus för exakt år', dflt: 2 },
    { key: 'yearTolerance', label: 'Finalen: så många år fel räknas som rätt', dflt: 0, finalOnly: true },
  ],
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
          onChange({ ...round, type, ...(FINAL_TYPES.includes(type) ? {} : { final: undefined }) });
        }}>
          {Object.entries(TYPE_NAMES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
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
      {!canFinal && round.final && <p className="error">Bara sista rundan av typen årtal, frågor, fortsätt texten eller tidslinje kan vara final.</p>}
      <div className="settings">
        {(SETTINGS[round.type] ?? []).filter(s => !s.finalOnly || round.final).map(s => (
          <label key={s.key} className="field">
            <span>{s.label}</span>
            <input type="number" min={0} value={settings[s.key] ?? ''} placeholder={s.key === 'maxPoints' ? 'antal låtar' : String(s.dflt)}
              onChange={e => setSetting(s.key, e.target.value)} />
          </label>
        ))}
      </div>
      {round.type === 'film' ? (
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
