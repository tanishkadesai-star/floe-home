// Floe Home – pause menu, shown on top of the frozen level. Esc resumes, R restarts.

class PauseScene extends Phaser.Scene {
  constructor() {
    super('PauseScene');
  }

  init(data) {
    this.levelNumber = data.level;
  }

  create() {
    const cx = TUNING.GAME_WIDTH / 2;
    this.add.rectangle(cx, TUNING.GAME_HEIGHT / 2, TUNING.GAME_WIDTH, TUNING.GAME_HEIGHT, COLOURS.night, 0.65);
    this.add.text(cx, 160, 'Paused', { ...TEXT_STYLE, fontSize: '80px', fontStyle: 'bold', strokeThickness: 12 }).setOrigin(0.5);

    UI.button(this, cx, 320, 'Resume  (Esc)', () => this.resume(), { width: 380 });
    UI.button(this, cx, 420, 'Restart  (R)', () => this.restart(), { width: 380, main: false });
    UI.button(this, cx, 520, 'Levels', () => this.levels(), { width: 380, main: false });

    this.input.keyboard.on('keydown', (e) => {
      if (e.key === 'Escape') this.resume();
      if (e.key === 'r' || e.key === 'R') this.restart();
    });
  }

  resume() {
    this.scene.resume('LevelScene');
    this.scene.stop();
  }

  restart() {
    // Starting the level from here closes this menu and restarts the level.
    AdaptiveAI.reset();   // a reset (R) starts the AI from its default weights
    this.scene.start('LevelScene', { level: this.levelNumber });
  }

  levels() {
    this.scene.stop('LevelScene');
    this.scene.start('LevelSelectScene');
  }
}
