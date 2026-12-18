// Floe Home – level complete: stars and what earned them.
// (The fact card and optional quiz from the PRD come in a later stage.)

class CompleteScene extends Phaser.Scene {
  constructor() {
    super('CompleteScene');
  }

  // data: { level, fish, fishTotal, misses, stars, fishStar, noMissStar, newBest }
  init(data) {
    this.result = data;
  }

  create() {
    const r = this.result;
    const cx = TUNING.GAME_WIDTH / 2;
    const isLast = r.level >= LEVEL_NAMES.length;

    this.add.rectangle(cx, TUNING.GAME_HEIGHT / 2, TUNING.GAME_WIDTH, TUNING.GAME_HEIGHT, COLOURS.night, 0.55);
    this.add.rectangle(cx, 340, 820, 580, COLOURS.night, 0.92).setStrokeStyle(6, COLOURS.home);

    const title = isLast ? 'Pip is home at last!' : `Level ${r.level} done!`;
    this.add.text(cx, 100, title, { ...TEXT_STYLE, fontSize: '58px', fontStyle: 'bold', strokeThickness: 8 }).setOrigin(0.5);

    // Stars pop in one by one.
    UI.stars(this, cx, 200, r.stars, 44, 110).forEach((star, i) => {
      star.setScale(0);
      this.tweens.add({ targets: star, scale: 1, delay: 250 + i * 250, duration: 300, ease: 'Back.easeOut' });
    });

    // What each star is for.
    const lines = [
      [true, 'Made it home'],
      [r.fishStar, `Fish: ${r.fish} / ${r.fishTotal}  (${Progress.fishNeeded(r.fishTotal)} needed)`],
      [r.noMissStar, r.misses === 0 ? 'No splashes' : `Splashes: ${r.misses}  (0 needed)`]
    ];
    lines.forEach(([earned, text], i) => {
      this.add.text(cx - 280, 290 + i * 50, `${earned ? '★' : '☆'}  ${text}`, {
        fontFamily: 'Arial', fontSize: '32px', color: earned ? '#ffd23f' : '#9fb6cc'
      }).setOrigin(0, 0.5);
    });
    if (r.newBest) {
      this.add.text(cx, 450, 'New best!', { ...TEXT_STYLE, color: '#ffd23f', fontSize: '30px', fontStyle: 'bold', strokeThickness: 5 }).setOrigin(0.5);
    }

    // Buttons. Keys: Enter = next level, R = play again, Esc = levels.
    if (isLast) {
      UI.button(this, cx - 170, 545, 'Levels  (Enter)', () => this.levels(), { width: 320, fontSize: 30 });
      UI.button(this, cx + 170, 545, 'Play again  (R)', () => { AdaptiveAI.reset(); this.play(r.level); }, { width: 320, fontSize: 30, main: false });
    } else {
      UI.button(this, cx - 250, 545, 'Next  (Enter)', () => this.play(r.level + 1), { width: 240, fontSize: 30 });
      UI.button(this, cx, 545, 'Again  (R)', () => { AdaptiveAI.reset(); this.play(r.level); }, { width: 240, fontSize: 30, main: false });
      UI.button(this, cx + 250, 545, 'Levels  (Esc)', () => this.levels(), { width: 240, fontSize: 30, main: false });
    }

    this.input.keyboard.on('keydown', (e) => {
      if (e.key === 'Enter') isLast ? this.levels() : this.play(r.level + 1);
      if (e.key === 'r' || e.key === 'R') {
        AdaptiveAI.reset();   // a reset (R) starts the AI from its default weights
        this.play(r.level);
      }
      if (e.key === 'Escape') this.levels();
    });
  }

  play(level) {
    // Starting the level from here closes this screen and (re)starts the level.
    this.scene.start('LevelScene', { level });
  }

  levels() {
    this.scene.stop('LevelScene');
    this.scene.start('LevelSelectScene');
  }
}
