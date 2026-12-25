// npm run export -- <slug> [--fps 24] [--w 1920 --h 1080] [--preview]
// Renders the scene frame by frame in a headless browser (no dropped frames), pipes PNGs into
// ffmpeg, and mixes in every voice line at its timeline position.
//   --preview  960x540 @ 12fps, fast check before a full render
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { ROOT, abs, slugArg, requireApproved, parseFrontmatter } from './lib/project.mjs';

const slug = slugArg();
const a = process.argv.slice(3);
const opt = (k, d) => (a.includes(`--${k}`) ? a[a.indexOf(`--${k}`) + 1] : d);
const preview = a.includes('--preview');
// Frame size comes from the storyboard's "format:" (16:9 default, or 9:16 vertical). --w/--h override.
const sbFile = abs(`03_storyboard/${slug}/storyboard.md`);
const vertical = fs.existsSync(sbFile) && parseFrontmatter(fs.readFileSync(sbFile, 'utf8')).data.format === '9:16';
const [fw, fh] = vertical ? [1080, 1920] : [1920, 1080];
const fps = +opt('fps', preview ? 12 : 24), W = +opt('w', preview ? fw / 2 : fw), H = +opt('h', preview ? fh / 2 : fh);

if (!preview) requireApproved(slug, 'scene'); // full renders only after you sign off the scene
const outDir = abs(`07_exports/${slug}`);
fs.mkdirSync(outDir, { recursive: true });
const out = `${outDir}/${slug}${preview ? '-preview' : ''}.mp4`;

const server = await createServer({ root: ROOT, logLevel: 'error', server: { port: 0, open: false } });
await server.listen();
const url = `${server.resolvedUrls.local[0]}viewer/?project=${slug}&export=1&w=${W}&h=${H}`;

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.on('pageerror', e => console.error('page error:', e.message));
await page.goto(url);
await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
const project = await page.evaluate(() => window.__project);
const frames = Math.ceil(project.duration * fps);

// ffmpeg: video from stdin + one input per voice line, delayed to its start time.
const lines = project.lines.filter(l => fs.existsSync(abs(l.audio)));
const ffArgs = ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-'];
lines.forEach(l => ffArgs.push('-i', abs(l.audio)));
if (lines.length) {
  const delays = lines.map((l, i) => `[${i + 1}:a]adelay=${Math.round(l.start * 1000)}:all=1[a${i}]`).join(';');
  const mix = lines.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${lines.length}:normalize=0[aout]`;
  ffArgs.push('-filter_complex', `${delays};${mix}`, '-map', '0:v', '-map', '[aout]', '-c:a', 'aac', '-b:a', '192k');
}
ffArgs.push('-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', preview ? '28' : '18', '-t', String(project.duration), out);
const ff = spawn('ffmpeg', ffArgs, { stdio: ['pipe', 'inherit', 'inherit'] });
const ffDone = new Promise((res, rej) => ff.on('close', c => (c === 0 ? res() : rej(new Error(`ffmpeg exited ${c}`)))));

console.log(`Rendering ${frames} frames (${W}x${H} @ ${fps}fps, ${project.duration}s)`);
const started = Date.now();
for (let f = 0; f < frames; f++) {
  const dataUrl = await page.evaluate(t => window.__renderAt(t), f / fps);
  const png = Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64');
  if (!ff.stdin.write(png)) await new Promise(r => ff.stdin.once('drain', r));
  if (f % fps === 0) process.stdout.write(`\r  ${f}/${frames}`);
}
ff.stdin.end();
await ffDone;
await browser.close();
await server.close();

if (!preview) {
  fs.writeFileSync(`${outDir}/export.json`, JSON.stringify({ status: 'review', file: `${slug}.mp4`, fps, width: W, height: H, duration: project.duration, rendered: new Date().toISOString() }, null, 2));
}
console.log(`\r  done in ${((Date.now() - started) / 1000).toFixed(1)}s -> ${out.replace(ROOT + '/', '')}`);
if (!preview) console.log(`Watch it. Approve with  npm run approve -- ${slug} export`);
