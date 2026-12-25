// Scene viewer. Preview with sound in the browser; the exporter drives it frame by frame.
//   /viewer/?project=<slug>              preview
//   /viewer/?project=<slug>&export=1     used by `npm run export` (no UI, deterministic frames)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { loadTimeline } from './lib/timeline.js';
import * as lipsync from './lib/lipsync.js';

const q = new URLSearchParams(location.search);
const slug = q.get('project');
const exporting = q.has('export');
// Frame size: ?w=&h= (exporter), else the storyboard's "format: 9:16", else 16:9.
const sb = await fetch(`/03_storyboard/${slug}/storyboard.md`).then(r => (r.ok ? r.text() : '')).catch(() => '');
const vertical = /^format:\s*9:16\s*$/m.test(sb);
const W = +(q.get('w') || (vertical ? 1080 : 1920)), H = +(q.get('h') || (vertical ? 1920 : 1080));
const msg = document.getElementById('msg');
if (exporting) document.body.classList.add('export');

if (!slug) { msg.textContent = 'Add ?project=<slug> to the URL'; throw new Error('no project'); }

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: exporting });
renderer.setPixelRatio(exporting ? 1 : Math.min(devicePixelRatio, 2));
renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
document.getElementById('stage').appendChild(renderer.domElement);
renderer.domElement.style.aspectRatio = `${W} / ${H}`;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, W / H, 0.1, 500);
const gltf = new GLTFLoader();
const load = {
  gltf: path => gltf.loadAsync(path.startsWith('/') ? path : `/library/${path}`),
  texture: path => new THREE.TextureLoader().loadAsync(path.startsWith('/') ? path : `/library/${path}`),
};

const timeline = await loadTimeline(slug);
let mod;
try { mod = (await import(/* @vite-ignore */ `/06_scenes/${slug}/scene.js`)).default; }
catch (e) { msg.textContent = `Could not load 06_scenes/${slug}/scene.js\n${e.message}`; throw e; }

const ctx = { THREE, scene, camera, renderer, load, timeline, lipsync };
await mod.setup(ctx);
const duration = mod.duration || timeline.duration;
if (timeline.manifest.mock) msg.textContent = 'MOCK voice (silent). Run npm run voice without --mock for real audio.';

let last = 0;
function renderAt(t) {
  mod.update?.({ ...ctx, t, dt: Math.max(0, t - last) });
  last = t;
  renderer.render(scene, camera);
}

// ---- export hooks (used by pipeline/export.mjs) ----
window.__project = { duration, lines: timeline.lines.map(l => ({ audio: `05_voice/${slug}/${l.audio}`, start: l.start })) };
window.__renderAt = t => { renderAt(t); return renderer.domElement.toDataURL('image/png'); };
window.__ready = true;
if (exporting) { renderAt(0); } else { startPreview(); }

// ---- preview with audio ----
function startPreview() {
  const play = document.getElementById('play'), scrub = document.getElementById('scrub');
  const time = document.getElementById('time'), lineEl = document.getElementById('line'), subs = document.getElementById('subs');
  const ac = new AudioContext();
  const buffers = new Map();
  Promise.all(timeline.lines.map(async l => {
    const r = await fetch(l.audioUrl);
    buffers.set(l, await ac.decodeAudioData(await r.arrayBuffer()));
  }));
  let playing = false, t0 = 0, startedAt = 0, sources = [];

  const now = () => playing ? t0 + (ac.currentTime - startedAt) : t0;
  function stopAudio() { sources.forEach(s => s.stop()); sources = []; }
  function startAudio(from) {
    stopAudio();
    for (const l of timeline.lines) {
      const buf = buffers.get(l); if (!buf || l.end < from) continue;
      const s = ac.createBufferSource(); s.buffer = buf; s.connect(ac.destination);
      const offset = Math.max(0, from - l.start);
      s.start(ac.currentTime + Math.max(0, l.start - from), offset);
      sources.push(s);
    }
  }
  play.onclick = async () => {
    await ac.resume();
    if (playing) { t0 = now(); playing = false; stopAudio(); play.textContent = 'Play'; return; }
    if (t0 >= duration) t0 = 0;
    playing = true; startedAt = ac.currentTime; startAudio(t0); play.textContent = 'Pause';
  };
  scrub.oninput = () => { t0 = scrub.value / 1000 * duration; if (playing) { startedAt = ac.currentTime; startAudio(t0); } };
  addEventListener('keydown', e => { if (e.code === 'Space') { e.preventDefault(); play.click(); } });

  (function loop() {
    let t = now();
    if (t >= duration) { t = duration; if (playing) play.click(); t0 = 0; }
    renderAt(t);
    scrub.value = t / duration * 1000;
    time.textContent = `${t.toFixed(2)} / ${duration.toFixed(2)}`;
    const l = timeline.lineAt(t);
    lineEl.textContent = subs.checked && l ? `${l.character}: ${l.text}` : '';
    requestAnimationFrame(loop);
  })();
}
