// Floe Home – shared colours, text style, buttons and stars used by every screen.

const COLOURS = {
  sea: 0x1e6fb8,
  night: 0x0b2a4a,
  wave: 0x4a90d0,
  floe: 0xffffff,
  floeEdge: 0xcfe6f7,
  melt: 0xe2f1ff,         // melting ice is a little blue...
  crack: 0x8fb8de,        // ...with cracks
  slip: 0xeefeff,         // slippery ice is shiny...
  shine: 0x9fe8ff,        // ...with shine stripes
  whale: 0x34465c,
  whaleBelly: 0x8aa0b8,
  checkpoint: 0xff8a3d,   // orange flag on checkpoint floes
  home: 0xffd23f,         // yellow: home ring, stars, main buttons
  pip: 0x2b2b3a,
  white: 0xffffff,
  shadow: 0x000000,
  marker: 0x0b2a4a,       // dark, so it shows on both ice and water
  splash: 0xdff3ff,
  fish: 0xff9f43,
  wind: 0xffffff,
  starEmpty: 0x5d7d9c
};

const TEXT_STYLE = { fontFamily: 'Arial', color: '#ffffff', stroke: '#0b2a4a' };

const UI = {
  // A big, easy-to-tap button. onClick runs when it is clicked or tapped.
  button(scene, x, y, label, onClick, options = {}) {
    const width = options.width || 300;
    const height = options.height || 76;
    const main = options.main !== false;   // main buttons are yellow, others light blue
    const bg = scene.add.rectangle(0, 0, width, height, main ? COLOURS.home : 0xcfe6f7)
      .setStrokeStyle(4, COLOURS.night);
    const text = scene.add.text(0, 0, label, {
      fontFamily: 'Arial', fontSize: `${options.fontSize || 34}px`, color: '#0b2a4a', fontStyle: 'bold', align: 'center'
    }).setOrigin(0.5);
    const button = scene.add.container(x, y, [bg, text]);

    bg.setInteractive({ useHandCursor: true });
    bg.on('pointerover', () => button.setScale(1.06));
    bg.on('pointerout', () => button.setScale(1));
    bg.on('pointerup', () => onClick());
    return button;
  },

  // A row of 3 stars: `count` of them filled yellow, the rest empty.
  stars(scene, x, y, count, size = 26, gap = 64) {
    const row = [];
    for (let i = 0; i < 3; i++) {
      const filled = i < count;
      const star = scene.add.star(x + (i - 1) * gap, y, 5, size * 0.45, size, filled ? COLOURS.home : COLOURS.starEmpty)
        .setStrokeStyle(3, COLOURS.night);
      row.push(star);
    }
    return row;
  },

  // Sea background with a few wave dashes, for menu screens.
  seaBackground(scene) {
    scene.cameras.main.setBackgroundColor(COLOURS.sea);
    for (let i = 0; i < 40; i++) {
      scene.add.rectangle(Phaser.Math.Between(20, TUNING.GAME_WIDTH - 20), Phaser.Math.Between(20, TUNING.GAME_HEIGHT - 20),
        Phaser.Math.Between(30, 70), 4, COLOURS.wave, 0.6);
    }
  }
};
