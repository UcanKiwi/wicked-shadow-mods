/* npm test. Reads every file in content/ and says in plain words what is wrong with it. */
const fs = require('fs'), path = require('path');
const { check } = require('../engine/rules.js');
const { MOVES, MOVES_ABOUT } = require('../engine/moves.js');
const powers = require('../engine/powers.js');

const root = path.join(__dirname, '..', 'content');
const english = JSON.parse(fs.readFileSync(path.join(root, 'languages', 'english.json'), 'utf8'));
const tools = { MOVES, english, ...powers };
const KINDS = { enemies: 'enemy', cards: 'card', languages: 'language' };

/* Reads everything. Returns the good files and the list of problems. */
function readAll() {
  const pack = { enemies: [], cards: [], languages: [] }, problems = [], seen = {};
  for (const [folder, kind] of Object.entries(KINDS)) {
    for (const file of fs.readdirSync(path.join(root, folder)).sort()) {
      if (file === 'english.json' || file.startsWith('.')) continue;
      const where = `content/${folder}/${file}`;
      if (!file.endsWith('.json')) { problems.push([where, 'only .json files belong here']); continue; }
      let o;
      try { o = JSON.parse(fs.readFileSync(path.join(root, folder, file), 'utf8')); } catch (e) {
        problems.push([where, `this is not valid JSON: ${e.message}`]);
        continue;
      }
      const own = check(o, kind, tools);
      if (o && o.id && file !== `${o.id}.json`) own.push(`the file has to be called ${o.id}.json, like its id`);
      const key = kind + o?.id;
      if (seen[key]) own.push(`the id ${o.id} is already used by ${seen[key]}`);
      seen[key] = where;
      if (own.length) own.forEach(text => problems.push([where, text])); else pack[folder].push(o);
    }
  }
  for (const k in MOVES) if (!MOVES_ABOUT[k]) problems.push(['engine/moves.js', `${k} needs a line in MOVES_ABOUT`]);
  for (const k in powers.ACTIONS) if (!powers.ACTIONS_ABOUT[k]) problems.push(['engine/powers.js', `${k} needs a line in ACTIONS_ABOUT`]);
  problems.push(...tryMoves());
  return { pack, problems };
}

/* Every move walks for a minute. It must never return nonsense, and it must reach a player who stands still. */
function tryMoves() {
  const problems = [];
  for (const [name, move] of Object.entries(MOVES)) {
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const m = { x: 160, y: 0, dx: 0, dy: 0, mem: {} };
    let near = Infinity, bad = false;
    for (let time = 0; time < 60 && !bad; time += 1 / 60) {
      const d = Math.hypot(m.x, m.y) || 1;
      near = Math.min(near, d);
      const v = move(m, { dx: -m.x / d, dy: -m.y / d, d, lit: d < 60 ? 0.6 : 0.1, dt: 1 / 60, time, rnd });
      bad = ![v, m.dx, m.dy].every(Number.isFinite) || v < 0 || v > 3;
      m.x += m.dx * 30 * v / 60;
      m.y += m.dy * 30 * v / 60;
    }
    if (bad) problems.push(['engine/moves.js', `${name} has to return a speed from 0 to 3 and set m.dx and m.dy to numbers`]);
    else if (near > 30) problems.push(['engine/moves.js', `${name} never reaches a player who stands still. The closest was ${Math.round(near)} pixels`]);
  }
  return problems;
}

if (require.main === module) {
  const { pack, problems } = readAll();
  for (const [where, text] of problems) {
    console.log(`  ✗ ${where}: ${text}`);
    if (process.env.GITHUB_ACTIONS) console.log(`::error file=${where}::${text}`);
  }
  if (problems.length) {
    console.log(`\n${problems.length} to fix. Stuck? Ask in your pull request.`);
    process.exit(1);
  }
  console.log(`  ✓ ${pack.enemies.length} enemies, ${pack.cards.length} cards, ${pack.languages.length} languages. Everything is fine.`);
}
module.exports = { readAll, english };
