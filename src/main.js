// Floe Home – starts the game.
// Numbers: src/tuning.js. Screens: title, level select, level, pause, level complete.

Progress.load();   // read saved stars and fish from this browser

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
  // The first scene in the list is the one that opens.
  scene: [TitleScene, LevelSelectScene, LevelScene, PauseScene, CompleteScene]
});
