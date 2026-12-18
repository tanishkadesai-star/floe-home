// Floe Home – the level scene: Pip hopping across floes.
// Placeholder shapes only. All feel numbers live in src/tuning.js.
// Level layouts live in data/levels/level-1.json ... level-5.json.

const T = TUNING;
const LEVEL_COUNT = 5;
// Colours, text style and buttons are shared with the menus: see src/ui.js.

class LevelScene extends Phaser.Scene {
  constructor() {
    super('LevelScene');
  }

  init(data) {
    this.levelNumber = (data && data.level) || 1;
  }

  preload() {
    for (let n = 1; n <= LEVEL_COUNT; n++) {
      this.load.json(`level-${n}`, `data/levels/level-${n}.json`);
    }
  }

  create() {
    this.level = this.cache.json.get(`level-${this.levelNumber}`);
    this.cameras.main.setBackgroundColor(COLOURS.sea);

    // In the game world, "up the screen" means smaller y numbers.
    // The level files count y upward from the start, so we flip it here.
    const last = this.level.floes.length - 1;
    this.floes = this.level.floes.map((f, index) => {
      const width = f.width || T.FLOE_WIDTH;
      return {
        index,
        x: f.x,
        y: -f.y,
        type: f.type || 'normal',
        rx: width / 2,
        ry: (width * T.FLOE_DEPTH_RATIO) / 2,
        isCheckpoint: index % T.CHECKPOINT_EVERY === 0 && index !== last,
        isHome: index === last,
        meltTimer: null,  // starts counting when Pip lands on a melting floe
        size: 1,          // shrinks while melting
        aiScale: 1,       // width set by the adaptive AI (0.85 to 1.25), fixed once the floe is on screen
        meltDelay: T.MELT_DELAY, // melt time, also set by the adaptive AI
        sunk: false
      };
    });
    this.fish = (this.level.fish || []).map((f) => ({ x: f.x, y: -f.y, got: false }));
    this.windZones = (this.level.wind || []).map((w) => ({
      top: -w.to, bottom: -w.from, dir: w.direction === 'left' ? -1 : 1
    }));

    this.drawWaves();
    this.drawFloes();
    this.drawFamily();
    this.drawFish();

    // Landing marker, shadow and Pip (drawn in that order, so Pip is on top).
    this.marker = this.add.ellipse(0, 0, 48, 32).setStrokeStyle(4, COLOURS.marker, 1).setAlpha(T.MARKER_ALPHA);
    this.shadow = this.add.ellipse(0, 0, T.PIP_RADIUS * 2.2, T.PIP_RADIUS * 1.1, COLOURS.shadow, 1);
    this.pip = this.add.container(0, 0, [
      this.add.circle(0, 0, T.PIP_RADIUS, COLOURS.pip).setStrokeStyle(4, COLOURS.white),
      this.add.circle(0, -T.PIP_RADIUS * 0.45, T.PIP_RADIUS * 0.35, COLOURS.white) // a "face" so you can see which way is up
    ]);

    this.createWindLines();
    this.createText();
    this.setUpControls();

    this.checkpointIndex = 0;
    this.bestFloe = 0;
    this.fishCount = 0;
    this.misses = 0;
    this.squashTimer = 0;
    this.windClock = 0;
    this.currentZone = null;
    this.windPush = 0;
    this.placePipOn(this.floes[0]);
    this.cameras.main.scrollY = this.pipY - T.CAMERA_PIP_SCREEN_Y;
    this.updateHud();
    this.showIntro();

    // Lets the automatic checks know the scene started.
    window.floeHomeReady = true;
  }

  // ======================================================
  //  Drawing the level
  // ======================================================

  drawWaves() {
    // Faint wave dashes so you can see the camera moving over the sea.
    const top = this.floes[this.floes.length - 1].y - T.GAME_HEIGHT;
    const bottom = T.GAME_HEIGHT;
    for (let y = bottom; y > top; y -= 90) {
      for (let i = 0; i < 4; i++) {
        const x = Phaser.Math.Between(40, T.GAME_WIDTH - 40);
        this.add.rectangle(x, y + Phaser.Math.Between(-30, 30), Phaser.Math.Between(30, 70), 4, COLOURS.wave, 0.6);
      }
    }
  }

  drawFloes() {
    for (const f of this.floes) {
      const w = f.rx * 2, h = f.ry * 2;
      const parts = [];

      if (f.type === 'whale') {
        // A whale seen from above, swimming up the screen: tail at the bottom.
        parts.push(this.add.triangle(0, f.ry + 18, -34, 18, 34, 18, 0, -10, COLOURS.whale));
        parts.push(this.add.ellipse(0, 0, w * 0.75, h * 1.2, COLOURS.whale));
        parts.push(this.add.ellipse(0, 6, w * 0.4, h * 0.75, COLOURS.whaleBelly));
        parts.push(this.add.circle(-w * 0.22, -h * 0.25, 5, COLOURS.white));
        parts.push(this.add.circle(w * 0.22, -h * 0.25, 5, COLOURS.white));
        parts.push(this.add.circle(0, -h * 0.45, 4, 0x1b2633)); // blowhole
      } else {
        parts.push(this.add.ellipse(0, 6, w, h, COLOURS.floeEdge));   // thin edge for depth
        const top = f.type === 'melt' ? COLOURS.melt : f.type === 'slip' ? COLOURS.slip : COLOURS.floe;
        parts.push(this.add.ellipse(0, 0, w, h, top));
        if (f.type === 'melt') {
          parts.push(this.add.rectangle(-w * 0.12, -4, w * 0.45, 3, COLOURS.crack).setRotation(0.5));
          parts.push(this.add.rectangle(w * 0.15, 8, w * 0.35, 3, COLOURS.crack).setRotation(-0.6));
        }
        if (f.type === 'slip') {
          parts.push(this.add.rectangle(-w * 0.1, -h * 0.15, w * 0.5, 6, COLOURS.shine).setRotation(-0.35));
          parts.push(this.add.rectangle(w * 0.08, h * 0.12, w * 0.35, 6, COLOURS.shine).setRotation(-0.35));
        }
      }

      if (f.isCheckpoint) {
        parts.push(this.add.rectangle(f.rx - 22, -18, 4, 40, 0x555555));        // flag pole
        parts.push(this.add.triangle(f.rx - 20, -30, 0, 0, 0, 20, 26, 10, COLOURS.checkpoint).setOrigin(0, 0));
      }
      if (f.isHome) {
        parts.push(this.add.ellipse(0, 0, w - 16, h - 16).setStrokeStyle(6, COLOURS.home));
      }

      f.view = this.add.container(f.x, f.y, parts);
      if (f.type === 'whale') {
        // Whales gently bob so they look alive.
        // (Bobbing up and down, not growing, so it doesn't fight the AI's floe size.)
        this.tweens.add({ targets: f.view, y: f.y - 4, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
    }
  }

  // Pip's family waits on the home floe: two grown-up penguins.
  drawFamily() {
    const home = this.floes[this.floes.length - 1];
    this.family = [-1, 1].map((side) => this.add.container(home.x + side * home.rx * 0.55, home.y - 6, [
      this.add.ellipse(0, 10, 50, 22, COLOURS.shadow, 0.3),
      this.add.circle(0, 0, 30, COLOURS.pip).setStrokeStyle(4, COLOURS.white),
      this.add.circle(0, -12, 11, COLOURS.white),
      this.add.triangle(0, -26, -6, 0, 6, 0, 0, -9, COLOURS.home)   // beak
    ]));
  }

  drawFish() {
    for (const f of this.fish) {
      f.view = this.add.container(f.x, f.y, [
        this.add.triangle(16, 0, 0, 0, 12, -9, 12, 9, COLOURS.fish),  // tail
        this.add.ellipse(0, 0, 30, 16, COLOURS.fish),
        this.add.circle(-8, -2, 2.5, COLOURS.pip)                   // eye
      ]);
      this.tweens.add({ targets: f.view, y: f.y - 5, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  }

  createWindLines() {
    // Streaks that blow across the screen in windy stretches.
    // They stay still on screen while the camera moves (scroll factor 0).
    this.windLines = [];
    for (let i = 0; i < 26; i++) {
      const line = this.add.rectangle(
        Phaser.Math.Between(0, T.GAME_WIDTH), Phaser.Math.Between(60, T.GAME_HEIGHT - 60),
        80, 3, COLOURS.wind).setScrollFactor(0).setAlpha(0);
      line.speedJitter = Phaser.Math.FloatBetween(0.7, 1.3);
      this.windLines.push(line);
    }
  }

  createText() {
    this.hud = this.add.text(24, 20, '', { ...TEXT_STYLE, fontSize: '30px', strokeThickness: 6 }).setScrollFactor(0);
    this.controlsHint = this.add.text(T.GAME_WIDTH / 2, T.GAME_HEIGHT - 36,
      'A / D  steer      W  far      S  short      or drag      Esc  pause      R  restart',
      { ...TEXT_STYLE, fontSize: '24px', strokeThickness: 5 }).setOrigin(0.5).setScrollFactor(0);
    // Pause button for mouse and touch (Esc does the same).
    // Scroll factor 0 on the button AND its parts, so its picture and its clickable area both stay on screen.
    const pauseButton = UI.button(this, T.GAME_WIDTH - 60, 50, 'II', () => this.pause(), { width: 76, height: 64, main: false });
    [pauseButton, ...pauseButton.list].forEach((part) => part.setScrollFactor(0));
    this.banner = this.add.text(T.GAME_WIDTH / 2, T.GAME_HEIGHT / 2 - 120, '',
      { ...TEXT_STYLE, fontSize: '60px', fontStyle: 'bold', strokeThickness: 10, align: 'center' })
      .setOrigin(0.5).setScrollFactor(0);
    this.subBanner = this.add.text(T.GAME_WIDTH / 2, T.GAME_HEIGHT / 2 - 50, '',
      { ...TEXT_STYLE, fontSize: '32px', strokeThickness: 6, align: 'center' })
      .setOrigin(0.5).setScrollFactor(0);

    // Friendly message when the AI changes the ice ("Pip's ice got steadier").
    this.aiToast = this.add.text(T.GAME_WIDTH / 2, 92, '',
      { ...TEXT_STYLE, fontSize: '30px', fontStyle: 'bold', strokeThickness: 6, color: '#ffe680' })
      .setOrigin(0.5).setScrollFactor(0).setAlpha(0);

    // F1 panel: what the AI is thinking. Stays open across levels until F1 is pressed again.
    this.aiPanelBg = this.add.rectangle(T.GAME_WIDTH - 20, 100, 580, 400, COLOURS.night, 0.88)
      .setOrigin(1, 0).setStrokeStyle(3, COLOURS.home);
    this.aiPanelText = this.add.text(T.GAME_WIDTH - 584, 116, '',
      { fontFamily: 'Consolas, "Courier New", monospace', fontSize: '19px', color: '#ffffff', lineSpacing: 3 });
    this.aiPanelAction = this.add.text(T.GAME_WIDTH - 584, 0, '',
      { fontFamily: 'Arial', fontSize: '20px', color: '#ffe680', wordWrap: { width: 544 } });
    this.aiPanel = this.add.container(0, 0, [this.aiPanelBg, this.aiPanelText, this.aiPanelAction])
      .setScrollFactor(0).setVisible(!!AdaptiveAI.panelOpen);
    [this.aiPanelBg, this.aiPanelText, this.aiPanelAction].forEach((part) => part.setScrollFactor(0));
  }

  showIntro() {
    this.banner.setText(`Level ${this.levelNumber}: ${this.level.name}`).setAlpha(1);
    this.subBanner.setText(this.level.hint || '').setAlpha(1);
    this.tweens.add({ targets: [this.banner, this.subBanner], alpha: 0, delay: 2600, duration: 500 });
  }

  // ======================================================
  //  Controls
  // ======================================================

  setUpControls() {
    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT');
    this.drag = null;

    this.input.on('pointerdown', (p, over) => {
      if (over.length > 0) return;   // pressing a button (like pause) isn't a drag
      this.drag = { startX: p.x, startY: p.y, pipStartX: this.pipX };
    });
    this.input.on('pointerup', () => { this.drag = null; });
    this.input.on('pointerupoutside', () => { this.drag = null; });

    this.input.keyboard.addCapture('F1');   // stop the browser opening its help page
    this.input.keyboard.on('keydown', (event) => {
      if (event.key === 'F1') this.toggleAiPanel();
      // Keys 1 to 5 jump straight to a level (for testing and the demo).
      const n = Number(event.key);
      if (Number.isInteger(n) && n >= 1 && n <= LEVEL_COUNT) this.goToLevel(n);
      // Once Pip is home, the "level complete" screen handles Esc and R.
      if (this.state === 'home') return;
      if (event.key === 'Escape') this.pause();
      if (event.key === 'r' || event.key === 'R') {
        AdaptiveAI.reset();   // a reset starts the AI from its default weights
        this.goToLevel(this.levelNumber);
      }
    });
  }

  pause() {
    if (this.state === 'home') return;
    this.drag = null;
    this.tweens.killTweensOf([this.banner, this.subBanner]);   // hide the intro text behind the menu
    this.banner.setAlpha(0);
    this.subBanner.setAlpha(0);
    this.scene.launch('PauseScene', { level: this.levelNumber });
    this.scene.pause();
  }

  // Start (or restart) a level, closing any menu that is open on top.
  goToLevel(n) {
    this.scene.stop('CompleteScene');
    this.scene.stop('PauseScene');
    this.scene.restart({ level: n });
  }

  // Which way to steer: -1 left, 0 none, 1 right. Or a target x while dragging.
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

  // ======================================================
  //  Each frame
  // ======================================================

  update(time, deltaMs) {
    const dt = Math.min(deltaMs / 1000, 0.05); // seconds; capped so a slow frame can't teleport Pip

    this.updateMelting(dt);
    this.updateWind(dt);

    if (this.state === 'hopping') {
      this.updateHop(dt);
    } else if (this.state === 'sliding') {
      this.updateSlide(dt);
    } else if (this.state === 'home') {
      this.hopTime = (this.hopTime + dt) % this.hop.airTime; // happy bouncing in place
    }

    if (this.state === 'hopping' || this.state === 'sliding') this.collectFish();
    this.drawPip(dt);
    this.updateCamera(dt);
  }

  updateHop(dt) {
    // Steering left and right.
    const steer = this.readSteering();
    let moveX;
    if (steer.targetX !== undefined) {
      const diff = steer.targetX - this.pipX;
      moveX = Math.sign(diff) * Math.min(Math.abs(diff), T.STEER_SPEED * dt);
    } else {
      moveX = steer.dir * T.STEER_SPEED * dt;
    }
    moveX += this.windPush * dt; // gusts push Pip sideways
    this.pipX = Phaser.Math.Clamp(this.pipX + moveX, T.EDGE_PADDING, T.GAME_WIDTH - T.EDGE_PADDING);
    this.sideSpeed = moveX / dt; // remembered for sliding on slippery ice

    // Moving forward (up the screen). The speed is set so a whole hop covers the chosen distance.
    const distance = this.hop.distance || this.readHopDistance();
    this.forwardSpeed = distance / this.hop.airTime;
    const step = Math.min(dt, this.hop.airTime - this.hopTime);
    this.pipY -= this.forwardSpeed * step;
    this.hopTime += dt;

    if (this.hopTime >= this.hop.airTime) this.land();
  }

  land() {
    const floe = this.floeUnderPip();
    if (!floe) {
      this.splash();
      return;
    }

    this.squashTimer = T.SQUASH_TIME;
    this.hopTime = 0;
    this.hop = this.normalHop();
    this.bestFloe = Math.max(this.bestFloe, floe.index);

    if (floe.isCheckpoint && floe.index > this.checkpointIndex) {
      this.checkpointIndex = floe.index;
      this.flashBanner('Checkpoint!');
    }

    // Tell the AI the jump worked. (On slippery ice we wait: Pip might still slide off.)
    if (floe.type !== 'slip') AdaptiveAI.afterJump(false);

    if (floe.isHome) {
      this.reachHome(floe);
    } else if (floe.type === 'melt') {
      if (floe.meltTimer === null) floe.meltTimer = 0;   // starts the countdown
      this.beginJump();
    } else if (floe.type === 'slip') {
      this.startSlide(floe);
    } else if (floe.type === 'whale') {
      this.launchFromWhale(floe);
      this.beginJump(true);
    } else {
      this.beginJump();
    }
    this.updateHud();
  }

  // ======================================================
  //  Adaptive AI (the model itself is in src/adaptiveAi.js)
  // ======================================================

  // Called as Pip takes off: describe the jump to the AI, let it predict and adjust upcoming floes.
  beginJump(fromWhale = false) {
    const ahead = this.floes.filter((f) => !f.sunk && f.y < this.pipY - 60);
    if (ahead.length === 0) return;
    const target = fromWhale
      ? ahead.reduce((a, b) => (Math.abs(b.y - (this.pipY - T.WHALE_DISTANCE)) < Math.abs(a.y - (this.pipY - T.WHALE_DISTANCE)) ? b : a))
      : ahead[0];
    const windy = this.windZones.some((z) => z.top <= this.pipY && z.bottom >= target.y);

    const change = AdaptiveAI.beforeJump({
      gap: this.pipY - target.y,
      sideways: target.x - this.pipX,
      floeWidth: target.rx * 2 * target.aiScale,
      windy,
      slippery: target.type === 'slip',
      whale: fromWhale
    });
    this.applyAiToUpcomingFloes();
    if (change) this.showAiMessage(change);
    this.updateAiPanel();
  }

  // Only floes that are not on screen yet change size, so nothing shrinks or grows in front of the player.
  applyAiToUpcomingFloes() {
    const screenTop = Math.min(this.cameras.main.scrollY, this.pipY - T.CAMERA_PIP_SCREEN_Y);
    for (const f of this.floes) {
      const bottomEdge = f.y + f.ry * AI_RULES.MAX_SCALE + 20;
      if (bottomEdge >= screenTop) continue;   // already visible (or behind Pip)
      f.aiScale = AdaptiveAI.floeScale;
      f.meltDelay = T.MELT_DELAY * AdaptiveAI.meltScale;
      f.view.setScale(f.size * f.aiScale);
    }
  }

  showAiMessage(change) {
    // At most one message every few seconds, so it never gets in the way.
    if (this.time.now - (this.lastAiMessageAt || -99999) < 4000) return;
    this.lastAiMessageAt = this.time.now;
    this.aiToast.setText(change === 'steadier' ? "Pip's ice got steadier" : "Pip's ice got a little trickier");
    this.tweens.killTweensOf(this.aiToast);
    this.aiToast.setAlpha(1);
    this.tweens.add({ targets: this.aiToast, alpha: 0, delay: 1800, duration: 500 });
  }

  toggleAiPanel() {
    AdaptiveAI.panelOpen = !AdaptiveAI.panelOpen;
    this.aiPanel.setVisible(AdaptiveAI.panelOpen);
    this.updateAiPanel();
  }

  updateAiPanel() {
    if (!this.aiPanel || !AdaptiveAI.panelOpen) return;
    const ai = AdaptiveAI;
    const inputs = ai.lastInputs;
    const pct = (v) => `${Math.round(v * 100)}%`;
    const sign = (v) => (v >= 0 ? '+' : '-') + Math.abs(v).toFixed(2);
    const lines = [
      'AI: chance Pip misses the next jump   (F1 hides)',
      '',
      `Predicted miss chance:  ${ai.lastPrediction === null ? '-' : pct(ai.lastPrediction)}`,
      '',
      'Input             value   weight',
      ...AI_INPUTS.map(({ key, label }) =>
        `${label.padEnd(17)} ${inputs ? inputs[key].toFixed(2) : ' -  '}   ${sign(ai.weights[key])}`),
      '',
      `Floe size:  ${pct(ai.floeScale)} of normal (85%-125%)`,
      `Melt time:  ${pct(ai.meltScale)} of normal`,
      `Jumps learned from: ${ai.jumps}`,
      '',
      'Last action:'
    ];
    this.aiPanelText.setText(lines.join('\n'));
    this.aiPanelAction.setText(ai.lastAction);
    this.aiPanelAction.y = this.aiPanelText.y + this.aiPanelText.height + 2;
    this.aiPanelBg.height = this.aiPanelText.height + this.aiPanelAction.height + 36;
    this.aiPanelBg.setSize(this.aiPanelBg.width, this.aiPanelBg.height);
  }

  // A landing counts if Pip's centre is inside the floe's oval, plus a small forgiving margin.
  // If two floes overlap, the nearest one wins. Sunk floes don't count.
  floeUnderPip() {
    let best = null, bestScore = Infinity;
    for (const f of this.floes) {
      if (f.sunk) continue;
      const scale = f.size * f.aiScale;
      const dx = (this.pipX - f.x) / (f.rx * scale + T.LANDING_MARGIN);
      const dy = (this.pipY - f.y) / (f.ry * scale + T.LANDING_MARGIN);
      const score = dx * dx + dy * dy;
      if (score <= 1 && score < bestScore) { best = f; bestScore = score; }
    }
    return best;
  }

  normalHop() {
    return { airTime: T.AIR_TIME, peakScale: T.PEAK_SCALE, distance: null };
  }

  // ======================================================
  //  Mechanics
  // ======================================================

  // --- Melting: shrinks for MELT_DELAY seconds after landing, then sinks. ---
  updateMelting(dt) {
    for (const f of this.floes) {
      if (f.meltTimer === null || f.sunk) continue;
      f.meltTimer += dt;
      if (f.meltTimer < f.meltDelay) {
        f.size = 1 - (1 - T.MELT_SHRINK) * (f.meltTimer / f.meltDelay);
        f.view.setScale(f.size * f.aiScale);
        f.view.x = f.x + Math.sin(f.meltTimer * 40) * 1.5 * (f.meltTimer / f.meltDelay); // wobble
      } else {
        const p = Math.min((f.meltTimer - f.meltDelay) / T.MELT_SINK_TIME, 1);
        f.view.setScale(T.MELT_SHRINK * (1 - 0.4 * p) * f.aiScale).setAlpha(1 - p);
        f.size = T.MELT_SHRINK * (1 - p);
        if (p >= 1) {
          f.sunk = true;
          f.view.setVisible(false);
        }
      }
    }
  }

  resetMelting() {
    for (const f of this.floes) {
      f.meltTimer = null;
      f.size = 1;
      f.sunk = false;
      f.view.setVisible(true).setAlpha(1).setScale(f.aiScale);
      f.view.x = f.x;
    }
  }

  // --- Slippery: Pip slides sideways for a moment before the next hop. ---
  startSlide(floe) {
    let dir = Math.sign(this.sideSpeed || 0);
    if (dir === 0) dir = floe.index % 2 === 0 ? 1 : -1;
    const speed = Math.max(Math.abs(this.sideSpeed || 0) * T.SLIDE_FACTOR, T.SLIDE_MIN_SPEED);
    this.slideSpeed = dir * speed;
    this.slideTimer = 0;
    this.state = 'sliding';
  }

  updateSlide(dt) {
    const slowDown = 1 - this.slideTimer / T.SLIDE_TIME;   // slide fades out
    this.pipX += this.slideSpeed * slowDown * dt;
    this.slideTimer += dt;
    if (!this.floeUnderPip()) {
      this.splash();                                        // slid off the edge
    } else if (this.slideTimer >= T.SLIDE_TIME) {
      AdaptiveAI.afterJump(false);                          // stayed on: the jump worked
      this.hopTime = 0;
      this.state = 'hopping';
      this.beginJump();
    }
  }

  // --- Wind: in windy stretches, gusts go calm → warning lines → blowing. ---
  updateWind(dt) {
    const zone = this.windZones.find((z) => this.pipY >= z.top && this.pipY <= z.bottom) || null;
    if (zone !== this.currentZone) {
      this.currentZone = zone;
      this.windClock = 0;   // every new stretch starts calm, so the first gust is never a surprise
    }

    let phase = 'none';
    if (zone && this.state !== 'home') {
      this.windClock += dt;
      const cycle = T.GUST_CALM_TIME + T.GUST_WARNING_TIME + T.GUST_BLOW_TIME;
      const t = this.windClock % cycle;
      phase = t < T.GUST_CALM_TIME ? 'calm' : t < T.GUST_CALM_TIME + T.GUST_WARNING_TIME ? 'warning' : 'blowing';
    }
    this.windPhase = phase;
    this.windPush = phase === 'blowing' ? zone.dir * T.WIND_PUSH : 0;

    // Wind lines: faint and slow as a warning, bold and fast while blowing.
    const look = { none: [0, 0, 60], calm: [0, 0, 60], warning: [0.3, 220, 50], blowing: [0.7, 1100, 130] }[phase];
    const dir = zone ? zone.dir : 1;
    for (const line of this.windLines) {
      line.alpha += (look[0] - line.alpha) * Math.min(dt * 8, 1);
      if (line.width !== look[2]) line.setSize(look[2], 3);
      line.x += dir * look[1] * line.speedJitter * dt;
      if (line.x > T.GAME_WIDTH + 80) line.x = -80;
      if (line.x < -80) line.x = T.GAME_WIDTH + 80;
    }
  }

  // --- Whale: landing on a whale launches Pip across a wide gap. ---
  launchFromWhale(whale) {
    this.hop = { airTime: T.WHALE_AIR_TIME, peakScale: T.WHALE_PEAK_SCALE, distance: T.WHALE_DISTANCE };
    // A spout of water from the blowhole.
    for (let i = 0; i < 8; i++) {
      const drop = this.add.circle(whale.x, whale.y - whale.ry * 0.9, 6, COLOURS.splash);
      this.tweens.add({
        targets: drop, x: whale.x + (i - 3.5) * 14, y: whale.y - whale.ry - 60 - (i % 3) * 15,
        alpha: 0, scale: 0.3, duration: 600, ease: 'Quad.easeOut', onComplete: () => drop.destroy()
      });
    }
    this.flashBanner('Whee!');
  }

  // --- Fish: collected when Pip passes close by. ---
  collectFish() {
    for (const f of this.fish) {
      if (f.got) continue;
      if (Phaser.Math.Distance.Between(this.pipX, this.pipY, f.x, f.y) <= T.FISH_PICKUP_RADIUS) {
        f.got = true;
        this.fishCount++;
        this.tweens.killTweensOf(f.view);
        this.tweens.add({ targets: f.view, y: f.view.y - 50, alpha: 0, scale: 1.5, duration: 400, onComplete: () => f.view.setVisible(false) });
        this.updateHud();
      }
    }
  }

  // --- Home: the family is waiting. ---
  reachHome(floe) {
    this.state = 'home';
    this.pipX = floe.x;
    this.pipY = floe.y;
    this.family.forEach((p, i) => {
      this.tweens.add({ targets: p, y: p.y - 22, duration: 220, delay: i * 120, yoyo: true, repeat: 5, ease: 'Quad.easeOut' });
    });
    this.tweens.killTweensOf([this.banner, this.subBanner]);
    this.banner.setText('Home!').setAlpha(1);
    this.subBanner.setAlpha(0);

    // Work out the stars, save them, then show the "level complete" screen.
    const result = Progress.starsFor(this.fishCount, this.fish.length, this.misses);
    const { newBest } = Progress.recordFinish(this.levelNumber, result.stars, this.fishCount);
    this.time.delayedCall(T.COMPLETE_SCREEN_DELAY * 1000, () => {
      this.banner.setAlpha(0);
      this.scene.launch('CompleteScene', {
        level: this.levelNumber, fish: this.fishCount, fishTotal: this.fish.length,
        misses: this.misses, newBest, ...result
      });
    });
  }

  // ======================================================
  //  Missing a floe
  // ======================================================

  splash() {
    this.state = 'splash';
    this.misses++;
    AdaptiveAI.afterJump(true);   // tell the AI this jump was a miss
    this.updateAiPanel();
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
      this.resetMelting();   // melted floes come back, so the level can always be finished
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
    this.hop = this.normalHop();
    this.forwardSpeed = T.HOP_DISTANCE / T.AIR_TIME;
    this.sideSpeed = 0;
    this.state = 'hopping';
    this.beginJump();
  }

  // ======================================================
  //  Drawing Pip, shadow, marker and camera
  // ======================================================

  drawPip(dt) {
    // height goes 0 → 1 → 0 over one hop (a smooth arc). Pip is on the ice while sliding.
    const phase = this.state === 'sliding' ? 0 : this.hopTime / this.hop.airTime;
    const height = Math.sin(Math.PI * Phaser.Math.Clamp(phase, 0, 1));
    const size = 1 + (this.hop.peakScale - 1) * height;

    // Stretch while moving fast up or down, squash right after landing.
    let sx = 1, sy = 1;
    if (this.state !== 'sliding') {
      const speed = Math.abs(Math.cos(Math.PI * phase));
      sx -= T.STRETCH_AMOUNT * 0.5 * speed;
      sy += T.STRETCH_AMOUNT * speed;
    }
    if (this.squashTimer > 0) {
      this.squashTimer -= dt;
      const k = Math.max(this.squashTimer, 0) / T.SQUASH_TIME;
      sx = 1 + T.SQUASH_AMOUNT * k;
      sy = 1 - T.SQUASH_AMOUNT * k;
    }

    this.pip.setPosition(this.pipX, this.pipY - T.PEAK_LIFT * height * (this.hop.peakScale / T.PEAK_SCALE));
    this.pip.setScale(size * sx, size * sy);

    // Shadow stays on the ice/water and shrinks as Pip goes higher.
    this.shadow.setPosition(this.pipX, this.pipY + T.PIP_RADIUS * 0.3);
    this.shadow.setScale(1 - 0.4 * height).setAlpha(T.SHADOW_ALPHA * (1 - 0.5 * height));

    // Landing marker: where Pip will land if nothing changes (including the wind right now).
    if (this.state === 'hopping') {
      const timeLeft = Math.max(this.hop.airTime - this.hopTime, 0);
      const driftX = Phaser.Math.Clamp(this.pipX + this.windPush * timeLeft, T.EDGE_PADDING, T.GAME_WIDTH - T.EDGE_PADDING);
      this.marker.setPosition(driftX, this.pipY - this.forwardSpeed * timeLeft).setVisible(true);
    } else if (this.state === 'sliding' || this.state === 'home') {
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

  // ======================================================
  //  Text
  // ======================================================

  updateHud() {
    this.hud.setText(
      `Level ${this.levelNumber}   Floe ${this.bestFloe + 1} / ${this.floes.length}   Fish ${this.fishCount} / ${this.fish.length}`);
  }

  flashBanner(message) {
    if (this.state === 'home') return;
    this.tweens.killTweensOf(this.banner);
    this.banner.setText(message).setAlpha(1);
    this.subBanner.setAlpha(0);
    this.tweens.add({ targets: this.banner, alpha: 0, delay: 700, duration: 400 });
  }
}
