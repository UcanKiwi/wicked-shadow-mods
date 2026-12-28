/* Opens the tasks of starter-tasks.json as issues. Run it from the Actions tab ("Open the starter tasks"), once.
   A task whose title already exists is left alone, so running it again does no harm. */
const tasks = require('./starter-tasks.json');
const { GITHUB_TOKEN: token, GITHUB_REPOSITORY: repo } = process.env;
if (!token || !repo) { console.error('This runs on GitHub, in the Actions tab.'); process.exit(1); }
const api = async (path, body) => {
  const r = await fetch(`https://api.github.com/repos/${repo}/${path}`, { method: body ? 'POST' : 'GET', headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' }, body: body && JSON.stringify(body) });
  if (!r.ok && !(r.status === 422 && path === 'labels')) throw Error(`${path}: ${r.status} ${await r.text()}`); // 422: the label is already there
  return r.json();
};
(async () => {
  for (const [name, color] of [['enemy', 'b81f45'], ['card', 'a8700a'], ['language', '0f8fb0'], ['code', '6a3df0'], ['good first issue', '7057ff']]) await api('labels', { name, color });
  const there = new Set();
  for (let page = 1; ; page++) { const list = await api(`issues?state=all&per_page=100&page=${page}`); list.forEach(i => there.add(i.title)); if (list.length < 100) break; }
  for (const t of tasks) {
    if (there.has(t.title)) { console.log('already there:', t.title); continue; }
    await api('issues', t);
    console.log('opened:', t.title);
    await new Promise(r => setTimeout(r, 1500)); // GitHub does not like many at once
  }
})().catch(e => { console.error(e.message); process.exit(1); });
