// Floe Home – AI: adaptive difficulty (PRD section "AI: adaptive difficulty").
//
// A tiny logistic regression model, written by hand. No libraries, no network, no server.
//  1. Before each jump it looks at 6 things about the jump, each scaled 0 to 1.
//  2. It multiplies each by a weight, adds them up (with a starting "bias"),
//     and squashes the total into a chance between 0% and 100% that Pip misses.
//  3. After the jump it learns: weight += 0.1 × (actual − predicted) × input  (miss = 1, landing = 0).
//  4. If the chance is above 30%, floes Pip can't see yet get 5% wider and melt 5% slower.
//     Below 10%, they get 5% narrower and melt 5% faster. Width stays 85%–125% of normal.
// It only lives for this play session: a page refresh or pressing R starts it fresh.

const AI_RULES = Object.freeze({
  LEARNING_RATE: 0.1,      // PRD: weight += 0.1 × (actual − predicted) × input
  HELP_ABOVE: 0.30,        // PRD: above 30% predicted miss chance → make floes easier
  CHALLENGE_BELOW: 0.10,   // PRD: below 10% → make floes a bit harder
  STEP: 0.05,              // PRD: 5% wider / narrower, 5% slower / faster melting
  MIN_SCALE: 0.85,         // PRD: floe width never below 85% of normal
  MAX_SCALE: 1.25,         // PRD: floe width never above 125% of normal
  RECENT_JUMPS: 10         // PRD: "misses in the last 10 jumps"
});

// The 6 inputs from the PRD (plus the bias), with plain names for the F1 panel.
const AI_INPUTS = [
  { key: 'distance',     label: 'Jump distance' },
  { key: 'offset',       label: 'Sideways offset' },
  { key: 'width',        label: 'Floe width' },
  { key: 'wind',         label: 'Wind' },
  { key: 'slippery',     label: 'Slippery ice' },
  { key: 'recentMisses', label: 'Recent misses' },
  { key: 'bias',         label: 'Starting bias' }
];

// Starting weights. Positive = makes a miss more likely, negative = less likely.
// Longer jumps, bigger sideways offsets, wind, slippery ice and recent misses raise the chance;
// wider floes lower it. The bias makes an easy jump start at about a 5% miss chance.
const AI_DEFAULT_WEIGHTS = Object.freeze({
  distance: 1.2,
  offset: 1.5,
  width: -1.2,
  wind: 1.0,
  slippery: 0.8,
  recentMisses: 3.0,
  bias: -3.0
});

const clamp01 = (v) => Math.min(Math.max(v, 0), 1);

const AdaptiveAI = {
  reset() {
    this.weights = { ...AI_DEFAULT_WEIGHTS };
    this.history = [];          // 1 = miss, 0 = landing, most recent last
    this.floeScale = 1;         // width of upcoming floes, 1 = normal
    this.meltScale = 1;         // melt time of upcoming floes, 1 = normal (1.05 = 5% slower)
    this.jumps = 0;             // how many jumps it has learned from
    this.lastInputs = null;
    this.lastPrediction = null;
    this.lastAction = 'Waiting for the first jump.';
    this.pending = null;        // the jump in the air, waiting for its result
  },

  // Turn a jump into the 6 inputs, each 0 to 1.
  //   gap: how far ahead the next floe is (px)    sideways: how far left/right it is (px)
  //   floeWidth: its width now (px)               windy / slippery / whale: true or false
  makeInputs({ gap, sideways, floeWidth, windy, slippery, whale }) {
    const T = TUNING;
    const recent = this.history.slice(-AI_RULES.RECENT_JUMPS);
    return {
      // 0 = a short hop (140 px), 1 = a long hop (300 px). A whale does the jumping, so 0.
      distance: whale ? 0 : clamp01((gap - T.HOP_DISTANCE_SHORT) / (T.HOP_DISTANCE_LONG - T.HOP_DISTANCE_SHORT)),
      // 0 = straight ahead, 1 = as far sideways as Pip can steer in one hop.
      offset: clamp01(Math.abs(sideways) / (T.STEER_SPEED * (whale ? T.WHALE_AIR_TIME : T.AIR_TIME))),
      // 0 = a thin floe (100 px), 1 = a huge one (260 px).
      width: clamp01((floeWidth - 100) / 160),
      wind: windy ? 1 : 0,
      slippery: slippery ? 1 : 0,
      // Share of the last 10 jumps that were misses.
      recentMisses: recent.filter((m) => m === 1).length / AI_RULES.RECENT_JUMPS,
      bias: 1
    };
  },

  // The logistic regression: add up weight × input, then squash to 0..1.
  predict(inputs) {
    let total = 0;
    for (const { key } of AI_INPUTS) total += this.weights[key] * inputs[key];
    return 1 / (1 + Math.exp(-total));
  },

  // Call just before Pip takes off. Predicts, then makes floes easier or harder.
  // Returns 'steadier', 'trickier' or null (no change), for the friendly message.
  beforeJump(jump) {
    const inputs = this.makeInputs(jump);
    const p = this.predict(inputs);
    this.lastInputs = inputs;
    this.lastPrediction = p;
    this.pending = { inputs, p };

    const pct = Math.round(p * 100);
    const before = this.floeScale;
    if (p > AI_RULES.HELP_ABOVE) {
      this.floeScale = Math.min(this.floeScale + AI_RULES.STEP, AI_RULES.MAX_SCALE);
      this.meltScale = Math.min(this.meltScale + AI_RULES.STEP, AI_RULES.MAX_SCALE);
      this.lastAction = this.floeScale > before
        ? `Miss chance ${pct}% is above 30%, so new floes got 5% wider and melt 5% slower.`
        : `Miss chance ${pct}% is above 30%, but floes are already as wide as allowed (125%).`;
    } else if (p < AI_RULES.CHALLENGE_BELOW) {
      this.floeScale = Math.max(this.floeScale - AI_RULES.STEP, AI_RULES.MIN_SCALE);
      this.meltScale = Math.max(this.meltScale - AI_RULES.STEP, AI_RULES.MIN_SCALE);
      this.lastAction = this.floeScale < before
        ? `Miss chance ${pct}% is below 10%, so new floes got 5% narrower and melt 5% faster.`
        : `Miss chance ${pct}% is below 10%, but floes are already as narrow as allowed (85%).`;
    } else {
      this.lastAction = `Miss chance ${pct}% is between 10% and 30%, so nothing changed.`;
    }
    // Avoid tiny rounding errors like 0.9500000001.
    this.floeScale = Math.round(this.floeScale * 100) / 100;
    this.meltScale = Math.round(this.meltScale * 100) / 100;

    if (this.floeScale > before) return 'steadier';
    if (this.floeScale < before) return 'trickier';
    return null;
  },

  // Call when the jump's result is known. missed = true if Pip splashed.
  afterJump(missed) {
    if (!this.pending) return;
    const { inputs, p } = this.pending;
    const actual = missed ? 1 : 0;
    for (const { key } of AI_INPUTS) {
      this.weights[key] += AI_RULES.LEARNING_RATE * (actual - p) * inputs[key];
    }
    this.history.push(actual);
    if (this.history.length > AI_RULES.RECENT_JUMPS) this.history.shift();
    this.jumps++;
    this.pending = null;
  }
};

AdaptiveAI.reset();
