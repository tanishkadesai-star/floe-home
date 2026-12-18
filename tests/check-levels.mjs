// Checks for the level files in data/levels/. Run through:  node tests/run-tests.mjs
//
// The most important one: every floe can be reached from the floe before it,
// using the PRD jump distances (140 / 220 / 300 px), steering speed (320 px/s)
// and the 0.9 s bounce. Whales launch Pip WHALE_DISTANCE instead.
// In wind, we assume the worst: the gust blows against Pip the whole hop.

const PRD_LEVELS = [
  { name: 'First Hop',      floes: 20, mechanic: null },
  { name: 'Thin Ice',       floes: 25, mechanic: 'melt' },
  { name: 'Slip and Slide', floes: 25, mechanic: 'slip' },
  { name: 'Gusty Day',      floes: 30, mechanic: 'wind' },
  { name: 'Whale Lift',     floes: 30, mechanic: 'whale' }
];
const TYPES = ['normal', 'melt', 'slip', 'whale'];

export function checkLevels(T, readJson, check) {
  PRD_LEVELS.forEach((prd, i) => {
    const n = i + 1;
    const level = readJson(`data/levels/level-${n}.json`);
    const floes = level.floes;
    const fish = level.fish || [];
    const wind = level.wind || [];
    const say = (text) => `Level ${n}: ${text}`;
    const problems = [];
    const note = (msg) => { problems.push(msg); console.log(`      ${say(msg)}`); };

    // --- Matches the PRD Levels table ---
    check(say(`is called "${prd.name}"`), level.name === prd.name);
    check(say(`has ${prd.floes} floes`), floes.length === prd.floes);
    check(say('has a short hint'), typeof level.hint === 'string' && level.hint.split(' ').length <= 12);
    check(say('every floe has x, y, width and a known type'),
      floes.every((f) => [f.x, f.y, f.width].every(Number.isFinite) && TYPES.includes(f.type)));
    check(say('starts at y = 0 and always goes up'),
      floes[0].y === 0 && floes.every((f, j) => j === 0 || f.y > floes[j - 1].y));
    check(say('every floe fits on screen'),
      floes.every((f) => f.x - f.width / 2 >= 0 && f.x + f.width / 2 <= T.GAME_WIDTH));

    // --- Checkpoints and home are safe ---
    const checkpoints = floes.filter((f, j) => j % T.CHECKPOINT_EVERY === 0);
    check(say('start, checkpoints and home are plain floes'),
      checkpoints.every((f) => f.type === 'normal') && floes[floes.length - 1].type === 'normal');
    check(say('home floe is big enough for the family (200+ px)'), floes[floes.length - 1].width >= 200);

    // --- Only this level's mechanic and earlier ones (gentle combining) ---
    const allowed = PRD_LEVELS.slice(0, n).map((l) => l.mechanic).filter(Boolean);
    const used = new Set(floes.map((f) => f.type).filter((t) => t !== 'normal'));
    if (wind.length) used.add('wind');
    check(say(`uses only mechanics from levels 1-${n}`), [...used].every((m) => allowed.includes(m)));
    if (prd.mechanic) check(say(`uses its own mechanic (${prd.mechanic})`), used.has(prd.mechanic));

    // --- The new mechanic is introduced safely: first time on big floes in a straight line ---
    if (['melt', 'slip', 'whale'].includes(prd.mechanic)) {
      const first = floes.findIndex((f) => f.type === prd.mechanic);
      const firstFloes = floes.slice(first, first + 2).filter((f) => f.type === prd.mechanic);
      const before = floes[first - 1];
      check(say(`first ${prd.mechanic} floes are big (180+ px) and straight ahead`),
        firstFloes.every((f) => f.width >= 180 && Math.abs(f.x - before.x) <= 30));
      check(say(`at least 3 plain floes before the first ${prd.mechanic}`), first >= 3);
    }
    if (prd.mechanic === 'wind') {
      const z = wind[0];
      const inFirstZone = floes.filter((f) => f.y >= z.from && f.y <= z.to);
      check(say('first windy stretch has big floes (180+ px) nearly in a line'),
        inFirstZone.length > 0 && inFirstZone.every((f, j) =>
          f.width >= 180 && (j === 0 || Math.abs(f.x - inFirstZone[j - 1].x) <= 30)));
      check(say('wind never blows on a checkpoint'),
        checkpoints.every((c) => !wind.some((w) => c.y >= w.from && c.y <= w.to)));
    }
    check(say('wind directions are "left" or "right"'),
      wind.every((w) => ['left', 'right'].includes(w.direction) && w.from < w.to));

    // --- Every floe can be reached from the one before ---
    reachabilityProblems(T, level, 1).forEach(note);
    check(say('every floe can be reached from the one before'), problems.length === 0);

    // --- Fish ---
    check(say('has fish'), fish.length > 0);
    // Each fish must be near the path between two floes Pip actually hops between.
    const nearPath = (f) => floes.some((a, j) => {
      const b = floes[j + 1];
      if (!b || f.y < a.y - 60 || f.y > b.y + 60) return false;
      const t = (f.y - a.y) / (b.y - a.y);
      const pathX = a.x + (b.x - a.x) * Math.min(Math.max(t, 0), 1);
      return Math.abs(f.x - pathX) <= 60;
    });
    check(say('every fish sits on or near the path'), fish.every(nearPath));
  });
}

// Every floe can be reached from the one before. widthScale lets us test the AI's limits:
// 0.85 = every floe 85% of its normal width, 1.25 = 125%. Returns a list of problems (empty = all good).
export function reachabilityProblems(T, level, widthScale = 1) {
  const problems = [];
  const floes = level.floes.map((f) => ({ ...f, width: f.width * widthScale }));
  const wind = level.wind || [];
  for (let j = 1; j < floes.length; j++) {
    const a = floes[j - 1], b = floes[j];
    const gap = b.y - a.y;
    const side = Math.abs(b.x - a.x);
    const landY = (b.width * T.FLOE_DEPTH_RATIO) / 2 + T.LANDING_MARGIN; // forgiving reach up/down
    const landX = b.width / 2 + T.LANDING_MARGIN;                         // forgiving reach left/right
    const windy = wind.some((w) => w.from <= b.y && w.to >= a.y);
    const steer = T.STEER_SPEED - (windy ? T.WIND_PUSH : 0);

    if (a.type === 'whale') {
      if (Math.abs(gap - T.WHALE_DISTANCE) > landY)
        problems.push(`floe ${j + 1} is ${gap} px after a whale, but whales launch ${T.WHALE_DISTANCE} px`);
      if (side > steer * T.WHALE_AIR_TIME + landX)
        problems.push(`floe ${j + 1} is too far sideways (${side} px) after a whale`);
    } else {
      if (gap < T.HOP_DISTANCE_SHORT - landY)
        problems.push(`floe ${j + 1} is too close (${gap} px) – even a short hop overshoots it`);
      if (gap > T.HOP_DISTANCE_LONG + landY)
        problems.push(`floe ${j + 1} is too far (${gap} px) – even a long hop falls short`);
      if (side > steer * T.AIR_TIME + landX)
        problems.push(`floe ${j + 1} is too far sideways (${side} px)${windy ? ' in wind' : ''}`);
    }
    // A whale's gap must really need the whale (a long hop can't do it).
    if (a.type === 'whale' && gap <= T.HOP_DISTANCE_LONG + landY)
      problems.push(`the gap after the whale at floe ${j} is small enough to hop without the whale`);
    // Bigger floes must not touch each other, or a landing could count on the wrong floe.
    const aDepth = (a.width * T.FLOE_DEPTH_RATIO) / 2;
    if (aDepth + (b.width * T.FLOE_DEPTH_RATIO) / 2 >= gap)
      problems.push(`floes ${j} and ${j + 1} overlap`);
  }
  return problems;
}
