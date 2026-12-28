/* npm run build. Puts everything from content/ into one file, dist/pack.js. The Workshop and the game read that file. */
const fs = require('fs'), path = require('path');
const { readAll, english } = require('./check.js');
const { pack, problems } = readAll();
if (problems.length) {
  for (const [where, text] of problems) console.error(`  ✗ ${where}: ${text}`);
  process.exit(1);
}
const people = Object.create(null);
for (const [folder, list] of Object.entries(pack)) for (const o of list) for (const p of [].concat(o.by)) (people[p] ||= []).push(folder === 'languages' ? `${o.name} translation` : o.name);
pack.english = english;
pack.people = people;
const out = path.join(__dirname, '..', 'dist');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'pack.js'), `/* Made by tools/build.js. Do not edit. */\nconst PACK = ${JSON.stringify(pack)};\n`);
console.log(`  ✓ dist/pack.js. Made by: ${Object.keys(people).join(', ')}`);
