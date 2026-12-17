// Simple checks that need nothing installed. Run with:  node tests/run-tests.mjs
// Each check prints PASS or FAIL in plain English.

import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
let failures = 0;

function check(description, ok) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${description}`);
  if (!ok) failures++;
}

// Files and folders
for (const p of ['index.html', 'src/main.js', 'assets/vendor/phaser.min.js',
                 'data', 'assets/art', 'assets/audio', 'tests', 'docs/PRD.md', 'CLAUDE.md']) {
  check(`${p} exists`, existsSync(join(root, p)));
}

const html = read('index.html');
const main = read('src/main.js');

// No outside websites (PRD: no network calls)
check('index.html loads Phaser from assets/vendor', html.includes('src="assets/vendor/phaser.min.js"'));
check('index.html loads nothing from the internet', !/(src|href)="https?:/i.test(html));
check('game code makes no network calls', !/fetch\(|XMLHttpRequest|https?:\/\//.test(main));

// Screen size (PRD: 1280x720, scales to fit)
check('game is 1280 wide', /GAME_WIDTH\s*=\s*1280/.test(main));
check('game is 720 tall', /GAME_HEIGHT\s*=\s*720/.test(main));
check('game scales to fit the window', main.includes('Phaser.Scale.FIT'));

// Phaser file looks complete
const phaser = read('assets/vendor/phaser.min.js');
check('Phaser file is complete (over 1 MB)', phaser.length > 1_000_000);

console.log(failures === 0 ? '\nAll checks passed.' : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
