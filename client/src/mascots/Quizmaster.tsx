import { useId } from 'react';
import { Cheeks, Eyes, Smile } from './parts';

const KNIT = '#fff4e2';
/** Ljusslingan runt magen: x, y och färg. */
const BULBS: [number, number, string][] = [[146, 244, '#ffd34d'], [164, 251, '#57c7ff'], [182, 254, '#ff7ad0'], [200, 255, '#ffd34d'], [218, 254, '#57c7ff'], [236, 251, '#ff7ad0'], [254, 244, '#ffd34d']];

/** Ett hjul med ekrar, så att det syns att det snurrar. */
const Wheel = ({ x }: { x: number }) => (
  <g className="mf-qwheel" style={{ transformOrigin: `${x}px 367px` }}>
    <circle cx={x} cy={367} r="13" fill="#fff0c9" />
    <path d={`M${x - 9} 367H${x + 9}M${x} 358V376`} stroke="#d9a441" strokeWidth="4" />
    <circle cx={x} cy={367} r="4" fill="#5b3a1a" />
  </g>
);

/** Rödpennan, med spetsen uppåt. */
const Pen = () => (
  <g transform="rotate(26 326 156)">
    <path d="M317 182H335V196H317Z" fill="#ffd166" /><path d="M317 176H335V184H317Z" fill="#b9c4cf" />
    <path d="M317 92H335V177H317Z" fill="#e3303c" /><path d="M329 92H335V177H329Z" fill="#a91827" />
    <path d="M317 92L326 64L335 92Z" fill="#ffdcc2" /><path d="M322.5 75L326 64L329.5 75Z" fill="#a91827" />
  </g>
);

/** Skrivplattan med rättningen. */
const Clipboard = () => (
  <g transform="rotate(-9 48 122)">
    <rect x="10" y="72" width="78" height="98" rx="7" fill="#8a5a2c" />
    <rect x="17" y="82" width="64" height="81" rx="3" fill="#fffdf7" />
    <rect x="34" y="65" width="30" height="15" rx="5" fill="#9aa7b4" />
    <path d="M40 98H74M40 117H70M40 136H74" stroke="#9aa7b4" strokeWidth="5" strokeLinecap="round" />
    <path d="M22 97L26 102L33 92M22 135L26 140L33 130" stroke="#1f9d63" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M23 112L32 122M32 112L23 122" stroke="#d4313f" strokeWidth="4" strokeLinecap="round" />
  </g>
);

export type QuizmasterPose = 'skate' | 'mic' | 'pen';

const Defs = ({ id }: { id: string }) => (
  <defs>
    <linearGradient id={`${id}-skin`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ffdcc2" /><stop offset="1" stopColor="#eeb08e" /></linearGradient>
    <linearGradient id={`${id}-hair`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#5d3a25" /><stop offset="1" stopColor="#2c180f" /></linearGradient>
    <linearGradient id={`${id}-beard`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#4b2818" /><stop offset="1" stopColor="#7d4424" /></linearGradient>
    <linearGradient id={`${id}-knit`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#e63a46" /><stop offset="1" stopColor="#a91827" /></linearGradient>
    <linearGradient id={`${id}-jeans`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#4d6a9c" /><stop offset="1" stopColor="#2b3f66" /></linearGradient>
    <clipPath id={`${id}-torso`}><path d="M160 152C176 146 224 146 240 152C262 158 270 174 268 196L260 268C236 278 164 278 140 268L132 196C130 174 138 158 160 152Z" /></clipPath>
  </defs>
);

/** Själva personen. id är figurens egna toningar, så att flera kan synas samtidigt. */
function Rider({ id, pose, legs = true }: { id: string; pose: QuizmasterPose; legs?: boolean }) {
  return (
    <g className="mf-qrider" style={{ transformOrigin: '200px 345px' }}>
      {legs && <>
        {/* Benen: böjda knän, brett isär på brädan. */}
        <path d="M180 258L140 292L132 326M220 258L260 292L268 326" stroke={`url(#${id}-jeans)`} strokeWidth="38" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M116 318H150M250 318H284" stroke="#89a4cf" strokeWidth="7" strokeLinecap="round" />
        <path d="M152 322V342H92C90 330 102 326 116 320ZM248 322V342H308C310 330 298 326 284 320Z" fill="#22262e" />
        <path d="M90 338H154V346H90ZM246 338H310V346H246Z" fill="#fff" />
      </>}

      {/* Armen som håller balansen, med tatueringen på underarmen. */}
      <g className="mf-qarm" style={{ transformOrigin: '150px 178px' }}>
        {pose === 'pen' && <Clipboard />}
        <path d="M100 206L62 176" stroke="#eeb08e" strokeWidth="21" strokeLinecap="round" />
        <path d="M74 178L82 191M82 181L75 192M88 189L80 197" stroke="#46566b" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="56" cy="170" r="15" fill="#f7c8a8" />
        <path d="M48 162L36 152M54 157L48 143M64 157L66 143" stroke="#f7c8a8" strokeWidth="9" strokeLinecap="round" />
        <path d="M152 178L104 206" stroke="#1c8a55" strokeWidth="37" strokeLinecap="round" />
        <path d="M140 168L150 196M122 178L132 207" stroke={KNIT} strokeWidth="6" strokeDasharray="7 5" />
        <path d="M81 206L97 186" stroke={KNIT} strokeWidth="11" strokeLinecap="round" />
      </g>

      {/* Armen med mikrofonen eller rödpennan, bakom tröjan så att ugglan syns hel. */}
      <g className={pose === 'pen' ? 'mf-qpen' : 'mf-qmic'} style={{ transformOrigin: '250px 178px' }}>
        <path d="M300 204L322 162" stroke="#eeb08e" strokeWidth="21" strokeLinecap="round" />
        <path d="M248 178L298 204" stroke="#1c8a55" strokeWidth="37" strokeLinecap="round" />
        <path d="M260 168L250 196M278 178L268 207" stroke={KNIT} strokeWidth="6" strokeDasharray="7 5" />
        <path d="M296 190L314 199" stroke={KNIT} strokeWidth="11" strokeLinecap="round" />
        {pose === 'pen' ? <Pen /> : <>
          <path d="M330 168L318 128" stroke="#2b2b33" strokeWidth="12" strokeLinecap="round" />
          <circle cx="315" cy="118" r="16" fill="#b9c4cf" />
          <path d="M303 112L327 122M304 123L324 108M313 103L318 133" stroke="#6f7c89" strokeWidth="2.5" />
        </>}
        <circle cx="326" cy="156" r="15" fill="#f7c8a8" />
        <path d="M315 151H333M316 160H334" stroke="#d99673" strokeWidth="3" strokeLinecap="round" />
      </g>

      {/* Den fula jultröjan. */}
      <path d="M160 152C176 146 224 146 240 152C262 158 270 174 268 196L260 268C236 278 164 278 140 268L132 196C130 174 138 158 160 152Z" fill={`url(#${id}-knit)`} />
      <g clipPath={`url(#${id}-torso)`}>
        <path d="M126 170l9 -9 9 9 9 -9 9 9 9 -9 9 9 9 -9 9 9 9 -9 9 9 9 -9 9 9 9 -9 9 9 9 -9 9 9 9 -9 9 9" transform="translate(-7 0)" stroke={KNIT} strokeWidth="5" fill="none" />
        <path d="M120 262H280V282H120Z" fill="#1c8a55" />
        <path d="M120 266H280" stroke={KNIT} strokeWidth="4" strokeDasharray="6 6" />
        {/* Snöflingor i sticket. */}
        <path d="M146 196v14M139 203h14M141 198l10 10M151 198l-10 10M254 196v14M247 203h14M249 198l10 10M259 198l-10 10" stroke={KNIT} strokeWidth="2.6" strokeLinecap="round" />
      </g>
      {/* Ugglan från tröjan på fotot, nu med tomteluva. */}
      <path d="M168 190C164 180 172 176 186 186C196 183 204 183 214 186C228 176 236 180 232 190C236 198 238 210 237 222C236 238 226 246 200 246C174 246 164 238 163 222C162 210 164 198 168 190Z" fill="#17213f" stroke="#fff" strokeWidth="4.5" strokeLinejoin="round" />
      <path d="M173 202L200 218L227 202C235 220 226 234 216 232C208 230 204 222 200 218C196 222 192 230 184 232C174 234 165 220 173 202Z" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinejoin="round" />
      <g className="mf-qowl" style={{ transformOrigin: '200px 217px' }}>
        <circle cx="183" cy="217" r="8" fill="#fff" /><circle cx="217" cy="217" r="8" fill="#fff" />
        <path d="M178 213l10 8M178 220l9 -8M212 213l10 8M212 220l9 -8" stroke="#17213f" strokeWidth="1.8" />
      </g>
      <path d="M196 224H204L200 235Z" fill="#ffb638" />
      <path d="M180 187C184 168 204 162 224 172C218 174 218 180 219 187Z" fill="#ff5a5f" />
      <path d="M178 187H221" stroke="#fff" strokeWidth="8" strokeLinecap="round" />
      <circle cx="227" cy="174" r="6.5" fill="#fff" />
      <path d="M138 238C158 256 242 256 262 238" stroke="#0e4a2d" strokeWidth="3" fill="none" />
      {BULBS.map(([x, y, fill], i) => <ellipse key={x} className={`mf-qbulb${i % 2 ? ' mf-qodd' : ''}`} cx={x} cy={y} rx="5" ry="6.5" fill={fill} />)}

      <g className="mf-head" style={{ transformOrigin: '200px 156px' }}>
        <path d="M180 136H220V156C212 164 188 164 180 156Z" fill="#dc9a78" />
        <path d="M172 152C182 166 218 166 228 152" stroke="#1c8a55" strokeWidth="11" fill="none" strokeLinecap="round" />
        <circle cx="147" cy="94" r="11" fill="#eeb08e" /><circle cx="253" cy="94" r="11" fill="#eeb08e" />
        <path d="M149 82C149 46 170 34 200 34C230 34 251 46 251 82C251 124 234 148 200 150C166 148 149 124 149 82Z" fill={`url(#${id}-skin)`} />
        <Cheeks x1={166} x2={234} y={106} r={9} />
        {/* Skägget: polisonger, mustasch och rundad haka. */}
        <path d="M147 78C144 118 148 146 174 160C190 168 210 168 226 160C252 146 256 118 253 78C249 100 245 112 234 119C222 110 210 109 200 113C190 109 178 110 166 119C155 112 151 100 147 78Z" fill={`url(#${id}-beard)`} />
        <path d="M166 140C170 148 176 153 182 156M234 140C230 148 224 153 218 156M200 150V160" stroke="#a5653c" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".7" />
        <g className="mf-qmouth" style={{ transformOrigin: '200px 124px' }}>
          <Smile x={200} y={124} s={.5} dark="#5a1a14" />
          <path d="M184 125C194 129 206 129 216 125L213 130C205 133 195 133 187 130Z" fill="#fff" />
        </g>
        <path d="M200 92C196 102 192 107 196 110C199 112 204 112 207 109" stroke="#cf8a68" strokeWidth="4" fill="none" strokeLinecap="round" />
        <Eyes x1={179} x2={221} y={88} r={10} lid="#f3bd9c" />
        <path className="mf-qbrows" d="M164 73C171 66 183 66 191 71M209 71C217 66 229 66 236 73" stroke="#38200f" strokeWidth="7" fill="none" strokeLinecap="round" />
        {/* Håret: kort på sidorna, volym uppåt och åt sidan. */}
        <path d="M147 84C138 56 146 34 166 27C176 12 206 8 226 17C248 20 262 42 254 84C250 76 248 64 242 55C226 58 206 54 192 44C184 54 160 52 147 84Z" fill={`url(#${id}-hair)`} />
        <path d="M168 36C180 22 202 18 220 25M192 34C208 28 226 32 240 43" stroke="#8a5b3b" strokeWidth="4" fill="none" strokeLinecap="round" opacity=".75" />
      </g>
    </g>
  );
}

const useGradients = () => `mq-${useId().replace(/\W/g, '')}`;

/**
 * Quizmastern: Johan i ful jultröja, på skateboard, med bara mikrofonen eller med rödpenna och skrivplatta.
 * Ritad i samma ruta som maskotarna (0 0 400 400, marken vid y = 380), men ingen maskot som lagen kan välja.
 * mf-body rullar in, mf-qrider hoppar och mf-qboard gör kickflippen. Minspelet (mf-qbrows, mf-qmouth) och
 * ugglans blinkningar (mf-qowl) går överallt; vad han gör i varje scen står i theme.css.
 */
export function QuizmasterFigure({ pose = 'skate' }: { pose?: QuizmasterPose }) {
  const id = useGradients();
  return (
    <svg className="mf mf-quizmaster" viewBox="0 0 400 400" aria-hidden>
      <Defs id={id} />
      <g className="mf-body" style={{ transformOrigin: '200px 380px' }}>
        {pose === 'skate' && (
          <g className="mf-qboard" style={{ transformOrigin: '200px 360px' }}>
            <path d="M100 356H124V366H100ZM276 356H300V366H276Z" fill="#9aa7b4" />
            <Wheel x={112} /><Wheel x={288} />
            <path d="M44 328C54 342 72 345 92 345H308C328 345 346 342 356 328L364 335C354 354 334 359 310 359H90C66 359 46 354 36 335Z" fill="#1f9d63" />
            <path d="M44 328C54 342 72 345 92 345H308C328 345 346 342 356 328L359 331C349 347 330 350 309 350H91C70 350 51 347 41 331Z" fill="#26211f" />
          </g>
        )}
        {/* Utan brädan står han på marken. */}
        <g transform={pose === 'skate' ? undefined : 'translate(0 34)'}><Rider id={id} pose={pose} /></g>
      </g>
    </svg>
  );
}

/** Quizmastern i släden: överkroppen på tomtens plats, resten döljs av slädens sida. */
export function QuizmasterDriver() {
  const id = useGradients();
  return <g transform="translate(34 12) scale(.68)"><Defs id={id} /><Rider id={id} pose="mic" legs={false} /></g>;
}
