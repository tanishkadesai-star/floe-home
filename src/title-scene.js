// Floe Home – title screen.

class TitleScene extends Phaser.Scene {
  constructor() {
    super('TitleScene');
  }

  create() {
    const cx = TUNING.GAME_WIDTH / 2;
    UI.seaBackground(this);

    // A floe with Pip bouncing on it.
    this.add.ellipse(cx, 430, 230, 170, COLOURS.floeEdge);
    this.add.ellipse(cx, 424, 230, 170, COLOURS.floe);
    const shadow = this.add.ellipse(cx, 440, 50, 25, COLOURS.shadow, 0.35);
    const pip = this.add.container(cx, 430, [
      this.add.circle(0, 0, 28, COLOURS.pip).setStrokeStyle(5, COLOURS.white),
      this.add.circle(0, -13, 10, COLOURS.white)
    ]);
    this.tweens.add({ targets: pip, y: 395, scale: 1.5, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.easeOut' });
    this.tweens.add({ targets: shadow, scale: 0.6, alpha: 0.15, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.easeOut' });

    this.add.text(cx, 120, 'Floe Home', { ...TEXT_STYLE, fontSize: '110px', fontStyle: 'bold', strokeThickness: 14 }).setOrigin(0.5);
    this.add.text(cx, 215, 'Help Pip hop home across the breaking ice', { ...TEXT_STYLE, fontSize: '34px', strokeThickness: 6 }).setOrigin(0.5);

    UI.button(this, cx, 600, 'Play', () => this.play());
    this.add.text(cx, 672, `Fish collected: ${Progress.data.totalFish}`, { ...TEXT_STYLE, fontSize: '26px', strokeThickness: 5 }).setOrigin(0.5);

    // F1 opens the AI panel in a level. Claiming it here (for the whole game) stops the browser's help page.
    this.input.keyboard.addCapture('F1');
    this.input.keyboard.on('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') this.play();
    });

    window.floeHomeReady = true;
  }

  play() {
    this.scene.start('LevelSelectScene');
  }
}
