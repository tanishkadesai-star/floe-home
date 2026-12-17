# Floe Home – rules for Claude

The team are two beginners who don't code. Keep things simple and explain everything.

1. **Follow `docs/PRD.md`.** It is the source of truth. If a request conflicts with it, say so.
2. **Browser game in plain JavaScript with Phaser.** No TypeScript, no frameworks, no npm packages in the game.
3. **No build step.** Opening `index.html` through a simple static server must run the game. Phaser lives in `assets/vendor/` so the game needs no outside website.
4. **Small changes.** One stage at a time; keep each commit focused.
5. **Never break a working version.** Work on a branch, test, then merge. If something breaks, roll back first, fix second.
6. **Explain in plain English.** Say what changed, why, and what the team should see on screen. Avoid jargon or explain it.
7. **Run the tests after each stage** (`node tests/run-tests.mjs`) and check the page loads with no console errors.
8. **Ask before adding anything outside the PRD** – new features, libraries, services or files that the PRD does not call for.
9. **All art, names and levels must be original.** No copying from existing games, characters or assets.

## Folder layout

- `index.html` – the page that loads the game
- `src/` – game code (JavaScript)
- `data/` – JSON files non-coders can edit (levels, facts, quiz, guide answers)
- `assets/art/`, `assets/audio/` – original art and sound
- `assets/vendor/` – third-party files (Phaser)
- `tests/` – automated checks
- `docs/` – PRD and notes
