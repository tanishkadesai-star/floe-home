// Floe Home – first test scene.
// Shows a blue sea, one white ice floe, and Pip (a circle for now) bouncing on it.

const GAME_WIDTH = 1280;
const GAME_HEIGHT = 720;

const SEA_COLOUR = 0x1e6fb8;
const FLOE_COLOUR = 0xffffff;
const PIP_COLOUR = 0x2b2b3a;

const FLOE_WIDTH = 150;   // PRD: floe width 150 px
const BOUNCE_TIME = 900;  // PRD: 0.9 s in the air (milliseconds)

class TestScene extends Phaser.Scene {
  constructor() {
    super('TestScene');
  }

  create() {
    const centreX = GAME_WIDTH / 2;
    const centreY = GAME_HEIGHT / 2;

    // The sea fills the whole screen.
    this.add.rectangle(centreX, centreY, GAME_WIDTH, GAME_HEIGHT, SEA_COLOUR);

    // One white floe in the middle.
    this.add.ellipse(centreX, centreY, FLOE_WIDTH, FLOE_WIDTH * 0.8, FLOE_COLOUR);

    // A soft shadow under Pip shrinks while Pip is high in the air.
    const shadow = this.add.ellipse(centreX, centreY, 40, 20, 0x000000, 0.25);

    // Pip: a circle. The view is top-down, so "bouncing" means
    // growing bigger (closer to the camera) then smaller again.
    const pip = this.add.circle(centreX, centreY, 22, PIP_COLOUR);
    pip.setStrokeStyle(4, 0xffffff);

    this.tweens.add({
      targets: pip,
      scale: 1.6,
      y: centreY - 30,
      duration: BOUNCE_TIME / 2,
      ease: 'Sine.easeOut',
      yoyo: true,
      repeat: -1
    });

    this.tweens.add({
      targets: shadow,
      scale: 0.6,
      alpha: 0.12,
      duration: BOUNCE_TIME / 2,
      ease: 'Sine.easeOut',
      yoyo: true,
      repeat: -1
    });

    // Lets the automatic test know the scene started.
    window.floeHomeReady = true;
  }
}

window.floeHomeGame = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#0b2a4a',
  scale: {
    mode: Phaser.Scale.FIT,          // fit any window, keep the 16:9 shape
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  scene: [TestScene]
});
