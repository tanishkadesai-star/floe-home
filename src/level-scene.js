// Floe Home – the level scene: Pip hopping across floes.
// Placeholder shapes only. All feel numbers live in src/tuning.js.

const T = TUNING;

const COLOURS = {
  sea: 0x1e6fb8,
  wave: 0x4a90d0,
  floe: 0xffffff,
  floeEdge: 0xcfe6f7,
  checkpoint: 0xff8a3d,   // orange flag on checkpoint floes
  home: 0xffd23f,         // yellow ring on the last floe
  pip: 0x2b2b3a,
  pipBelly: 0xffffff,
  shadow: 0x000000,
  marker: 0x0b2a4a,       // dark, so it shows on both ice and water
  splash: 0xdff3ff
};

class LevelScene extends Phaser.Scene {
  constructor() {
    super('LevelScene');
  }

  preload() {
    this.load.json('level-1', 'data/levels/level-1.json');
  }

  create() {
    this.level = this.cache.json.get('level-1');
    this.cameras.main.setBackgroundColor(COLOURS.sea);

    // In the game world, "up the screen" means smaller y numbers.
    // The level file counts y upward from the start, so we flip it here.
    this.startY = 0;
    this.floes = this.level.floes.map((f, index) => ({
      index,
      x: f.x,
      y: this.startY - f.y,
      rx: T.FLOE_WIDTH / 2,
      ry: (T.FLOE_WIDTH * T.FLOE_DEPTH_RATIO) / 2,
      isCheckpoint: index % T.CHECKPOINT_EVERY === 0,
      isHome: index === this.level.floes.length - 1
    }));

    this.drawWaves();
    this.drawFloes();

    // Landing marker, shadow and Pip (drawn in that order, so Pip is on top).
    this.marker = this.add.ellipse(0, 0, 48, 32).setStrokeStyle(4, COLOURS.marker, 1).setAlpha(T.MARKER_ALPHA);
    this.shadow = this.add.ellipse(0, 0, T.PIP_RADIUS * 2.2, T.PIP_RADIUS * 1.1, COLOURS.shadow, 1);
    this.pip = this.add.container(0, 0, [
      this.add.circle(0, 0, T.PIP_RADIUS, COLOURS.pip).setStrokeStyle(4, COLOURS.pipBelly),
      this.add.circle(0, -T.PIP_RADIUS * 0.45, T.PIP_RADIUS * 0.35, COLOURS.pipBelly) // a "face" so you can see which way is up
    ]);

    // Simple on-screen text (stays still while the camera moves).
    this.hud = this.add.text(24, 20, '', { fontFamily: 'Arial', fontSize: '32px', color: '#ffffff' })
      .setScrollFactor(0).setStroke('#0b2a4a', 6);
    this.hint = this.add.text(T.GAME_WIDTH / 2, T.GAME_HEIGHT - 40,
      'A / D  steer      W  hop far      S  hop short      or drag',
      { fontFamily: 'Arial', fontSize: '28px', color: '#ffffff' })
      .setOrigin(0.5).setScrollFactor(0).setStroke('#0b2a4a', 6);
    this.banner = this.add.text(T.GAME_WIDTH / 2, T.GAME_HEIGHT / 2 - 80, '',
      { fontFamily: 'Arial', fontSize: '64px', color: '#ffffff', fontStyle: 'bold' })
      .setOrigin(0.5).setScrollFactor(0).setStroke('#0b2a4a', 10);

    this.setUpControls();

    this.checkpointIndex = 0;
    this.bestFloe = 0;
    this.squashTimer = 0;
    this.placePipOn(this.floes[0]);
    this.cameras.main.scrollY = this.pipY - T.CAMERA_PIP_SCREEN_Y;
    this.updateHud();

    // Lets the automatic checks know the scene started.
    window.floeHomeReady = true;
  }

  // ---------- Drawing the level ----------

  drawWaves() {
    // Faint wave dashes so you can see the camera moving over the sea.
    const top = this.floes[this.floes.length - 1].y - T.GAME_HEIGHT;
    const bottom = this.startY + T.GAME_HEIGHT;
    for (let y = bottom; y > top; y -= 90) {
      for (let i = 0; i < 4; i++) {
        const x = Phaser.Math.Between(40, T.GAME_WIDTH - 40);
        this.add.rectangle(x, y + Phaser.Math.Between(-30, 30), Phaser.Math.Between(30, 70), 4, COLOURS.wave, 0.6);
      }
    }
  }

  drawFloes() {
    for (const f of this.floes) {
      this.add.ellipse(f.x, f.y + 6, f.rx * 2, f.ry * 2, COLOURS.floeEdge);   // thin edge for depth
      this.add.ellipse(f.x, f.y, f.rx * 2, f.ry * 2, COLOURS.floe);
      if (f.isCheckpoint && !f.isHome) {
        this.add.rectangle(f.x + f.rx - 22, f.y - 18, 4, 40, 0x555555);        // flag pole
        this.add.triangle(f.x + f.rx - 20, f.y - 30, 0, 0, 0, 20, 26, 10, COLOURS.checkpoint).setOrigin(0, 0);
      }
      if (f.isHome) {
        this.add.ellipse(f.x, f.y, f.rx * 2 - 16, f.ry * 2 - 16).setStrokeStyle(6, COLOURS.home);
      }
    }
  }

  // ---------- Controls ----------

  setUpControls() {
    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT');
    this.drag = null;

    this.input.on('pointerdown', (p) => {
      this.drag = { startX: p.x, startY: p.y, pipStartX: this.pipX };
    });
    this.input.on('pointerup', () => { this.drag = null; });
    this.input.on('pointerupoutside', () => { this.drag = null; });
  }

  // Which way to steer: -1 left, 0 none, 1 right. Also returns a target x for drags.
  readSteering() {
    const k = this.keys;
    let dir = 0;
    if (k.A.isDown || k.LEFT.isDown) dir -= 1;
    if (k.D.isDown || k.RIGHT.isDown) dir += 1;
    if (dir !== 0) return { dir };

    if (this.drag) {
      const p = this.input.activePointer;
      const targetX = this.drag.pipStartX + (p.x - this.drag.startX) * T.DRAG_SENSITIVITY;
      return { targetX };
    }
    return { dir: 0 };
  }

  // How far this hop goes, from W/S or dragging up/down.
  readHopDistance() {
    const k = this.keys;
    let long = k.W.isDown || k.UP.isDown;
    let short = k.S.isDown || k.DOWN.isDown;
    if (this.drag) {
      const dy = this.input.activePointer.y - this.drag.startY;
      if (dy < -T.DRAG_DISTANCE_DEADZONE) long = true;
      if (dy > T.DRAG_DISTANCE_DEADZONE) short = true;
    }
    if (long && !short) return T.HOP_DISTANCE_LONG;
    if (short && !long) return T.HOP_DISTANCE_SHORT;
    return T.HOP_DISTANCE;
  }

  // ---------- Each frame ----------

  update(time, deltaMs) {
    const dt = Math.min(deltaMs / 1000, 0.05); // seconds; capped so a slow frame can't teleport Pip

    if (this.state === 'hopping') {
      this.updateHop(dt);
    } else if (this.state === 'home') {
      this.hopTime = (this.hopTime + dt) % T.AIR_TIME; // happy bouncing in place
    }

    this.drawPip(dt);
    this.updateCamera(dt);
  }

  updateHop(dt) {
    // Steering left and right.
    const steer = this.readSteering();
    let moveX = 0;
    if (steer.targetX !== undefined) {
      const diff = steer.targetX - this.pipX;
      moveX = Math.sign(diff) * Math.min(Math.abs(diff), T.STEER_SPEED * dt);
    } else {
      moveX = steer.dir * T.STEER_SPEED * dt;
    }
    this.pipX = Phaser.Math.Clamp(this.pipX + moveX, T.EDGE_PADDING, T.GAME_WIDTH - T.EDGE_PADDING);

    // Moving forward (up the screen). The speed is set so a whole hop covers the chosen distance.
    this.forwardSpeed = this.readHopDistance() / T.AIR_TIME;
    const step = Math.min(dt, T.AIR_TIME - this.hopTime);
    this.pipY -= this.forwardSpeed * step;
    this.hopTime += dt;

    if (this.hopTime >= T.AIR_TIME) this.land();
  }

  land() {
    const floe = this.floeUnderPip();
    if (!floe) {
      this.splash();
      return;
    }

    this.squashTimer = T.SQUASH_TIME;
    this.hopTime = 0;
    this.bestFloe = Math.max(this.bestFloe, floe.index);

    if (floe.isCheckpoint && floe.index > this.checkpointIndex) {
      this.checkpointIndex = floe.index;
      this.flashBanner('Checkpoint!');
    }
    if (floe.isHome) {
      this.state = 'home';
      this.pipX = floe.x;
      this.pipY = floe.y;
      this.banner.setText('Home! Level 1 done').setAlpha(1);
    }
    this.updateHud();
  }

  // A landing counts if Pip's centre is inside the floe's oval, plus a small forgiving margin.
  floeUnderPip() {
    for (const f of this.floes) {
      const dx = (this.pipX - f.x) / (f.rx + T.LANDING_MARGIN);
      const dy = (this.pipY - f.y) / (f.ry + T.LANDING_MARGIN);
      if (dx * dx + dy * dy <= 1) return f;
    }
    return null;
  }

  // ---------- Missing a floe ----------

  splash() {
    this.state = 'splash';
    this.pip.setVisible(false);
    this.shadow.setVisible(false);
    this.marker.setVisible(false);

    const x = this.pipX, y = this.pipY;
    // Two rings spreading out...
    for (let i = 0; i < 2; i++) {
      const ring = this.add.circle(x, y, 10).setStrokeStyle(5, COLOURS.splash);
      this.tweens.add({ targets: ring, scale: 5 + i * 2, alpha: 0, duration: 700, delay: i * 150, onComplete: () => ring.destroy() });
    }
    // ...and droplets flying out.
    for (let i = 0; i < 10; i++) {
      const angle = (Math.PI * 2 * i) / 10;
      const drop = this.add.circle(x, y, 6, COLOURS.splash);
      this.tweens.add({
        targets: drop,
        x: x + Math.cos(angle) * 70, y: y + Math.sin(angle) * 50,
        scale: 0.2, alpha: 0, duration: 500, ease: 'Quad.easeOut',
        onComplete: () => drop.destroy()
      });
    }

    this.time.delayedCall(T.RESPAWN_DELAY * 1000, () => {
      this.placePipOn(this.floes[this.checkpointIndex]);
      this.pip.setVisible(true).setAlpha(0);
      this.shadow.setVisible(true);
      this.marker.setVisible(true);
      this.tweens.add({ targets: this.pip, alpha: 1, duration: 200 });
    });
  }

  placePipOn(floe) {
    this.pipX = floe.x;
    this.pipY = floe.y;
    this.hopTime = 0;
    this.forwardSpeed = T.HOP_DISTANCE / T.AIR_TIME;
    this.state = 'hopping';
  }

  // ---------- Drawing Pip, shadow, marker and camera ----------

  drawPip(dt) {
    // height goes 0 → 1 → 0 over one hop (a smooth arc).
    const phase = this.hopTime / T.AIR_TIME;
    const height = Math.sin(Math.PI * Phaser.Math.Clamp(phase, 0, 1));
    const size = 1 + (T.PEAK_SCALE - 1) * height;

    // Stretch while moving fast up or down, squash right after landing.
    let sx = 1, sy = 1;
    const speed = Math.abs(Math.cos(Math.PI * phase));
    sx -= T.STRETCH_AMOUNT * 0.5 * speed;
    sy += T.STRETCH_AMOUNT * speed;
    if (this.squashTimer > 0) {
      this.squashTimer -= dt;
      const k = Math.max(this.squashTimer, 0) / T.SQUASH_TIME;
      sx = 1 + T.SQUASH_AMOUNT * k;
      sy = 1 - T.SQUASH_AMOUNT * k;
    }

    this.pip.setPosition(this.pipX, this.pipY - T.PEAK_LIFT * height);
    this.pip.setScale(size * sx, size * sy);

    // Shadow stays on the ice/water and shrinks as Pip goes higher.
    this.shadow.setPosition(this.pipX, this.pipY + T.PIP_RADIUS * 0.3);
    this.shadow.setScale(1 - 0.4 * height).setAlpha(T.SHADOW_ALPHA * (1 - 0.5 * height));

    // Landing marker: where Pip will land if nothing changes.
    if (this.state === 'hopping') {
      const timeLeft = Math.max(T.AIR_TIME - this.hopTime, 0);
      this.marker.setPosition(this.pipX, this.pipY - this.forwardSpeed * timeLeft).setVisible(true);
    } else if (this.state === 'home') {
      this.marker.setVisible(false);
    }
  }

  updateCamera(dt) {
    // Smoothly slide so Pip sits in the lower third of the screen.
    const target = this.pipY - T.CAMERA_PIP_SCREEN_Y;
    const blend = 1 - Math.pow(1 - T.CAMERA_SMOOTHING, dt * 60); // same feel at any frame rate
    const cam = this.cameras.main;
    cam.scrollY += (target - cam.scrollY) * blend;
  }

  // ---------- Text ----------

  updateHud() {
    this.hud.setText(`Floe ${this.bestFloe + 1} / ${this.floes.length}`);
  }

  flashBanner(message) {
    this.banner.setText(message).setAlpha(1);
    this.tweens.add({ targets: this.banner, alpha: 0, delay: 800, duration: 400 });
  }
}
