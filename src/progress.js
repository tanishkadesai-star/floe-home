// Floe Home – saving progress in the browser (local storage) and working out stars.
// Nothing here is ever sent anywhere: it stays on this computer, in this browser.

const Progress = {
  KEY: 'floe-home-progress-v1',
  data: null,

  defaults() {
    return {
      levels: {},     // e.g. { "1": { stars: 2, bestFish: 7 } }
      totalFish: 0    // every fish collected in finished levels, added up
    };
  },

  // Read saved progress. If nothing is saved, or it's damaged, start fresh.
  load() {
    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(this.KEY));
    } catch (e) {
      saved = null;
    }
    const ok = saved && typeof saved === 'object' && saved.levels && typeof saved.levels === 'object';
    this.data = ok ? { ...this.defaults(), ...saved } : this.defaults();
    return this.data;
  },

  save() {
    try {
      localStorage.setItem(this.KEY, JSON.stringify(this.data));
    } catch (e) {
      // Saving can fail in private browsing. The game still works; progress just isn't kept.
    }
  },

  // How many fish give the fish star (70% of the level's fish, rounded up).
  fishNeeded(fishTotal) {
    return Math.ceil(fishTotal * TUNING.STAR_FISH_SHARE - 1e-9);
  },

  // PRD stars: 1 for finishing, +1 for 70% of the fish, +1 for no misses.
  starsFor(fish, fishTotal, misses) {
    const fishStar = fish >= this.fishNeeded(fishTotal);
    const noMissStar = misses === 0;
    return { stars: 1 + (fishStar ? 1 : 0) + (noMissStar ? 1 : 0), fishStar, noMissStar };
  },

  bestStars(level) {
    const saved = this.data.levels[level];
    return saved ? saved.stars : 0;
  },

  // Call when a level is finished. Keeps the best result and adds the fish to the total.
  recordFinish(level, stars, fish) {
    const before = this.data.levels[level] || { stars: 0, bestFish: 0 };
    this.data.levels[level] = {
      stars: Math.max(before.stars, stars),
      bestFish: Math.max(before.bestFish, fish)
    };
    this.data.totalFish += fish;
    this.save();
    return { newBest: stars > before.stars };
  }
};
