# 05 · Voice (ElevenLabs)

1. Put your API key in `.env` (copy `.env.example`).
2. Map every character name to a voice in `voices.json`.
3. `npm run voice -- <slug>`

For each dialogue line you get:
- `line-001.mp3` — the take
- `line-001.alignment.json` — ElevenLabs per-character timing
- `line-001.visemes.json` — mouth shapes derived from that timing
- `manifest.json` — the timeline (when each line starts and ends)

Redo one bad take: `npm run voice -- <slug> --line 2`. Test without spending credits: `--mock` (silent audio, fake timing).

**Pause point:** listen, then `npm run approve -- <slug> voice`. That creates the scene files.
