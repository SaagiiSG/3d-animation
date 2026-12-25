// Opus 5.6 — Кодын үер (Code Flood). Vertical 9:16.
// Every beat is timed from the voice lines (S(n) = start of line n, E(n) = end), so if a take is redone
// the animation re-times itself. Everything is a pure function of t, so scrubbing == export.
//
// Shot list: 03_storyboard/opus-5-6/storyboard.md   Look: 04_visual-board/opus-5-6/board.md
import { makeOrb, makeDev } from '/library/characters/toy-blobs.js';

const COLD = '#7fe3ff', WARM = '#ffb36b';
const N = 720, BLOCK = 0.13;                       // code blocks: 6x6 footprint x 20 layers when stacked
const TOWER = { x: 0.8, z: -0.85, cols: 6, layers: 20 };
const SCREEN = { x: 0.3, y: 1.33, z: 0.93 };       // laptop screen centre (faces DEV, i.e. -z)

let T, R, THREE_;                                  // timing helpers, rig, THREE
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const easeOut = k => 1 - Math.pow(1 - clamp(k), 3);
const easeBack = k => { k = clamp(k); const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- canvas textures ----------
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE_.CanvasTexture(c); t.colorSpace = THREE_.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function codeTexture() {
  return canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = '#0b1a2a'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2);
    const r = rng(7);
    for (let y = 10; y < 58; y += 8) {
      let x = 8 + Math.floor(r() * 3) * 6;
      while (x < 54) { const len = 4 + r() * 14; g.fillStyle = r() < 0.25 ? '#9fd7ff' : '#ffffff'; g.fillRect(x, y, Math.min(len, 56 - x), 3); x += len + 4; }
    }
  });
}
function screenTexture() {
  return canvasTex(256, 160, (g, w, h) => {
    g.fillStyle = '#06131f'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 10; y < h - 6; y += 9) {
      let x = 10 + Math.floor(r() * 4) * 10;
      while (x < w - 20) { const len = 8 + r() * 40; g.fillStyle = ['#7fe3ff', '#c3f1ff', '#ff8f8f', '#7fe3ff'][Math.floor(r() * 4)]; g.fillRect(x, y, len, 4); x += len + 7; }
    }
  });
}
function crackTexture() {
  return canvasTex(256, 160, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 2;
    const r = rng(11), cx = w * 0.55, cy = h * 0.45;
    for (let i = 0; i < 14; i++) {
      let a = (i / 14) * Math.PI * 2 + r() * 0.3, x = cx, y = cy;
      g.beginPath(); g.moveTo(x, y);
      for (let s = 0; s < 6; s++) { a += (r() - 0.5) * 0.7; const d = 10 + r() * 22; x += Math.cos(a) * d; y += Math.sin(a) * d; g.lineTo(x, y); }
      g.stroke();
    }
  });
}
function napkinTexture() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#f4efe6'; g.fillRect(0, 0, w, h);
    const r = rng(21);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(120,100,80,${0.03 + r() * 0.05})`; g.beginPath(); g.moveTo(r() * w, r() * h); g.lineTo(r() * w, r() * h); g.lineTo(r() * w, r() * h); g.fill(); }
    g.strokeStyle = '#23356b'; g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round';
    const wob = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x + (r() - 0.5) * 6, y + (r() - 0.5) * 6) : g.moveTo(x, y))); g.stroke(); };
    // three servers
    [[60, 60], [200, 50], [340, 65]].forEach(([x, y]) => {
      wob([[x, y], [x + 110, y], [x + 110, y + 80], [x, y + 80], [x, y]]);
      wob([[x + 15, y + 25], [x + 80, y + 25]]); wob([[x + 15, y + 50], [x + 60, y + 50]]);
    });
    // database cylinder
    g.beginPath(); g.ellipse(160, 270, 70, 22, 0, 0, Math.PI * 2); g.stroke();
    wob([[90, 270], [90, 360]]); wob([[230, 270], [230, 360]]);
    g.beginPath(); g.ellipse(160, 360, 70, 22, 0, 0, Math.PI); g.stroke();
    // arrows servers -> db
    wob([[115, 145], [140, 240]]); wob([[255, 135], [180, 240]]); wob([[395, 150], [220, 245]]);
    // the cat
    g.beginPath(); g.arc(400, 380, 52, 0, Math.PI * 2); g.stroke();
    wob([[362, 345], [372, 300], [392, 330]]); wob([[408, 330], [428, 300], [438, 345]]);
    g.fillStyle = '#23356b'; g.beginPath(); g.arc(382, 372, 6, 0, 7); g.arc(418, 372, 6, 0, 7); g.fill();
    wob([[392, 395], [400, 402], [408, 395]]);
    wob([[350, 385], [320, 378]]); wob([[350, 395], [318, 398]]); wob([[450, 385], [480, 378]]); wob([[450, 395], [482, 398]]);
  });
}
function labelSprite(text, color = WARM) {
  const tex = canvasTex(512, 128, (g, w, h) => {
    g.font = '700 64px Inter, "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const tw = g.measureText(text).width + 50;
    g.fillStyle = 'rgba(20,18,28,0.85)'; g.beginPath(); g.roundRect((w - tw) / 2, 18, tw, 92, 46); g.fill();
    g.fillStyle = color; g.fillText(text, w / 2, h / 2 + 4);
  });
  const s = new THREE_.Sprite(new THREE_.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  s.renderOrder = 10; s.scale.set(0.32, 0.08, 1); s.visible = false;
  return s;
}

// ---------- scene ----------
export default {
  async setup({ THREE, scene, camera, renderer, timeline }) {
    THREE_ = THREE;
    const L = n => timeline.lines[n - 1];
    T = { S: n => L(n).start, E: n => L(n).end };
    T.snap = T.E(4) + 0.15;              // blocks fly into the tower
    T.land = T.snap + 0.75;              // DEV hits the floor
    T.fall = T.E(9) + 0.2;               // DEV falls backwards, chair builds
    T.seat = T.S(10) - 0.1;              // chair finished, DEV seated
    T.smile = T.E(14) + 0.15;
    T.card = T.E(14) + 0.85;
    T.end = timeline.duration;

    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    scene.background = new THREE.Color('#14121c');
    scene.fog = new THREE.Fog('#14121c', 7, 16);
    scene.add(camera);

    R = {};
    R.hemi = new THREE.HemisphereLight('#6d7bb0', '#1a1420', 0.7); scene.add(R.hemi);
    const rim = new THREE.DirectionalLight('#9fb4ff', 1.4); rim.position.set(-3, 4, -3); scene.add(rim);
    R.key = new THREE.DirectionalLight('#ffe7cf', 1.1); R.key.position.set(2, 4, 4); R.key.castShadow = true;
    R.key.shadow.mapSize.set(1024, 1024); Object.assign(R.key.shadow.camera, { left: -3, right: 3, top: 4, bottom: -1 });
    scene.add(R.key);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ color: '#221e2c', roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 12), new THREE.MeshStandardMaterial({ color: '#1b1824', roughness: 1 }));
    wall.position.set(0, 6, -3); scene.add(wall);

    // desk
    const desk = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 1), new THREE.MeshStandardMaterial({ color: '#5a4636', roughness: 0.7 }));
    desk.position.set(0, 1.05, 0.75); desk.receiveShadow = true; scene.add(desk);
    const front = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.01, 0.06), new THREE.MeshStandardMaterial({ color: '#463628', roughness: 0.8 }));
    front.position.set(0, 0.505, 1.22); scene.add(front);

    // laptop: screen faces DEV (-z)
    const lapMat = new THREE.MeshStandardMaterial({ color: '#2d2f38', metalness: 0.4, roughness: 0.4 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.03, 0.45), lapMat); base.position.set(SCREEN.x, 1.105, 0.7); scene.add(base);
    R.screen = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 0.02), lapMat);
    R.screen.position.set(SCREEN.x, SCREEN.y, SCREEN.z); R.screen.rotation.x = 0.2; scene.add(R.screen);
    const logo = new THREE.Mesh(new THREE.CircleGeometry(0.04, 24), new THREE.MeshBasicMaterial({ color: '#9aa3b5' })); logo.position.z = 0.011; R.screen.add(logo);
    const glassGeo = new THREE.PlaneGeometry(0.64, 0.39, 24, 16);
    R.glassBase = glassGeo.attributes.position.array.slice();
    R.glass = new THREE.Mesh(glassGeo, new THREE.MeshBasicMaterial({ map: screenTexture() }));
    R.glass.position.z = -0.011; R.glass.rotation.y = Math.PI; R.screen.add(R.glass);
    R.cracks = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.39), new THREE.MeshBasicMaterial({ map: crackTexture(), transparent: true, opacity: 0, depthWrite: false }));
    R.cracks.position.z = 0.002; R.glass.add(R.cracks);
    R.deadGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.39), new THREE.MeshBasicMaterial({ color: '#05070b' }));
    R.deadGlass.position.z = -0.0105; R.deadGlass.rotation.y = Math.PI; R.deadGlass.visible = false; R.screen.add(R.deadGlass);
    R.screenLight = new THREE.PointLight(COLD, 5, 2.5); R.screenLight.position.set(0.25, 1.5, 0.6); scene.add(R.screenLight);

    // mug + coffee
    R.mug = new THREE.Group();
    const mugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.16, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#e8604c', side: THREE.DoubleSide }));
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.012, 8, 16), mugBody.material); handle.position.x = 0.075;
    R.coffee = new THREE.Mesh(new THREE.CircleGeometry(0.066, 24), new THREE.MeshStandardMaterial({ color: '#3b2212', roughness: 0.2 }));
    R.coffee.rotation.x = -Math.PI / 2; R.coffee.position.y = 0.05;
    R.mug.add(mugBody, handle, R.coffee); scene.add(R.mug);
    R.plopBlock = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), new THREE.MeshBasicMaterial({ color: COLD }));
    scene.add(R.plopBlock);

    // characters
    R.dev = makeDev(THREE); R.dev.root.position.set(0, 0, -0.15); scene.add(R.dev.root);
    R.dev.root.traverse(o => o.isMesh && (o.castShadow = true));
    R.opus = makeOrb(THREE); R.opus.root.scale.setScalar(0.55); scene.add(R.opus.root);

    // code blocks
    R.blockMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(BLOCK, BLOCK, BLOCK), new THREE.MeshBasicMaterial({ map: codeTexture() }), N);
    R.blockMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    R.blockMesh.frustumCulled = false;
    scene.add(R.blockMesh);
    const r = rng(42);
    R.blocks = [];
    for (let i = 0; i < N; i++) {
      // pile target: a mound around DEV, buried to the neck
      let x, z, h;
      do { x = (r() * 2 - 1) * 1.7; z = -1.0 + r() * 2.3; h = 1.75 * Math.exp(-(x * x) / 1.4 - ((z - 0.1) ** 2) / 1.3) + 0.15; } while (h < 0.25);
      const y = Math.min(h, 1.72) * (0.55 + 0.45 * Math.sqrt(r()));
      const layer = Math.floor(i / (TOWER.cols * TOWER.cols)), cell = i % (TOWER.cols * TOWER.cols);
      const off = (TOWER.cols - 1) / 2;
      R.blocks.push({
        pile: new THREE.Vector3(x, y, z),
        pileRot: new THREE.Euler(r() * 3, r() * 3, r() * 3),
        tower: new THREE.Vector3(TOWER.x + ((cell % TOWER.cols) - off) * BLOCK, BLOCK / 2 + layer * BLOCK, TOWER.z + (Math.floor(cell / TOWER.cols) - off) * BLOCK),
        layer, delay: r() * 0.5, arc: 1.4 + r() * 1.8, spin: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(14),
      });
    }
    R.tmp = { m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), p: new THREE.Vector3(), s: new THREE.Vector3(1, 1, 1), c: new THREE.Color(), cold: new THREE.Color(COLD), warm: new THREE.Color(WARM) };

    // napkin + scan beam + labels
    R.napkin = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42, 8, 8), new THREE.MeshStandardMaterial({ map: napkinTexture(), side: THREE.DoubleSide, roughness: 0.95 }));
    { const p = R.napkin.geometry.attributes.position, rr = rng(5); for (let i = 0; i < p.count; i++) p.setZ(i, (rr() - 0.5) * 0.02); p.needsUpdate = true; R.napkin.geometry.computeVertexNormals(); }
    R.napkin.visible = false; scene.add(R.napkin);
    const beamTex = canvasTex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    R.beam = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.08), new THREE.MeshBasicMaterial({ map: beamTex, color: WARM, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    R.beam.visible = false; scene.add(R.beam);
    // label anchors in napkin UV space (0..1, y up) + the word in line 7 that triggers each
    R.labels = [
      { text: 'сервер', uv: [0.22, 0.79], word: 'сервер', nth: 0 },
      { text: 'сервер', uv: [0.5, 0.81], word: 'сервер', nth: 0, extra: 0.15 },
      { text: 'сервер', uv: [0.77, 0.78], word: 'сервер', nth: 0, extra: 0.3 },
      { text: 'өгөгдлийн сан', uv: [0.31, 0.38], word: 'өгөгдлийн', nth: 0 },
      { text: 'муур?!', uv: [0.78, 0.25], word: 'муур', nth: 0 },
    ];
    let align = null;
    try { align = await (await fetch(`/05_voice/opus-5-6/${L(7).id}.alignment.json`)).json(); } catch { }
    const chars = align ? align.characters.join('') : '';
    for (const lb of R.labels) {
      const i = chars.indexOf(lb.word);
      const local = align && i >= 0 ? align.character_start_times_seconds[i] : 0.5;
      lb.t = T.S(7) + local + (lb.extra || 0);
      lb.sprite = labelSprite(lb.text); scene.add(lb.sprite);
    }
    T.cat = R.labels.find(l => l.word === 'муур').t;   // OPUS's eyes go wide on "...муур"

    // chair (3D build) — wire edges then solid parts
    R.chair = new THREE.Group(); R.chair.scale.setScalar(1.35); scene.add(R.chair);
    const chairMat = new THREE.MeshStandardMaterial({ color: '#f0b27a', emissive: WARM, emissiveIntensity: 0, roughness: 0.5 });
    const parts = [
      [0.62, 0.07, 0.56, 0, 0.47, 0], [0.62, 0.62, 0.07, 0, 0.82, -0.26],
      ...[[-0.26, -0.23], [0.26, -0.23], [-0.26, 0.23], [0.26, 0.23]].map(([x, z]) => [0.07, 0.45, 0.07, x, 0.225, z]),
    ];
    R.chairParts = parts.map(([w, h, d, x, y, z]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), chairMat); m.position.set(x, y, z); m.castShadow = true; m.visible = false; R.chair.add(m);
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: WARM, transparent: true }));
      e.position.copy(m.position); e.visible = false; R.chair.add(e);
      return { m, e };
    });
    R.chairMat = chairMat;

    // title card, glued to the camera
    R.card = new THREE.Group(); R.card.position.z = -0.5; camera.add(R.card); R.card.visible = false;
    R.card.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 3), new THREE.MeshBasicMaterial({ color: '#0b0a10', depthTest: false })));
    const titleTex = canvasTex(1024, 512, (g, w, h) => {
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#ffffff'; g.font = '800 230px "Inter Display", Inter, sans-serif'; g.fillText('Opus 5.6', w / 2, h / 2 - 20);
      g.fillStyle = WARM; g.beginPath(); g.arc(w / 2, h / 2 + 110, 14, 0, 7); g.fill();
    });
    R.title = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.06), new THREE.MeshBasicMaterial({ map: titleTex, transparent: true, depthTest: false }));
    R.title.position.z = 0.001; R.card.add(R.title);
    R.card.children.forEach(c => (c.renderOrder = 20));
    R.world = scene.children.filter(o => o !== camera);
  },

  update({ t, camera, timeline, lipsync }) {
    const { dev, opus } = R, D = dev.root;
    R.world.forEach(o => (o.visible = true));   // each object below may hide itself again
    const v = (name) => lipsync.mouthShape(timeline.viseme(name, t));

    // ----- global warmth: cold chaos -> warm order -----
    const warmth = 0.35 * smooth(T.snap, T.land, t) + 0.25 * smooth(T.fall, T.seat, t) + 0.4 * smooth(T.S(14) - 0.5, T.S(14) + 1, t);
    R.hemi.color.set('#6d7bb0').lerp(new THREE_.Color('#ffc89a'), warmth * 0.8);
    R.hemi.intensity = 0.7 + warmth * 0.35;

    // ----- hook: mug, screen bulge, burst -----
    const shakeMug = smooth(0.2, 0.5, t) * (t < 1 ? 1 : 0);
    R.coffee.scale.setScalar(1 + Math.sin(t * 70) * 0.04 * shakeMug);
    const bulge = smooth(0.5, 1.0, t) * (t < 1.0 ? 1 : 0);
    { const p = R.glass.geometry.attributes.position, b = R.glassBase;
      for (let i = 0; i < p.count; i++) { const x = b[i * 3] / 0.32, y = b[i * 3 + 1] / 0.195; p.array[i * 3 + 2] = bulge * 0.12 * Math.max(0, 1 - x * x) * Math.max(0, 1 - y * y); }
      p.needsUpdate = true; }
    R.cracks.material.opacity = smooth(0.7, 0.98, t);
    const burst = t >= 1.0;
    R.glass.visible = !burst; R.deadGlass.visible = burst;
    R.screenLight.intensity = (burst ? 2 + 6 * Math.exp(-(t - 1) * 4) : 5 + bulge * 6) * (1 - warmth * 0.6);

    // ----- code blocks -----
    const { m, q, e, p, s, c, cold, warm } = R.tmp;
    const start = new THREE_.Vector3(SCREEN.x, SCREEN.y, SCREEN.z - 0.05);
    const wob = t > T.S(9) - 0.2 && t < T.fall + 0.6 ? Math.sin((t - T.S(9)) * 9) * 0.05 * smooth(T.S(9) - 0.2, T.S(9) + 0.4, t) * (1 - smooth(T.fall, T.fall + 0.6, t)) : 0;
    for (let i = 0; i < N; i++) {
      const b = R.blocks[i];
      const k1 = easeOut((t - 1.0 - b.delay) / 0.55);                     // flood
      const k2 = easeOut((t - T.snap - (b.layer / TOWER.layers) * 0.45 - b.delay * 0.15) / 0.45); // tower
      let scale = 1;
      if (t < 1.0 + b.delay) { p.copy(start); scale = 0; e.set(0, 0, 0); }
      else if (k2 <= 0) {
        p.lerpVectors(start, b.pile, k1); p.y += b.arc * 4 * k1 * (1 - k1);
        e.set(b.pileRot.x + b.spin.x * (1 - k1), b.pileRot.y + b.spin.y * (1 - k1), b.pileRot.z + b.spin.z * (1 - k1));
      } else {
        p.lerpVectors(b.pile, b.tower, k2); p.y += 0.6 * 4 * k2 * (1 - k2);
        e.set(b.pileRot.x * (1 - k2), b.pileRot.y * (1 - k2), b.pileRot.z * (1 - k2));
        p.x += wob * (b.layer / TOWER.layers) ** 1.5 * 6;
      }
      q.setFromEuler(e); s.setScalar(scale); m.compose(p, q, s);
      R.blockMesh.setMatrixAt(i, m);
      c.copy(cold).lerp(warm, k2 > 0 ? k2 : 0).multiplyScalar(1.15);
      R.blockMesh.setColorAt(i, c);
    }
    R.blockMesh.instanceMatrix.needsUpdate = true; R.blockMesh.instanceColor.needsUpdate = true;

    // ----- DEV body: buried (lifted), dropped, leans, falls into chair, leans in -----
    const lift = 0.3 * smooth(1.05, 1.5, t) * (1 - smooth(T.snap + 0.35, T.land, t));
    const landSquash = Math.exp(-Math.max(0, t - T.land) * 9) * (t > T.land ? 1 : 0);
    const toTower = smooth(T.S(9) - 0.5, T.S(9) + 0.2, t);
    const fallK = clamp((t - T.fall) / (T.seat - T.fall));
    const fall = smooth(0.62, 1, fallK);                      // drop into the chair
    const tip = Math.sin(smooth(0, 1, fallK) * Math.PI) * 0.45;  // tip back, then settle
    const leanIn = smooth(T.S(13) - 0.4, T.S(13), t) * (1 - smooth(T.E(13) + 0.1, T.E(13) + 0.6, t));
    D.position.set(lerp(0, 0.28, toTower), lift + fall * 0.48, lerp(-0.15, -0.4, toTower) + leanIn * 0.25);
    D.rotation.x = -0.12 * toTower * (1 - fall) - tip + leanIn * 0.25 + wob * 1.5;
    dev.body.scale.set(1 + landSquash * 0.18, 1 - landSquash * 0.22, 1 + landSquash * 0.18);
    dev.update(t);

    // hands
    const [hl, hr] = dev.hands;
    const rest = (h, side) => h.position.set(side * 0.78, 0.85 + Math.sin(t * 1.6 + side) * 0.03, 0.15);
    rest(hl, -1); rest(hr, 1);
    const holdingMug = t >= 1.0 && t < T.snap + 0.3;
    const napkinUp = smooth(T.S(6) - 0.5, T.S(6) - 0.1, t) * (1 - smooth(T.E(8) + 0.1, T.E(8) + 0.5, t));
    if (holdingMug) hr.position.set(0.42, 1.5 + Math.sin(t * 3) * 0.02, 0.42);
    const hy = 1.72 - 0.4 * smooth(T.E(7) + 0.1, T.E(7) + 0.4, t);
    if (napkinUp > 0) { hl.position.lerp(new THREE_.Vector3(-0.24, hy, 0.6), napkinUp); hr.position.lerp(new THREE_.Vector3(0.24, hy, 0.6), napkinUp); }

    // mug: on the desk, then in DEV's hand above the pile, then back on the desk
    if (holdingMug) { hr.getWorldPosition(R.mug.position); R.mug.position.y += 0.12; R.mug.rotation.set(0, 0, 0.1); }
    else R.mug.position.set(-0.55 + (t < 1 ? Math.sin(t * 90) * 0.004 * shakeMug : 0), 1.17, 0.9), R.mug.rotation.set(0, 0, 0);
    const plopT = 1.62;
    const plopK = clamp((t - plopT) / 0.18);
    R.plopBlock.visible = t > plopT && t < plopT + 0.18;
    R.plopBlock.position.copy(R.mug.position).add(new THREE_.Vector3(0, 0.9 * (1 - plopK) ** 2 + 0.03, 0));
    const plop = t > plopT + 0.18 ? Math.exp(-(t - plopT - 0.18) * 14) : 0;
    R.mug.scale.set(1 + plop * 0.25, 1 - plop * 0.3, 1 + plop * 0.25);

    // napkin in hands
    R.napkin.visible = napkinUp > 0.01;
    D.updateMatrixWorld();
    const drop = smooth(T.E(7) + 0.1, T.E(7) + 0.4, t);
    R.napkin.position.set(D.position.x, D.position.y + 1.74 - drop * 0.4, D.position.z + 0.62); R.napkin.rotation.set(-0.15, 0, 0.04);
    R.napkin.scale.setScalar(Math.max(0.001, napkinUp));

    // DEV face
    const scream = t > T.S(1) - 0.05 && t < T.E(1) + 0.1;
    dev.setMouth(scream ? [0.75, 1.0] : v('DEV'));
    let lids = 0.3, tilt = 0, look = [0, 0.6];
    if (t < T.S(2)) { lids = t > 1.5 ? 0 : 0.3; look = [0, 0]; }                    // shock
    else if (t < T.snap) { lids = 0.05; look = [0.7, 0.8]; }                          // staring at the orb
    else if (t < T.S(8)) { lids = 0.2; look = [0.6, 0.9]; }
    else if (t < T.E(8) + 0.4) { lids = 0.45; look = [-0.3, -0.8]; }                  // embarrassed, looks down
    else if (t < T.S(11)) { lids = 0.35; look = [0.6, 0.9]; }
    else if (t < T.S(12)) { lids = 0.6; tilt = -0.1; look = [0.5, 0.9]; }              // squint
    else if (t < T.S(13)) { lids = 0.15; look = [0.5, 0.9]; }
    else if (t < T.E(14)) { lids = 0.25; look = [0.5, 1]; }
    else { lids = 0.35; look = [0.5, 1]; }
    dev.setLids(lids); dev.setTilt(tilt); dev.look(...look);
    dev.setBlink(blink(t, 0.3));
    dev.setBlush(smooth(T.S(8) - 0.2, T.S(8) + 0.2, t) * (1 - smooth(T.E(8) + 0.5, T.E(8) + 1.2, t)));
    dev.setSmile(smooth(T.smile, T.smile + 0.5, t));

    // ----- OPUS -----
    const appear = T.S(2) - 0.55;
    opus.root.visible = t >= appear;
    const pop = easeBack((t - appear) / 0.4);
    let op = new THREE_.Vector3(lerp(0.4, 0.38, pop), lerp(1.6, 2.85, pop), 0.45);
    if (t > T.snap) op.lerp(new THREE_.Vector3(0.5, 2.85, 0.25), smooth(T.snap, T.snap + 0.6, t));
    if (t > T.S(7) - 0.3) op.lerp(new THREE_.Vector3(0.05, 2.05, 1.05), smooth(T.S(7) - 0.4, T.S(7), t) * (1 - smooth(T.E(7), T.E(7) + 0.5, t)));
    if (t > T.fall) op.lerp(new THREE_.Vector3(0.36, 3.12, -0.15), smooth(T.fall, T.seat, t));
    opus.root.position.copy(op);
    opus.root.scale.setScalar(0.55 * Math.max(0.001, pop));
    opus.update(t);
    opus.setMouth(v('OPUS'));
    let olids = 0.5, otilt = 0.18, olook = [-0.7, -0.6];
    if (t < T.S(2)) { olids = 0.1; otilt = 0; olook = [Math.sin(t * 6) * 0.8, 0]; }                    // looking around
    else if (t > T.snap - 0.2 && t < T.snap + 0.25) { olids = 0; otilt = 0; }                             // eyes flick: snap!
    else if (t > T.S(7) && t < T.E(7)) { olids = lerp(0.4, 0, smooth(T.cat - 0.1, T.cat + 0.2, t)); otilt = 0; olook = [0, -0.3]; }
    else if (t > T.fall && t < T.fall + 0.4) { olids = 0; otilt = 0; }
    else if (t > T.S(12) && t < T.E(12) + 0.3) { olids = 0.25; otilt = 0.1; olook = [0, 0]; }            // proud
    else if (t > T.S(14)) { olids = 0.3; otilt = 0.05; }
    opus.setLids(olids); opus.setTilt(otilt); opus.look(...olook);
    opus.setBlink(blink(t, 1.7));
    opus.setGlow(1 + 0.6 * smooth(T.S(12), T.S(12) + 0.8, t) + 0.5 * Math.exp(-Math.abs(t - T.snap) * 6) + 0.5 * Math.exp(-Math.abs(t - T.fall - 0.4) * 5));

    // ----- napkin scan: beam + labels -----
    const scanK = clamp((t - T.S(7)) / (T.E(7) - T.S(7)));
    R.beam.visible = t > T.S(7) && t < T.E(7) + 0.2;
    R.beam.position.copy(R.napkin.position).add(new THREE_.Vector3(0, 0.2 - 0.4 * scanK, 0.02)); R.beam.rotation.copy(R.napkin.rotation);
    for (const lb of R.labels) {
      const k = easeBack((t - lb.t) / 0.25);
      lb.sprite.visible = t > lb.t && t < T.E(7) + 0.35;
      lb.sprite.position.copy(R.napkin.position).add(new THREE_.Vector3((lb.uv[0] - 0.5) * 0.42, (lb.uv[1] - 0.5) * 0.42 + 0.03, 0.05));
      const big = lb.word === 'муур' ? 1.25 : 1;
      lb.sprite.scale.set(0.2 * k * big, 0.05 * k * big, 1);
    }

    // ----- chair build -----
    const build = clamp((t - T.fall) / (T.seat - T.fall));
    R.chairParts.forEach((pt, i) => {
      const k = clamp(build * 3 - i * 0.12);              // edges draw in, staggered
      pt.e.visible = k > 0 && build < 1; pt.e.scale.setScalar(Math.max(0.001, k)); pt.e.material.opacity = 1 - smooth(0.55, 0.8, build);
      const ks = smooth(0.32 + i * 0.03, 0.62 + i * 0.02, build); // then solid
      pt.m.visible = ks > 0; pt.m.scale.setScalar(Math.max(0.001, ks));
    });
    // builds in the clear behind DEV, then slides in under him as he drops
    R.chair.position.set(0.28, 0, lerp(-1.25, -0.52, easeOut((build - 0.6) / 0.3)));
    R.chairMat.emissiveIntensity = 1.2 * Math.exp(-Math.max(0, t - T.seat) * 3) * (build > 0.4 ? 1 : 0);

    // ----- camera -----
    shoot(t, camera);
    R.card.visible = t >= T.card;
    if (R.card.visible) R.world.forEach(o => (o.visible = false));
    R.title.material.opacity = smooth(T.card + 0.15, T.card + 0.6, t);
  },
};

function blink(t, phase) { const x = (t + phase) % 3.3; return x < 0.14 ? Math.sin((x / 0.14) * Math.PI) : 0; }

// ---------- shots ----------
// [startTime, from{pos,look,fov}, to{...} (optional, eased across the shot), extra]
function shots() {
  const S = T.S, E = T.E;
  const V = (x, y, z) => new THREE_.Vector3(x, y, z);
  const dev = (y = 0) => { const h = new THREE_.Vector3(); R.dev.head.getWorldPosition(h); h.y += y; return h; };
  const devCU = (dist, y = 0, x = 0) => () => dev(y).add(V(x, 0.03, dist));
  const orb = () => R.opus.root.position.clone();
  return [
    [0.0,           { pos: V(-0.42, 1.36, 1.55), look: V(-0.55, 1.17, 0.9), fov: 32 }],                                   // 01 mug ECU
    [0.5,           { pos: V(1.15, 1.72, 0.15), look: V(0.3, 1.36, 0.88), fov: 34, roll: 0.22 }],                         // 02 bulge, dutch
    [1.0,           { pos: V(0.25, 0.75, 3.4), look: V(0.3, 1.4, 0.8), fov: 46 }, { look: V(0.3, 2.7, 0) }, { shake: 0.05 }], // 03 burst, tilt up
    [1.5,           { pos: V(0.05, 2.15, 2.7), look: V(0.05, 1.95, 0), fov: 40 }, null, { shake: 0.015 }],               // 04 buried + plop
    [S(1) - 0.02,   { pos: devCU(3.0), look: () => dev(), fov: 40 }, { fov: 27 }, { snap: 0.12 }],                   // 05 scream snap zoom
    [S(2) - 0.6,    { pos: V(0.25, 2.25, 2.7), look: V(0.25, 2.35, 0), fov: 40 }],                                       // 06 orb pops out
    [S(3) - 0.15,   { pos: devCU(2.7, 0, -0.05), look: () => dev(), fov: 30 }, null, { snap: 0.1 }],                      // 07 DEV CU
    [S(4) - 0.15,   { pos: () => orb().add(V(0, 0, 0.95)), look: () => orb(), fov: 34 }],                                // 08 orb CU deadpan
    [T.snap - 0.1,  { pos: V(0.25, 0.45, 4.4), look: V(0.6, 0.9, -0.7), fov: 44 }, { look: V(0.6, 2.4, -0.7) }],         // 09 tower snap, tilt up
    [S(5) - 0.15,   { pos: V(0.35, 2.4, 2.1), look: () => orb(), fov: 38 }],                                             // 10 smug in front of tower
    [S(6) - 0.25,   { pos: V(0.95, 2.85, 2.4), look: V(0, 1.85, 0), fov: 40 }],                                           // 11 OTS from orb
    [S(7) - 0.05,   { pos: V(0.02, 1.9, 1.25), look: V(0, 1.76, 0.47), fov: 36 }, { pos: V(0.02, 1.88, 1.1) }],          // 12 POV scan
    [S(8) - 0.1,    { pos: devCU(2.6, -0.05), look: () => dev(-0.05), fov: 30 }, null, { snap: 0.1 }],                 // 13 DEV CU embarrassed
    [S(9) - 0.45,   { pos: V(0.4, 2.0, 3.9), look: V(0.45, 1.95, -0.5), fov: 40 }],                                      // 14 lean on tower, wobble
    [T.fall,        { pos: V(-4.5, 1.3, -0.65), look: V(0.28, 1.05, -0.65), fov: 50 }, { pos: V(-4.1, 1.25, -0.65) }],  // from the open left side         // 15 chair builds
    [S(10) - 0.05,  { pos: V(0.3, 2.0, 3.9), look: V(0.3, 2.0, -0.4), fov: 40 }],                                      // 16 stacked two-shot
    [S(11) - 0.15,  { pos: devCU(2.6), look: () => dev(), fov: 30 }, null, { snap: 0.1 }],                       // 17 DEV squint
    [S(12) - 0.15,  { pos: () => orb().add(V(0, 0, 1.25)), look: () => orb(), fov: 34 }, { pos: () => orb().add(V(0, 0, 0.85)) }], // 18 orb push-in
    [S(13) - 0.4,   { pos: devCU(2.05, -0.03), look: () => dev(-0.03), fov: 30 }],                                            // 19 whisper ECU
    [S(14) - 0.15,  { pos: V(0.3, 2.0, 3.9), look: V(0.3, 2.0, -0.4), fov: 40 }, { pos: V(0.3, 2.02, 3.5) }],            // 20 warm two-shot
    [T.smile,       { pos: devCU(2.8), look: () => dev(), fov: 30 }, { pos: devCU(2.4) }],                                             // 21 slow smile
    [T.card,        { pos: devCU(2.4), look: () => dev(), fov: 30 }],                                             // 22 title card
  ];
}
const val = x => (typeof x === 'function' ? x() : x);
function shoot(t, camera) {
  const list = shots();
  let i = list.length - 1; while (i > 0 && t < list[i][0]) i--;
  const [t0, a, b, fx = {}] = list[i];
  const t1 = i + 1 < list.length ? list[i + 1][0] : T.end;
  const k = smooth(0, 1, (t - t0) / Math.max(0.01, t1 - t0));
  const pos = val(a.pos).clone(), look = val(a.look).clone();
  let fov = a.fov;
  if (b) { if (b.pos) pos.lerp(val(b.pos), k); if (b.look) look.lerp(val(b.look), k); if (b.fov) fov = lerp(a.fov, b.fov, fx.snap ? easeOut((t - t0) / fx.snap) : k); }
  if (fx.snap && !b) fov = lerp(a.fov * 1.25, a.fov, easeOut((t - t0) / fx.snap));   // punch-in
  if (fx.shake) { const s = fx.shake; pos.x += Math.sin(t * 61) * s; pos.y += Math.sin(t * 47 + 1) * s; }
  camera.position.copy(pos);
  camera.up.set(Math.sin(a.roll || 0), Math.cos(a.roll || 0), 0);
  camera.lookAt(look);
  camera.fov = fov; camera.updateProjectionMatrix();
}
