/**
 * Hur mycket en scen på TV:n ska krympas för att få plats i höjd (1 = inte alls, minst 0,5).
 * Krympt text får fler tecken per rad och bryts på färre rader, så höjden följer ungefär zoomens kvadrat.
 * Därför provas roten ur förhållandet först. Varje `heightAt` är en hel omlayout, så det blir högst tre:
 * sex i rad gav ett synligt hack på TV:n när en ny runda startade.
 */
export function fitZoom(box: number, natural: number, widthZoom: number, heightAt: (zoom: number) => number): number {
  const floor = (z: number) => Math.floor(z * 100) / 100;
  const ratio = Math.min(widthZoom, box / Math.max(1, natural));
  if (ratio >= 0.98) return 1;
  // I proportion ryms alltid: det är reserven om gissningarna nedan är för stora.
  const safe = Math.max(0.5, floor(ratio));
  let next = floor(Math.min(widthZoom, Math.sqrt(box / Math.max(1, natural))));
  for (let i = 0; i < 3 && next > safe; i++) {
    const h = heightAt(next);
    if (h <= box + 1) return next;
    next = Math.min(next - 0.01, floor(next * box / h));
  }
  return safe;
}
