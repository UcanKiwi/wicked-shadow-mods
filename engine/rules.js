/* The rules for everything in content/. The checker (npm test) and the Workshop both use this file.
 * check(thing, kind, tools) gives a list of problems in plain words. An empty list means it is ready. */
const LIMITS = {
  hp: [1, 60], speed: [5, 85], hurt: [0, 2], size: [3, 14], xp: [1, 12], from: [0, 150], often: [0.2, 3], flies: [0, 30], fps: [1, 14],
};
const ID = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/, COLOR = /^#[0-9a-f]{6}$/i, PERSON = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

function checkPicture(name, frames, pal, sides, say) {
  if (!Array.isArray(frames) || !frames.length || !frames.every(Array.isArray)) return say(`${name} needs at least one picture made of rows`);
  const h = frames[0].length, w = String(frames[0][0] ?? '').length;
  if (w < sides[0] || w > sides[1] || h < sides[0] || h > sides[1]) say(`${name} is ${w} x ${h} pixels. It has to be ${sides[0]} to ${sides[1]} on each side`);
  const unknown = new Set();
  frames.forEach((rows, i) => {
    if (rows.length !== h) say(`${name}, picture ${i + 1} has ${rows.length} rows, picture 1 has ${h}`);
    rows.forEach((row, y) => {
      if (typeof row !== 'string') return say(`${name}, picture ${i + 1}, row ${y + 1} is not a text`);
      if (row.length !== w) say(`${name}, picture ${i + 1}, row ${y + 1} is ${row.length} wide, it should be ${w}`);
      for (const c of row) if (c !== '.' && !(c in pal)) unknown.add(c);
    });
  });
  if (unknown.size) say(`${name} uses ${[...unknown].map(c => `"${c}"`).join(', ')}, but pal has no colour for it`);
  if (frames.every(rows => rows.every(row => /^\.*$/.test(row)))) say(`${name} is empty. Paint something first`);
  else frames.forEach((rows, i) => { if (rows.every(row => /^\.*$/.test(row))) say(`${name}, picture ${i + 1} is empty, so it would blink. Paint it or remove it`); });
}

function checkPal(pal, say) {
  if (!pal || typeof pal !== 'object' || Array.isArray(pal)) { say('pal is missing. It gives every letter a colour'); return {}; }
  for (const [k, v] of Object.entries(pal)) {
    if ([...k].length !== 1 || k === '.') say(`"${k}" in pal has to be one letter, and not a dot`);
    if (typeof v !== 'string' || !COLOR.test(v)) say(`the colour ${v} in pal has to look like #a57bff`);
  }
  if (Object.keys(pal).length > 16) say('16 colours are the most');
  return pal;
}

function checkNumber(o, key, say) {
  const [least, most] = LIMITS[key], v = o[key];
  if (typeof v !== 'number' || Number.isNaN(v)) say(`${key} has to be a number from ${least} to ${most}`);
  else if (v < least || v > most) say(`${key} is ${v}. It has to be from ${least} to ${most}`);
}

const checkEnemy = (o, tools, say) => {
  const known = ['kind', 'id', 'name', 'by', 'text', 'hp', 'speed', 'hurt', 'size', 'xp', 'from', 'often', 'flies', 'moves', 'pal', 'glow', 'fps', 'walk'];
  for (const k in o) if (!known.includes(k)) say(`"${k}" is not a field the game knows`);
  for (const k of Object.keys(LIMITS)) if (k !== 'flies' || k in o) checkNumber(o, k, say);
  if (typeof o.moves !== 'string' || !Object.hasOwn(tools.MOVES, o.moves)) say(`moves has to be one of: ${Object.keys(tools.MOVES).join(', ')}`);
  if (o.speed > 60 && o.hp > 12) say('fast and tough at once is no fun: with speed over 60, hp can be 12 at most');
  if (o.hurt === 2 && o.speed > 40) say('an enemy that takes 2 hearts has to be slow: speed 40 at most');
  const pal = checkPal(o.pal, say);
  checkPicture('walk', o.walk, pal, [5, 32], say);
  if (Array.isArray(o.walk) && o.walk.length > 8) say('8 pictures are the most');
  if (typeof o.glow !== 'string' || !o.glow) say('glow needs at least one letter. In the dark players only see what glows');
  else {
    for (const c of o.glow) if (!(c in pal)) say(`glow has "${c}", but pal has no colour for it`);
    if (Array.isArray(o.walk) && !o.walk.flat().some(row => [...String(row)].some(c => o.glow.includes(c)))) say('no pixel glows. In the dark nobody could see it');
  }
};

const checkCard = (o, tools, say) => {
  const known = ['kind', 'id', 'name', 'by', 'text', 'max', 'powers', 'color', 'icon'];
  for (const k in o) if (!known.includes(k)) say(`"${k}" is not a field the game knows`);
  const max = Number.isInteger(o.max) && o.max >= 1 && o.max <= 6 ? o.max : 1;
  if (max !== o.max) say('max has to be a whole number from 1 to 6');
  if (typeof o.color !== 'string' || !COLOR.test(o.color)) say('color has to look like #a57bff');
  const pal = checkPal(o.icon?.pal, say);
  checkPicture('icon', [o.icon?.rows], pal, [12, 24], say);
  if (typeof o.text === 'string') for (const [, f] of o.text.matchAll(/\{([^}]*)\}/g)) if (Number.isNaN(tools.amount(f, 1))) say(`{${f}} in text is not a number like {6n} or {30-4n}`);
  if (!Array.isArray(o.powers) || o.powers.length < 1 || o.powers.length > 2) return say('a card needs one or two powers');
  o.powers.forEach((p, i) => {
    if (!p || typeof p !== 'object' || Array.isArray(p)) return say(`power ${i + 1} is not written right`);
    for (const k in p) if (!(p.what !== undefined ? ['what', 'percent'] : ['when', 'every', 'do', 'size', 'strength']).includes(k)) say(`power ${i + 1}: "${k}" does not belong here`);
    for (const k of ['what', 'when', 'do']) if (p[k] !== undefined && typeof p[k] !== 'string') return say(`power ${i + 1}: ${k} has to be a word`);
    const at = `power ${i + 1}`, ends = v => [tools.amount(v, 1), tools.amount(v, max)];
    if (p.what !== undefined) {
      const s = Object.hasOwn(tools.STATS, p.what) && tools.STATS[p.what];
      if (!s) return say(`${at}: what has to be one of: ${Object.keys(tools.STATS).join(', ')}`);
      const v = ends(p.percent);
      if (v.some(Number.isNaN)) return say(`${at}: percent has to be a number like 10 or "6n"`);
      if (Math.max(...v) > s.most || Math.min(...v) < s.least) say(`${at}: ${p.what} goes from ${v[0]}% to ${v[1]}%. It has to stay between ${s.least}% and ${s.most}%`);
      return;
    }
    const t = Object.hasOwn(tools.TRIGGERS, p.when) && tools.TRIGGERS[p.when], a = Object.hasOwn(tools.ACTIONS_ABOUT, p.do) && tools.ACTIONS_ABOUT[p.do];
    if (!t) return say(`${at}: it needs "what", or "when" with one of: ${Object.keys(tools.TRIGGERS).join(', ')}`);
    if (!a) return say(`${at}: do has to be one of: ${Object.keys(tools.ACTIONS_ABOUT).join(', ')}`);
    const every = ends(p.every), least = Math.max(t.least, a.least?.[p.when] ?? 0);
    if (every.some(Number.isNaN)) say(`${at}: every has to be a number like 20 or "30-4n"`);
    else if (Math.min(...every) < least) say(`${at}: every ${Math.min(...every)} ${p.when} is too often for ${p.do}. ${least} is the least`);
    for (const k of ['size', 'strength']) {
      if (!a[k]) { if (p[k] !== undefined) say(`${at}: ${p.do} does not use ${k}`); continue; }
      const v = ends(p[k] ?? (k === 'strength' ? 1 : NaN));
      if (v.some(Number.isNaN)) say(`${at}: ${k} has to be a number like 40 or "30+8n"`);
      else if (Math.max(...v) > a[k] || Math.min(...v) <= 0) say(`${at}: ${k} goes from ${v[0]} to ${v[1]}. It has to be more than 0 and ${a[k]} at most`);
    }
  });
};

const checkLanguage = (o, tools, say) => {
  if (typeof o.id !== 'string' || !/^[a-z]{2,3}$/.test(o.id)) say('id has to be the short code of the language, like pl or de');
  if (!o.lines || typeof o.lines !== 'object') return say('lines is missing');
  const english = new Set(tools.english);
  for (const [en, own] of Object.entries(o.lines)) {
    if (!english.has(en)) say(`"${en.slice(0, 50)}" is not a line of english.json`);
    if (typeof own !== 'string') say(`the translation of "${en.slice(0, 50)}" is not a text`);
    else if (/[<>`\\\r\n]|\$\{/.test(own)) say(`the translation of "${en.slice(0, 50)}" has a sign that is not allowed (< > \` or a new line)`);
    else if (own.length > en.length * 3 + 25) say(`the translation of "${en.slice(0, 50)}" is very long and will not fit`);
  }
  const done = tools.english.filter(en => typeof o.lines[en] === 'string' && o.lines[en].trim()).length;
  if (done < tools.english.length * 0.5) say(`only ${done} of ${tools.english.length} lines are translated. At least half are needed`);
};

function check(o, kind, tools) {
  const problems = [], say = text => { if (problems.length < 25) problems.push(text); };
  if (!o || typeof o !== 'object' || Array.isArray(o)) return ['this is not a card, an enemy or a language'];
  if (o.kind !== kind) say(`kind has to be "${kind}"`);
  const people = [].concat(o.by ?? []);
  if (!people.length || !people.every(p => typeof p === 'string' && PERSON.test(p))) say('your GitHub name is missing or not right (the field "by"). You need it to get the credit');
  if (kind === 'language') {
    if (typeof o.name !== 'string' || !o.name || o.name.length > 24 || /[<>`\\*\/\r\n$]/.test(o.name)) say('name has to be the name of the language, in that language');
    checkLanguage(o, tools, say);
    return problems;
  }
  if (typeof o.id !== 'string' || !ID.test(o.id) || o.id.length > 24) say('the name needs English letters, because the file is called after it. The id has to look like ash-mouse, 24 letters at most');
  if (typeof o.name !== 'string' || o.name.length < 3 || o.name.length > 22) say('name has to have 3 to 22 letters');
  if (typeof o.text !== 'string' || o.text.length < 10 || o.text.length > 110) say('text has to have 10 to 110 letters');
  for (const k of ['name', 'text']) if (/[<>`]/.test(o[k] || '')) say(`${k} has a sign that is not allowed: < > or \``);
  (kind === 'enemy' ? checkEnemy : checkCard)(o, tools, say);
  return problems;
}

if (typeof module !== 'undefined') module.exports = { check, LIMITS };
