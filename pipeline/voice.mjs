// npm run voice -- <slug> [--line N] [--mock]
// Reads the approved script, voices every dialogue line with ElevenLabs (with timestamps),
// and writes mp3 + alignment + visemes per line, plus a manifest with the timeline.
//   --line N  re-do only line N (keeps the rest)  -- use it when one take sounds off
//   --mock    no API call: silent audio + fake timings, to test the pipeline without credits
import fs from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';

// Node's built-in fetch ignores HTTPS_PROXY unless NODE_USE_ENV_PROXY=1 is set at startup.
// Behind a proxy (e.g. Claude Code cloud sessions) re-run this script with it on.
if ((process.env.HTTPS_PROXY || process.env.https_proxy) && !process.env.NODE_USE_ENV_PROXY) {
  const r = spawnSync(process.execPath, ['--disable-warning=UNDICI-EHPA', ...process.argv.slice(1)],
    { stdio: 'inherit', env: { ...process.env, NODE_USE_ENV_PROXY: '1' } });
  process.exit(r.status ?? 1);
}
import { abs, stage, slugArg, requireApproved, parseFrontmatter, loadEnv } from './lib/project.mjs';
import { parseScript } from './lib/script-parser.mjs';
import { alignmentToVisemes } from './lib/visemes.mjs';

loadEnv();
const slug = slugArg();
const args = process.argv.slice(3);
const mock = args.includes('--mock');
const onlyLine = args.includes('--line') ? Number(args[args.indexOf('--line') + 1]) : null;
const GAP = 0.35; // seconds of silence between lines

requireApproved(slug, 'visual');

const { data: meta, body } = parseFrontmatter(fs.readFileSync(abs(stage('approved').file(slug)), 'utf8'));
const lines = parseScript(body);
if (!lines.length) { console.error('No dialogue lines found. Lines look like  NAME: text'); process.exit(1); }

const castFile = abs('05_voice/voices.json');
const cast = JSON.parse(fs.readFileSync(castFile, 'utf8')).cast;
const missing = [...new Set(lines.map(l => l.character))].filter(c => !cast[c]?.voice_id && !mock);
if (missing.length) {
  console.error(`No voice_id in 05_voice/voices.json for: ${missing.join(', ')}`);
  console.error('Find voice IDs in the ElevenLabs Voice Library (or GET /v1/voices).');
  process.exit(1);
}

const key = process.env.ELEVENLABS_API_KEY;
if (!mock && !key) { console.error('Set ELEVENLABS_API_KEY in .env (see .env.example), or use --mock.'); process.exit(1); }
// Per-script settings in the approved script's frontmatter win over .env:
//   voice_model: eleven_v4     lang: mn
const model = meta.voice_model || process.env.ELEVENLABS_MODEL_ID || 'eleven_multilingual_v2';
const lang = meta.lang || null;

const dir = abs(`05_voice/${slug}`);
fs.mkdirSync(dir, { recursive: true });
const manifestPath = `${dir}/manifest.json`;
const old = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : null;

async function tts(line) {
  const c = cast[line.character] || {};
  // The direction "(whispering)" is passed to eleven_v3 as an audio tag; other models ignore it.
  const text = model === 'eleven_v3' && line.direction ? `[${line.direction}] ${line.text}` : line.text;
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${c.voice_id}/with-timestamps?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, model_id: model, voice_settings: c.voice_settings, ...(lang && { language_code: lang }) }),
  });
  if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${await res.text()}`);
  const j = await res.json();
  return { audio: Buffer.from(j.audio_base64, 'base64'), alignment: j.alignment || j.normalized_alignment };
}

function fake(line) {
  const chars = [...line.text], per = 0.065;
  const alignment = {
    characters: chars,
    character_start_times_seconds: chars.map((_, i) => +(i * per).toFixed(3)),
    character_end_times_seconds: chars.map((_, i) => +((i + 1) * per).toFixed(3)),
  };
  const dur = chars.length * per;
  const tmp = `${dir}/_mock.mp3`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-t', String(dur), tmp]);
  const audio = fs.readFileSync(tmp); fs.unlinkSync(tmp);
  return { audio, alignment };
}

const entries = [];
let t = 0.5; // small lead-in
for (let i = 0; i < lines.length; i++) {
  const n = i + 1, id = `line-${String(n).padStart(3, '0')}`;
  const line = lines[i];
  const reuse = onlyLine !== null && n !== onlyLine && old?.lines?.[i]?.text === line.text && fs.existsSync(`${dir}/${id}.mp3`);
  let alignment;
  if (reuse) {
    alignment = JSON.parse(fs.readFileSync(`${dir}/${id}.alignment.json`, 'utf8'));
  } else {
    process.stdout.write(`  ${id} ${line.character}: ${line.text.slice(0, 50)} ... `);
    const r = mock ? fake(line) : await tts(line);
    alignment = r.alignment;
    fs.writeFileSync(`${dir}/${id}.mp3`, r.audio);
    fs.writeFileSync(`${dir}/${id}.alignment.json`, JSON.stringify(alignment));
    fs.writeFileSync(`${dir}/${id}.visemes.json`, JSON.stringify(alignmentToVisemes(alignment)));
    console.log('ok');
  }
  const dur = alignment.character_end_times_seconds.at(-1);
  t += line.pauseBefore || 0;
  entries.push({ id, ...line, audio: `${id}.mp3`, visemes: `${id}.visemes.json`, start: +t.toFixed(3), end: +(t + dur).toFixed(3) });
  t += dur + GAP;
}

const manifest = { status: 'review', mock, model: mock ? 'mock' : model, lang, duration: +(t + Number(meta.voice_tail || 0.5)).toFixed(3), lines: entries };
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
console.log(`\nWrote 05_voice/${slug}/ (${entries.length} lines, ${manifest.duration}s).`);
console.log(`Listen to the takes. Redo one with  npm run voice -- ${slug} --line N`);
console.log(`Happy?  npm run approve -- ${slug} voice`);
