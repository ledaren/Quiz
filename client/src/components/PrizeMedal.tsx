/** Kvällens pris: en guldmedalj med band. Ritad utan filter och toningar, så att TV:n orkar. */
export function PrizeMedal() {
  return (
    <svg className="gala-medal" viewBox="0 0 100 130" aria-hidden>
      <path d="M22 0h26l8 52H40z" fill="#b3202e" />
      <path d="M78 0H52l-8 52h16z" fill="#d4313f" />
      <circle cx="50" cy="84" r="42" fill="#8a5a10" />
      <circle cx="50" cy="82" r="41" fill="#f2b233" />
      <circle cx="50" cy="82" r="32" fill="#ffd873" />
      <path d="M50 57l7.6 15.6 17.2 2.4-12.5 12 3 17.1L50 96l-15.3 8.1 3-17.1-12.5-12 17.2-2.4z" fill="#c07d12" />
    </svg>
  );
}
