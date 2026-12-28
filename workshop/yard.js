/* The test yard: a tiny night to try your card or your enemy in.
   It is not the real game, but enemies walk (engine/moves.js) and cards work (engine/powers.js) with the same code. */
const LOOKS = {
  mix: (a, b, k) => a.map((v, i) => v + (b[i] - v) * k),
  rgb: h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)),
};
/* The four kinds of light of the real game: 0 dark, 1 dim, 2 half lit, 3 lit */
LOOKS.all = [
  p => LOOKS.mix(p, [20, 16, 42], 0.84),
  p => LOOKS.mix(p, [40, 30, 64], 0.52),
  p => LOOKS.mix([p[0] * 0.9, p[1] * 0.82, p[2] * 0.78], [84, 52, 62], 0.1),
  p => LOOKS.mix(p, [255, 214, 140], 0.06),
  p => LOOKS.mix(p, [150, 205, 255], 0.55), // frozen
  p => p, // plain, for icons
];

/* Rows of letters become a small picture */
function paintRows(rows, pal, glow = '', look = 5) {
  const h = rows.length, w = rows[0]?.length || 1, e = document.createElement('canvas');
  e.width = w;
  e.height = h || 1;
  const q = e.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((c, x) => {
    if (!/^#[0-9a-f]{6}$/i.test(pal[c] || '')) return;
    const p = LOOKS.rgb(pal[c]), [r, g, b] = glow.includes(c) && look < 4 ? p : LOOKS.all[look](p);
    q.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
    q.fillRect(x, y, 1, 1);
  }));
  return e;
}

/* The wax child of the yard. The real hero of the game is not part of this kit. */
const DOLL = {
  pal: { k: '#0b0814', w: '#f4ead8', s: '#c9b69c', f: '#ffb13d', y: '#fff1b0' },
  rows: ['...ff...', '..ffyf..', '...yy...', '..kkkk..', '.kwwwwk.', '.kwkwkk.', '.kwwwsk.', '.kwwwsk.', 'kwwwwssk', 'kwwwwssk', '.kkkkkk.', '..k..k..'],
};

function makeYard(view) {
  const W = 360, H = 220, K = 0.62, q = view.getContext('2d'), keys = new Set();
  view.width = W;
  view.height = H;
  const LAMPS = [[-95, -40], [10, 40], [120, -30], [-20, -150], [170, 130], [-170, 120]];
  const doll = paintRows(DOLL.rows, DOLL.pal);
  let enemies = [], cards = [], levels = {}, me, foes, sparks, rings, lights, lamps, time, kills, hearts, swing, next, running = false, last = 0, point = null, pics = new Map(), after = () => {};

  const near = (x, y, size) => foes.filter(f => !f.gone && Math.hypot(f.x - x, f.y - y) < size + f.o.size);
  const world = {
    near,
    hurt: (f, n) => { f.hp -= n; f.flash = 0.12; if (f.hp <= 0) die(f); },
    push: (f, dx, dy, v) => { f.kx += dx * v; f.ky += dy * v; },
    chill: (f, s) => { f.cold = Math.max(f.cold || 0, s); },
    heal: n => { hearts = Math.min(5, hearts + n); },
    sparks: (x, y, n) => { for (let i = 0; i < n; i++) sparks.push({ x: x + Math.random() * 16 - 8, y: y + Math.random() * 16 - 8 }); },
    light: (x, y, left) => lights.push({ x, y, left }),
    ring: (x, y, size, colour) => rings.push({ x, y, size, colour, T: 0 }),
  };
  let powers = makePowers([], () => 0, world);

  function die(f) {
    if (f.gone) return;
    f.gone = true;
    kills++;
    world.sparks(f.x, f.y, Math.min(4, f.o.xp));
    powers.kill({ x: me.x, y: me.y });
  }
  function reset() {
    me = { x: 0, y: 0, face: 1, safe: 0 };
    foes = []; sparks = []; rings = []; lights = [];
    lamps = LAMPS.map(([x, y], i) => ({ x, y, on: i < 3, wait: 0 }));
    time = kills = swing = next = 0;
    hearts = 5;
    powers.reset();
  }
  const burning = () => [...lamps.filter(l => l.on), ...lights].map(l => ({ x: l.x, y: l.y, r: 88 }));
  const brightness = (x, y, all) => all.reduce((v, l) => Math.max(v, 1 - Math.hypot(l.x - x, l.y - y) / l.r), 0);
  const percent = what => 1 + powers.percent(what) / 100;
  /* Every light near you throws a shadow to the other side */
  const shadows = all => all.map(l => {
    const dx = me.x - l.x, dy = me.y - l.y, d = Math.hypot(dx, dy);
    return d < 4 || d > 115 ? null : { a: Math.atan2(dy, dx), long: (30 + d * 0.55) * percent('reach') };
  }).filter(Boolean);
  const inside = (f, s) => {
    const dx = f.x - me.x, dy = f.y - me.y, along = dx * Math.cos(s.a) + dy * Math.sin(s.a), aside = Math.abs(dy * Math.cos(s.a) - dx * Math.sin(s.a));
    return along > -4 && along < s.long + f.o.size && aside < 7 + along * 0.16 + f.o.size * 0.6;
  };

  function wish() {
    let x = 0, y = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) x--;
    if (keys.has('ArrowRight') || keys.has('KeyD')) x++;
    if (keys.has('ArrowUp') || keys.has('KeyW')) y--;
    if (keys.has('ArrowDown') || keys.has('KeyS')) y++;
    if (point) { x = point[0]; y = point[1]; }
    const d = Math.hypot(x, y);
    return d > 0.1 ? [x / d, y / d] : [0, 0];
  }

  function step(dt) {
    time += dt;
    const all = burning(), [wx, wy] = wish(), v = 66 * percent('speed');
    me.x = Math.max(-260, Math.min(260, me.x + wx * v * dt));
    me.y = Math.max(-210, Math.min(210, me.y + wy * v * dt));
    if (wx) me.face = Math.sign(wx);
    me.safe -= dt;
    powers.tick(dt, me);
    for (const l of lamps) {
      if (l.on) continue;
      l.wait = Math.hypot(l.x - me.x, l.y - me.y) < 26 ? l.wait + dt : 0;
      if (l.wait > 1) { l.on = true; powers.lamp({ x: me.x, y: me.y }); world.ring(l.x, l.y, 40, '#ffd76a'); }
    }
    if ((next -= dt) < 0 && foes.length < 26 && enemies.length) {
      next = 0.85;
      const o = enemies[Math.random() * enemies.length | 0], a = Math.random() * 7;
      foes.push({ o, x: me.x + Math.cos(a) * 210, y: me.y + Math.sin(a) * 210, hp: o.hp, dx: 0, dy: 0, kx: 0, ky: 0, mem: {}, ph: Math.random() * 9, face: 1 });
    }
    for (const f of foes) {
      const dx = me.x - f.x, dy = me.y - f.y, d = Math.hypot(dx, dy) || 1;
      f.lit = brightness(f.x, f.y, all);
      f.cold = Math.max(0, (f.cold || 0) - dt);
      f.flash = (f.flash || 0) - dt;
      if (!f.cold) {
        const s = Math.max(0, Math.min(3, (MOVES[f.o.moves] || MOVES.walk)(f, { dx: dx / d, dy: dy / d, d, lit: f.lit, dt, time, rnd: Math.random }) || 0));
        f.x += f.dx * f.o.speed * s * dt;
        f.y += f.dy * f.o.speed * s * dt;
        if (Math.abs(f.dx) > 0.15 && s) f.face = Math.sign(f.dx);
      }
      f.x += f.kx * dt;
      f.y += f.ky * dt;
      f.kx *= Math.exp(-7 * dt);
      f.ky *= Math.exp(-7 * dt);
      if (f.o.hurt && d < f.o.size + 5 && me.safe < 0 && !f.cold) {
        me.safe = 1.4;
        hearts -= f.o.hurt;
        powers.hurt({ x: me.x, y: me.y });
        if (hearts <= 0) hearts = 5; // nobody dies in the yard
      }
    }
    if ((swing -= dt) < 0) {
      swing = 0.4;
      const list = shadows(all);
      for (const f of [...foes]) if (!f.gone && list.some(s => inside(f, s))) { const n = 2.8 * percent('damage'); f.kx += (f.x - me.x) * 0.8; f.ky += (f.y - me.y) * 0.8; world.hurt(f, n); }
    }
    foes = foes.filter(f => !f.gone);
    const pull = 28 * percent('pickup');
    for (const s of sparks) {
      const dx = me.x - s.x, dy = me.y - s.y, d = Math.hypot(dx, dy) || 1;
      if (d < pull) s.go = 1;
      if (s.go) { s.x += dx / d * 150 * dt; s.y += dy / d * 150 * dt; }
      s.got = d < 5;
    }
    sparks = sparks.filter(s => !s.got).slice(-120);
    for (const l of lights) l.left -= dt;
    lights = lights.filter(l => l.left > 0);
    for (const r of rings) r.T += dt * 2.6;
    rings = rings.filter(r => r.T < 1);
  }

  const sx = x => Math.round(x - me.x + W / 2), sy = y => Math.round((y - me.y) * K + H / 2);
  function picture(o, frame, look) {
    const key = o.id + frame + '/' + look;
    if (!pics.has(key)) pics.set(key, paintRows(o.walk[frame], o.pal, o.glow, look));
    return pics.get(key);
  }
  function stamp(e, x, y, left) {
    if (!left) return q.drawImage(e, x, y);
    q.save();
    q.translate(x + e.width, y);
    q.scale(-1, 1);
    q.drawImage(e, 0, 0);
    q.restore();
  }
  function draw() {
    const all = burning();
    q.fillStyle = '#0b0916';
    q.fillRect(0, 0, W, H);
    /* stones, lighter where a lamp shines */
    for (let i = Math.floor((me.x - W / 2) / 16) - 1; i * 16 < me.x + W / 2 + 16; i++)
      for (let j = Math.floor((me.y - H / 2 / K) / 14) - 1; j * 14 < me.y + H / 2 / K + 14; j++) {
        const x = i * 16 + (j & 1) * 8, y = j * 14, b = brightness(x + 8, y + 7, all), n = Math.abs(Math.sin(i * 12.9 + j * 78.2) * 43758 % 1) * 0.12;
        const s = b < 0.05 ? 0 : b < 0.25 ? 0.22 : b < 0.5 ? 0.5 : 0.85, c = LOOKS.mix([19, 15, 38], [150, 100, 74], Math.max(0, s - n));
        q.fillStyle = `rgb(${c.map(Math.round)})`;
        q.fillRect(sx(x), sy(y), 15, 8);
      }
    for (const s of shadows(all)) {
      q.fillStyle = 'rgba(21,8,52,.9)';
      q.beginPath();
      const P = (along, aside) => [sx(me.x + Math.cos(s.a) * along - Math.sin(s.a) * aside), sy(me.y + Math.sin(s.a) * along + Math.cos(s.a) * aside)];
      const claw = Math.sin(time * 8) * 2;
      [[0, -4], [s.long * 0.7, -9 - claw], [s.long, -13], [s.long * 0.88, -5], [s.long * 1.05, 0 + claw], [s.long * 0.88, 5], [s.long, 13], [s.long * 0.7, 9 + claw], [0, 4]].forEach((p, i) => q[i ? 'lineTo' : 'moveTo'](...P(...p)));
      q.fill();
      q.fillStyle = '#ff8df0';
      for (const a of [-2.5, 2.5]) { const [x, y] = P(s.long * 0.62, a); q.fillRect(x, y, 2, 1); }
    }
    const things = [];
    for (const l of lamps) things.push([l.y, () => {
      const x = sx(l.x), y = sy(l.y);
      q.fillStyle = '#4d476b';
      q.fillRect(x - 1, y - 26, 2, 26);
      q.fillRect(x - 3, y - 1, 6, 2);
      q.fillStyle = '#0b0814';
      q.fillRect(x - 4, y - 35, 8, 9);
      q.fillStyle = l.on ? '#ffd76a' : l.wait ? '#a8542a' : '#2c2742';
      q.fillRect(x - 3, y - 34, 6, 7);
      if (l.on) { q.fillStyle = '#fffbe6'; q.fillRect(x - 1, y - 32, 2, 4); }
    }]);
    for (const l of lights) things.push([l.y, () => { q.fillStyle = '#ff9f2e'; q.fillRect(sx(l.x) - 2, sy(l.y) - 6, 5, 6); q.fillStyle = '#fff1b0'; q.fillRect(sx(l.x) - 1, sy(l.y) - 5, 3, 3); }]);
    for (const f of foes) things.push([f.y, () => {
      const look = f.cold ? 4 : f.lit < 0.13 ? 0 : f.lit < 0.3 ? 1 : f.lit < 0.5 ? 2 : 3, e = picture(f.o, Math.floor(time * f.o.fps + f.ph) % f.o.walk.length, look);
      const up = f.o.flies ? f.o.flies + Math.round(Math.sin(time * 3 + f.ph) * 3) : 0, x = sx(f.x) - (e.width >> 1), y = sy(f.y) - e.height + 1 - up;
      if (up) { q.fillStyle = 'rgba(8,5,20,.5)'; q.fillRect(sx(f.x) - 4, sy(f.y) - 1, 8, 2); }
      stamp(e, x, y, f.face < 0);
      if (f.flash > 0) { q.globalAlpha = 0.5; q.globalCompositeOperation = 'lighter'; stamp(e, x, y, f.face < 0); q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; }
    }]);
    things.push([me.y, () => { if (me.safe < 0 || Math.floor(time * 14) % 2) stamp(doll, sx(me.x) - 4, sy(me.y) - 11, me.face < 0); }]);
    things.sort((a, b) => a[0] - b[0]).forEach(([, f]) => f());
    q.fillStyle = '#ffd76a';
    for (const s of sparks) q.fillRect(sx(s.x), sy(s.y) - 2, 2, 2);
    for (const r of rings) {
      q.globalAlpha = 1 - r.T;
      q.strokeStyle = r.colour;
      q.lineWidth = 2;
      q.beginPath();
      q.ellipse(sx(r.x), sy(r.y), r.size * (0.25 + 0.75 * r.T), r.size * K * (0.25 + 0.75 * r.T), 0, 0, 7);
      q.stroke();
      q.globalAlpha = 1;
    }
  }
  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    try { step(dt); draw(); } catch (e) { running = false; after({ error: e.message }); return; }
    after({ kills, hearts, time });
    requestAnimationFrame(frame);
  }

  view.tabIndex = 0;
  view.addEventListener('keydown', e => { if (/^(Arrow|Key[WASD])/.test(e.code)) { keys.add(e.code); e.preventDefault(); } });
  view.addEventListener('keyup', e => keys.delete(e.code));
  view.addEventListener('blur', () => { keys.clear(); point = null; });
  const aim = e => { const b = view.getBoundingClientRect(); point = [e.clientX - b.left - b.width / 2, (e.clientY - b.top - b.height / 2) / K]; if (Math.hypot(...point) < 12) point = null; };
  view.addEventListener('pointerdown', e => { view.setPointerCapture(e.pointerId); aim(e); });
  view.addEventListener('pointermove', e => { if (e.buttons) aim(e); });
  view.addEventListener('pointerup', () => { point = null; });
  view.addEventListener('pointercancel', () => { point = null; });
  reset();
  draw();

  return {
    /* who walks here, which cards the player has, and how many of each */
    put(list, cardList, levelOf) {
      enemies = list;
      cards = cardList;
      levels = levelOf;
      pics = new Map();
      foes = foes.filter(f => list.some(o => o.id === f.o.id)).map(f => ({ ...f, o: list.find(o => o.id === f.o.id) }));
      powers = makePowers(cards, id => levels[id] || 0, world);
      if (!running) draw();
    },
    start() { if (running) return; running = true; last = performance.now(); requestAnimationFrame(frame); },
    stop() { running = false; },
    reset,
    step(s) { for (let i = 0; i < s * 60; i++) step(1 / 60); draw(); return { kills, foes: foes.length }; }, // for tests
    onframe(f) { after = f; },
    get running() { return running; },
  };
}
