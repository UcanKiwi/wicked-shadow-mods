/* The Workshop page. It only changes one object, `it`: the card, enemy or language you are making. */
const REPO = 'UcanKiwi/wicked-shadow-mods'; // where "Send to GitHub" goes
const $ = id => document.getElementById(id);
const el = (tag, more = {}, ...inside) => { const e = Object.assign(document.createElement(tag), more); e.append(...inside); return e; };
const copyOf = o => JSON.parse(JSON.stringify(o));
const FOLDER = { enemy: 'enemies', card: 'cards', language: 'languages' };
const BASE = typeof PACK === 'undefined' ? { enemies: [], cards: [], languages: [], english: [] } : PACK; // no dist/pack.js yet: run npm run build
const TOOLS = { MOVES, english: BASE.english, STATS, TRIGGERS, ACTIONS, ACTIONS_ABOUT, amount };

const EMPTY = {
  enemy: () => ({ kind: 'enemy', id: 'my-enemy', name: 'My enemy', by: '', text: 'What does it do? Say it in one line.', hp: 4, speed: 30, hurt: 1, size: 7, xp: 2, from: 20, often: 1, moves: 'walk', pal: { k: '#0b0814', a: '#8e8aa0', b: '#57516e', e: '#ff5a4a' }, glow: 'e', fps: 6, walk: [Array(16).fill('.'.repeat(16))] }),
  card: () => ({ kind: 'card', id: 'my-card', name: 'My card', by: '', text: 'Walk {6n}% faster', max: 4, powers: [{ what: 'speed', percent: '6n' }], color: '#14806a', icon: { pal: { k: '#0b0814', a: '#ffe08a', b: '#d99a2e' }, rows: Array(16).fill('.'.repeat(16)) } }),
  language: () => ({ kind: 'language', id: '', name: '', by: '', lines: {} }),
};

let loading = false, kind = 'enemy', it = null, frame = 0, tool = 'draw', letter = 'k', mirror = false, past = [], level = 1;
const store = {
  get(k) { try { return localStorage.getItem('workshop.' + k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('workshop.' + k, v); } catch { /* private window: the draft is only kept while the page is open */ } },
};
const yard = makeYard($('yard'));

/* ---------- The picture ---------- */
const art = () => (kind === 'enemy' ? it.walk : [it.icon.rows]), pal = () => (kind === 'enemy' ? it.pal : it.icon.pal);
const setRows = rows => { if (kind === 'enemy') it.walk[frame] = rows; else it.icon.rows = rows; };
const width = () => art()[0][0].length, height = () => art()[0].length;
function drawGrid() {
  const rows = art()[frame], w = width(), h = height(), z = Math.max(8, Math.floor(352 / Math.max(w, h))), c = $('grid'), q = c.getContext('2d');
  c.width = w * z;
  c.height = h * z;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const col = pal()[rows[y][x]];
    q.fillStyle = col || ((x + y) % 2 ? '#1d1735' : '#221b3d');
    q.fillRect(x * z, y * z, z, z);
    if (col && (it.glow || '').includes(rows[y][x])) { q.fillStyle = '#ffffff90'; q.fillRect(x * z + z / 2 - 1, y * z + z / 2 - 1, 3, 3); } // a dot: this pixel glows
  }
  if (mirror) { q.fillStyle = '#ffd76a80'; q.fillRect(w * z / 2 - 1, 0, 2, h * z); }
}
const dot = (rows, x, y, c) => { if (rows[y] !== undefined && x >= 0 && x < rows[y].length) rows[y] = rows[y].slice(0, x) + c + rows[y].slice(x + 1); };
function touch(e, first) {
  const b = $('grid').getBoundingClientRect(), w = width(), x = Math.floor((e.clientX - b.left) / b.width * w), y = Math.floor((e.clientY - b.top) / b.height * height()), rows = [...art()[frame]], was = rows[y]?.[x];
  if (was === undefined) return;
  if (tool === 'pick') { if (was !== '.') { letter = was; tool = 'draw'; drawTools(); drawPal(); } return; }
  if (first) { past.push(JSON.stringify([frame, art()[frame]])); past = past.slice(-60); }
  const c = tool === 'erase' ? '.' : letter;
  if (tool === 'fill') {
    if (!first || was === c) return;
    const todo = [[x, y]];
    while (todo.length) { const [a, b_] = todo.pop(); if (rows[b_]?.[a] !== was) continue; dot(rows, a, b_, c); todo.push([a + 1, b_], [a - 1, b_], [a, b_ + 1], [a, b_ - 1]); }
  } else { dot(rows, x, y, c); if (mirror) dot(rows, w - 1 - x, y, c); }
  setRows(rows);
  drawGrid();
  changed(false);
}
$('grid').onpointerdown = e => { $('grid').setPointerCapture(e.pointerId); touch(e, true); };
$('grid').onpointermove = e => { if (e.buttons) touch(e, false); };
$('grid').onpointerup = () => changed();
function drawTools() {
  for (const b of $('tools').querySelectorAll('[data-tool]')) b.setAttribute('aria-pressed', b.dataset.tool === tool);
  $('mirror').setAttribute('aria-pressed', mirror);
}
for (const b of $('tools').querySelectorAll('[data-tool]')) b.onclick = () => { tool = b.dataset.tool; drawTools(); };
$('mirror').onclick = () => { mirror = !mirror; drawTools(); drawGrid(); };
$('undo').onclick = () => { const p = past.pop(); if (!p) return; const [f, rows] = JSON.parse(p); if (!art()[f]) return; frame = f; setRows(rows); refresh(); };

function drawPal() {
  const box = $('pal'), all = pal();
  if (!all[letter]) letter = Object.keys(all)[0];
  box.textContent = '';
  for (const k in all) {
    const b = el('button', { className: 'swatch' + ((it.glow || '').includes(k) ? ' glows' : ''), title: `Colour ${k}` }, el('i', { style: `background:${all[k]};--c:${all[k]}` }));
    b.setAttribute('aria-pressed', k === letter);
    b.setAttribute('aria-label', `Colour ${k}`);
    b.onclick = () => { letter = k; if (tool === 'erase') tool = 'draw'; drawTools(); drawPal(); };
    box.append(b);
  }
  if (Object.keys(all).length < 16) {
    const add = el('button', { className: 'quiet', textContent: 'Add colour' });
    add.onclick = () => { letter = [...'abcdefghijklmnopqrstuvwxyzABCDEFGH'].find(c => !(c in all)); all[letter] = '#a57bff'; refresh(); };
    box.append(add);
  }
  const row = el('div', { className: 'colour' }), pick = el('input', { type: 'color', value: all[letter] });
  pick.setAttribute('aria-label', 'Change this colour');
  pick.oninput = () => { all[letter] = pick.value; drawGrid(); changed(false); };
  pick.onchange = () => refresh();
  row.append(pick);
  if (kind === 'enemy') {
    const glow = el('input', { type: 'checkbox', checked: it.glow.includes(letter) });
    glow.onchange = () => { it.glow = glow.checked ? it.glow + letter : it.glow.replace(letter, ''); refresh(); };
    row.append(el('label', {}, glow, ' Glows in the dark'));
  }
  if (Object.keys(all).length > 1) {
    const drop = el('button', { className: 'quiet', textContent: 'Remove colour' }), gone = letter;
    drop.onclick = () => { delete all[gone]; if (it.glow) it.glow = it.glow.replace(gone, ''); art().forEach((rows, i) => { const n = rows.map(r => r.replaceAll(gone, '.')); if (kind === 'enemy') it.walk[i] = n; else it.icon.rows = n; }); refresh(); };
    row.append(drop);
  }
  box.append(row);
}
function drawFrames() {
  const box = $('frames');
  box.textContent = '';
  if (kind !== 'enemy') return;
  it.walk.forEach((rows, i) => {
    const e = paintRows(rows, it.pal), b = el('button', {}, e);
    e.style.width = e.width * 2 + 'px';
    b.setAttribute('aria-pressed', i === frame);
    b.setAttribute('aria-label', `Picture ${i + 1} of the walk`);
    b.onclick = () => { frame = i; drawGrid(); drawFrames(); };
    box.append(b);
  });
  if (it.walk.length < 8) { const b = el('button', { className: 'quiet', textContent: 'Copy picture' }); b.onclick = () => { it.walk.splice(frame + 1, 0, [...it.walk[frame]]); frame++; refresh(); }; box.append(b); }
  if (it.walk.length > 1) { const b = el('button', { className: 'quiet', textContent: 'Remove picture' }); b.onclick = () => { it.walk.splice(frame, 1); frame = Math.max(0, frame - 1); past = []; refresh(); }; box.append(b); }
}
/* A new size keeps the feet on the ground and the middle in the middle */
function resize(w, h) {
  const to = rows => { let r = rows.slice(-h); while (r.length < h) r = ['.'.repeat(width()), ...r]; return r.map(row => { const gap = w - row.length, left = Math.floor(Math.abs(gap) / 2); return gap >= 0 ? '.'.repeat(left) + row + '.'.repeat(gap - left) : row.slice(left, left + w); }); };
  if (kind === 'enemy') it.walk = it.walk.map(to); else it.icon.rows = to(it.icon.rows);
  past = [];
  refresh();
}
for (const id of ['wide', 'high']) $(id).onchange = () => { const [a, b] = kind === 'enemy' ? [5, 32] : [12, 24], v = Math.max(a, Math.min(b, Math.round(+$(id).value) || a)); if (id === 'wide') resize(v, height()); else resize(width(), v); };

/* ---------- The form ---------- */
const slug = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^[-0-9]+|-+$/g, '').slice(0, 24);
function field(name, input, hint, out) { return el('label', { className: 'field' }, el('span', {}, name, ...(out ? [out] : [])), input, ...(hint ? [el('small', {}, hint)] : [])); }
function textField(name, o, key, hint, then) {
  const i = el('input', { type: 'text', value: o[key] ?? '' });
  i.oninput = () => { o[key] = i.value; then?.(i.value); changed(); };
  return field(name, i, hint);
}
function slider(name, key, step, hint, unit = '') {
  const [min, max] = LIMITS[key], out = el('output', {}, (it[key] ?? 0) + unit), i = el('input', { type: 'range', min, max, step, value: it[key] ?? 0 });
  i.oninput = () => { it[key] = +i.value; if (key === 'flies' && !it.flies) delete it.flies; out.textContent = i.value + unit; changed(); };
  return field(name, i, hint, out);
}
function choice(name, options, value, use, hint) {
  const s = el('select', {}, ...options.map(([v, text]) => el('option', { value: v, textContent: text, selected: v === value })));
  s.onchange = () => use(s.value);
  return field(name, s, hint);
}
function drawForm() {
  const f = $('form');
  f.textContent = '';
  f.append(textField('Name', it, 'name', '', v => { it.id = slug(v); }), textField(kind === 'card' ? 'Text on the card' : 'One line about it', it, 'text', kind === 'card' ? 'n is the level of the card: {6n} becomes 6, 12, 18. {30-4n} becomes 26, 22, 18.' : ''));
  if (kind === 'enemy') {
    f.append(
      choice('How it walks', Object.keys(MOVES).map(k => [k, MOVES_ABOUT[k] || k]), it.moves, v => { it.moves = v; changed(); }),
      el('div', { className: 'pair' },
        slider('Hits it can take', 'hp', 0.5), slider('Speed', 'speed', 1), slider('Hearts it takes', 'hurt', 1), slider('Body size', 'size', 1),
        slider('Sparks it drops', 'xp', 1), slider('Flies this high', 'flies', 1), slider('Comes after', 'from', 1, '', ' s'), slider('How often', 'often', 0.1), slider('Pictures per second', 'fps', 1)),
    );
    return;
  }
  const max = el('input', { type: 'number', min: 1, max: 6, value: it.max }), col = el('input', { type: 'color', value: it.color });
  max.oninput = () => { it.max = Math.round(+max.value); level = Math.min(level, it.max || 1); changed(); drawLevels(); };
  col.oninput = () => { it.color = col.value; changed(); };
  f.append(el('div', { className: 'pair' }, field('Highest level', max), field('Colour behind it', col)));
  it.powers.forEach((p, i) => f.append(powerForm(p, i)));
  if (it.powers.length < 2) { const b = el('button', { className: 'quiet', textContent: 'Add a second power' }); b.onclick = () => { it.powers.push({ what: 'speed', percent: '-3n' }); refresh(); }; f.append(b); }
}
const num = v => (v.trim() !== '' && !Number.isNaN(+v) ? +v : v);
function powerForm(p, i) {
  const box = el('div', { className: 'power' }, el('h2', {}, it.powers.length > 1 ? `Power ${i + 1}` : 'Its power')), swap = o => { it.powers[i] = o; refresh(); };
  const number = (name, key, hint) => { const e = el('input', { type: 'text', value: p[key] ?? '' }); e.oninput = () => { p[key] = num(e.value); changed(); }; return field(name, e, hint); };
  box.append(choice('Kind', [['on', 'Always on'], ['when', 'Something happens']], p.what !== undefined ? 'on' : 'when', v => swap(v === 'on' ? { what: 'speed', percent: '6n' } : { when: 'kills', every: '30-3n', do: 'push', size: '40+8n', strength: 2 })));
  if (p.what !== undefined) box.append(choice('It changes', Object.keys(STATS).map(k => [k, STATS[k].about]), p.what, v => { p.what = v; refresh(); }), number('By how many percent', 'percent', `From ${STATS[p.what]?.least} to ${STATS[p.what]?.most} at the highest level. Less than 0 is a price to pay.`));
  else {
    const a = ACTIONS_ABOUT[p.do] || {};
    box.append(choice('When', Object.keys(TRIGGERS).map(k => [k, TRIGGERS[k].about]), p.when, v => { p.when = v; refresh(); }), number('How many', 'every', 'Smaller comes more often'),
      choice('Then', Object.keys(ACTIONS_ABOUT).map(k => [k, ACTIONS_ABOUT[k].about]), p.do, v => { const b = ACTIONS_ABOUT[v], o = { when: p.when, every: p.every, do: v }; if (b.size) o.size = p.size ?? '40+5n'; if (b.strength) o.strength = p.strength ?? 2; swap(o); }));
    if (a.size) box.append(number('Size in pixels', 'size', `${a.size} at most`));
    if (a.strength) box.append(number('Strength', 'strength', `${a.strength} at most`));
  }
  if (it.powers.length > 1) { const b = el('button', { className: 'quiet', textContent: 'Remove this power' }); b.onclick = () => { it.powers.splice(i, 1); refresh(); }; box.append(b); }
  return box;
}

/* ---------- Trying it ---------- */
function drawLights() {
  const box = $('lights');
  box.textContent = '';
  box.style.display = kind === 'card' ? 'block' : '';
  if (kind === 'card') {
    const e = paintRows(it.icon.rows, it.icon.pal), side = el('div', {}, e), c = el('div', { className: 'cardface' }, side, el('p', { style: 'margin:0' }, el('b', {}, it.name), cardText(it.text, level)));
    side.style.setProperty('--c', it.color);
    e.style.width = e.width * 4 + 'px';
    box.append(c);
    return;
  }
  ['Dark', 'Dim', 'Half lit', 'Lit'].forEach((name, look) => { const e = paintRows(it.walk[frame], it.pal, it.glow, look); e.style.width = Math.min(3, 84 / e.width) * e.width + 'px'; box.append(el('figure', {}, e, el('figcaption', {}, name))); });
}
function drawLevels() {
  const box = $('levels');
  box.textContent = '';
  if (kind !== 'card') return;
  for (let n = 1; n <= Math.min(6, it.max || 1); n++) { const b = el('button', { textContent: `Level ${n}` }); b.setAttribute('aria-pressed', n === level); if (n === level) b.style.borderColor = 'var(--lamp)'; b.onclick = () => { level = n; changed(); drawLevels(); }; box.append(b); }
}
function putYard(ok) {
  if (kind === 'language') return;
  if (kind === 'enemy') yard.put(it.walk.flat().some(r => /[^.]/.test(r)) ? [copyOf(it)] : [], [], {});
  else yard.put(BASE.enemies, ok ? [copyOf(it)] : [], { [it.id]: level });
}
$('go').onclick = () => {
  if (yard.running) { yard.stop(); $('go').textContent = 'Go on'; return; }
  yard.start();
  $('go').textContent = 'Stop';
  $('yard').focus({ preventScroll: true });
};
yard.onframe(o => { $('yardnote').textContent = o.error ? `The code stopped: ${o.error}` : `${o.kills} kills, ${'♥'.repeat(Math.max(0, o.hearts))}. Stand near a lamp so that your shadow falls on them.`; if (o.error) $('go').textContent = 'Try it'; });

/* ---------- Languages ---------- */
function drawWords() {
  const box = $('words'), top_ = el('div', { className: 'top' }), body = el('tbody'), bar = el('progress', { max: BASE.english.length }), note = el('span');
  const count = () => { const n = BASE.english.filter(en => it.lines[en]?.trim()).length; bar.value = n; note.textContent = `${n} of ${BASE.english.length} lines`; };
  box.textContent = '';
  const own = (name, key, hint) => { const i = el('input', { type: 'text', value: it[key], placeholder: hint }); i.oninput = () => { it[key] = i.value.trim(); changed(); }; return el('label', {}, name, i); };
  top_.append(own('Name of the language', 'name', 'Polski'), own('Short code', 'id', 'pl'), el('label', {}, note, bar));
  for (const en of BASE.english) {
    const t = el('textarea', { value: it.lines[en] || '', rows: Math.max(1, Math.ceil(en.length / 55)) });
    t.setAttribute('aria-label', en);
    t.oninput = () => { if (t.value.trim()) it.lines[en] = t.value.replace(/\n/g, ' '); else delete it.lines[en]; count(); changed(); };
    body.append(el('tr', {}, el('td', {}, en), el('td', {}, t)));
  }
  count();
  box.append(top_, el('p', { className: 'hint' }, 'Translate the way a person would say it. Buttons should stay short. Lines you leave empty stay English in the game.'), el('table', {}, body));
}

/* ---------- The file ---------- */
function file() {
  const o = copyOf(it), me = $('by').value.trim();
  if (kind === 'language') {
    o.by = [...new Set([...[].concat(it.by || []).filter(Boolean), me].filter(Boolean))];
    o.lines = Object.fromEntries(BASE.english.filter(en => it.lines[en]?.trim()).map(en => [en, it.lines[en].trim()]));
  } else o.by = me;
  return o;
}
const asText = o => JSON.stringify(o, null, 2) + '\n';
/* save = false while the mouse is still drawing */
function changed(save = true) {
  const o = file(), list = check(o, kind, TOOLS), known = BASE[FOLDER[kind]].find(v => v.id === o.id), box = $('state');
  if (known && kind !== 'language' && known.by !== o.by) list.push(`This one was made by ${known.by}. Change the name and the picture to make it yours`);
  box.className = list.length ? 'bad' : 'good';
  box.textContent = '';
  if (list.length) box.append(el('ul', {}, ...list.map(text => el('li', {}, text)))); else {
    box.textContent = known ? 'Ready. This changes a file that is already there.' : 'Ready to send.';
    if (!store.get('sent')) box.append(' First time? ', el('a', { href: `https://github.com/${REPO}/fork`, target: '_blank', rel: 'noopener', textContent: 'Make your own copy on GitHub' }), ' (press "Create fork"), then come back here and press "Send to GitHub".');
  }
  $('send').disabled = $('copy').disabled = list.length > 0;
  if (kind !== 'language') { drawLights(); putYard(check({ ...o, by: 'x' }, kind, TOOLS).length === 0); }
  if (save && !loading) store.set('draft.' + kind, JSON.stringify(it)); // an example you only look at does not replace your draft
}
function refresh() {
  frame = kind === 'enemy' ? Math.min(frame, it.walk.length - 1) : 0;
  $('wide').value = width();
  $('high').value = height();
  drawTools(); drawPal(); drawGrid(); drawFrames(); drawForm(); drawLevels(); changed();
}
async function toClipboard(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const t = el('textarea', { value: text }); document.body.append(t); t.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch { /* then he copies it by hand */ } t.remove(); return ok;
  }
}
$('copy').onclick = async () => { const ok = await toClipboard(asText(file())); $('state').textContent = ok ? `Copied. It belongs in content/${FOLDER[kind]}/${it.id}.json` : 'This browser does not let me copy. Use "Send to GitHub".'; };
$('send').onclick = async () => {
  const o = file(), text = asText(o), folder = `content/${FOLDER[kind]}`, there = BASE[FOLDER[kind]].some(v => v.id === o.id);
  const short = `https://github.com/${REPO}/${there ? `edit/main/${folder}/${o.id}.json` : `new/main/${folder}?filename=${o.id}.json`}`, long = `${short}&value=${encodeURIComponent(text)}`;
  if (!there && long.length < 7500) { window.open(long, '_blank', 'noopener'); $('state').textContent = 'GitHub is open in a new tab. Press "Commit changes", "Propose changes", then "Create pull request" twice. It is only sent after the last one.'; store.set('sent', '1'); return; }
  const ok = await toClipboard(text);
  window.open(short, '_blank', 'noopener');
  $('state').textContent = ok ? `Your file is copied. ${there ? 'Replace everything in' : 'Paste it into'} the big box on GitHub, then press "Commit changes", "Propose changes" and "Create pull request" twice.` : 'Copy did not work here. Press "Copy file", then paste it on GitHub.';
};
$('by').value = store.get('by') || '';
$('by').oninput = () => { store.set('by', $('by').value.trim()); changed(); };

/* ---------- Choosing what to make ---------- */
function load(o) {
  it = o; frame = 0; level = 1; past = []; letter = kind === 'language' ? '' : Object.keys(pal())[0];
  $('maker').hidden = kind === 'language';
  $('words').hidden = kind !== 'language';
  loading = true;
  try { if (kind === 'language') { drawWords(); changed(); } else { yard.reset(); refresh(); } } finally { loading = false; }
}
function lastDraft() { try { return JSON.parse(store.get('draft.' + kind)); } catch { return null; } } // a broken draft counts as none
function choose(k) {
  kind = k;
  yard.stop();
  $('go').textContent = 'Try it';
  for (const b of document.querySelectorAll('[data-kind]')) b.setAttribute('aria-selected', b.dataset.kind === k);
  const list = BASE[FOLDER[k]], s = $('from');
  s.textContent = '';
  s.append(el('option', { value: '', textContent: 'Your last draft' }), ...list.map(o => el('option', { value: o.id, textContent: o.name })));
  const draft = lastDraft();
  if (!draft && k !== 'language' && list[0]) s.value = list[0].id;
  try { load(draft || (k === 'language' ? EMPTY.language() : copyOf(list[0] || EMPTY[k]()))); } catch { load(EMPTY[k]()); }
  store.set('kind', k);
}
$('from').onchange = () => { const id = $('from').value, o = id ? BASE[FOLDER[kind]].find(v => v.id === id) : lastDraft() || EMPTY[kind](); if (o) load(copyOf(o)); };
$('fresh').onclick = () => { $('from').value = ''; load(EMPTY[kind]()); };
for (const b of document.querySelectorAll('[data-kind]')) b.onclick = () => choose(b.dataset.kind);
choose(FOLDER[store.get('kind')] ? store.get('kind') : 'enemy');
