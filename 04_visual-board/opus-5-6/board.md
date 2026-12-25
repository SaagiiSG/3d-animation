---
title: Opus 5.6 — Кодын үер
status: approved
approved: 2026-12-25
---
# Visual board: Opus 5.6 — Кодын үер

Draft from the look test (`03_storyboard/opus-5-6/lookdev-toy-blobs.png`). Change anything: this page is where your style gets locked.
Put images in `references/` next to this file. Shared style refs live in `04_visual-board/references/`.

## Palette
| Role | Colour | Used for |
|------|--------|----------|
| Night room | `#14121c` | background, fog |
| Floor / shadows | `#221e2c` | |
| OPUS core | `#ffd6a8` | orb body |
| OPUS glow | `#ffb36b` | halo, its light, warm = "the solution" |
| Code / screen | `#7fe3ff` | laptop glow, code blocks, scan beam: cold = "the problem" |
| DEV hoodie | `#7f9cc9` | |
| DEV skin | `#f1c9a5` | |
| Accent | `#e8604c` | the coffee mug: the only red, so the eye finds it in shot 01 |

Colour story: the room starts cold blue (code chaos). Every time OPUS fixes something, warm orange takes over more of the frame. The last shot is the warmest.

## Style rules
- **Shapes:** everything is round and soft. No sharp corners except the code blocks (chaos = sharp, order = round).
- **Materials:** soft plastic toys. Matte for DEV and the room, glossy and self-lit for OPUS, flat glowing faces on the code blocks.
- **Lighting:** dark room, practical lights only: the laptop (cold, from below) and OPUS (warm, from above). Blue rim light from behind to separate characters from the dark.
- **Camera:** handheld-feeling shake only in the hook (shots 02–05). Everything after is smooth. Snap zooms for jokes (shots 05, 07, 13).
- **Faces:** big simple eyes, no noses. Emotion mostly through eyelids and pupils.
- **Timing:** hits land on the cut. Hold 0.3–0.5s of silence after a punchline before the next line.

## Open issues from the look test
- [x] OPUS smug: darker lids with an ink edge, half-shut and tilted, off-centre mouth. ![](references/lookdev-faces.png)
- [x] DEV tired: bags moved below the glasses, heavy lids. Every character now has `setLids`, `setTilt`, `setBlink`, `look`, `setMouth` for acting.
- [ ] Code blocks don't exist yet: glowing cubes with code-ish lines on their faces, maybe 300–800 of them using instancing. This is the hardest effect in the film.
- [ ] Napkin sketch texture (shot 12): needs a drawing. Your hand-drawn one would be best.
- [ ] Title card style (shot 22).

## Assets needed
| Asset | Where | Have it? |
|-------|-------|----------|
| OPUS (orb) | library/characters/toy-blobs.js `makeOrb` | yes (placeholder look) |
| DEV (toy blob) | library/characters/toy-blobs.js `makeDev` | yes (placeholder look) |
| Desk, laptop, mug | built in scene code | yes (from look test) |
| Code blocks (instanced) | scene code | no |
| Laptop screen bulge + crack | scene code (vertex displacement + crack texture) | no |
| Chair (shot 15) | scene code or library/models/chair.glb | no |
| Napkin texture | library/textures/napkin-sketch.png | no |
| Font for title card | library/ | no |

## References to add (your call)
Drop 3–6 images in `references/`: toy-figure lighting you like, a vertical short whose pacing you like, any 3D style you want this to feel like.
