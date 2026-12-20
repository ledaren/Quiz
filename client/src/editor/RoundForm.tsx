import { useState } from 'react';
import { api, type ImportedTrack } from '../editorApi';
import { DEFAULT_CLUE_POINTS, DEFAULT_NEAR_SCALE, DEFAULT_SNIPPET_POINTS, type NearStep } from '@julquiz/shared';
import { addFilm, addJourney, addSackQuestion, addTracks, changeType, finalLoss, parseCluePoints, patched, setNearStep, typeOptions, type DraftRound } from './quizDraft';
import { AcceptLines } from './ItemForm';
import { TYPE_NAMES } from './RoundList';

/** Inställningar som rundtypen använder, med spelets standardvärden. */
const SLIDER = [
  { key: 'sliderMin', label: 'Slidern från år (tomt = automatiskt)', dflt: 1950 },
  { key: 'sliderMax', label: 'Slidern till år (tomt = automatiskt)', dflt: 2025 },
];
const SETTINGS: Record<string, { key: string; label: string; dflt: number }[]> = {
  nearYear: [
    { key: 'answerSeconds', label: 'Svarstid (sekunder)', dflt: 30 },
    { key: 'closestBonus', label: 'Bonus till laget som kommer närmast (0 = av)', dflt: 1 },
    ...SLIDER,
  ],
  intro: [
    { key: 'correctPoints', label: 'Poäng för rätt titel', dflt: 3 },
    { key: 'artistBonus', label: 'Bonus när de också säger artisten (0 = av)', dflt: 1 },
    { key: 'wrongPenalty', label: 'Avdrag för fel buzz (0 = av)', dflt: 1 },
  ],
  questions: [
    { key: 'answerSeconds', label: 'Svarstid per fråga (sekunder)', dflt: 20 },
    { key: 'fullHouseBonus', label: 'Bonus för alla rätt på en låt (0 = av)', dflt: 1 },
  ],
  lyrics: [{ key: 'answerSeconds', label: 'Svarstid (sekunder)', dflt: 40 }],
  film: [{ key: 'answerSeconds', label: 'Svarstid (sekunder)', dflt: 45 }],
  final: [
    { key: 'answerSeconds', label: 'Svarstid (sekunder)', dflt: 45 },
    { key: 'wagerFloor', label: 'Alla får satsa minst (poäng, 0 = högst sin poäng)', dflt: 5 },
  ],
  timeline: [
    { key: 'answerSeconds', label: 'Svarstid (sekunder)', dflt: 45 },
    { key: 'cardPoints', label: 'Poäng per rätt placerad låt', dflt: 3 },
  ],
  thread: [
    { key: 'answerSeconds', label: 'Svarstid per låt (sekunder)', dflt: 30 },
    { key: 'correctPoints', label: 'Poäng för rätt titel', dflt: 3 },
    { key: 'threadPoints', label: 'Bonus för den röda tråden', dflt: 3 },
  ],
};

export function RoundForm({ round, isFirst, isLast, onChange }: { round: DraftRound; isFirst: boolean; isLast: boolean; onChange: (r: DraftRound | ((r: DraftRound) => DraftRound)) => void }) {
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ error?: string; info?: string }>({});
  const settings = round.settings ?? {};
  const setSetting = (key: string, raw: string) => {
    const next = { ...settings };
    if (raw === '') delete next[key]; else next[key] = Number(raw);
    onChange({ ...round, settings: next });
  };

  const setType = (type: string) => {
    const loss = type === 'final' && round.type !== 'final' ? finalLoss(round) : undefined;
    if (!loss || confirm(loss)) onChange(changeType(round, type));
  };

  const importLink = async () => {
    setBusy(true); setMsg({});
    try {
      const { tracks } = await api<{ tracks: ImportedTrack[] }>('POST', '/api/editor/import', { link });
      onChange(r => addTracks(r, tracks)); // rundan kan ha ändrats medan länken hämtades
      setLink('');
      setMsg({ info: tracks.length ? `${tracks.length} ${tracks.length === 1 ? 'låt' : 'låtar'} tillagda sist i rundan` : 'Spellistan hade inga låtar att importera' });
    } catch (e) { setMsg({ error: (e as Error).message }); } finally { setBusy(false); }
  };

  return (
    <section className="panel form-grid">
      <h2>Runda</h2>
      <label className="field">
        <span>Typ</span>
        <select value={round.type} onChange={e => setType(e.target.value)}>
          {typeOptions(isLast, round.type).map(k => <option key={k} value={k}>{TYPE_NAMES[k]}</option>)}
        </select>
      </label>
      <label className="field">
        <span>Rubrik</span>
        <input value={round.title} onChange={e => onChange({ ...round, title: e.target.value })} />
      </label>
      {round.type === 'final' && (
        <label className="field">
          <span>Kategori (lagen satsar på den innan frågan visas, högst 80 tecken)</span>
          <input value={round.category ?? ''} maxLength={80} onChange={e => onChange({ ...round, category: e.target.value })} placeholder="Julfilmer på 90-talet" />
        </label>
      )}
      {round.type === 'thread' && <>
        <label className="field">
          <span>Den röda tråden: vad har låtarna gemensamt? (högst 80 tecken)</span>
          <input value={round.thread ?? ''} maxLength={80} onChange={e => onChange({ ...round, thread: e.target.value })} placeholder="Alla har en färg i titeln" />
        </label>
        <AcceptLines value={round.threadAccept} onChange={list => onChange(r => patched(r, { threadAccept: list }))} placeholder="T.ex. färger" what="tråden" />
      </>}
      {round.type === 'final' && !isLast && <p className="error">Finalen måste vara sista rundan.</p>}
      {!isFirst && (
        <label className="check">
          <input type="checkbox" checked={!!round.pauseBefore}
            onChange={e => { const { pauseBefore: _drop, ...rest } = round; onChange(e.target.checked ? { ...rest, pauseBefore: true } : rest); }} />
          <span>Paus före rundan: TV:n visar ställningen och laget som ligger sist blir Grinchen{round.type === 'final' ? ' (ingen Grinch i finalen)' : ''}</span>
        </label>
      )}
      {(round.type === 'nearYear' || round.type === 'timeline' || round.type === 'questions' || round.type === 'film' || round.type === 'thread') && (
        <label className="check">
          <input type="checkbox" checked={round.settings?.openOnPlay !== false}
            onChange={e => { const { openOnPlay: _drop, ...rest } = round.settings ?? {}; onChange({ ...round, settings: e.target.checked ? rest : { ...rest, openOnPlay: false } }); }} />
          <span>{round.type === 'questions' ? 'Första frågan öppnas när låten börjar (annars trycker du Öppna fråga 1)' : round.type === 'film' ? 'Svaren öppnas när bilden visas (annars trycker du Öppna för svar)' : `${round.type === 'timeline' ? 'Lagen kan placera kortet' : 'Svaren öppnas'} när låten börjar (annars trycker du Öppna för svar)`}</span>
        </label>
      )}
      <div className="settings">
        {(SETTINGS[round.type] ?? []).map(s => (
          <label key={s.key} className="field">
            <span>{s.label}</span>
            <input type="number" min={0} value={(settings[s.key] as number | undefined) ?? ''} placeholder={String(s.dflt)}
              onChange={e => setSetting(s.key, e.target.value)} />
          </label>
        ))}
      </div>
      {round.type === 'nearYear' && <ScaleFields round={round} onChange={onChange} />}
      {round.type === 'journey' && <CluePointsField round={round} onChange={onChange} />}
      {round.type === 'sack' && <CluePointsField round={round} onChange={onChange} settingKey="sackPoints"
        label="Poäng i säcken per fråga (första, andra, …; sista värdet gäller resten)" placeholder="1, 2, 3, 4, 5" />}
      {round.type === 'snippet' && <SnippetStepsField round={round} onChange={onChange} />}
      {round.type === 'snippet' && <CluePointsField round={round} onChange={onChange} settingKey="snippetPoints"
        label="Poäng per steg (första, andra, …; sista värdet gäller resten)" placeholder={DEFAULT_SNIPPET_POINTS.join(', ')} />}
      {round.type === 'journey' ? (
        <div className="import">
          <p className="muted">Lägg till ett resmål i taget: svaret och 2–5 ledtrådar, var och en med en valfri låt.</p>
          <button className="btn" onClick={() => onChange(addJourney(round))}>+ Lägg till resmål</button>
        </div>
      ) : round.type === 'sack' ? (
        <div className="import">
          <p className="muted">Lägg till frågorna i stegens ordning, lättast först. Varje fråga är ett flerval och kan ha en låt som spelas medan lagen svarar.</p>
          <button className="btn" onClick={() => onChange(addSackQuestion(round))}>+ Lägg till fråga</button>
        </div>
      ) : round.type === 'final' ? (
        <p className="muted">Finalen har en fråga. Välj den i listan till vänster för att skriva frågan, svaret och en valfri låt.</p>
      ) : round.type === 'film' ? (
        <div className="import">
          <p className="muted">Lägg till en film i taget och klistra in en skärmdump från filmen. Medan bilden visas spelar quizets bakgrundsmusik lågt, så att lagen kan prata utan att grannlaget hör.</p>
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

/**
 * Poäng per steg som en kommaseparerad rad: ledtrådarna i Vart är vi på väg, frågorna i Tomtesäcken.
 * Texten hålls lokalt så att man kan skriva klart.
 */
function CluePointsField({ round, onChange, settingKey = 'cluePoints', label = 'Poäng per ledtråd (första, andra, …; sista värdet gäller resten)', placeholder = DEFAULT_CLUE_POINTS.join(', ') }: {
  round: DraftRound; onChange: (r: DraftRound) => void; settingKey?: string; label?: string; placeholder?: string;
}) {
  const saved = round.settings?.[settingKey] as number[] | undefined;
  const [text, setText] = useState(saved ? saved.join(', ') : '');
  const bad = text.trim() !== '' && !parseCluePoints(text);
  const set = (raw: string) => {
    setText(raw);
    const pts = parseCluePoints(raw);
    const { [settingKey]: _drop, ...rest } = round.settings ?? {};
    if (raw.trim() === '') onChange({ ...round, settings: rest });
    else if (pts) onChange({ ...round, settings: { ...rest, [settingKey]: pts } });
  };
  return (
    <label className="field">
      <span>{label}</span>
      <input value={text} onChange={e => set(e.target.value)} placeholder={placeholder} aria-invalid={bad} />
      {bad && <small className="error">Skriv heltal med komma emellan, t.ex. {placeholder}.</small>}
    </label>
  );
}

/** Steg-intro: klippens längder i sekunder, "1, 3, 6, 12". Sparas i ms. */
function SnippetStepsField({ round, onChange }: { round: DraftRound; onChange: (r: DraftRound) => void }) {
  const saved = round.settings?.snippetSteps as number[] | undefined;
  const [text, setText] = useState(saved ? saved.map(ms => String(ms / 1000).replace('.', ',')).join('; ') : '');
  const parse = (raw: string) => {
    const parts = raw.split(/[;\s]+/).map(p => p.trim().replace(',', '.')).filter(Boolean);
    const ms = parts.map(p => Math.round(Number(p) * 1000));
    const ok = ms.length >= 2 && ms.length <= 6 && ms.every((m, i) => Number.isFinite(m) && m >= 500 && m <= 60000 && (i === 0 || m > ms[i - 1]));
    return ok ? ms : undefined;
  };
  const bad = text.trim() !== '' && !parse(text);
  const set = (raw: string) => {
    setText(raw);
    const ms = parse(raw);
    const { snippetSteps: _drop, ...rest } = round.settings ?? {};
    if (raw.trim() === '') onChange({ ...round, settings: rest });
    else if (ms) onChange({ ...round, settings: { ...rest, snippetSteps: ms } });
  };
  return (
    <label className="field">
      <span>Klippens längd i sekunder, ett per steg (2–6 steg, allt längre)</span>
      <input value={text} onChange={e => set(e.target.value)} placeholder="1; 3; 6; 12" aria-invalid={bad} />
      {bad && <small className="error">Skriv 2–6 allt längre tider mellan 0,5 och 60 s, t.ex. 1; 3; 6; 12.</small>}
      <small className="muted">Spotify behöver en kort stund för att starta, så de allra kortaste klippen kan bli något kortare än angivet. Provlyssna i editorn.</small>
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
