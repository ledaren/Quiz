/** Tomten som kikar upp från nederkanten, spanar, får syn på publiken och vinkar. Rörelserna (santa-* i theme.css) följer slädens varv. */
export function Santa() {
  return (
    <svg className="santa-svg" viewBox="0 0 560 440" aria-hidden>
      <defs>
        <linearGradient id="to-c2" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ef4450" /><stop offset="1" stopColor="#8f1220" /></linearGradient>
        <linearGradient id="to-sk2" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ffe0c4" /><stop offset="1" stopColor="#eba982" /></linearGradient>
        <linearGradient id="to-b2" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ffffff" /><stop offset="1" stopColor="#c6d8e6" /></linearGradient>
        <linearGradient id="to-b3" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#f3f8fc" /><stop offset="1" stopColor="#adc5d6" /></linearGradient>
        <linearGradient id="to-g2" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#34a071" /><stop offset="1" stopColor="#14583a" /></linearGradient>
        <radialGradient id="to-ch" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#f0705f" stopOpacity=".8" />
          <stop offset="1" stopColor="#f0705f" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g className="santa-body">
        <g className="santa-arm" style={{ transformOrigin: '426px 400px' }}>
          <path d="M420 410C452 372 462 320 456 268" stroke="url(#to-c2)" strokeWidth="58" fill="none" strokeLinecap="round" />
          <path d="M468 370C480 336 480 306 476 280" stroke="#ff9a94" strokeWidth="5" fill="none" opacity=".5" strokeLinecap="round" />
          <path d="M430 254L484 250" stroke="url(#to-b2)" strokeWidth="28" strokeLinecap="round" />
          <path d="M430 238C420 196 430 160 456 160C484 160 492 200 484 236Z" fill="url(#to-g2)" />
          <path d="M434 226C412 218 404 196 414 188C424 182 436 196 442 208Z" fill="#23835a" />
        </g>
        <path d="M106 470C100 368 170 320 280 320C390 320 460 368 454 470Z" fill="url(#to-c2)" />
        <path d="M128 400C140 360 170 342 200 334" stroke="#ff9a94" strokeWidth="5" fill="none" opacity=".5" strokeLinecap="round" />
        <g className="santa-head" style={{ transformOrigin: '280px 340px' }}>
          <circle cx="172" cy="226" r="19" fill="#eba982" />
          <circle cx="388" cy="226" r="19" fill="#eba982" />
          <ellipse cx="280" cy="212" rx="108" ry="98" fill="url(#to-sk2)" />
          <g className="santa-beard" style={{ transformOrigin: '280px 230px' }}>
            <path d="M166 216C150 260 152 300 176 326C186 366 226 400 280 412C334 400 374 366 384 326C408 300 410 260 394 216C384 250 350 262 280 258C210 262 176 250 166 216Z" fill="url(#to-b3)" />
            <path d="M180 236C176 276 190 304 204 318C214 350 246 376 280 386C314 376 346 350 356 318C370 304 384 276 380 236C360 258 330 264 280 262C230 264 200 258 180 236Z" fill="url(#to-b2)" />
            <path d="M212 276C210 304 222 326 236 340M248 288C244 318 254 346 270 364M312 288C316 318 306 346 292 364M348 276C350 304 338 326 324 340" stroke="#a9c0d1" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".75" />
          </g>
          <path d="M248 262C260 286 300 286 312 262Z" fill="#7c1d29" />
          <path d="M262 276C272 284 288 284 298 276C290 270 270 270 262 276Z" fill="#e8747a" />
          <path d="M280 244C256 222 222 226 206 246C194 258 180 256 174 246C176 276 206 286 234 280C258 276 272 264 280 252C288 264 302 276 326 280C354 286 384 276 386 246C380 256 366 258 354 246C338 226 304 222 280 244Z" fill="url(#to-b2)" />
          <path d="M196 264C216 272 240 266 258 252M364 264C344 272 320 266 302 252" stroke="#b5cad9" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <g className="santa-cheek"><circle cx="206" cy="222" r="32" fill="url(#to-ch)" /><circle cx="354" cy="222" r="32" fill="url(#to-ch)" /></g>
          <ellipse cx="280" cy="226" rx="24" ry="20" fill="#e9705f" />
          <ellipse cx="272" cy="218" rx="8" ry="5" fill="#ffd0c2" />
          <ellipse cx="236" cy="190" rx="18" ry="20" fill="#fff" />
          <ellipse cx="324" cy="190" rx="18" ry="20" fill="#fff" />
          <g className="santa-eyes">
            <circle cx="237" cy="192" r="12" fill="#3d7ea6" />
            <circle cx="323" cy="192" r="12" fill="#3d7ea6" />
            <circle cx="237" cy="192" r="6.5" fill="#130a08" />
            <circle cx="323" cy="192" r="6.5" fill="#130a08" />
            <circle cx="232" cy="186" r="4" fill="#fff" />
            <circle cx="318" cy="186" r="4" fill="#fff" />
          </g>
          <ellipse className="santa-lid" cx="236" cy="190" rx="20" ry="22" fill="#f3bd98" style={{ transformOrigin: '236px 168px' }} />
          <ellipse className="santa-lid" cx="324" cy="190" rx="20" ry="22" fill="#f3bd98" style={{ transformOrigin: '324px 168px' }} />
          <path d="M210 164C222 150 244 150 256 162M304 162C316 150 338 150 350 164" stroke="url(#to-b2)" strokeWidth="13" fill="none" strokeLinecap="round" />
          <path d="M210 164C222 151 244 151 256 163M304 163C316 151 338 151 350 164" stroke="#fff" strokeWidth="10" fill="none" strokeLinecap="round" />
          <path d="M168 136C168 60 220 18 290 20C350 22 392 70 394 136Z" fill="url(#to-c2)" />
          <path d="M196 110C200 72 226 46 258 38" stroke="#ff9a94" strokeWidth="6" fill="none" opacity=".55" strokeLinecap="round" />
          <g className="santa-hat" style={{ transformOrigin: '340px 50px' }}>
            <path d="M290 20C370 14 432 62 438 134C420 102 396 90 366 92C350 74 320 50 290 20Z" fill="#c22533" />
            <path d="M366 92C396 90 420 102 438 134" stroke="#7d0f1b" strokeWidth="4" fill="none" opacity=".5" />
            <circle cx="440" cy="146" r="26" fill="url(#to-b2)" />
            <circle cx="432" cy="138" r="9" fill="#fff" />
          </g>
          <path d="M160 120C196 98 364 98 400 120C420 134 414 162 392 160C350 146 210 146 168 160C146 162 140 134 160 120Z" fill="url(#to-b2)" />
          <path d="M168 128C210 112 350 112 392 128" stroke="#fff" strokeWidth="7" fill="none" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  );
}
