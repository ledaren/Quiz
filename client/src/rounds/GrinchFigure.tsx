import { useId } from 'react';

/** Päls: mjuka, svepta tofsar längs en ellips (cx, cy, rx, ry), från en vinkel till en annan, i fem växlande längder. */
function furTufts(cx: number, cy: number, rx: number, ry: number, from: number, to: number, step: number, len: number): string {
  const p = (deg: number, out: number) => {
    const a = (deg * Math.PI) / 180;
    return `${(cx + (rx + out) * Math.cos(a)).toFixed(1)} ${(cy + (ry + out) * Math.sin(a)).toFixed(1)}`;
  };
  let d = '';
  for (let deg = from, i = 0; deg <= to; deg += step, i++) {
    const l = len * [1, .65, .9, .55, 1.1][i % 5]!;
    d += `M${p(deg - step * .8, -9)}Q${p(deg - step * .2, l * .35)} ${p(deg + step * .55, l)}Q${p(deg + step * .6, l * .2)} ${p(deg + step * .9, -9)}Z`;
  }
  return d;
}
const HEAD_FUR = furTufts(104, 142, 70, 64, -32, 212, 9, 20);
const BODY_FUR = furTufts(104, 264, 90, 68, -60, 240, 9, 20);
const BELLY_FUR = furTufts(104, 262, 66, 48, 10, 170, 14, 12);

/** Ett ben med knä och spetsig tåsko (tån åt höger), från höften (x, y). side: vilket ben, för stegen i theme.css. Det bortre (r) är mörkare. */
function Leg({ x, y, side, fill }: { x: number; y: number; side: 'l' | 'r'; fill: string }) {
  const far = side === 'r';
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={`grinch-thigh-${side}`} style={{ transformOrigin: '0px 0px' }}>
        <path d="M0 0C-4 12-4 24 0 36" stroke={far ? '#3f6420' : fill} strokeWidth="20" fill="none" strokeLinecap="round" />
        <path d="M-9 14l-8 3M9 20l7 3M-9 26l-7 4" stroke={far ? '#3f6420' : '#5a8229'} strokeWidth="4" strokeLinecap="round" />
        <g transform="translate(0 36)">
          <g className={`grinch-shin-${side}`} style={{ transformOrigin: '0px 0px' }}>
            <path d="M0 0C-3 10-3 20 0 30" stroke={far ? '#385a1c' : '#557f2a'} strokeWidth="16" fill="none" strokeLinecap="round" />
            <path d="M-7 10l-7 3M7 14l6 3" stroke="#4b7225" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M-12 26C-14 40-12 50-2 50H24C40 50 46 40 40 32C37 28 31 32 33 37C22 38 14 32 10 24C4 20-8 20-12 26Z" fill={far ? '#96202b' : '#d4313f'} />
            <path d="M-11 44C2 50 26 50 38 44C35 49 30 51 24 51H-2C-7 51-10 48-11 44Z" fill="#000" opacity=".25" />
            <path d="M-12 25C-4 20 6 20 12 25" stroke="#fffdf7" strokeWidth="7" strokeLinecap="round" fill="none" />
            <circle cx="40" cy="30" r="5.5" fill="#ffe08a" />
          </g>
        </g>
      </g>
    </g>
  );
}

/**
 * Quizets egen julsura figur: grön och lurvig, med snett flin, tomteluva på sned och en stulen julklappssäck över axeln.
 * full: hela kroppen med mage, ben och tåskor (entrén, där han tassar in); annars bara bysten.
 * heart: den glada varianten, med leende och ett hjärta som växer.
 * Delarna har egna klasser (huvud, luva, säck, päls, ögonlock …) som theme.css rör var för sig på TV:n; på mobilen står han still.
 */
export function GrinchFigure({ className = '', heart = false, full = false }: { className?: string; heart?: boolean; full?: boolean }) {
  // Flera figurer kan synas samtidigt, så toningarna behöver egna id:n.
  const id = `g${useId().replace(/\W/g, '')}-`;
  const u = (name: string) => `url(#${id}${name})`;
  return (
    <svg className={`grinch-figure ${className}`} viewBox={full ? '-72 -14 312 424' : '-72 -14 290 258'} aria-hidden>
      <defs>
        <linearGradient id={id + 'gb'} gradientUnits="userSpaceOnUse" x1="60" y1="200" x2="150" y2="335">
          <stop stopColor="#8cbb45" />
          <stop offset="1" stopColor="#3f6420" />
        </linearGradient>
        <linearGradient id={id + 'gh'} gradientUnits="userSpaceOnUse" x1="70" y1="80" x2="150" y2="205">
          <stop stopColor="#93c24a" />
          <stop offset="1" stopColor="#527c27" />
        </linearGradient>
        <linearGradient id={id + 'gf'} gradientUnits="userSpaceOnUse" x1="100" y1="70" x2="110" y2="340">
          <stop stopColor="#5f8a2c" />
          <stop offset="1" stopColor="#34531a" />
        </linearGradient>
        <linearGradient id={id + 'gl'} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="70">
          <stop stopColor="#6f9c36" />
          <stop offset="1" stopColor="#3f6420" />
        </linearGradient>
        <linearGradient id={id + 'ga'} gradientUnits="userSpaceOnUse" x1="150" y1="230" x2="210" y2="310">
          <stop stopColor="#86b442" />
          <stop offset="1" stopColor="#4d7525" />
        </linearGradient>
        <linearGradient id={id + 'gr'} gradientUnits="userSpaceOnUse" x1="80" y1="10" x2="170" y2="80">
          <stop stopColor="#ef4450" />
          <stop offset="1" stopColor="#95121f" />
        </linearGradient>
        <linearGradient id={id + 'gs'} gradientUnits="userSpaceOnUse" x1="-40" y1="80" x2="30" y2="200">
          <stop stopColor="#c08a50" />
          <stop offset="1" stopColor="#5f3a1c" />
        </linearGradient>
        <linearGradient id={id + 'gw'} gradientUnits="userSpaceOnUse" x1="0" y1="50" x2="0" y2="88">
          <stop stopColor="#ffffff" />
          <stop offset="1" stopColor="#cfdbe6" />
        </linearGradient>
        <radialGradient id={id + 'gy'} cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#fff3a0" stopOpacity="1" />
          <stop offset=".7" stopColor="#f2cf33" stopOpacity="1" />
          <stop offset="1" stopColor="#c08e16" stopOpacity="1" />
        </radialGradient>
      </defs>
      {full && <ellipse cx="108" cy="404" rx="92" ry="7" fill="#000" opacity=".35" />}
      <g className="grinch-squash" style={{ transformOrigin: '104px 402px' }}>
        {/* Säcken över axeln, med en stulen julklapp och en polkagris i öppningen */}
        <g className="grinch-sack" style={{ transformOrigin: '18px 66px' }}>
          <g transform="rotate(-14 10 22)">
            <g transform="translate(-6 2)">
              <rect width="30" height="28" rx="4" fill="#3fa46a" />
              <rect width="30" height="6.16" rx="4" fill="#fff" opacity=".2" />
              <rect x="21.6" width="8.4" height="28" rx="4" fill="#000" opacity=".16" />
              <path d="M15 0V28M0 14H30" stroke="#ffd166" strokeWidth="4.5" />
              <path d="M15 1C3 -14 -.6 -1.4 15 1C27 -14 30.6 -1.4 15 1Z" fill="#ffd166" stroke="#0003" strokeWidth="1.5" />
            </g>
          </g>
          <path d="M28 34L34 2C36-10 52-10 53 2" stroke="#fffdf7" strokeWidth="8" fill="none" strokeLinecap="round" />
          <path d="M28 34L34 2C36-10 52-10 53 2" stroke="#d4313f" strokeWidth="8" fill="none" strokeDasharray="6 6" />
          <path d="M-8 42C-4 26 34 22 46 34C50 44 40 52 30 52L34 80H6L4 52C-6 52-10 50-8 42Z" fill="#a8733d" />
          <path d="M-4 40C6 32 32 30 42 38" stroke="#d9a769" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M-50 176C-68 128-46 82 2 76C26 72 44 80 52 96C70 128 62 176 34 200C4 222-38 214-50 176Z" fill={u('gs')} />
          <path d="M-46 130C-40 102-20 86 4 82" stroke="#e3b57a" strokeWidth="4" fill="none" opacity=".7" strokeLinecap="round" />
          <path d="M8 86C-4 106-8 130-4 152M24 84C22 104 24 120 30 138M-30 188C-12 198 8 198 24 190" stroke="#4e2c15" strokeWidth="3.5" fill="none" opacity=".45" strokeLinecap="round" />
          <path d="M-34 130l22-6l5 22l-22 6Z" fill="#d2a263" />
          <path d="M-31 133l16-4.5l3.5 16l-16 4.5Z" fill="none" stroke="#6e4520" strokeWidth="2" strokeDasharray="4 3" />
          <path d="M2 64C12 58 28 60 38 66" stroke="#f0dfaa" strokeWidth="7" fill="none" strokeLinecap="round" />
        </g>
        {full && <><Leg x={128} y={316} side="r" fill={u('gl')} /><Leg x={84} y={318} side="l" fill={u('gl')} /></>}
        {/* Kroppen, och armen upp till säckens hals */}
        <g className="grinch-fur" style={{ transformOrigin: '104px 270px' }}><path d={BODY_FUR} fill={u('gf')} /></g>
        <path d="M18 238C22 208 58 196 104 198C152 196 186 208 191 238C198 288 172 332 104 334C38 332 10 288 18 238Z" fill={u('gb')} />
        <path d={BELLY_FUR} fill="#4a7023" opacity=".55" />
        <path d="M52 246l-5 13M74 268l-3 12M100 254l0 13M128 270l3 12M152 250l5 12M88 292l-2 11M118 296l2 11" stroke="#4a7023" strokeWidth="4" strokeLinecap="round" opacity=".6" />
        <path d="M188 244C194 276 182 306 158 322" stroke="#dff0c0" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".5" />
        <path d="M42 226C8 196-4 134 16 76" stroke="#3f6420" strokeWidth="30" fill="none" strokeLinecap="round" />
        <path d="M42 226C8 196-4 134 16 76" stroke="#7ba83b" strokeWidth="23" fill="none" strokeLinecap="round" />
        <path d="M0 168l-13 6M-5 146l-13 3M-5 122l-12 0M0 100l-11-4M26 178l10 7M18 152l10 5" stroke="#4d7525" strokeWidth="5" strokeLinecap="round" />
        <path d="M4 150C1 126 5 102 12 84" stroke="#b4d977" strokeWidth="4" fill="none" strokeLinecap="round" opacity=".6" />
        <ellipse cx="18" cy="68" rx="18" ry="15" fill="#86b442" />
        <path d="M7 60C2 67 5 76 12 78M19 57C14 64 16 75 23 78M30 60C25 66 27 75 33 75" stroke="#4a7023" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        {/* Huvudet: pälsen runt om, ansiktet och luvan */}
        <g className="grinch-head" style={{ transformOrigin: '104px 200px' }}>
          <g className="grinch-fur" style={{ transformOrigin: '104px 145px' }}><path d={HEAD_FUR} fill={u('gf')} /></g>
          <path d="M48 84C30 96 26 128 34 152C44 190 78 208 104 208C134 208 164 190 173 154C182 122 176 96 160 84C126 70 84 70 48 84Z" fill={u('gh')} />
          <path d="M50 152C62 182 92 190 110 188C136 186 154 172 162 148C164 186 136 204 104 204C74 204 50 186 50 152Z" fill="#4a7023" opacity=".3" />
          <path d="M38 136l12 4M37 149l13 1M42 162l12-2M170 132l-12 4M171 146l-13 1M165 160l-12-2M90 194l3 10M104 196v10M118 194l-3 10" stroke="#4a7023" strokeWidth="4" strokeLinecap="round" opacity=".75" />
          <path d="M172 112C177 130 172 152 163 168" stroke="#e6f5cb" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".55" />
          <ellipse cx="78" cy="125" rx="18" ry="14" fill="#34531a" opacity=".5" />
          <ellipse cx="132" cy="123" rx="18" ry="14" fill="#34531a" opacity=".5" />
          <ellipse cx="78" cy="125" rx="15.5" ry="11.5" fill={u('gy')} />
          <ellipse cx="132" cy="123" rx="15.5" ry="11.5" fill={u('gy')} />
          <g className="grinch-look-at">
            <circle cx="78" cy="126" r="5.8" fill="#b0161e" />
            <circle cx="132" cy="124" r="5.8" fill="#b0161e" />
            <circle cx="78" cy="126" r="2.6" fill="#2a0508" />
            <circle cx="132" cy="124" r="2.6" fill="#2a0508" />
            <circle cx="76" cy="123.5" r="1.9" fill="#fff" />
            <circle cx="130" cy="121.5" r="1.9" fill="#fff" />
          </g>
          <ellipse className="grinch-lid" cx="78" cy="125" rx="17" ry="13" fill="#6d9934" style={{ transformOrigin: '78px 112px' }} />
          <ellipse className="grinch-lid grinch-wink" cx="132" cy="123" rx="17" ry="13" fill="#6d9934" style={{ transformOrigin: '132px 110px' }} />
          <path className="grinch-brow grinch-brow-l" d="M50 99C64 90 88 93 101 110C103 116 99 118 95 115C82 108 68 106 54 108C48 108 46 102 50 99ZM56 100l-4-9l11 6l0-9l10 8l3-8l8 11Z" fill="#2e4413" style={{ transformOrigin: '96px 112px' }} />
          <path className="grinch-brow grinch-brow-r" d="M108 110C122 92 146 89 160 96C165 100 162 105 156 105C142 103 126 108 114 115C109 117 106 114 108 110ZM124 98l1-9l9 6l5-8l7 8l9-5l-2 10Z" fill="#2e4413" style={{ transformOrigin: '112px 112px' }} />
          <path d="M99 132C94 143 106 149 114 141" stroke="#2e4413" strokeWidth="4.5" fill="none" strokeLinecap="round" />
          {heart
            ? <path d="M70 160C88 178 126 178 144 160" stroke="#2e4413" strokeWidth="6" fill="none" strokeLinecap="round" />
            : (
              <g className="grinch-grin" style={{ transformOrigin: '108px 158px' }}>
                <path d="M54 148C80 168 136 166 162 143C158 178 132 188 108 188C82 188 60 176 54 148Z" fill="#22330d" />
                <path d="M78 180C92 172 122 172 136 178C122 188 92 190 78 180Z" fill="#b5394a" />
                <path d="M62 154L70 168L77 160L86 172L94 163L104 174L113 163L123 172L131 160L140 167L148 154C124 164 88 166 62 154Z" fill="#f7f2d2" />
                <path d="M50 150Q53 144 59 147M157 143Q163 139 166 144" stroke="#2e4413" strokeWidth="4" fill="none" strokeLinecap="round" />
              </g>
            )}
          <path d="M54 68C66 18 126 2 170 28C184 38 190 54 186 72C160 54 110 52 54 68Z" fill={u('gr')} />
          <path d="M78 46C92 26 114 18 134 18" stroke="#ff9a94" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".6" />
          <g className="grinch-hat" style={{ transformOrigin: '172px 36px' }}>
            <path d="M150 20C184 18 208 46 204 88C202 94 192 94 190 88C188 68 176 54 160 48Z" fill="#b51c2a" />
            <circle cx="197" cy="96" r="14" fill="#eef4fa" />
            <circle cx="193" cy="91" r="5" fill="#fff" />
          </g>
          <path d="M47 66C90 46 152 48 192 68C198 76 194 88 186 86C146 68 94 68 54 84C44 84 40 72 47 66Z" fill={u('gw')} />
          <path d="M54 68C92 54 148 55 184 70" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" />
        </g>
        {/* Den fria armen */}
        {full && (
          <g className="grinch-arm-free" style={{ transformOrigin: '172px 236px' }}>
            <path d="M172 236C194 252 206 274 210 300" stroke="#3f6420" strokeWidth="31" fill="none" strokeLinecap="round" />
            <path d="M172 236C194 252 206 274 210 300" stroke={u('ga')} strokeWidth="25" fill="none" strokeLinecap="round" />
            <path d="M180 262l-9 7M190 284l-11 5M208 254l11-3M217 276l11-1" stroke="#4d7525" strokeWidth="5" strokeLinecap="round" />
            <ellipse cx="212" cy="308" rx="18" ry="16" fill="#86b442" />
            <path d="M202 316C198 326 200 332 204 336M213 320C212 330 214 336 218 340M223 314C228 322 229 330 227 335" stroke="#6f9c36" strokeWidth="9" fill="none" strokeLinecap="round" />
          </g>
        )}
        {/* Hjärtat växer på bröstet, så att det inte täcker leendet */}
        {heart && <g transform="translate(40 34)"><path d="M100 196 C86 182 78 176 84 168 C90 162 98 166 100 172 C102 166 110 162 116 168 C122 176 114 182 100 196 Z" fill="#E43B5A" stroke="#FFFDF7" strokeWidth="2" className="grinch-heart" /></g>}
      </g>
    </svg>
  );
}

/** Armens lurv: tofsar längs båda kanterna av samma kurva som armen. */
const ARM_FUR = Array.from({ length: 26 }, (_, i) => {
  const x = -690 + i * 28;
  const t = (x + 700) / 760;
  const y = 168 * (1 - t) ** 3 + 3 * 120 * t * (1 - t) ** 2 + 3 * 214 * t * t * (1 - t) + 160 * t ** 3;
  const l = [20, 12, 16, 9][i % 4]!;
  const n = (v: number) => v.toFixed(1);
  return `M${x} ${n(y - 34)}Q${x + 2} ${n(y - 40 - l * .5)} ${x - 12} ${n(y - 40 - l)}Q${x + 16} ${n(y - 46)} ${x + 24} ${n(y - 32)}Z`
    + `M${x} ${n(y + 34)}Q${x + 2} ${n(y + 40 + l * .5)} ${x - 12} ${n(y + 40 + l)}Q${x + 16} ${n(y + 46)} ${x + 24} ${n(y + 32)}Z`;
}).join('');

/** Grinchens långa, lurviga arm, som sträcker sig in från vänster. Handen är öppen tills den griper (grinch-hand-* i theme.css). */
export function GrinchArm() {
  return (
    <svg className="grinch-arm" viewBox="0 0 600 120" preserveAspectRatio="xMaxYMid meet" aria-hidden>
      <g transform="translate(470 -26) scale(.55)">
        <path d="M-690 132.178Q-688 116.178 -702 106.178Q-674 120.178 -666 134.178ZM-690 200.178Q-688 216.178 -702 226.178Q-674 212.178 -666 198.178ZM-662 127.829Q-660 115.829 -674 109.829Q-646 115.829 -638 129.829ZM-662 195.829Q-660 207.829 -674 213.829Q-646 207.829 -638 193.829ZM-634 124.518Q-632 110.518 -646 102.518Q-618 112.518 -610 126.518ZM-634 192.518Q-632 206.518 -646 214.518Q-618 204.518 -610 190.518ZM-606 122.158Q-604 111.658 -618 107.158Q-590 110.158 -582 124.158ZM-606 190.158Q-604 200.658 -618 205.158Q-590 202.158 -582 188.158ZM-578 120.662Q-576 104.662 -590 94.662Q-562 108.662 -554 122.662ZM-578 188.662Q-576 204.662 -590 214.662Q-562 200.662 -554 186.662ZM-550 119.944Q-548 107.944 -562 101.944Q-534 107.944 -526 121.944ZM-550 187.944Q-548 199.944 -562 205.944Q-534 199.944 -526 185.944ZM-522 119.916Q-520 105.916 -534 97.916Q-506 107.916 -498 121.916ZM-522 187.916Q-520 201.916 -534 209.916Q-506 199.916 -498 185.916ZM-494 120.491Q-492 109.991 -506 105.491Q-478 108.491 -470 122.491ZM-494 188.491Q-492 198.991 -506 203.491Q-478 200.491 -470 186.491ZM-466 121.583Q-464 105.583 -478 95.583Q-450 109.583 -442 123.583ZM-466 189.583Q-464 205.583 -478 215.583Q-450 201.583 -442 187.583ZM-438 123.104Q-436 111.104 -450 105.104Q-422 111.104 -414 125.104ZM-438 191.104Q-436 203.104 -450 209.104Q-422 203.104 -414 189.104ZM-410 124.967Q-408 110.967 -422 102.967Q-394 112.967 -386 126.967ZM-410 192.967Q-408 206.967 -422 214.967Q-394 204.967 -386 190.967ZM-382 127.086Q-380 116.586 -394 112.086Q-366 115.086 -358 129.086ZM-382 195.086Q-380 205.586 -394 210.086Q-366 207.086 -358 193.086ZM-354 129.372Q-352 113.372 -366 103.372Q-338 117.372 -330 131.372ZM-354 197.372Q-352 213.372 -366 223.372Q-338 209.372 -330 195.372ZM-326 131.74Q-324 119.74 -338 113.74Q-310 119.74 -302 133.74ZM-326 199.74Q-324 211.74 -338 217.74Q-310 211.74 -302 197.74ZM-298 134.103Q-296 120.103 -310 112.103Q-282 122.103 -274 136.103ZM-298 202.103Q-296 216.103 -310 224.103Q-282 214.103 -274 200.103ZM-270 136.372Q-268 125.872 -282 121.372Q-254 124.372 -246 138.372ZM-270 204.372Q-268 214.872 -282 219.372Q-254 216.372 -246 202.372ZM-242 138.461Q-240 122.461 -254 112.461Q-226 126.461 -218 140.461ZM-242 206.461Q-240 222.461 -254 232.461Q-226 218.461 -218 204.461ZM-214 140.284Q-212 128.284 -226 122.284Q-198 128.284 -190 142.284ZM-214 208.284Q-212 220.284 -226 226.284Q-198 220.284 -190 206.284ZM-186 141.753Q-184 127.753 -198 119.753Q-170 129.753 -162 143.753ZM-186 209.753Q-184 223.753 -198 231.753Q-170 221.753 -162 207.753ZM-158 142.781Q-156 132.281 -170 127.781Q-142 130.781 -134 144.781ZM-158 210.781Q-156 221.281 -170 225.781Q-142 222.781 -134 208.781ZM-130 143.281Q-128 127.281 -142 117.281Q-114 131.281 -106 145.281ZM-130 211.281Q-128 227.281 -142 237.281Q-114 223.281 -106 209.281ZM-102 143.167Q-100 131.167 -114 125.167Q-86 131.167 -78 145.167ZM-102 211.167Q-100 223.167 -114 229.167Q-86 223.167 -78 209.167ZM-74 142.35Q-72 128.35 -86 120.35Q-58 130.35 -50 144.35ZM-74 210.35Q-72 224.35 -86 232.35Q-58 222.35 -50 208.35ZM-46 140.744Q-44 130.244 -58 125.744Q-30 128.744 -22 142.744ZM-46 208.744Q-44 219.244 -58 223.744Q-30 220.744 -22 206.744ZM-18 138.263Q-16 122.263 -30 112.263Q-2 126.263 6 140.263ZM-18 206.263Q-16 222.263 -30 232.263Q-2 218.263 6 204.263ZM10 134.819Q12 122.819 -2 116.819Q26 122.819 34 136.819ZM10 202.819Q12 214.819 -2 220.819Q26 214.819 34 200.819Z" fill="#4d7525" />
        <path d="M-700 168C-480 120-220 214 60 160" stroke="#4d7525" strokeWidth="88" fill="none" strokeLinecap="round" />
        <path d="M-700 160C-480 112-220 206 60 152" stroke="#78a53a" strokeWidth="66" fill="none" strokeLinecap="round" />
        <path d="M-700 142C-480 94-220 188 50 136" stroke="#c3e48c" strokeWidth="6" fill="none" opacity=".6" strokeLinecap="round" />
        <path d="M-560 150l-16 8M-470 158l-16 6M-380 168l-16 8M-300 158l-16 6M-210 172l-16 8M-130 162l-16 8M-50 168l-16 8M-250 190l-16 5M-90 188l-16 5" stroke="#4d7525" strokeWidth="6" strokeLinecap="round" opacity=".7" />
        <ellipse cx="72" cy="158" rx="60" ry="54" fill="#78a53a" />
        <g className="grinch-hand-open" fill="none" stroke="#6b9733" strokeWidth="32" strokeLinecap="round">
          <path d="M92 120C130 78 168 64 204 66M112 152C156 138 192 138 224 148M100 190C140 206 172 224 192 246" />
          <path d="M204 66l16 6M224 148l16 6M192 246l8 15" stroke="#22330d" strokeWidth="12" />
        </g>
        <g className="grinch-hand-shut" fill="none" stroke="#6b9733" strokeWidth="32" strokeLinecap="round">
          <path d="M92 122C118 100 146 98 158 112M108 152C134 140 158 144 166 158M100 186C126 186 148 192 154 206" />
          <path d="M158 112l1 15M166 158l-1 15M154 206l-3 13" stroke="#22330d" strokeWidth="12" />
        </g>
      </g>
    </svg>
  );
}
