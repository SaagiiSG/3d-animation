// Scene for "example short". Edit freely - this is where your style goes.
// setup() runs once, update() runs every frame with t = seconds into the film.
// Everything in update() should depend on t only (not on real time), so exports match the preview.
//
// Loading your own assets from library/:
//   const hero = await load.gltf('models/hero.glb'); scene.add(hero.scene);
// Lip sync on a rigged model with mouth blendshapes:
//   lipsync.applyVisemeMorphs(faceMesh, timeline.viseme('HERO', t), { AI: 'mouthOpen', MBP: 'mouthClose', O: 'mouthO' });

let rig = {};

export default {
  // duration: 12,   // optional; defaults to the voice track length

  async setup({ THREE, scene, camera }) {
    scene.background = new THREE.Color('#1d1f2b');
    scene.fog = new THREE.Fog('#1d1f2b', 12, 30);

    const key = new THREE.DirectionalLight('#ffe2c4', 2.5);
    key.position.set(3, 5, 4); key.castShadow = true;
    scene.add(key, new THREE.HemisphereLight('#8fa8ff', '#2a1d18', 0.8));

    const floor = new THREE.Mesh(new THREE.CircleGeometry(8, 64), new THREE.MeshStandardMaterial({ color: '#2c3040' }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
    scene.add(floor);

    // Placeholder characters until you drop real models in library/models/
    rig.NARRATOR = makeBlob(THREE, '#f2a65a', -1.3);
    rig.HERO = makeBlob(THREE, '#6cc4a1', 1.3);
    scene.add(rig.NARRATOR.root, rig.HERO.root);

    camera.position.set(0, 1.6, 7);
  },

  update({ t, camera, timeline, lipsync }) {
    for (const [name, c] of Object.entries(rig)) {
      const [w, h] = lipsync.mouthShape(timeline.viseme(name, t));
      c.mouth.scale.set(0.2 + w * 0.8, 0.05 + h, 1);
      const talking = timeline.speaking(name, t);
      c.body.position.y = 1 + Math.sin(t * 2 + c.phase) * 0.04 + (talking ? Math.sin(t * 9) * 0.02 : 0);
      c.root.rotation.y = c.baseRot + (talking ? 0 : Math.sin(t * 0.7 + c.phase) * 0.1);
      const blink = (t * 0.6 + c.phase) % 4 < 0.12 ? 0.1 : 1;   // blink every ~4s
      c.eyes.forEach(e => e.scale.y = blink);
    }
    // Slow push-in with a gentle drift. Pure function of t, so scrubbing and export match.
    camera.position.x = Math.sin(t * 0.25) * 0.8;
    camera.position.z = 7 - Math.min(t * 0.08, 1.5);
    camera.lookAt(0, 1.1, 0);
  },
};

function makeBlob(THREE, color, x) {
  const root = new THREE.Group(); root.position.x = x;
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.9, 48, 32), new THREE.MeshStandardMaterial({ color, roughness: 0.45 }));
  body.scale.set(1, 1.1, 0.95); body.castShadow = true; body.position.y = 1;
  const white = new THREE.MeshStandardMaterial({ color: '#fff' }), dark = new THREE.MeshBasicMaterial({ color: '#141414' });
  const eyes = [-0.28, 0.28].map(ex => {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 16), white);
    e.position.set(ex, 0.25, 0.78);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), dark); p.position.z = 0.12; e.add(p);
    body.add(e); return e;
  });
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.22, 32), dark);
  mouth.position.set(0, -0.2, 0.885); mouth.rotation.x = -0.22; body.add(mouth);
  root.add(body);
  const baseRot = -Math.sign(x) * 0.35;
  root.rotation.y = baseRot;
  return { root, body, eyes, mouth, baseRot, phase: x };
}
