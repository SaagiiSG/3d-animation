// npm run approve -- <slug> <stage>
// You run this after you've checked a stage. It marks it approved and sets up the next stage.
import fs from 'node:fs';
import { STAGES, abs, stage, slugArg, stageStatus, requireApproved, setFrontmatter, parseFrontmatter } from './lib/project.mjs';
import { fromTemplate } from './lib/scaffold.mjs';

const slug = slugArg();
const key = process.argv[3];
if (!stage(key)) { console.error(`Stage must be one of: ${STAGES.map(s => s.key).join(', ')}`); process.exit(1); }
const s = stage(key);
if (s.needs) requireApproved(slug, s.needs);
if (stageStatus(slug, key) === 'missing') { console.error(`Nothing to approve: ${s.file(slug)} does not exist.`); process.exit(1); }

const file = abs(s.file(slug));
const stamp = new Date().toISOString().slice(0, 10);
// Use the script's own title for every later template; fall back to the slug.
const scriptFile = abs(stage('raw').file(slug));
const title = (fs.existsSync(scriptFile) && parseFrontmatter(fs.readFileSync(scriptFile, 'utf8')).data.title) || slug.replace(/-/g, ' ');

if (file.endsWith('.json')) {
  const j = JSON.parse(fs.readFileSync(file, 'utf8'));
  j.status = 'approved'; j.approved = stamp;
  fs.writeFileSync(file, JSON.stringify(j, null, 2));
} else {
  fs.writeFileSync(file, setFrontmatter(fs.readFileSync(file, 'utf8'), { status: 'approved', approved: stamp }));
}
console.log(`Approved: ${s.label} (${s.file(slug)})`);

// Set up what comes next.
const vars = { TITLE: title, SLUG: slug };
switch (key) {
  case 'raw': {
    const dest = abs(stage('approved').file(slug));
    if (fs.existsSync(dest)) { console.log('  approved copy already exists, not overwriting'); }
    else { fs.copyFileSync(file, dest); console.log(`  copied to ${stage('approved').file(slug)}`); }
    fromTemplate('storyboard.md', stage('storyboard').file(slug), vars);
    console.log(`\nNext: draw the storyboard, then  npm run approve -- ${slug} storyboard`);
    break;
  }
  case 'approved':
    fromTemplate('storyboard.md', stage('storyboard').file(slug), vars);
    break;
  case 'storyboard':
    fromTemplate('visual-board.md', stage('visual').file(slug), vars);
    fs.mkdirSync(abs(`04_visual-board/${slug}/references`), { recursive: true });
    console.log(`\nNext: fill the visual board + references, then  npm run approve -- ${slug} visual`);
    break;
  case 'visual':
    console.log(`\nNext: cast voices in 05_voice/voices.json, then  npm run voice -- ${slug}`);
    break;
  case 'voice':
    fromTemplate('scene.md', stage('scene').file(slug), vars);
    fromTemplate('scene.js', `06_scenes/${slug}/scene.js`, vars);
    console.log(`\nNext: npm run dev  and open /viewer/?project=${slug}. Build the scene, then  npm run approve -- ${slug} scene`);
    break;
  case 'scene':
    console.log(`\nNext: npm run export -- ${slug}`);
    break;
  case 'export':
    console.log('\nShipped.');
}
