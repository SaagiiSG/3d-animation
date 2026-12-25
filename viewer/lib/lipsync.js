// Mouth shapes for a simple stylised mouth: [width, openness], 0..1
export const MOUTH = {
  rest: [0.6, 0.05], MBP: [0.55, 0.0], FV: [0.65, 0.12], AI: [0.8, 0.75], E: [0.95, 0.35],
  O: [0.45, 0.6], U: [0.35, 0.35], L: [0.65, 0.45], WQ: [0.3, 0.25], etc: [0.7, 0.3],
};

export function mouthShape({ shape, prev, blend }) {
  const a = MOUTH[prev] || MOUTH.rest, b = MOUTH[shape] || MOUTH.rest;
  return [a[0] + (b[0] - a[0]) * blend, a[1] + (b[1] - a[1]) * blend];
}

// For a real rigged .glb with morph targets (blendshapes).
// map: viseme -> morph target name in your model, e.g. { AI: 'viseme_aa', O: 'viseme_O', MBP: 'viseme_PP' }
export function applyVisemeMorphs(mesh, v, map) {
  const dict = mesh.morphTargetDictionary, inf = mesh.morphTargetInfluences;
  if (!dict) return;
  for (const name of Object.values(map)) if (dict[name] !== undefined) inf[dict[name]] = 0;
  const set = (vis, w) => { const n = map[vis]; if (n && dict[n] !== undefined) inf[dict[n]] += w; };
  set(v.prev, 1 - v.blend);
  set(v.shape, v.blend);
}
