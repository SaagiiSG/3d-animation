// Parses an approved script into dialogue lines.
// Format:   ## Scene 1 - Title      (scene heading)
//           NAME: spoken line        (dialogue; NAME in caps)
//           NAME (whispering): line  (optional direction in parentheses)
//           [pause 1.5]              silence before the next line (room for visual beats)
//           anything else            = action / notes, ignored for voice
export function parseScript(body) {
  const lines = [];
  let scene = 0, pause = 0;
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.trim();
    if (/^##\s+/i.test(line)) { scene++; continue; }
    const p = line.match(/^\[pause\s+([\d.]+)\]$/i);
    if (p) { pause += Number(p[1]); continue; }
    const m = line.match(/^([A-Z][A-Z0-9 _-]*?)\s*(?:\(([^)]*)\))?\s*:\s*(.+)$/);
    if (m) lines.push({ scene: Math.max(scene, 1), character: m[1].trim(), direction: m[2] || '', text: m[3].trim(), pauseBefore: pause }), pause = 0;
  }
  return lines;
}
