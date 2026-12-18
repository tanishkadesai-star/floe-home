// Simple checks that need nothing installed. Run with:  node tests/run-tests.mjs
// Each check prints PASS or FAIL in plain English.

import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';
import { checkLevels } from './check-levels.mjs';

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

// ---------- Levels (see tests/check-levels.mjs) ----------
for (let n = 1; n <= 5; n++) check(`data/levels/level-${n}.json exists`, existsSync(join(root, `data/levels/level-${n}.json`)));
checkLevels(T, (p) => JSON.parse(read(p)), check);

console.log(failures === 0 ? '\nAll checks passed.' : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
