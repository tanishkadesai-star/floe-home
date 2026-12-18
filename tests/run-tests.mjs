// Simple checks that need nothing installed. Run with:  node tests/run-tests.mjs
// Each check prints PASS or FAIL in plain English.

import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';
import { checkLevels } from './check-levels.mjs';
import { checkAdaptive } from './check-adaptive.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
let failures = 0;

function check(description, ok) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${description}`);
  if (!ok) failures++;
}

// ---------- Files and folders ----------
for (const p of ['index.html', 'src/main.js', 'src/tuning.js', 'src/level-scene.js',
                 'data/levels/level-1.json', 'assets/vendor/phaser.min.js',
                 'assets/art', 'assets/audio', 'tests', 'docs/PRD.md', 'CLAUDE.md']) {
  check(`${p} exists`, existsSync(join(root, p)));
}

// ---------- No outside websites (PRD: no network calls) ----------
const html = read('index.html');
check('index.html loads Phaser from assets/vendor', html.includes('src="assets/vendor/phaser.min.js"'));
check('index.html loads nothing from the internet', !/(src|href)="https?:/i.test(html));
check('index.html loads tuning.js before the game code',
  html.indexOf('src/tuning.js') > 0 && html.indexOf('src/tuning.js') < html.indexOf('src/level-scene.js'));
for (const f of readdirSync(join(root, 'src'))) {
  const code = read(`src/${f}`);
  check(`src/${f} makes no network calls`, !/fetch\(|XMLHttpRequest|https?:\/\//.test(code));
}

// ---------- Tuning numbers match the PRD Gameplay table ----------
const T = vm.runInNewContext(read('src/tuning.js') + '\n;TUNING');
check('screen is 1280 x 720', T.GAME_WIDTH === 1280 && T.GAME_HEIGHT === 720);
check('game scales to fit the window', read('src/main.js').includes('Phaser.Scale.FIT'));
check('bounce is 0.9 s in the air', T.AIR_TIME === 0.9);
check('hop distances are 220 / 300 (W) / 140 (S)',
  T.HOP_DISTANCE === 220 && T.HOP_DISTANCE_LONG === 300 && T.HOP_DISTANCE_SHORT === 140);
check('steering is 320 px/s', T.STEER_SPEED === 320);
check('floe width is 150 px', T.FLOE_WIDTH === 150);
check('checkpoint every 8 floes', T.CHECKPOINT_EVERY === 8);
check('respawn happens within 2 s', T.RESPAWN_DELAY > 0 && T.RESPAWN_DELAY <= 2);
check('Pip sits in the lower third of the screen',
  T.CAMERA_PIP_SCREEN_Y >= T.GAME_HEIGHT * 2 / 3 && T.CAMERA_PIP_SCREEN_Y < T.GAME_HEIGHT);
check('landing margin is small (0 to 30 px)', T.LANDING_MARGIN >= 0 && T.LANDING_MARGIN <= 30);

// ---------- Mechanics numbers ----------
check('melting floes sink 2.5 s after landing (PRD)', T.MELT_DELAY === 2.5);
check('wind is weaker than steering, so Pip can fight a gust', T.WIND_PUSH < T.STEER_SPEED);
check('a whale launches further than a long hop', T.WHALE_DISTANCE > T.HOP_DISTANCE_LONG);
check('gusts warn before they blow', T.GUST_WARNING_TIME > 0);

// ---------- Screens are all loaded, in the right order ----------
const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
for (const f of ['ui.js', 'progress.js', 'adaptiveAi.js', 'title-scene.js', 'level-select-scene.js', 'level-scene.js', 'pause-scene.js', 'complete-scene.js']) {
  check(`index.html loads src/${f}`, scripts.includes(`src/${f}`));
}
check('main.js is loaded last', scripts[scripts.length - 1] === 'src/main.js');
check('tuning.js and ui.js load before the screens',
  scripts.indexOf('src/ui.js') > scripts.indexOf('src/tuning.js') && scripts.indexOf('src/ui.js') < scripts.indexOf('src/title-scene.js'));
check('the game opens on the title screen', /scene:\s*\[\s*TitleScene/.test(read('src/main.js')));
check('Esc pauses and R restarts in a level', /'Escape'/.test(read('src/level-scene.js')) && /'r'/.test(read('src/level-scene.js')));

// ---------- Stars and saving (PRD: progress survives a page refresh) ----------
// A pretend browser storage, so we can test saving without a browser.
function makeBrowser(storage) {
  const localStorage = {
    getItem: (k) => (k in storage ? storage[k] : null),
    setItem: (k, v) => { storage[k] = String(v); }
  };
  const ctx = vm.createContext({ localStorage });
  vm.runInContext(read('src/tuning.js') + '\n' + read('src/progress.js') + '\n;this.Progress = Progress;', ctx);
  ctx.Progress.load();
  return ctx.Progress;
}
const storage = {};
let P = makeBrowser(storage);
check('70% of 9 fish is 7 (rounded up)', P.fishNeeded(9) === 7);
check('70% of 10 fish is exactly 7', P.fishNeeded(10) === 7);
check('finishing with all fish and no splashes = 3 stars', P.starsFor(9, 9, 0).stars === 3);
check('finishing with 70% fish and no splashes = 3 stars', P.starsFor(7, 9, 0).stars === 3);
check('too few fish, no splashes = 2 stars', P.starsFor(6, 9, 0).stars === 2);
check('all fish but one splash = 2 stars', P.starsFor(9, 9, 1).stars === 2);
check('just finishing = 1 star', P.starsFor(0, 9, 3).stars === 1);
check('a new game has no stars and no fish', P.bestStars(1) === 0 && P.data.totalFish === 0);
P.recordFinish(1, 2, 7);
const second = P.recordFinish(1, 1, 3);
check('a worse result never lowers your best stars', P.bestStars(1) === 2 && second.newBest === false);
check('fish from every finished level are added up', P.data.totalFish === 10);
P = makeBrowser(storage);   // like refreshing the page
check('stars and fish are still there after a refresh', P.bestStars(1) === 2 && P.data.totalFish === 10);
P = makeBrowser({ 'floe-home-progress-v1': '{broken' });
check('damaged saved data starts a fresh game instead of crashing', P.bestStars(1) === 0 && P.data.totalFish === 0);

// ---------- Levels (see tests/check-levels.mjs) ----------
for (let n = 1; n <= 5; n++) check(`data/levels/level-${n}.json exists`, existsSync(join(root, `data/levels/level-${n}.json`)));
checkLevels(T, (p) => JSON.parse(read(p)), check);

// ---------- Adaptive difficulty AI (see tests/check-adaptive.mjs) ----------
check('adaptiveAi.js loads before the level code',
  scripts.indexOf('src/adaptiveAi.js') < scripts.indexOf('src/level-scene.js'));
checkAdaptive(read, check);

console.log(failures === 0 ? '\nAll checks passed.' : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
