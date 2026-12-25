// Shared helpers: paths, frontmatter, approval gates.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

// Each stage: where its file lives and which stage must be approved first.
export const STAGES = [
  { key: 'raw',        label: 'Raw script',      file: s => `01_scripts-raw/${s}.md`,             needs: null },
  { key: 'approved',   label: 'Approved script', file: s => `02_scripts-approved/${s}.md`,        needs: 'raw' },
  { key: 'storyboard', label: 'Storyboard',      file: s => `03_storyboard/${s}/storyboard.md`,  needs: 'approved' },
  { key: 'visual',     label: 'Visual board',    file: s => `04_visual-board/${s}/board.md`,     needs: 'storyboard' },
  { key: 'voice',      label: 'Voice (11Labs)',  file: s => `05_voice/${s}/manifest.json`,       needs: 'visual' },
  { key: 'scene',      label: 'Three.js scene',  file: s => `06_scenes/${s}/scene.md`,           needs: 'voice' },
  { key: 'export',     label: 'Export',          file: s => `07_exports/${s}/export.json`,       needs: 'scene' },
];

export const abs = rel => path.join(ROOT, rel);
export const stage = key => STAGES.find(s => s.key === key);

export function parseFrontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  const data = {};
  if (!m) return { data, body: text };
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([\w-]+):\s*(.*)$/);
    if (kv) data[kv[1]] = kv[2].replace(/^["']|["']$/g, '').trim();
  }
  return { data, body: text.slice(m[0].length) };
}

export function setFrontmatter(text, updates) {
  const { data, body } = parseFrontmatter(text);
  Object.assign(data, updates);
  const fm = Object.entries(data).map(([k, v]) => `${k}: ${v}`).join('\n');
  return `---\n${fm}\n---\n${body}`;
}

// Status of a stage for a project: missing | draft | review | approved
export function stageStatus(slug, key) {
  const file = abs(stage(key).file(slug));
  if (!fs.existsSync(file)) return 'missing';
  const text = fs.readFileSync(file, 'utf8');
  if (file.endsWith('.json')) return JSON.parse(text).status || 'draft';
  return parseFrontmatter(text).data.status || 'draft';
}

// The pause point. Refuses to continue unless the previous stage is approved by you.
export function requireApproved(slug, key) {
  const st = stageStatus(slug, key);
  if (st !== 'approved') {
    console.error(`\n  STOP: "${stage(key).label}" for "${slug}" is ${st}, not approved.`);
    console.error(`  Review ${stage(key).file(slug)}, then run:  npm run approve -- ${slug} ${key}\n`);
    process.exit(1);
  }
}

export function slugArg() {
  const slug = process.argv[2];
  if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
    console.error('Usage: give a project slug (lowercase, digits, dashes), e.g. my-first-short');
    process.exit(1);
  }
  return slug;
}

export function loadEnv() {
  const f = abs('.env');
  if (!fs.existsSync(f)) return;
  for (const line of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}
