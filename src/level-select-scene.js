// Floe Home – level select: 5 cards showing each level's name and best stars.
// All levels are open, so anyone can play any level (good for judges and the demo).

const LEVEL_NAMES = ['First Hop', 'Thin Ice', 'Slip and Slide', 'Gusty Day', 'Whale Lift'];

class LevelSelectScene extends Phaser.Scene {
  constructor() {
    super('LevelSelectScene');
  }

  create() {
    const cx = TUNING.GAME_WIDTH / 2;
    UI.seaBackground(this);
    this.add.text(cx, 90, 'Choose a level', { ...TEXT_STYLE, fontSize: '64px', fontStyle: 'bold', strokeThickness: 10 }).setOrigin(0.5);

    LEVEL_NAMES.forEach((name, i) => {
      const n = i + 1;
      const x = cx + (i - 2) * 236;
      const y = 350;
      const card = this.add.rectangle(x, y, 212, 280, COLOURS.floe).setStrokeStyle(5, COLOURS.night);
      this.add.text(x, y - 82, String(n), { fontFamily: 'Arial', fontSize: '84px', color: '#1e6fb8', fontStyle: 'bold' }).setOrigin(0.5);
      this.add.text(x, y + 10, name, { fontFamily: 'Arial', fontSize: '28px', color: '#0b2a4a', fontStyle: 'bold', align: 'center', wordWrap: { width: 190 } }).setOrigin(0.5);
      UI.stars(this, x, y + 88, Progress.bestStars(n), 20, 50);

      card.setInteractive({ useHandCursor: true });
      card.on('pointerover', () => card.setFillStyle(0xfff3c4));
      card.on('pointerout', () => card.setFillStyle(COLOURS.floe));
      card.on('pointerup', () => this.startLevel(n));
    });

    this.add.text(cx, 540, 'Click a level, or press 1 to 5', { ...TEXT_STYLE, fontSize: '30px', strokeThickness: 6 }).setOrigin(0.5);
    UI.button(this, cx, 640, 'Back', () => this.scene.start('TitleScene'), { main: false, width: 220 });

    this.input.keyboard.on('keydown', (e) => {
      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 1 && n <= LEVEL_NAMES.length) this.startLevel(n);
      if (e.key === 'Escape') this.scene.start('TitleScene');
    });
  }

  startLevel(n) {
    this.scene.start('LevelScene', { level: n });
  }
}
