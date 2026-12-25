// Voice timeline: which line is playing and what the mouth is doing at time t.
export async function loadTimeline(slug) {
  const base = `/05_voice/${slug}/`;
  const res = await fetch(base + 'manifest.json');
  if (!res.ok) return emptyTimeline();
  const manifest = await res.json();
  for (const l of manifest.lines) {
    l.visemeTrack = await (await fetch(base + l.visemes)).json();
    l.audioUrl = base + l.audio;
  }
  return makeTimeline(manifest);
}

function emptyTimeline() { return makeTimeline({ duration: 5, lines: [] }); }

function makeTimeline(manifest) {
  const lines = manifest.lines;
  const BLEND = 0.05; // seconds to blend between mouth shapes
  return {
    manifest, lines, duration: manifest.duration,
    lineAt(t) { return lines.find(l => t >= l.start && t <= l.end) || null; },
    speaking(character, t) { const l = this.lineAt(t); return !!l && l.character === character; },
    // -> { shape, prev, blend }  blend 0..1 from prev to shape
    viseme(character, t) {
      const l = this.lineAt(t);
      if (!l || l.character !== character) return { shape: 'rest', prev: 'rest', blend: 1 };
      const lt = t - l.start, tr = l.visemeTrack;
      let i = tr.findIndex(v => lt >= v.start && lt <= v.end);
      if (i < 0) return { shape: 'rest', prev: 'rest', blend: 1 };
      return { shape: tr[i].v, prev: i ? tr[i - 1].v : 'rest', blend: Math.min(1, (lt - tr[i].start) / BLEND) };
    },
  };
}
