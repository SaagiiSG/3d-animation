# 06 · Three.js scenes

`06_scenes/<slug>/scene.js` is the animation. It exports `setup()` (build the world once) and `update({ t })`
(pose everything at time `t`). Keep `update` a function of `t` so the export matches what you preview.

Preview with sound: `npm run dev`, open `/viewer/?project=<slug>`. Space = play/pause, drag the bar to scrub.
Quick low-res render: `npm run export -- <slug> --preview`

**Pause point:** `npm run approve -- <slug> scene`. Full-quality export is blocked until then.
