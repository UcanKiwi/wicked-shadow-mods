/* What cards can do. The real game and the test yard both use this file.
 *
 * A card has one or two powers. There are two kinds:
 *
 *   { "what": "speed", "percent": "6n" }                                  always on. n is the level of the card
 *   { "when": "kills", "every": "30-4n", "do": "push", "size": "40+8n", "strength": 2 }     something that happens
 *
 * Want a new action? Add a function to ACTIONS and a line to ACTIONS_ABOUT. It gets
 *   w     the world: w.near(x, y, size) gives the enemies there, and
 *         w.hurt(enemy, hits)  w.push(enemy, dx, dy, strength)  w.chill(enemy, seconds)
 *         w.heal(hearts)  w.sparks(x, y, count)  w.light(x, y, seconds)  w.ring(x, y, size, colour)
 *   at    where it happens: at.x, at.y
 *   p     the numbers of the card: p.size and p.strength
 */
const STATS = {
  // name: what it changes, and the most and the least it may be at the highest level (in percent)
  speed: { about: 'how fast you walk', most: 50, least: -30 },
  reach: { about: 'how long your shadow is', most: 90, least: -30 },
  damage: { about: 'how hard your shadow hits', most: 160, least: -40 },
  pickup: { about: 'from how far sparks fly to you', most: 200, least: -50 },
};

const TRIGGERS = {
  kills: { about: 'after so many kills', least: 8 },
  seconds: { about: 'after so many seconds', least: 4 },
  lamps: { about: 'after so many lamps you light', least: 1 },
  hurt: { about: 'after so many times you are hurt', least: 1 },
};

const ACTIONS = {
  push(w, at, p) {
    for (const e of w.near(at.x, at.y, p.size)) {
      const dx = e.x - at.x, dy = e.y - at.y, d = Math.hypot(dx, dy) || 1;
      w.push(e, dx / d, dy / d, 70 * p.strength);
    }
    w.ring(at.x, at.y, p.size, '#a57bff');
  },

  burst(w, at, p) {
    for (const e of w.near(at.x, at.y, p.size)) w.hurt(e, 2 * p.strength);
    w.ring(at.x, at.y, p.size, '#ff7a1f');
  },

  chill(w, at, p) {
    for (const e of w.near(at.x, at.y, p.size)) w.chill(e, p.strength);
    w.ring(at.x, at.y, p.size, '#8fd8ff');
  },

  heal(w, at) {
    w.heal(1);
    w.ring(at.x, at.y, 20, '#ff5a5f');
  },

  sparks(w, at, p) {
    w.sparks(at.x, at.y, p.strength);
  },

  light(w, at, p) {
    w.light(at.x, at.y, 3 + p.strength);
  },
};

/* about: one line for the Workshop. size and strength: the most a card may use. Without the number the action ignores it.
   least: the smallest "every" for this action, for each trigger. Healing must stay rare. */
const ACTIONS_ABOUT = {
  push: { about: 'pushes everybody near you away', size: 110, strength: 4 },
  burst: { about: 'a small explosion that hits everybody near you', size: 80, strength: 6 },
  chill: { about: 'freezes everybody near you for "strength" seconds', size: 100, strength: 4 },
  heal: { about: 'gives one heart back', least: { kills: 60, seconds: 40, lamps: 4, hurt: 4 } },
  sparks: { about: 'drops "strength" sparks', strength: 8 },
  light: { about: 'leaves a lantern that burns 3 + "strength" seconds', strength: 8 },
};

/* A number in a card can follow the level n: 5, "6n", "30-4n", "10+2.5n" */
function amount(value, n) {
  if (typeof value === 'number') return value;
  const m = typeof value === 'string' && value !== '' ? value.replace(/\s/g, '').match(/^(-?\d+(?:\.\d+)?)?(?:([+-]?)(\d*(?:\.\d+)?)n)?$/) : null;
  if (!m) return NaN;
  if (!value.includes('n')) return Number(m[1]);
  /* "6n" is read as a number followed by a bare n, so the number belongs to the n */
  if (m[1] !== undefined && !m[2] && !m[3]) return Number(m[1]) * n;
  const step = (m[2] === '-' ? -1 : 1) * (m[3] ? Number(m[3]) : 1);
  return Math.round((Number(m[1] || 0) + step * n) * 100) / 100;
}

/* "Walk {6n}% faster" at level 2 is "Walk 12% faster" */
const cardText = (text, n) => text.replace(/\{([^}]+)\}/g, (all, f) => (Number.isNaN(amount(f, n)) ? all : String(amount(f, n))));

/* Keeps count for all cards of a run. level(id) says how many of a card the player has. */
function makePowers(cards, level, world) {
  let counts = {};
  const each = (kind, use) => {
    for (const card of cards) {
      const n = level(card.id);
      if (n > 0) card.powers.forEach((p, i) => p[kind] && use(p, n, card.id + i));
    }
  };
  function happened(when, much, at) {
    each('when', (p, n, key) => {
      if (p.when !== when) return;
      counts[key] = (counts[key] || 0) + much;
      if (counts[key] < amount(p.every, n)) return;
      counts[key] = 0;
      ACTIONS[p.do]?.(world, at, { size: amount(p.size ?? 0, n), strength: amount(p.strength ?? 1, n) });
    });
  }
  return {
    percent(what) {
      let sum = 0;
      each('what', (p, n) => { if (p.what === what) sum += amount(p.percent, n); });
      return sum;
    },
    kill: at => happened('kills', 1, at),
    lamp: at => happened('lamps', 1, at),
    hurt: at => happened('hurt', 1, at),
    tick: (dt, at) => happened('seconds', dt, at),
    reset() { counts = {}; },
  };
}

if (typeof module !== 'undefined') module.exports = { STATS, TRIGGERS, ACTIONS, ACTIONS_ABOUT, amount, cardText, makePowers };
