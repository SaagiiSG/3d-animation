# Research: making 3D animation with ElevenLabs + Three.js

## 1. The classic pipeline (what studios do, scaled down)

1. **Script** — story and dialogue. Locking it early matters because voice and timing hang off it.
2. **Storyboard** — one frame per shot: framing, camera move, action, which line plays.
3. **Visual development / look board** — palette, shapes, materials, lighting mood, references. This is where a personal style is defined, before any 3D work.
4. **Voice recording** — done *before* animation, so animators time movement and lip sync to real audio.
5. **Layout / blocking** — cameras and characters placed roughly per the storyboard (an "animatic").
6. **Animation** — body, then face and lip sync.
7. **Lighting and rendering**, then **edit / export**.

Each stage gets reviewed before the next starts. That is the same idea as the `approve` gates in this repo.

## 2. ElevenLabs: voice plus timing

- Endpoint: `POST /v1/text-to-speech/{voice_id}/with-timestamps`. It returns base64 audio **and** an `alignment` object: every character with its start and end time in seconds. `normalized_alignment` is the same for the normalized text (numbers spelled out, etc.).
- There is a streaming variant, plus a text-to-dialogue endpoint (several speakers in one request), also with timestamps.
- ElevenLabs does **not** give mouth shapes. Turning character timing into visemes is our own step (`pipeline/lib/visemes.mjs`).
- To time your own recorded audio, ElevenLabs also has a forced-alignment model that takes audio plus a transcript and returns character- and word-level timing.
- Models: `eleven_multilingual_v2` is the stable default. `eleven_v3` is more expressive and understands audio tags like `[whispering]`. The script's `NAME (whispering):` direction is passed as a tag when v3 is selected.

Why one request per line rather than one long file: you can redo one bad take without paying for the rest (`--line N`), and the timeline knows exactly who is speaking when.

## 3. Lip sync

- Standard approach: a set of mouth shapes (visemes). Classic sets are the Preston Blair / Disney ~10–16 shapes. This repo uses 10: rest, MBP, FV, AI, E, O, U, L, WQ, etc.
- In Three.js, a glTF model's shape keys load as **morph targets**: `mesh.morphTargetDictionary` maps names to indices and you write weights into `mesh.morphTargetInfluences` every frame. Face meshes are often `SkinnedMesh`es, so traverse the scene to find them.
- Build shape keys in Blender and export them in the same `.glb`. Check after export: forum reports show shape keys getting lost in some conversions.
- ARKit-style rigs (52 blendshapes) work too: map visemes to e.g. `jawOpen`, `mouthFunnel`, `mouthClose`.
- More accurate alternative: Rhubarb Lip Sync analyses the audio itself and outputs viseme timings.

## 4. Getting a Three.js animation out as a video

Options found:
- **Screen-recording / MediaRecorder:** easy but drops frames and depends on your machine's speed. Not good for final output.
- **CCapture.js:** common, hooks the render loop, outputs WebM. Older and not maintained much; some people report trouble with it in React Three Fiber.
- **WebCodecs:** encodes in the browser, fast, but you must throttle frames or the encoder queue grows and crashes, and frames can be grabbed before the GPU finishes (glitch frames with post-processing).
- **Headless browser + ffmpeg (what this repo uses):** a script steps the scene to exact times (`frame / fps`), grabs each frame, and pipes it to ffmpeg. Slower than real time, but no dropped frames, any resolution, and ffmpeg mixes the voice lines in at their timeline positions.

The key rule that makes this work: **pose everything as a function of time `t`**, not of "frames since start" or real clock time. Then the preview and the export are identical.

## 5. Where the 3D assets come from

- Model and rig characters in **Blender** (free), export **glTF binary (`.glb`)**. glTF is the format Three.js handles best.
- Ready rigs and motion: Mixamo (auto-rig + motion library, FBX → convert to glb in Blender), Sketchfab / Poly Haven (models, textures, HDRIs, check licences).
- Keep everything reusable in `library/` so each new short starts with your existing cast and props.

## Sources

- ElevenLabs, Create speech with timing: https://elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps
- ElevenLabs, Stream speech with timing: https://elevenlabs.io/docs/api-reference/text-to-speech/stream-with-timestamps
- ElevenLabs, Text to dialogue with timestamps: https://elevenlabs.io/docs/api-reference/text-to-dialogue/convert-with-timestamps
- ElevenLabs forced alignment (fal.ai): https://fal.ai/models/fal-ai/elevenlabs/forced-alignment/api
- Lip sync in Three.js guide: https://www.abratabia.com/ai-talking-characters/lip-sync-in-threejs.php
- three.js forum, lip sync on a 3D head: https://discourse.threejs.org/t/add-lip-sync-to-existing-3d-model-of-head/49943
- three.js forum, animating lips of a talking head: https://discourse.threejs.org/t/advice-for-animating-lips-of-3d-talking-head/10618
- three.js forum, facial morphs on a SkinnedMesh: https://discourse.threejs.org/t/facial-morphs-on-a-skinnedmesh-character/27606
- three.js forum, export animations to video: https://discourse.threejs.org/t/export-animations-to-videos/35917/2
- three.js forum, WebCodecs glitch frames with post-processing: https://discourse.threejs.org/t/random-single-frame-pixel-artifacts-in-webcodecs-export-from-effectcomposer-meshphysicalmaterial-transmission/91369
- CCapture + three.js gist: https://gist.github.com/cecilemuller/938fc0a138a9c0000a0a58097782145e
- MDN, Using the WebCodecs API: https://developer.mozilla.org/en-US/docs/Web/API/WebCodecs_API/Using_the_WebCodecs_API
- Rhubarb Lip Sync: https://github.com/DanielSWolf/rhubarb-lip-sync
