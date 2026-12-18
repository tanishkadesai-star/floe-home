// Checks for the adaptive difficulty AI (src/adaptiveAi.js). Run through:  node tests/run-tests.mjs

import vm from 'node:vm';
import { reachabilityProblems } from './check-levels.mjs';

export function checkAdaptive(read, check) {
  // Load the AI the same way the browser does, without a browser.
  const ctx = vm.createContext({});
  vm.runInContext(read('src/tuning.js') + '\n' + read('src/adaptiveAi.js') +
    '\n;this.AI = AdaptiveAI; this.RULES = AI_RULES; this.DEFAULTS = AI_DEFAULT_WEIGHTS; this.T = TUNING;', ctx);
  const { AI, RULES, DEFAULTS, T } = ctx;

  // Two example jumps.
  const easy = { gap: 220, sideways: 30, floeWidth: 180, windy: false, slippery: false, whale: false };
  const hard = { gap: 300, sideways: 200, floeWidth: 120, windy: true, slippery: true, whale: false };

  // --- Follows the PRD numbers ---
  check('AI learning rate is 0.1 (PRD)', RULES.LEARNING_RATE === 0.1);
  check('AI helps above 30% and challenges below 10% (PRD)', RULES.HELP_ABOVE === 0.30 && RULES.CHALLENGE_BELOW === 0.10);
  check('AI changes floes in 5% steps (PRD)', RULES.STEP === 0.05);
  check('AI keeps floes between 85% and 125% (PRD)', RULES.MIN_SCALE === 0.85 && RULES.MAX_SCALE === 1.25);
  check('AI never saves anything or uses the network',
    !/localStorage|fetch\(|XMLHttpRequest/.test(read('src/adaptiveAi.js')));

  // --- Starting weights make sense ---
  check('longer jumps, bigger offsets, wind, slippery ice and recent misses raise the miss chance',
    ['distance', 'offset', 'wind', 'slippery', 'recentMisses'].every((k) => DEFAULTS[k] > 0));
  check('wider floes lower the miss chance', DEFAULTS.width < 0);
  AI.reset();
  const inputs = AI.makeInputs(hard);
  check('every input is between 0 and 1',
    Object.values(AI.makeInputs(hard)).concat(Object.values(AI.makeInputs(easy))).every((v) => v >= 0 && v <= 1));
  check('a hard jump gets a higher miss chance than an easy one',
    AI.predict(AI.makeInputs(hard)) > AI.predict(AI.makeInputs(easy)));
  check('an easy jump starts below 10%', AI.predict(AI.makeInputs(easy)) < 0.10);
  check('a hard jump starts above 30%', AI.predict(inputs) > 0.30);

  // --- The learning rule: weight += 0.1 × (actual − predicted) × input ---
  AI.reset();
  AI.beforeJump(hard);
  const p = AI.lastPrediction;
  const x = AI.lastInputs;
  const before = { ...AI.weights };
  AI.afterJump(true);
  check('after a miss, every weight changes by exactly 0.1 × (1 − predicted) × input',
    Object.keys(before).every((k) => Math.abs(AI.weights[k] - (before[k] + 0.1 * (1 - p) * x[k])) < 1e-12));
  AI.reset();
  AI.beforeJump(hard);
  const p2 = AI.lastPrediction, x2 = AI.lastInputs, before2 = { ...AI.weights };
  AI.afterJump(false);
  check('after a landing, every weight changes by exactly 0.1 × (0 − predicted) × input',
    Object.keys(before2).every((k) => Math.abs(AI.weights[k] - (before2[k] + 0.1 * (0 - p2) * x2[k])) < 1e-12));

  // --- Many misses widen floes, up to 125% and never more ---
  AI.reset();
  let maxScale = 0, sawSteadier = false;
  for (let i = 0; i < 40; i++) {
    if (AI.beforeJump(easy) === 'steadier') sawSteadier = true;
    AI.afterJump(true);
    maxScale = Math.max(maxScale, AI.floeScale);
  }
  check('many misses make upcoming floes wider', AI.floeScale > 1 && sawSteadier);
  check('many misses stop at 125% wide', AI.floeScale === 1.25 && maxScale <= 1.25);
  check('many misses make floes melt slower', AI.meltScale > 1);
  check('"recent misses" counts the last 10 jumps (10 misses = 1.0)', AI.makeInputs(easy).recentMisses === 1);

  // --- Many clean landings narrow floes, down to 85% and never less ---
  AI.reset();
  let minScale = 9, sawTrickier = false;
  for (let i = 0; i < 40; i++) {
    if (AI.beforeJump(easy) === 'trickier') sawTrickier = true;
    AI.afterJump(false);
    minScale = Math.min(minScale, AI.floeScale);
  }
  check('many clean landings make upcoming floes narrower', AI.floeScale < 1 && sawTrickier);
  check('many clean landings stop at 85% wide', AI.floeScale === 0.85 && minScale >= 0.85);
  check('many clean landings make floes melt faster', AI.meltScale < 1);

  // --- Recovers: after narrowing, a run of misses widens again ---
  for (let i = 0; i < 40; i++) { AI.beforeJump(easy); AI.afterJump(true); }
  check('after clean landings then many misses, floes widen again to 125%', AI.floeScale === 1.25);

  // --- Reset starts from the default weights ---
  AI.reset();
  check('reset brings back the default weights, normal floes and no history',
    Object.keys(DEFAULTS).every((k) => AI.weights[k] === DEFAULTS[k]) &&
    AI.floeScale === 1 && AI.meltScale === 1 && AI.history.length === 0 && AI.jumps === 0);

  // --- Never makes a level unreachable ---
  for (let n = 1; n <= 5; n++) {
    const level = JSON.parse(read(`data/levels/level-${n}.json`));
    for (const scale of [RULES.MIN_SCALE, RULES.MAX_SCALE]) {
      const problems = reachabilityProblems(T, level, scale);
      problems.forEach((msg) => console.log(`      Level ${n} at ${scale * 100}%: ${msg}`));
      check(`Level ${n}: every floe reachable with all floes at ${Math.round(scale * 100)}% width`, problems.length === 0);
    }
  }
}
