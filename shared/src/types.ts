import type { Diary, PrizeShow } from './prizes';
export type RoundType = 'intro' | 'questions' | 'lyrics' | 'timeline' | 'film' | 'nearYear' | 'journey' | 'final' | 'sack' | 'snippet' | 'thread';

export interface Question {
  id: string;
  text: string;
  answer: string;
  points: number;
  /** 50/50 i fritt svar: ett felaktigt alternativ. */
  wrong?: string;
  /** Låt + följdfrågor: de tre felaktiga alternativen. */
  wrongs?: string[];
}

export type PowerupKind = 'joker' | 'fifty';
export type Powerups = Record<PowerupKind, number>;
export const POWERUP_KINDS: PowerupKind[] = ['joker', 'fifty'];

export interface Item {
  id: string;
  /** Saknas i Gissa filmen. */
  spotifyUri?: string;
  /** Gissa filmen: bilden (/media/<sha256>.<ext>, eller inbäddad data-URL i exporterad JSON). */
  image?: string;
  /** YouTube-länk (hälsning eller ledtråd) som kan visas på TV:n. */
  video?: string;
  title: string;
  artist: string;
  year: number;
  startMs: number;
  clipMs?: number;
  /** Fortsätt texten: absolut position i låten där musiken pausas. */
  pauseMs?: number;
  /** Fortsätt texten: raden som sjungs precis före tystnaden (valfri). TV:n visar den medan lagen svarar. */
  lineBefore?: string;
  /** Låt + följdfrågor / fortsätt texten. */
  questions?: Question[];
  /** Steg-intro, Röda tråden, Gissa filmen och Vart är vi på väg: andra svar som också godkänns (t.ex. svensk titel eller förkortning). */
  accept?: string[];
  /** Röda tråden: ordet i titeln eller artisten som hör till tråden. Stryks under när tråden avslöjas. */
  threadWord?: string;
  /** Gissa filmen: den valda låtens namn, bara som etikett i editorn. */
  song?: string;
  /** Vart är vi på väg: stegen som visas en i taget (title är resmålet). */
  steps?: JourneyStep[];
}

/** Vart är vi på väg: en ledtråd och en valfri låt som spelas medan steget visas. */
export interface JourneyStep {
  clue: string;
  spotifyUri?: string;
  startMs: number;
  /** Låtens namn, bara som etikett i editorn. */
  song?: string;
  /** Valfri bild som visas på TV:n med ledtråden (/media/<sha256>.<ext> eller data-URL). */
  image?: string;
}

export interface RoundSettings {
  answerSeconds: number;
  /** intro: poäng för rätt titel */
  correctPoints: number;
  /** intro: extra poäng när laget också säger artisten (0 = ingen bonus) */
  artistBonus: number;
  /** intro: vad en fel buzz kostar, dras vid facit och aldrig under 0 (0 = gratis) */
  wrongPenalty: number;
  /** timeline */
  cardPoints: number;
  /** nearYear: poängskala, sorterad på within. */
  nearScale: NearStep[];
  /** nearYear: extra poäng till laget (eller lagen) som kom närmast (0 = ingen bonus) */
  closestBonus: number;
  /** questions: extra poäng när laget har alla frågor rätt på en låt med minst två frågor (0 = av) */
  fullHouseBonus: number;
  /** final: alla lag får satsa minst upp till så här många poäng, även med färre poäng (0 = högst sin poäng, som i Jeopardy) */
  wagerFloor: number;
  /** nearYear och questions: svaren (första frågan) öppnas när låten börjar spela */
  openOnPlay: boolean;
  /** year/nearYear: sliderns intervall i mobilen. */
  sliderMin: number;
  sliderMax: number;
  /** journey: poäng per ledtrådssteg; steg n ger cluePoints[min(n, längd-1)]. */
  cluePoints: number[];
  /** sack: vad varje fråga lägger i säcken; fråga n ger sackPoints[min(n, längd-1)]. */
  sackPoints: number[];
  /** snippet: klippens längd i ms, ett per steg, allt längre. */
  snippetSteps: number[];
  /** snippet: poäng per steg; steg n ger snippetPoints[min(n, längd-1)]. */
  snippetPoints: number[];
  /** thread: bonusen för rätt röd tråd (varje låt ger correctPoints) */
  threadPoints: number;
}

/** Inom `within` år från rätt år ger `points` poäng. */
export interface NearStep { within: number; points: number }

export interface Round {
  id: string;
  type: RoundType;
  title: string;
  items: Item[];
  settings: RoundSettings;
  /** Finalrunda med satsning (bara sista rundan). */
  final?: boolean;
  /** Finalen: kategorin lagen satsar på innan frågan visas. */
  category?: string;
  /** Röda tråden: vad låtarna har gemensamt, och andra svar som också räknas. */
  thread?: string;
  threadAccept?: string[];
  /** Paus med ställning (och Grinchen) innan rundan börjar. Gäller inte första rundan. */
  pauseBefore?: boolean;
}

export interface Quiz {
  id: string;
  title: string;
  rounds: Round[];
  /** Antal power-ups per lag. */
  powerups: Powerups;
  /** Bakgrundsmusik i lobbyn, pausen och efter slutet: en Spotify-spellista (spotify:playlist:…). */
  backgroundMusic?: string;
}

/** En låt i quizet: rundans och låtens index. */
export interface ItemAt { round: number; item: number }

export interface Grinch {
  teamId: string;
  /** vald i pausen men inte avslöjad än */
  pending?: true;
  /** avslöjad när den här låten redan hade facit: den låten räknas inte */
  after?: ItemAt;
  /** stölden: laget och låten den gäller */
  steal?: ItemAt & { targetId: string };
  /** låten där hjärtat växte; därefter stjäl Grinchen inte */
  heart?: ItemAt;
  /** hemlig Grinch (från andra pausen): lagen den valdes bland. Bara laget själv och quizmastern vet vem det är. */
  hidden?: string[];
  /** låten där den hemliga Grinchen avslöjades (facit där den stal eller hjärtat växte) */
  unmasked?: ItemAt;
  /** samma lag som förra Grinchen */
  again?: true;
}

export interface Team {
  id: string;
  name: string;
  color: string;
  /** Lagets maskot (id i MASCOTS). Saknas i rum från äldre versioner. */
  mascot?: string;
  /** Lagets stridsrop, visas i lagpresentationen och om laget vinner. */
  motto?: string;
  score: number;
  connected: boolean;
}

export type SfxVolume = 1 | 2 | 3;
export interface SfxSetting { on: boolean; volume: SfxVolume }

/** Avslutningens steg. placed: lagen som har visats, i den ordning de visades. song: vinnarlåten spelas (Spotify är kopplat). */
export interface Ending { stage: 'place' | 'duel' | 'winner' | 'podium'; placed: string[]; song?: boolean }

export type Phase = 'lobby' | 'roundIntro' | 'playing' | 'buzzed' | 'answering' | 'revealed' | 'finished';
export type Verdict = 'right' | 'half' | 'wrong';

/** Vart är vi på väg: lagets enda gissning på aktuellt resmål, låst vid steget. */
export interface ClueGuess {
  text: string;
  step: number;
  verdict?: 'right' | 'wrong';
  /** Steg-intro: domen kom från autorättningen (quizmastern har inte ändrat den). */
  auto?: boolean;
}

/** Tomtesäcken: ett lags säck genom rundan. */
export interface SackTeam {
  /** poängen i säcken */
  pot: number;
  /** in: kvar i säcken · stayed: har tagit hem potten · bust: säcken sprack */
  status: 'in' | 'stayed' | 'bust';
  /** frågan (itemIndex) laget senast svarade rätt på; bara då får laget välja stanna eller fortsätta */
  rightAt?: number;
  /** poängen som lades till lagets poäng när potten togs hem (med joker) */
  banked?: number;
  /** säcken sprack: hur mycket som låg i den */
  lost?: number;
  /** frågan (index) där säcken sprack */
  bustAt?: number;
  /** frågan (itemIndex) där laget själv tryckte Stanna eller Fortsätt; annars gäller förvalet stanna */
  choseAt?: number;
  /** Frågan (itemIndex) där laget svarade för äran, utan säck på spel. */
  honorAt?: number;
}

/** Röda tråden: ett lags gissning på vad låtarna har gemensamt. Utan dom tills den är rättad. */
export interface ThreadGuess {
  text: string;
  verdict?: 'right' | 'wrong';
  /** domen kom från autorättningen */
  auto?: boolean;
}

/**
 * Finalens avslöjande, ett steg per tryck: alla lags svar, rätt svar, de stängda kuverten,
 * ett öppnat kuvert i taget (`placed`, från sista plats) och till sist de lag som är kvar.
 */
export interface FinalStep { stage: 'answers' | 'facit' | 'wagers' | 'open' | 'duel'; placed: string[] }

export interface GameState {
  code: string;
  quiz: Quiz;
  teams: Team[];
  phase: Phase;
  roundIndex: number;
  itemIndex: number;
  /** thread: lever genom rundan, teamId -> gissning på tråden */
  threadGuesses?: Record<string, ThreadGuess>;
  /** thread: steget efter sista låten. guess: sista chansen att gissa (fas answering) och domarna (fas playing) · shown: tråden är avslöjad */
  threadStep?: 'guess' | 'shown';
  /** thread: bonusen som delats ut för tråden */
  threadAwards?: Record<string, number>;
  /** year: teamId -> år, för aktuell låt */
  answers: Record<string, number>;
  answersClosesAt?: number; // epoch ms
  /** Svaren har öppnats på aktuell låt (finalens insats låses då, även om svaren stängs igen). */
  answersOpened?: boolean;
  /** Fritext: till dess (serverns klocka) tas lagens sista text emot, fast svaren har stängts. */
  lateTextsUntil?: number;
  /** antal facit hittills i spelet (TV:ns förebud räknas ur det); minskar inte vid Ångra */
  revealCount?: number;
  lastAwards?: Record<string, number>; // teamId -> poäng för aktuell låt
  /** questions/lyrics: teamId -> questionId -> svar */
  texts: Record<string, Record<string, string>>;
  /** fritext (fortsätt texten, film, final): lag som tryckt "Vi är klara" på aktuell låt */
  ready?: string[];
  judgments: Record<string, Record<string, Verdict>>;
  /** intro */
  buzz: {
    teamId?: string;
    lockedOut: string[];
    /** lag som buzzat fel på låten (kostar wrongPenalty vid facit) */
    wrong?: string[];
    /** buzzen döms rätt: laget sa också artisten */
    artist?: boolean;
  };
  /** journey: ledtrådssteget i aktuellt resmål (0-baserat) */
  clueStep: number;
  /** journey: teamId -> gissning på aktuellt resmål */
  clueGuesses: Record<string, ClueGuess>;
  /** questions: aktuell fråga i låten (0-baserad) */
  questionNo: number;
  /** questions: svaret på aktuell fråga visas */
  questionShown?: boolean;
  /** questions: låten presenteras på skärmarna fram till dess (serverns klocka), sedan visas första frågan */
  songIntroUntil?: number;
  /** sack: lever genom rundan, teamId -> säcken */
  sack?: Record<string, SackTeam>;
  /** timeline: lever genom rundan, sorterade år. Alla lag har samma linje. */
  timelines: Record<string, number[]>;
  /** timeline: teamId -> vald lucka för aktuell låt */
  placements: Record<string, number>;
  /** power-ups kvar per lag */
  powerups: Record<string, Powerups>;
  /** lag med joker på aktuell låt (i rundintrot: på rundans första låt) */
  jokers: string[];
  /** lag som vid facit tagit joker på nästa låt */
  nextJokers?: string[];
  /** aktuell låt: lag som tagit 50/50 */
  fifty: string[];
  /** final, aktuell låt: teamId -> insats */
  wagers: Record<string, number>;
  /** senaste power-up, för TV-effekten */
  effect?: { id: number; kind: PowerupKind | 'steal'; teamId: string; targetId?: string };
  /** Grinchen: laget som låg sist i senaste pausen, fram till nästa paus. */
  grinch?: Grinch;
  /** antal gånger Grinchen har avslöjats (första gången får TV:n den stora entrén) */
  grinchShows?: number;
  /** aktuell låt: Grinchens stöld och hjärta som räknats in i poängen */
  grinchResult?: { teamId: string; heart?: number; targetId?: string; stolen?: number };
  /** paus med ställning pågår */
  intermission?: true;
  /** Rundans klocka (serverns tid): när rundan började och, under en paus, när pausen började. */
  roundClock?: { startedAt: number; pausedAt?: number };
  /** Uppmätt speltid per avslutad runda i sekunder, utan pauser (index = runda). */
  roundSeconds?: (number | null | undefined)[];
  /** Lagpresentationens steg på TV:n; bara i lobbyn. */
  present?: Presentation;
  /** Kvällens dagbok, som priserna före finalen räknas ur. Går aldrig ut i vyerna. */
  diary?: Diary;
  /** Prisutdelningens steg; bara i finalens rundintro. */
  prizes?: PrizeShow;
  /** placeringar vid förra pausen (för pilarna) */
  lastPausePlaces?: Record<string, number>;
  /** poängen vid förra pausen (Grinchens stöldval visar dem: de är redan kända för alla) */
  lastPauseScores?: Record<string, number>;
  /** finalens insatser, summerade över finalens låtar (visas först i slutställningen) */
  finalWagers?: Record<string, number>;
  /** Finalen: hur långt avslöjandet har kommit, satt när svaren är rättade. */
  finalStep?: FinalStep;
  /** Avslutningen: hur långt quizmastern har kommit, från sista plats till prispallen. */
  ending?: Ending;
  /** video som visas på TV:n just nu (ett lager ovanpå spelet) */
  video?: { id: number; youtubeId: string };
  /** räknare för videons id */
  videoSeq?: number;
  /** TV:ns ljudeffekter */
  sfx: SfxSetting;
  /** Ångra: spelläget före quizmasterns senaste spelsteg (utan egen undo) */
  undo?: GameState;
  /** spelsteget som ögonblicksbilden togs före */
  undoOf?: Action['type'];
  /** antal gånger Ångra har använts (TV:n är tyst när den ändras) */
  undoCount?: number;
}

/** Steget som visas i lagpresentationen. */
export interface Presentation {
  /** 'host', 'lineup' eller ett lags id */
  show: string;
  /** när steget valdes (serverns klocka) */
  at: number;
  /** första laget efter entrén: titeln visas först */
  opening?: boolean;
  /** entrén: då smäller det och quizmastern kör in, på droppet i introlåten (serverns klocka) */
  dropAt?: number;
  /** ingen musik: TV:n slår trumvirveln själv */
  drums?: true;
}

export type Action =
  /** Priserna före finalen. */
  | { type: 'prizes'; show: string; now: number }
  | { type: 'join'; teamId: string; name: string; color: string; mascot?: string; motto?: string }
  | { type: 'present'; show: string; now: number }
  | { type: 'presentDrop'; dropAt: number; now: number; drums?: boolean }
  /** Quizmastern hoppar över resten av uppladdningen. */
  | { type: 'presentHit'; now: number }
  | { type: 'setConnected'; teamId: string; connected: boolean }
  | { type: 'startRound'; now?: number }
  | { type: 'play'; now?: number }
  | { type: 'openAnswers'; now: number }
  | { type: 'submitYear'; teamId: string; year: number; now: number }
  | { type: 'closeAnswers'; auto?: true; now?: number }
  | { type: 'reveal' }
  | { type: 'next'; now?: number; /** finalens sista tryck visar vinnaren: låten går att spela */ song?: boolean }
  | { type: 'adjustScore'; teamId: string; delta: number }
  | { type: 'buzz'; teamId: string; now: number }
  | { type: 'submitTexts'; teamId: string; texts: Record<string, string>; now: number; done?: boolean }
  | { type: 'place'; teamId: string; slot: number; now: number }
  | { type: 'judgeBuzz'; correct: boolean; artist?: boolean }
  | { type: 'judgeText'; teamId: string; questionId: string; verdict: Verdict }
  | { type: 'nextClue' }
  | { type: 'sackChoice'; teamId: string; stay: boolean }
  | { type: 'showAnswer' }
  | { type: 'nextQuestion'; now: number }
  /** only: första takten (insatsen) eller andra (svaret); utan den visas domen och de nya poängen. */
  | { type: 'nextFinal' }
  /** Avslutningen: nästa lag, de sista två, vinnaren eller prispallen. song sätts av servern när Spotify är kopplat. */
  | { type: 'nextEnding'; song?: boolean }
  | { type: 'guessClue'; teamId: string; text: string }
  | { type: 'judgeClue'; teamId: string; correct: boolean }
  | { type: 'guessThread'; teamId: string; text: string; now: number; done?: boolean }
  | { type: 'judgeThread'; teamId: string; correct: boolean }
  | { type: 'usePowerup'; teamId: string; kind: PowerupKind }
  | { type: 'placeWager'; teamId: string; amount: number }
  | { type: 'startIntermission'; now?: number }
  | { type: 'endIntermission'; now?: number }
  | { type: 'revealGrinch' }
  | { type: 'grinchSteal'; teamId: string; targetId: string }
  | { type: 'showVideo' }
  | { type: 'closeVideo'; videoId?: number }
  | { type: 'setSfx'; on: boolean; volume: SfxVolume }
  | { type: 'undo'; now: number };

export const quizSchemaVersion = 3;
