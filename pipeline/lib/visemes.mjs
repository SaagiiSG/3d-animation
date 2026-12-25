// Turns ElevenLabs character timestamps into mouth shapes (visemes).
// This is a letter-based approximation, not true phoneme analysis.
// Good enough for stylised characters; for realism, run Rhubarb Lip Sync on the mp3 instead.
export const VISEMES = ['rest', 'MBP', 'FV', 'AI', 'E', 'O', 'U', 'L', 'WQ', 'etc'];

const MAP = [
  [/^(th)/, 'L'], [/^(ch|sh)/, 'etc'], [/^(oo|ou|ew)/, 'U'], [/^(ee|ea)/, 'E'],
  [/^[mbp]/, 'MBP'], [/^[fv]/, 'FV'], [/^[a]/, 'AI'], [/^[i]/, 'AI'], [/^[e]/, 'E'],
  [/^[o]/, 'O'], [/^[u]/, 'U'], [/^[l]/, 'L'], [/^[wq]/, 'WQ'], [/^[a-z]/, 'etc'],
  // Cyrillic (Mongolian, Russian ...)
  [/^[мбп]/, 'MBP'], [/^[фв]/, 'FV'], [/^[ая]/, 'AI'], [/^[эеийы]/, 'E'],
  [/^[оөё]/, 'O'], [/^[уүю]/, 'U'], [/^[л]/, 'L'], [/^[а-яёөү]/, 'etc'],
];

export function alignmentToVisemes(alignment) {
  const chars = alignment.characters;
  const starts = alignment.character_start_times_seconds;
  const ends = alignment.character_end_times_seconds;
  const out = [];
  for (let i = 0; i < chars.length; ) {
    const rest = chars.slice(i, i + 2).join('').toLowerCase();
    let shape = 'rest', len = 1;
    for (const [re, v] of MAP) {
      const m = rest.match(re);
      if (m) { shape = v; len = m[0].length; break; }
    }
    const t0 = starts[i], t1 = ends[Math.min(i + len, chars.length) - 1];
    const prev = out[out.length - 1];
    if (prev && prev.v === shape) prev.end = t1;   // merge repeats
    else out.push({ v: shape, start: t0, end: t1 });
    i += len;
  }
  return out;
}
