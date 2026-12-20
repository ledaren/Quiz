import { useId } from 'react';

/** Ett ben med knä och spetsig tåsko (tån åt höger), från höften (x, y). side: vilket ben, för stegen i theme.css. Det bortre (r) är mörkare. */
function Leg({ x, y, side }: { x: number; y: number; side: 'l' | 'r' }) {
  const far = side === 'r';
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={`grinch-thigh-${side}`} style={{ transformOrigin: '0px 0px' }}>
        <path d="M0 0C-4 12-4 24 0 36" stroke={far ? '#4f7a26' : '#6b9a34'} strokeWidth="24" fill="none" strokeLinecap="round" />
        <g transform="translate(0 36)">
          <g className={`grinch-shin-${side}`} style={{ transformOrigin: '0px 0px' }}>
            <path d="M0 0C-3 10-3 20 0 30" stroke={far ? '#466d21' : '#5f8c2e'} strokeWidth="20" fill="none" strokeLinecap="round" />
            <path d="M-14 26C-17 40-14 51-3 51H24C42 51 48 40 42 31C38 26 31 31 33 37C22 38 14 32 10 24C4 20-8 20-14 26Z" fill={far ? '#a01c2a' : '#d4313f'} />
            <path d="M-12 45C2 50 26 50 40 43C36 49 31 51 24 51H-3C-8 51-11 49-12 45Z" fill="#000" opacity=".22" />
            <path d="M-13 25C-4 20 6 20 13 25" stroke="#f4f8fb" strokeWidth="11" strokeLinecap="round" fill="none" />
            <circle cx="42" cy="28" r="7" fill="#ffe08a" />
          </g>
        </g>
      </g>
    </g>
  );
}

/** Ett stort öga som maskotarnas, men med gulaktig vita och ett tungt ögonlock som ger honom den lömska blicken. */
function Eye({ x, y, wink = false }: { x: number; y: number; wink?: boolean }) {
  const inat = x < 104 ? 5 : -4;
  return (
    <>
      <ellipse cx={x} cy={y} rx="21" ry="24" fill="#fffbd6" />
      <g className="grinch-look-at">
        <circle cx={x + inat} cy={y + 5} r="11.5" fill="#1a0d0a" />
        <circle cx={x + inat - 4} cy={y + 1} r="4.2" fill="#fff" />
      </g>
      <ellipse className={`grinch-lid${wink ? ' grinch-wink' : ''}`} cx={x} cy={y} rx="23" ry="26.5" fill="#7fae3c" style={{ transformOrigin: `${x}px ${y - 26.5}px` }} />
    </>
  );
}

/**
 * Quizets egen julsura figur, ritad som maskotarna (client/src/mascots): släta former, ljus mage och stora ögon,
 * men med tunga ögonlock, snett flin, tomteluva på sned och en stulen julklappssäck över axeln.
 * full: hela kroppen med mage, ben och tåskor (entrén, där han tassar in); annars bara bysten.
 * heart: den glada varianten, med leende och ett hjärta som växer.
 * Delarna har egna klasser (huvud, luva, säck, ögonlock …) som theme.css rör var för sig på TV:n; på mobilen står han still.
 */
export function GrinchFigure({ className = '', heart = false, full = false }: { className?: string; heart?: boolean; full?: boolean }) {
  // Flera figurer kan synas samtidigt, så toningarna behöver egna id:n.
  const id = `g${useId().replace(/\W/g, '')}-`;
  const u = (name: string) => `url(#${id}${name})`;
  const toning = (name: string, from: string, to: string) => (
    <linearGradient id={id + name} x1="0" y1="0" x2="0" y2="1"><stop stopColor={from} /><stop offset="1" stopColor={to} /></linearGradient>
  );
  return (
    <svg className={`grinch-figure${heart ? ' grinch-glad' : ''} ${className}`} viewBox={full ? '-72 -14 312 424' : '-72 -14 290 258'} aria-hidden>
      <defs>
        {toning('gron', '#a3d052', '#4f7d25')}
        {toning('ljus', '#e4f3b0', '#b4d46c')}
        {toning('luva', '#ef4450', '#95121f')}
        {toning('vit', '#ffffff', '#c6d8e6')}
        {toning('sack', '#d29457', '#70411f')}
      </defs>
      {full && <ellipse cx="108" cy="404" rx="92" ry="7" fill="#000" opacity=".35" />}
      <g className="grinch-squash" style={{ transformOrigin: '104px 402px' }}>
        {/* Säcken över axeln, med en stulen julklapp och en polkagris i öppningen */}
        <g className="grinch-sack" style={{ transformOrigin: '18px 66px' }}>
          <g transform="rotate(-14 10 22) translate(-6 2)">
            <rect width="30" height="30" rx="5" fill="#3fa46a" />
            <path d="M15 0V30M0 14H30" stroke="#ffd166" strokeWidth="5" />
            <path d="M15 1C3 -14 -.6 -1.4 15 1C27 -14 30.6 -1.4 15 1Z" fill="#ffd166" />
          </g>
          <path d="M28 34L34 2C36-10 52-10 53 2" stroke="#fffdf7" strokeWidth="9" fill="none" strokeLinecap="round" />
          <path d="M28 34L34 2C36-10 52-10 53 2" stroke="#d4313f" strokeWidth="9" fill="none" strokeDasharray="7 7" />
          <path d="M-8 42C-4 26 34 22 46 34C50 44 40 52 30 52L34 80H6L4 52C-6 52-10 50-8 42Z" fill="#b87c43" />
          <path d="M-50 176C-68 128-46 82 2 76C26 72 44 80 52 96C70 128 62 176 34 200C4 222-38 214-50 176Z" fill={u('sack')} />
          <path d="M-46 130C-40 102-20 86 4 82" stroke="#f0c48c" strokeWidth="6" fill="none" opacity=".7" strokeLinecap="round" />
          <path d="M-36 130l24-6l5 23l-24 6Z" fill="#e0b274" />
          <path d="M2 64C12 58 28 60 38 66" stroke="#f0dfaa" strokeWidth="8" fill="none" strokeLinecap="round" />
        </g>
        {full && <><Leg x={130} y={314} side="r" /><Leg x={82} y={316} side="l" /></>}
        {/* Kroppen med ljus mage, och armen upp till säckens hals */}
        <path d="M104 190C152 190 180 218 188 260C196 306 168 336 104 336C40 336 12 306 20 260C28 218 56 190 104 190Z" fill={u('gron')} />
        <path d="M108 222C140 222 154 246 154 276C154 306 136 322 106 322C76 322 58 306 60 276C62 246 78 222 108 222Z" fill={u('ljus')} />
        <path d="M174 250C182 276 176 300 160 314" stroke="#e6f7b8" strokeWidth="6" fill="none" strokeLinecap="round" opacity=".5" />
        <path d="M44 228C10 198-2 136 16 78" stroke="#4f7d25" strokeWidth="33" fill="none" strokeLinecap="round" />
        <path d="M44 228C10 198-2 136 16 78" stroke="#86b53f" strokeWidth="26" fill="none" strokeLinecap="round" />
        <path d="M4 150C1 126 5 102 12 84" stroke="#c8e88a" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".6" />
        <path d="M-5 97C6 103 22 106 34 102" stroke="#f4f8fb" strokeWidth="14" fill="none" strokeLinecap="round" />
        <ellipse cx="18" cy="72" rx="21" ry="18" fill="#93c247" />
        <path d="M10 64C6 70 7 78 12 82M22 62C18 69 19 78 25 82" stroke="#4f7d25" strokeWidth="4" fill="none" strokeLinecap="round" />
        {/* Huvudet: ansiktet, flinet och luvan */}
        <g className="grinch-head" style={{ transformOrigin: '104px 200px' }}>
          <path d="M104 58C150 58 178 88 180 126L194 130L182 146L192 158L174 166C162 194 138 210 104 210C70 210 46 194 34 166L16 158L26 146L14 130L28 126C30 88 58 58 104 58Z" strokeLinejoin="round" stroke={u('gron')} strokeWidth="6" fill={u('gron')} />
          <path d="M106 140C128 130 160 136 166 156C164 184 138 202 104 202C70 202 46 184 43 158C48 138 84 130 106 140Z" fill={u('ljus')} />
          <Eye x={78} y={117} />
          <Eye x={132} y={115} wink />
          {heart
            ? <path d="M52 88C62 76 82 76 92 86M118 84C128 74 148 74 158 86" stroke="#2e4413" strokeWidth="9" fill="none" strokeLinecap="round" />
            : <>
              <path className="grinch-brow grinch-brow-l" d="M48 92C62 88 84 94 98 108" stroke="#2e4413" strokeWidth="12" fill="none" strokeLinecap="round" style={{ transformOrigin: '96px 108px' }} />
              <path className="grinch-brow grinch-brow-r" d="M113 106C126 88 148 82 163 87" stroke="#2e4413" strokeWidth="12" fill="none" strokeLinecap="round" style={{ transformOrigin: '112px 106px' }} />
            </>}
          <path d="M92 139C94 132 118 132 120 139C120 148 112 153 106 153C100 153 92 148 92 139Z" fill="#33501a" />
          <ellipse cx="101" cy="139" rx="4.5" ry="2.6" fill="#fff" opacity=".6" />
          {heart
            ? (
              <>
                <path d="M68 162C82 196 128 196 142 162C120 171 90 171 68 162Z" fill="#33501a" />
                <path d="M86 181C96 190 114 190 124 181C114 176 96 176 86 181Z" fill="#f0736a" />
              </>
            )
            : (
              <g className="grinch-grin" style={{ transformOrigin: '108px 168px' }}>
                <path d="M56 164C82 178 130 174 158 146C156 180 132 196 106 196C82 196 62 184 56 164Z" fill="#33501a" />
                <path d="M62 168C88 178 130 174 155 152C153 160 150 166 146 171C124 182 90 184 68 178Z" fill="#fffdf0" />
                <path d="M86 175V183M106 175V184M126 170V180" stroke="#b9cf8c" strokeWidth="3" strokeLinecap="round" />
                <path d="M52 168Q52 160 59 161M154 143Q161 139 165 146" stroke="#33501a" strokeWidth="6" fill="none" strokeLinecap="round" />
              </g>
            )}
          <path d="M54 68C66 18 126 2 170 28C184 38 190 54 186 72C160 54 110 52 54 68Z" fill={u('luva')} />
          <path d="M78 46C92 26 114 18 134 18" stroke="#ff9a94" strokeWidth="6" fill="none" strokeLinecap="round" opacity=".6" />
          <g className="grinch-hat" style={{ transformOrigin: '172px 36px' }}>
            <path d="M150 20C184 18 208 46 204 88C202 94 192 94 190 88C188 68 176 54 160 48Z" fill="#b51c2a" />
            <circle cx="197" cy="97" r="17" fill={u('vit')} />
          </g>
          <path d="M47 64C90 44 152 46 192 66C200 76 195 90 186 87C146 69 94 69 54 85C43 85 38 72 47 64Z" fill={u('vit')} />
        </g>
        {/* Den fria armen */}
        {full && (
          <g className="grinch-arm-free" style={{ transformOrigin: '172px 236px' }}>
            <path d="M168 234C192 250 206 272 210 298" stroke="#4f7d25" strokeWidth="33" fill="none" strokeLinecap="round" />
            <path d="M168 234C192 250 206 272 210 298" stroke="#86b53f" strokeWidth="26" fill="none" strokeLinecap="round" />
            <path d="M196 294C204 290 216 289 225 291" stroke="#f4f8fb" strokeWidth="14" fill="none" strokeLinecap="round" />
            <path d="M203 318C199 326 200 332 204 336M213 320C212 330 214 336 218 340M223 316C228 322 229 330 227 335" stroke="#7aa939" strokeWidth="11" fill="none" strokeLinecap="round" />
            <ellipse cx="212" cy="312" rx="19" ry="17" fill="#93c247" />
          </g>
        )}
        {/* Hjärtat växer på bröstet, så att det inte täcker leendet */}
        {heart && <g transform="translate(40 34)"><path d="M100 196 C86 182 78 176 84 168 C90 162 98 166 100 172 C102 166 110 162 116 168 C122 176 114 182 100 196 Z" fill="#E43B5A" stroke="#FFFDF7" strokeWidth="2" className="grinch-heart" /></g>}
      </g>
    </svg>
  );
}

/** Grinchens långa arm, som sträcker sig in från vänster. Handen är öppen tills den griper (grinch-hand-* i theme.css). */
export function GrinchArm() {
  return (
    <svg className="grinch-arm" viewBox="0 0 600 120" preserveAspectRatio="xMaxYMid meet" aria-hidden>
      <g transform="translate(470 -26) scale(.55)">
        <path d="M-700 164C-480 116-220 210 60 156" stroke="#4f7d25" strokeWidth="94" fill="none" strokeLinecap="round" />
        <path d="M-700 160C-480 112-220 206 60 152" stroke="#86b53f" strokeWidth="76" fill="none" strokeLinecap="round" />
        <path d="M-700 138C-480 90-220 184 20 134" stroke="#c8e88a" strokeWidth="9" fill="none" opacity=".6" strokeLinecap="round" />
        <ellipse cx="72" cy="158" rx="60" ry="54" fill="#93c247" />
        <g className="grinch-hand-open" fill="none" stroke="#7aa939" strokeWidth="34" strokeLinecap="round">
          <path d="M92 120C130 78 168 64 204 66M112 152C156 138 192 138 224 148M100 190C140 206 172 224 192 246" />
        </g>
        <g className="grinch-hand-shut" fill="none" stroke="#7aa939" strokeWidth="34" strokeLinecap="round">
          <path d="M92 122C118 100 146 98 158 112M108 152C134 140 158 144 166 158M100 186C126 186 148 192 154 206" />
        </g>
        <path d="M6 104C22 138 22 176 8 208" stroke="#eef5fa" strokeWidth="38" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
}
