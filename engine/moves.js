/* How enemies walk. The real game and the test yard both use this file.
 *
 * Every move is one small function. It is called for every enemy, about 60 times a second.
 *
 *   m    the enemy. Set m.dx and m.dy to the direction it should walk (a direction, not a distance).
 *        m.mem is an empty box of its own. Keep timers and plans in there.
 *   see  what the enemy knows right now:
 *          see.dx, see.dy   the direction to the player
 *          see.d            the distance to the player in pixels
 *          see.lit          how bright it is where the enemy stands, 0 (dark) to 1 (under a lamp)
 *          see.dt           seconds since the last call
 *          see.time         seconds since the night began
 *          see.rnd()        a random number from 0 to 1
 *
 * Return how fast it walks: 0 stands still, 1 is its normal speed, 2 is twice as fast (3 is the most).
 * Want a new move? Add a function here and a line in ABOUT. Then use its name in an enemy file.
 */
const MOVES = {
  walk(m, see) {
    m.dx = see.dx;
    m.dy = see.dy;
    return 1;
  },

  /* Stands and waits, picks a direction, then runs in a straight line */
  rush(m, see) {
    const own = m.mem;
    own.left = (own.left ?? see.rnd()) - see.dt;
    if (own.left <= 0) {
      own.running = !own.running;
      own.left = own.running ? 0.5 : 0.7 + see.rnd() * 0.6;
      if (own.running) {
        m.dx = see.dx;
        m.dy = see.dy;
      }
    }
    return own.running ? 2.4 : 0;
  },

  /* Comes closer in wide curves */
  zigzag(m, see) {
    const own = m.mem;
    own.start ??= see.rnd() * 6;
    const side = Math.sin(see.time * 3 + own.start) * 1.1;
    m.dx = see.dx - see.dy * side;
    m.dy = see.dy + see.dx * side;
    return 1;
  },

  /* Walks around you and comes a little closer with every round */
  circle(m, see) {
    const own = m.mem;
    own.way ??= see.rnd() < 0.5 ? 1 : -1;
    own.ring = Math.max(0, (own.ring ?? 95) - see.dt * 7);
    const pull = Math.max(-1, Math.min(1, (see.d - own.ring) / 25));
    m.dx = see.dx * pull - see.dy * own.way * 0.8;
    m.dy = see.dy * pull + see.dx * own.way * 0.8;
    return 1;
  },

  /* Afraid of light: steps back when a lamp shines on it, but only for a moment */
  shy(m, see) {
    const own = m.mem;
    if (see.lit > 0.45 && !(own.brave > 0)) own.back = 0.6;
    if (own.back > 0) {
      own.back -= see.dt;
      if (own.back <= 0) own.brave = 2.5;
      m.dx = -see.dx;
      m.dy = -see.dy;
      return 1.3;
    }
    own.brave = (own.brave || 0) - see.dt;
    m.dx = see.dx;
    m.dy = see.dy;
    return 1;
  },

  /* Runs in the dark, creeps in the light */
  prowl(m, see) {
    m.dx = see.dx;
    m.dy = see.dy;
    return see.lit > 0.3 ? 0.45 : 1.7;
  },
};

/* One line for each move. The Workshop shows it. */
const MOVES_ABOUT = {
  walk: 'Walks straight to you',
  rush: 'Waits, then runs in a straight line',
  zigzag: 'Comes closer in wide curves',
  circle: 'Walks around you and comes closer with every round',
  shy: 'Steps back when light falls on it, then gets brave',
  prowl: 'Fast in the dark, slow in the light',
};

if (typeof module !== 'undefined') module.exports = { MOVES, MOVES_ABOUT };
