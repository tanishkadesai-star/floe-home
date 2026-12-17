// Floe Home – starts the game.
// The numbers come from src/tuning.js; the level code is in src/level-scene.js.

window.floeHomeGame = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: TUNING.GAME_WIDTH,
  height: TUNING.GAME_HEIGHT,
  backgroundColor: '#0b2a4a',
  scale: {
    mode: Phaser.Scale.FIT,          // fit any window, keep the 16:9 shape
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  scene: [LevelScene]
});
