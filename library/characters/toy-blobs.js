// Toy-blob cast. Pure Three.js, no model files needed.
// Usage in a scene:  import { makeOrb, makeDev } from '/library/characters/toy-blobs.js';
//                    const opus = makeOrb(THREE); scene.add(opus.root);
// Every character has: root (Group), setMouth([w, h]) from lipsync.mouthShape, setBlink(0..1),
// setLids(0..1) for attitude (0 open, 0.5 smug, 1 shut), update(t) for idle motion.

const ink = THREE => new THREE.MeshBasicMaterial({ color: '#15151c' });

function makeEyes(THREE, { size, spread, y, z, white = true }) {
  const group = new THREE.Group();
  const eyes = [-spread, spread].map(x => {
    const eye = new THREE.Group();
    eye.position.set(x, y, z);
    if (white) {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(size, 32, 20), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 }));
      ball.scale.z = 0.6;
      eye.add(ball);
    }
    const pupil = new THREE.Mesh(new THREE.CapsuleGeometry(size * 0.38, size * 0.5, 8, 16), ink(THREE));
    pupil.position.z = size * (white ? 0.62 : 0.2);
    eye.add(pupil);
    // eyelid: a half-sphere cap that rotates down over the eye
    const lid = new THREE.Mesh(new THREE.SphereGeometry(size * 1.08, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), null);
    lid.rotation.x = -Math.PI / 2 - 0.2;
    const edge = new THREE.Mesh(new THREE.TorusGeometry(size * 1.08, size * 0.12, 8, 40), ink(THREE));
    edge.rotation.x = Math.PI / 2; // lies on the lid's rim
    lid.add(edge);
    eye.add(lid);
    group.add(eye);
    return { eye, pupil, lid };
  });
  return {
    group, eyes,
    setLidMaterial(m) { eyes.forEach(e => (e.lid.material = m)); },
    // 0 = lid tucked behind (open), 0.5 = covers the top half, 1 = fully shut
    setLids(v) { eyes.forEach(e => (e.lid.rotation.x = -1.77 + v * 3.34)); },
    setBlink(v) { eyes.forEach(e => (e.eye.scale.y = Math.max(0.08, 1 - v))); },
    // tilt the eyes: + = droopy outer corners (smug/sleepy), - = angry
    setTilt(v) { eyes.forEach((e, i) => (e.eye.rotation.z = (i ? -1 : 1) * v)); },
    look(x, y) { eyes.forEach(e => e.pupil.position.set(x * 0.04, y * 0.04, e.pupil.position.z)); },
  };
}

function makeMouth(THREE, { width, y, z }) {
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(width, 40), ink(THREE));
  mouth.position.set(0, y, z);
  return { mouth, set([w, h]) { mouth.scale.set(0.3 + w * 0.7, 0.06 + h * 0.9, 1); } };
}

// OPUS: small floating glowing orb. Smug, chill.
export function makeOrb(THREE, { color = '#ffd6a8', glow = '#ffb36b' } = {}) {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color, emissive: glow, emissiveIntensity: 1.4, roughness: 0.25 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 48, 32), bodyMat);
  root.add(body);
  // soft halo: camera-facing sprite with a radial gradient, additive
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,0.9)'); grad.addColorStop(0.35, 'rgba(255,255,255,0.35)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), color: glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55 }));
  halo.scale.setScalar(2.2);
  root.add(halo);
  const light = new THREE.PointLight(glow, 6, 6, 1.6);
  root.add(light);
  const eyes = makeEyes(THREE, { size: 0.085, spread: 0.13, y: 0.06, z: 0.41, white: false });
  eyes.setLidMaterial(new THREE.MeshStandardMaterial({ color: '#e99a62', emissive: glow, emissiveIntensity: 0.35, roughness: 0.4 }));
  body.add(eyes.group);
  const m = makeMouth(THREE, { width: 0.07, y: -0.1, z: 0.44 });
  m.mouth.position.x = 0.03; // slightly off-centre = smirk
  body.add(m.mouth);
  eyes.setLids(0.5); eyes.setTilt(0.18); // default: smug
  let glowK = 1;
  return {
    root, body, halo, light,
    setGlow(v) { glowK = v; bodyMat.emissiveIntensity = 1.4 * v; },
    setMouth: m.set, setBlink: eyes.setBlink, setLids: eyes.setLids, setTilt: eyes.setTilt, look: eyes.look,
    update(t) {
      body.position.y = Math.sin(t * 2.2) * 0.06;
      halo.position.y = body.position.y;
      halo.scale.setScalar(2.2 * glowK * (1 + Math.sin(t * 3.1) * 0.05));
      light.intensity = (6 + Math.sin(t * 3.1) * 0.8) * glowK;
    },
  };
}

// DEV: big tired blob in a hoodie, thick glasses, messy tuft.
export function makeDev(THREE, { color = '#7f9cc9', skin = '#f1c9a5' } = {}) {
  const root = new THREE.Group();
  const hoodie = new THREE.MeshStandardMaterial({ color, roughness: 0.85 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.6 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.62, 0.55, 12, 32), hoodie);
  body.position.y = 0.9;
  root.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.55, 48, 32), skinMat);
  head.scale.set(1, 0.92, 0.95);
  head.position.y = 1.85;
  root.add(head);
  // hood rim behind the head
  const hood = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.13, 16, 40), hoodie);
  hood.position.set(0, 1.42, -0.05); hood.rotation.x = Math.PI / 2;
  root.add(hood);
  // messy tuft
  const hair = new THREE.MeshStandardMaterial({ color: '#2b2230', roughness: 0.9 });
  [[-0.12, 0.3], [0.05, 0.45], [0.18, 0.25]].forEach(([x, r]) => {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 12), hair);
    tuft.position.set(x, 0.5, 0.05); tuft.rotation.z = -x * 2 + r - 0.3;
    head.add(tuft);
  });
  const eyes = makeEyes(THREE, { size: 0.1, spread: 0.19, y: 0.05, z: 0.45 });
  eyes.setLidMaterial(skinMat);
  head.add(eyes.group);
  // eye bags
  const bagMat = new THREE.MeshBasicMaterial({ color: '#a8838c' });
  [-0.19, 0.19].forEach(x => {
    const bag = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.007, 6, 20, Math.PI), bagMat);
    bag.position.set(x, -0.135, 0.485); bag.rotation.set(-0.25, 0, Math.PI);
    head.add(bag);
  });
  // glasses
  const frame = new THREE.MeshStandardMaterial({ color: '#1d1d24', roughness: 0.4 });
  [-0.19, 0.19].forEach(x => {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 12, 32), frame);
    rim.position.set(x, 0.05, 0.53);
    head.add(rim);
  });
  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.1, 8), frame);
  bridge.rotation.z = Math.PI / 2; bridge.position.set(0, 0.08, 0.55);
  head.add(bridge);
  const m = makeMouth(THREE, { width: 0.11, y: -0.22, z: 0.5 });
  head.add(m.mouth);
  // floating toy hands (Rayman-style), positioned in root space
  const hands = [-1, 1].map(side => {
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), skinMat);
    h.position.set(side * 0.78, 0.85, 0.15);
    root.add(h);
    return h;
  });
  // blush
  const blushMat = new THREE.MeshBasicMaterial({ color: '#ff6f7d', transparent: true, opacity: 0, depthWrite: false });
  [-0.3, 0.3].forEach(x => {
    const b = new THREE.Mesh(new THREE.CircleGeometry(0.09, 24), blushMat);
    b.position.set(x, -0.15, 0.47); b.rotation.y = x * 0.9; b.scale.y = 0.6;
    head.add(b);
  });
  // smile: an arc that replaces the round mouth
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 8, 24, Math.PI), ink(THREE));
  smile.position.set(0, -0.19, 0.5); smile.rotation.set(-0.3, 0, Math.PI); smile.scale.setScalar(0.001);
  head.add(smile);
  eyes.setLids(0.3); // default: tired
  return {
    root, body, head, hands,
    setBlush(v) { blushMat.opacity = v * 0.7; },
    setSmile(v) { smile.scale.setScalar(Math.max(0.001, v)); m.mouth.visible = v < 0.5; },
    setMouth: m.set, setBlink: eyes.setBlink, setLids: eyes.setLids, setTilt: eyes.setTilt, look: eyes.look,
    update(t) {
      head.position.y = 1.85 + Math.sin(t * 1.6) * 0.015;
      body.scale.y = 1 + Math.sin(t * 1.6) * 0.012; // breathing
    },
  };
}
