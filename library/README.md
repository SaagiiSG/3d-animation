# Library · reusable 3D assets

| Folder | What goes in it | Format |
|---|---|---|
| `models/` | characters, props, sets | `.glb` (glTF binary). Export from Blender: File → Export → glTF 2.0, tick *Shape Keys* for face shapes |
| `textures/` | image maps | `.png` / `.jpg` / `.ktx2` |
| `hdri/` | environment lighting | `.hdr` / `.exr` |
| `animations/` | reusable clips (walk, idle, wave) | `.glb` with only animation tracks, or Mixamo FBX converted to glb |
| `characters/` | characters built in code (no model file), e.g. `toy-blobs.js` | `.js` |
| `sfx/` | sound effects, music beds | `.mp3` / `.wav` |

In a scene: `const hero = await load.gltf('models/hero.glb')` (paths are relative to `library/`).

For lip sync on a real character, give its face shape keys named per viseme (e.g. `mouthOpen`, `mouthClose`, `mouthO`)
and use `lipsync.applyVisemeMorphs(...)`, see the comment at the top of `scene.js`.

Big binaries: consider Git LFS (`git lfs track "*.glb" "*.hdr"`) once the library grows past a few hundred MB.
