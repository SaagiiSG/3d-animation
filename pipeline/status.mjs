// npm run status [-- <slug>]   shows every project and where it is paused.
import fs from 'node:fs';
import { STAGES, abs, stageStatus } from './lib/project.mjs';

const slugs = process.argv[2] ? [process.argv[2]] :
  fs.readdirSync(abs('01_scripts-raw')).filter(f => f.endsWith('.md') && f !== 'README.md').map(f => f.slice(0, -3));
if (!slugs.length) console.log('No projects yet. Start one:  npm run new -- my-first-short');
const icon = { approved: '[x]', review: '[?]', draft: '[ ]', missing: ' - ' };
for (const slug of slugs) {
  console.log(`\n${slug}`);
  let next = null;
  for (const s of STAGES) {
    const st = stageStatus(slug, s.key);
    if (!next && st !== 'approved') next = s;
    console.log(`  ${icon[st] || '[ ]'} ${s.label.padEnd(16)} ${st.padEnd(9)} ${s.file(slug)}`);
  }
  console.log(next ? `  -> paused at: ${next.label}` : '  -> done');
}
