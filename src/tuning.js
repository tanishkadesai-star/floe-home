// ============================================================
//  TUNING – every number that changes how the game feels.
//  Change a number, save, and refresh the browser to try it.
//  Starting values come from the PRD "Gameplay" table.
// ============================================================

const TUNING = Object.freeze({
  // --- Screen ---
  GAME_WIDTH: 1280,            // Game screen width in pixels (PRD: 1280x720, scales to fit).
  GAME_HEIGHT: 720,            // Game screen height in pixels.

  // --- Bounce ---
  AIR_TIME: 0.9,               // Seconds Pip spends in the air on each hop (PRD: 0.9 s). Bigger = floatier.
  HOP_DISTANCE: 220,           // How far up the screen one normal hop goes, in pixels (PRD: 220).
  HOP_DISTANCE_LONG: 300,      // Hop distance while holding W or Up (PRD: 300).
  HOP_DISTANCE_SHORT: 140,     // Hop distance while holding S or Down (PRD: 140).

  // --- Steering ---
  STEER_SPEED: 320,            // Sideways speed in pixels per second with A/D or Left/Right (PRD: 320).
  DRAG_SENSITIVITY: 1.0,       // When dragging, how far Pip moves for each pixel the finger moves.
  DRAG_DISTANCE_DEADZONE: 40,  // Drag up or down more than this many pixels to hop long or short.
  EDGE_PADDING: 40,            // Pip can't steer closer than this to the left or right edge.

  // --- Ice floes ---
  FLOE_WIDTH: 150,             // Normal floe width in pixels (PRD: 150). Used when a level file gives no width.
  FLOE_DEPTH_RATIO: 0.75,      // Floe height compared to its width (it's an oval seen from above).
  LANDING_MARGIN: 14,          // Forgiving extra pixels around a floe that still count as a landing.

  // --- Misses and checkpoints ---
  CHECKPOINT_EVERY: 8,         // A checkpoint every this many floes (PRD: 8).
  RESPAWN_DELAY: 1.2,          // Seconds from splash to Pip being back on the checkpoint (PRD: within 2 s).

  // --- How Pip looks in the air ---
  PIP_RADIUS: 22,              // Size of Pip on the ice, in pixels.
  PEAK_SCALE: 1.6,             // How much bigger Pip looks at the top of a hop (closer to the camera).
  PEAK_LIFT: 28,               // How many pixels Pip rises above its shadow at the top of a hop.
  SHADOW_ALPHA: 0.4,           // How dark Pip's shadow is when Pip is on the ice (it fades as Pip goes higher).
  STRETCH_AMOUNT: 0.15,        // How tall and thin Pip stretches while rising and falling (0 = none).
  SQUASH_AMOUNT: 0.3,          // How flat and wide Pip squashes on landing (0 = none).
  SQUASH_TIME: 0.12,           // Seconds the landing squash lasts.
  MARKER_ALPHA: 0.45,         // How see-through the landing marker is (0 = invisible, 1 = solid).

  // --- Melting floes (Level 2: Thin Ice) ---
  MELT_DELAY: 2.5,             // Seconds after Pip lands before a melting floe sinks (PRD: 2.5 s).
  MELT_SHRINK: 0.85,           // A melting floe slowly shrinks to this size (85%) while it counts down.
  MELT_SINK_TIME: 0.8,         // Seconds the floe takes to sink and disappear.

  // --- Slippery floes (Level 3: Slip and Slide) ---
  SLIDE_TIME: 0.45,            // Seconds Pip slides on slippery ice before the next hop.
  SLIDE_FACTOR: 0.6,           // How much of Pip's sideways speed carries into the slide (0 = none, 1 = all).
  SLIDE_MIN_SPEED: 80,         // Pip always slides at least this fast (pixels per second), even landing straight.

  // --- Wind (Level 4: Gusty Day) ---
  WIND_PUSH: 140,              // How hard a gust pushes Pip sideways, in pixels per second (steering is 320).
  GUST_CALM_TIME: 1.5,         // Seconds of calm between gusts.
  GUST_WARNING_TIME: 1.0,      // Seconds of faint warning lines before a gust starts.
  GUST_BLOW_TIME: 1.6,         // Seconds a gust blows.

  // --- Whales (Level 5: Whale Lift) ---
  WHALE_DISTANCE: 520,         // How far a whale launches Pip, in pixels (a normal hop is 220, a long one 300).
  WHALE_AIR_TIME: 1.4,         // Seconds in the air after a whale launch.
  WHALE_PEAK_SCALE: 2.2,       // How big Pip looks at the top of a whale launch.

  // --- Fish ---
  FISH_PICKUP_RADIUS: 45,      // Pip collects a fish when this close to it, in pixels.

  // --- Stars ---
  STAR_FISH_SHARE: 0.7,        // Share of a level's fish needed for the fish star (PRD: 70%).
  COMPLETE_SCREEN_DELAY: 1.6,  // Seconds of family celebration before the "level complete" screen appears.

  // --- Camera ---
  CAMERA_PIP_SCREEN_Y: 500,    // Where Pip sits on screen, pixels from the top (720 tall, so 500 is in the lower third).
  CAMERA_SMOOTHING: 0.08,      // How quickly the camera catches up each frame (0.01 = lazy, 1 = instant).
});
