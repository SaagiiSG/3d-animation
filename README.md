# 3D Animation Pipeline

Script → storyboard → visual board → ElevenLabs voice → Three.js scene → MP4.
**Every stage stops and waits for you.** Nothing moves forward until you run `approve` on it, so each step gets your eye and your style.

```
01_scripts-raw/          ideas & first drafts
02_scripts-approved/     locked scripts (the only thing the voice step reads)
03_storyboard/<slug>/    shot list + sketches
04_visual-board/         references/ (your global style refs) + <slug>/board.md, <slug>/references/
05_voice/                voices.json (cast) + <slug>/ ElevenLabs takes, timing, mouth shapes
06_scenes/<slug>/        scene.js, the Three.js animation
07_exports/<slug>/       final MP4s
library/                 reusable 3D assets: models, textures, hdri, animations, sfx
pipeline/                the CLI tools + templates
viewer/                  browser preview player (with audio and scrubbing)
docs/RESEARCH.md         how all of this works and why it is built this way
```

## Setup

```bash
npm install
```

```bash
cp .env.example .env
```

Then put your ElevenLabs key in `.env`. You also need `ffmpeg` installed for exports.

In a Claude Code cloud session the key lives in the environment as a network secret (never in the repo):
`.env` holds `ELEVENLABS_API_KEY=proxy-injected` and the proxy swaps in the real key.

## The flow

| # | You do | Command to move on |
|---|--------|--------------------|
| 1 | `npm run new -- my-short "My Short"`, write the idea in `01_scripts-raw/my-short.md` | `npm run approve -- my-short raw` |
| 2 | Sketch shots, fill `03_storyboard/my-short/storyboard.md` | `npm run approve -- my-short storyboard` |
| 3 | Palette, style rules, refs in `04_visual-board/my-short/` | `npm run approve -- my-short visual` |
| 4 | Cast voices in `05_voice/voices.json`, run `npm run voice -- my-short`, listen | `npm run approve -- my-short voice` |
| 5 | `npm run dev`, open `/viewer/?project=my-short`, animate in `06_scenes/my-short/scene.js` | `npm run approve -- my-short scene` |
| 6 | `npm run export -- my-short`, watch the MP4 | `npm run approve -- my-short export` |

`npm run status` shows every project and where it is paused.

Try a step out of order and it refuses, e.g. `npm run voice` before the visual board is approved:

```
STOP: "Visual board" for "my-short" is draft, not approved.
```

## Worked example

`example-short` is approved through the voice stage using **mock** (silent) audio, so you can open it in the viewer right away
and see the lip sync drive the placeholder characters. Run `npm run voice -- example-short` with a real key to hear it.

## Honest limits

- Lip sync comes from ElevenLabs letter timing mapped to 10 mouth shapes. Good for stylised characters, not film-accurate. For better, run [Rhubarb Lip Sync](https://github.com/DanielSWolf/rhubarb-lip-sync) on the mp3s and swap the visemes file.
- Characters, rigging and modelling still happen in Blender (or similar). Three.js plays and renders them; it is not a modelling tool.
- Export renders on the CPU in headless Chromium. Fine for shorts; heavy scenes with post-processing will be slow. Use `--preview` while iterating.
