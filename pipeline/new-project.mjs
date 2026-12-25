// npm run new -- <slug> ["Title"]
import { slugArg } from './lib/project.mjs';
import { fromTemplate } from './lib/scaffold.mjs';

const slug = slugArg();
const title = process.argv[3] || slug.replace(/-/g, ' ');
fromTemplate('raw-script.md', `01_scripts-raw/${slug}.md`, { TITLE: title, DATE: new Date().toISOString().slice(0, 10) });
console.log(`\nWrite your idea/script, then:  npm run approve -- ${slug} raw`);
