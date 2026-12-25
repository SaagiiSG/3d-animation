import fs from 'node:fs';
import path from 'node:path';
import { ROOT, abs } from './project.mjs';

export function fromTemplate(name, dest, vars) {
  const out = abs(dest);
  if (fs.existsSync(out)) { console.log(`  exists, left alone: ${dest}`); return; }
  fs.mkdirSync(path.dirname(out), { recursive: true });
  let text = fs.readFileSync(path.join(ROOT, 'pipeline/templates', name), 'utf8');
  for (const [k, v] of Object.entries(vars)) text = text.replaceAll(`{{${k}}}`, v);
  fs.writeFileSync(out, text);
  console.log(`  created ${dest}`);
}
