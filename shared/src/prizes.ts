import { currentRound, jokerFactor } from './rounds/common';
import { places } from './places';
import type { GameState, RoundType } from './types';

/** Kvällens dagbok: det priserna före finalen räknas ur. Går aldrig ut i vyerna. */
export interface Diary {
  /** poängen per spelad runda (index = runda), utan Grinchens stöldgods */
  rounds: ({ type: RoundType; title: string; points: Record<string, number> } | null)[];
  tally: Record<string, Tally>;
  /** placeringarna när varje paus tog slut */
  pauses: Record<string, number>[];
}

interface Tally {
  /** poäng som bara jokern gav */
  jokerGain: number;
  /** rätt på knappen i Introtävlingen */
  buzzes: number;
  /** låtar i rad med poäng: pågående och längsta */
  run: number;
  streak: number;
  /** lagets bästa utdelning på en gång */
  best?: { points: number; round: string };
}

export interface TeamPrize { teamId: string; title: string; reason: string }

/** Prisutdelningens steg: 'title', ett lags id, 'lineup' eller 'done' (vidare till finalen). */
export interface PrizeShow { show: string; at: number }

/** Kortaste sviten som är något att ge pris för. */
const MIN_STREAK = 3;

const openDiary = (s: GameState) => (s.diary ??= { rounds: [], tally: {}, pauses: [] });

/** Skriver in låten som lämnas. Anropas innan låtens läge rensas. Finalen kommer efter priserna och räknas inte. */
export function logItem(s: GameState) {
  const round = currentRound(s);
  if (!round || round.type === 'final') return;
  const d = openDiary(s);
  const page = (d.rounds[s.roundIndex] ??= { type: round.type, title: round.title, points: {} });
  // Efter sista låten i Röda tråden är det trådens bonus som lämnas, inte låtens poäng en gång till.
  const awards = (s.threadStep ? s.threadAwards : s.lastAwards) ?? {};
  for (const { id } of s.teams) {
    const points = awards[id] ?? 0;
    const t = (d.tally[id] ??= { jokerGain: 0, buzzes: 0, run: 0, streak: 0 });
    page.points[id] = (page.points[id] ?? 0) + points;
    // Säckens pott samlas över flera frågor: den är varken en låt i en svit eller en enda träff.
    if (round.type === 'sack') { t.run = 0; continue; }
    if (points > (t.best?.points ?? 0)) t.best = { points, round: round.title };
    if (s.threadStep) continue;
    t.run = points > 0 ? t.run + 1 : 0;
    t.streak = Math.max(t.streak, t.run);
    if (points > 0) t.jokerGain += points - points / jokerFactor(s, id);
    if (round.type === 'intro' && s.buzz.teamId === id && points > 0) t.buzzes++;
  }
}

/** Skriver in ställningen alla såg i pausen. */
export const logPause = (s: GameState) => { openDiary(s).pauses.push(places(s.teams)); };

/** Priserna kan delas ut: finalens rundintro, efter minst en spelad runda. */
export const prizesReady = (s: GameState) =>
  s.phase === 'roundIntro' && !s.intermission && currentRound(s)?.type === 'final' && s.teams.length > 0 && !!s.diary?.rounds.some(r => r);

const num = (n: number) => String(n).replace('.', ',');
const pts = (n: number) => `${num(n)} poäng`;

/** Priset för en rundtyp, och hur poängen beskrivs. Årtalen och knappen har egna priser. */
const TYPE_PRIZES: [types: RoundType[], title: string, where: string][] = [
  [['film'], 'Kvällens filmstjärna', 'på filmerna'],
  [['questions'], 'Kvällens musikkännare', 'på följdfrågorna'],
  [['lyrics'], 'Kvällens textsäkraste', 'på låttexterna'],
  [['journey'], 'Kvällens globetrotter', 'på resan'],
  [['snippet'], 'Kvällens vassaste öron', 'på introna'],
  [['thread'], 'Kvällens detektiv', 'på den röda tråden'],
  [['sack'], 'Kvällens säckmästare', 'ur Tomtesäcken'],
];

interface Contest { title: string; value: (teamId: string) => number; min: number; reason: (teamId: string, value: number) => string; most: string }

/** Alla priser i turordning. */
function contests(d: Diary): Contest[] {
  const tally = (id: string) => d.tally[id];
  const inTypes = (types: RoundType[]) => (id: string) =>
    d.rounds.reduce((sum, r) => sum + (r && types.includes(r.type) ? r.points[id] ?? 0 : 0), 0);
  // Klättringen räknas till sista pausen. Ställningen efter den har ingen sett än.
  const now = d.pauses.at(-1) ?? {};
  const lowest = (id: string) => Math.max(0, ...d.pauses.map(p => p[id] ?? 0));
  return [
    { title: 'Kvällens comeback', min: 1, most: '', value: id => (now[id] ? lowest(id) - now[id] : 0),
      reason: id => `Från plats ${lowest(id)} till plats ${now[id]} mellan pauserna` },
    { title: 'Snabbast på knappen', min: 1, most: ', flest av alla', value: id => tally(id)?.buzzes ?? 0,
      reason: (_, n) => `${n === 1 ? 'Ett' : n} rätt på knappen` },
    { title: 'Bäst på årtal', min: 0.5, most: ', flest av alla', value: inTypes(['nearYear', 'timeline']), reason: (_, n) => `${pts(n)} på årtalen` },
    { title: 'Kvällens jokerkung', min: 0.5, most: ', mest av alla', value: id => tally(id)?.jokerGain ?? 0, reason: (_, n) => `Jokern gav ${num(n)} extra poäng` },
    { title: 'Längsta sviten', min: MIN_STREAK, most: ', längst av alla', value: id => tally(id)?.streak ?? 0, reason: (_, n) => `Poäng på ${n} låtar i rad` },
    { title: 'Kvällens fullträff', min: 0.5, most: ', mest av alla', value: id => tally(id)?.best?.points ?? 0,
      reason: (id, n) => `${pts(n)} på en gång i ${tally(id)!.best!.round}` },
    ...TYPE_PRIZES.map(([types, title, where]): Contest => ({ title, min: 0.5, most: ', flest av alla', value: inTypes(types), reason: (_, n) => `${pts(n)} ${where}` })),
  ];
}

/** Laget var inte bäst på något ledigt pris: då får det ett för sin egen bästa runda, och det står att det är just det. */
function ownBest(d: Diary, teamId: string): TeamPrize {
  let top: { title: string; points: number } | undefined;
  for (const r of d.rounds) if (r && (r.points[teamId] ?? 0) > (top?.points ?? 0)) top = { title: r.title, points: r.points[teamId] };
  return top
    ? { teamId, title: 'Kvällens personbästa', reason: `Bästa rundan var ${top.title}, med ${pts(top.points)}.` }
    : { teamId, title: 'Kvällens bästa sällskap', reason: 'Det hade inte blivit samma kväll utan er.' };
}

/**
 * Ett pris till varje lag, i den ordning lagen kom in. Ett pris går bara till ett lag som är bäst på det
 * (ensamt eller delat), och delade förstaplatser används så att så många lag som möjligt får ett sådant.
 */
export function eveningPrizes(s: Pick<GameState, 'diary' | 'teams'>): TeamPrize[] {
  const d = s.diary ?? { rounds: [], tally: {}, pauses: [] };
  const ids = s.teams.map(t => t.id);
  const all = contests(d).map(c => {
    const top = Math.max(...ids.map(c.value));
    return { ...c, top, leaders: top >= c.min ? ids.filter(id => c.value(id) === top) : [] };
  });
  // Priserna provas i turordning. Ett lag som redan har ett pris kan byta till ett annat det leder, om det ger plats åt fler.
  const holder = new Map<string, number>();
  const give = (prize: number, tried: Set<string>): boolean => {
    for (const id of all[prize].leaders) {
      if (tried.has(id)) continue;
      tried.add(id);
      const has = holder.get(id);
      if (has === undefined || give(has, tried)) { holder.set(id, prize); return true; }
    }
    return false;
  };
  all.forEach((_, i) => give(i, new Set()));
  return ids.map(teamId => {
    const i = holder.get(teamId);
    if (i === undefined) return ownBest(d, teamId);
    const { title, reason, top, leaders, most } = all[i];
    return { teamId, title, reason: `${reason(teamId, top)}${leaders.length === 1 ? most : ''}.` };
  });
}

/** Stegen före och efter i ordningen titeln, lagen, alla, finalen. Före titeln väntar TV:n. */
export function prizeNeighbours(show: string, teamIds: readonly string[]): { prev?: string; next?: string } {
  const order = ['title', ...teamIds, 'lineup', 'done'];
  const i = order.indexOf(show);
  return i < 0 ? { next: 'title' } : { prev: order[i - 1], next: order[i + 1] };
}

export interface PrizeView {
  /** 'wait' innan quizmastern har börjat, annars steget */
  show: string;
  at: number;
  /** priserna som har delats ut; quizmastern ser alla */
  given: TeamPrize[];
}

/** Priserna som publiken får se dem: bara de som redan har delats ut. */
export function prizeView(s: GameState, all = false): { prizes?: PrizeView } {
  if (!prizesReady(s)) return {};
  const { show, at } = s.prizes ?? { show: 'wait', at: 0 };
  const list = eveningPrizes(s);
  const n = show === 'lineup' || show === 'done' ? list.length : list.findIndex(p => p.teamId === show) + 1;
  return { prizes: { show, at, given: all ? list : list.slice(0, n) } };
}
