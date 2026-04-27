# Design Document: Flappy Kiro

## Overview

Flappy Kiro is a browser-based endless scroller game delivered as a **single HTML file** with no build tools, bundlers, or server-side dependencies. The player controls Ghosty — a ghost sprite — through an infinite series of green pipe pairs and floating cloud/box obstacles. The game uses vanilla JavaScript and the HTML5 Canvas API, with a retro sketch/hand-drawn visual aesthetic.

The architecture is intentionally minimal: all game logic lives in one file, organized into clearly separated component objects. Physics are frame-rate independent via Delta_Time scaling. Assets (image + audio) are preloaded before the first frame. Score is tracked in memory and the high score is persisted to `localStorage`.

### Key Design Decisions

- **Single-file delivery**: No module bundler needed. All code is inline `<script>` in `index.html`. Assets are loaded via relative paths.
- **Canvas 2D rendering**: The HTML5 `<canvas>` element is the sole rendering surface. No DOM elements are used for game objects.
- **Component objects, not classes**: Plain JavaScript objects/closures group related state and behavior. This keeps the code readable without requiring ES6 class syntax or a framework.
- **requestAnimationFrame game loop**: Ensures the game runs at the display's native refresh rate and pauses automatically when the tab is hidden.
- **Delta_Time physics**: All velocity and position updates are multiplied by the elapsed time in seconds, making movement consistent across 30 Hz, 60 Hz, and 120 Hz displays.

---

## Architecture

The game is structured as a single HTML file containing one `<canvas>` element and an inline `<script>` block. The script is organized into five component objects that communicate through a shared `GameState` object and direct function calls.

```mermaid
graph TD
    HTML[index.html] --> Canvas[HTMLCanvasElement]
    HTML --> Script[Inline Script]

    Script --> AL[Asset_Loader]
    Script --> GS[GameState]
    Script --> PH[Physics_Engine]
    Script --> RD[Renderer]
    Script --> IH[Input_Handler]
    Script --> SM[Score_Manager]
    Script --> GL[Game Loop - rAF]

    AL -->|loaded assets| GS
    IH -->|flap / start / restart| GS
    PH -->|reads + writes| GS
    RD -->|reads| GS
    SM -->|reads + writes| GS
    GL -->|tick| PH
    GL -->|tick| RD
    GL -->|tick| SM
```

### Game Loop

```
requestAnimationFrame(loop)
  │
  ├─ compute Delta_Time = (timestamp - prevTimestamp) / 1000
  ├─ Physics_Engine.update(delta)   ← move Ghosty, pipes, clouds; check collisions
  ├─ Score_Manager.update()         ← check pipe crossing, update score
  └─ Renderer.draw()                ← clear canvas, draw background, obstacles, Ghosty, UI
```

### State Machine

```mermaid
stateDiagram-v2
    [*] --> LOADING : page load
    LOADING --> START : all assets loaded
    START --> PLAYING : Space / click / tap
    PLAYING --> GAME_OVER : collision detected
    GAME_OVER --> PLAYING : Space / click / tap
```

---

## Components and Interfaces

### Asset_Loader

Responsible for loading all assets before gameplay begins.

```
Asset_Loader
  .load() → Promise<void>
    - Creates Image for ghosty.png
    - Creates Audio objects for jump.wav and game_over.wav
    - Resolves when all assets are ready
    - On failure: sets GameState.loadError with asset name, transitions to ERROR display
  .ghostyImage  → HTMLImageElement
  .jumpSound    → HTMLAudioElement
  .gameOverSound → HTMLAudioElement
```

### Physics_Engine

Computes position/velocity updates. All numeric constants are read from the shared `CONFIG` object — no local copies.

```
Physics_Engine
  // All constants sourced from CONFIG:
  //   CONFIG.GRAVITY_CONSTANT, CONFIG.FLAP_VELOCITY, CONFIG.TERMINAL_VELOCITY
  //   CONFIG.SCROLL_SPEED, CONFIG.PIPE_INTERVAL
  //   CONFIG.CLOUD_INTERVAL_MIN, CONFIG.CLOUD_INTERVAL_MAX

  .update(delta: number) → void
    - Apply CONFIG.GRAVITY_CONSTANT to Ghosty.vy, clamp to CONFIG.TERMINAL_VELOCITY
    - Update Ghosty.y += Ghosty.vy * delta
    - Clamp Ghosty.y to [0, groundY - CONFIG.GHOSTY_HEIGHT]
    - Move all pipes and clouds leftward by CONFIG.SCROLL_SPEED * delta
    - Spawn new pipes / clouds based on timers (CONFIG.PIPE_INTERVAL, CONFIG.CLOUD_INTERVAL_MIN/MAX)
    - Remove off-screen pipes and clouds
    - Run collision detection → if hit, trigger game-over

  .applyFlap() → void
    - Sets Ghosty.vy = CONFIG.FLAP_VELOCITY (replaces, does not add)
```

### Renderer

Draws all game elements to the canvas each frame.

```
Renderer
  .draw() → void
    - Clear canvas
    - Draw background (sketch texture: off-white + faint ruled lines)
    - Draw pipes (green, sketch outline)
    - Draw clouds (rectangular, sketch outline)
    - Draw Ghosty sprite at (Ghosty.x, Ghosty.y) using floating-point coords
    - Draw Score_Bar strip at bottom (40px fixed height)
    - If state === START: draw start overlay
    - If state === GAME_OVER: draw game-over overlay with final score + restart prompt
```

### Input_Handler

Captures keyboard, mouse, and touch events and routes them to game actions.

```
Input_Handler
  .init() → void
    - addEventListener('keydown') → Space key
    - addEventListener('mousedown') → canvas click
    - addEventListener('touchstart') → mobile tap
    - Each event:
        if state === START or GAME_OVER → transition to PLAYING / restart
        if state === PLAYING → Physics_Engine.applyFlap(), play jump sound
```

### Score_Manager

Tracks current score and high score.

```
Score_Manager
  .score     : number
  .highScore : number

  .init() → void
    - Load highScore from localStorage (key: 'flappyKiroHigh')
    - Default to 0 if not present

  .update() → void
    - For each pipe: if Ghosty.x > pipe.rightEdge and not yet scored → score++
    - If score > highScore → highScore = score; persist to localStorage

  .reset() → void
    - score = 0

  .persist() → void
    - localStorage.setItem('flappyKiroHigh', highScore)
```

---

## Data Models

### GameState

Central shared state object read by all components.

```javascript
GameState = {
  state: 'LOADING' | 'START' | 'PLAYING' | 'GAME_OVER',
  loadError: string | null,

  ghosty: {
    x: number,        // fixed horizontal position (e.g., 80px from left)
    y: number,        // vertical position (top of sprite), floating-point
    vy: number,       // vertical velocity (px/s), positive = downward
    width: number,    // sprite render width (e.g., 48px)
    height: number,   // sprite render height (e.g., 48px)
  },

  pipes: [
    {
      x: number,          // left edge of pipe pair
      gapTop: number,     // y coordinate of gap top
      gapBottom: number,  // y coordinate of gap bottom
      width: number,      // pipe width (e.g., 60px)
      scored: boolean,    // true once Ghosty has passed this pipe
    }
  ],

  clouds: [
    {
      x: number,
      y: number,
      width: number,
      height: number,
    }
  ],

  canvas: {
    width: number,
    height: number,
    groundY: number,   // canvas.height - SCORE_BAR_HEIGHT
  },

  timers: {
    pipeTimer: number,   // seconds since last pipe spawn
    cloudTimer: number,  // seconds until next cloud spawn
  },

  prevTimestamp: number | null,
}
```

### CONFIG Object (single source of truth for all tunable constants)

All tunable constants are consolidated into a single `CONFIG` object at the top of the script. Every component references `CONFIG.PROPERTY_NAME` — no magic numbers appear elsewhere in the code.

```javascript
const CONFIG = {
  // Physics
  GRAVITY_CONSTANT:  1800,  // px/s²
  FLAP_VELOCITY:     -520,  // px/s (upward)
  TERMINAL_VELOCITY:  600,  // px/s (downward)
  SCROLL_SPEED:       220,  // px/s

  // Pipes
  PIPE_WIDTH:          60,  // px
  PIPE_GAP:           160,  // px (vertical gap between top and bottom pipe)
  PIPE_INTERVAL:      1.8,  // seconds between spawns

  // Clouds
  CLOUD_INTERVAL_MIN: 2.0,
  CLOUD_INTERVAL_MAX: 4.5,

  // Ghosty
  GHOSTY_WIDTH:  48,  // px
  GHOSTY_HEIGHT: 48,  // px

  // UI
  SCORE_BAR_HEIGHT: 40,  // px
};
```

**Rationale**: Centralizing constants eliminates the risk of one component using a stale copy of a value that was updated elsewhere. It also makes tuning the game feel (gravity, speed, gap size) a single-location change.

### Collision Detection

Axis-Aligned Bounding Box (AABB) overlap test between Ghosty and each obstacle:

```
function overlaps(a, b):
  return a.x < b.x + b.width  &&
         a.x + a.width > b.x  &&
         a.y < b.y + b.height &&
         a.y + a.height > b.y
```

For pipes, two AABB checks are performed per pipe pair: one for the top pipe rectangle and one for the bottom pipe rectangle.


---

## Performance & Optimization

The game targets a stable **60 FPS** on mid-range hardware. All update + draw work must complete within the **16 ms per-frame budget** provided by `requestAnimationFrame`. The following guidelines enforce this target.

### Object Pooling for Obstacles

Creating and garbage-collecting pipe/cloud objects every few seconds causes GC pauses that manifest as frame-time spikes. Instead, maintain a fixed-size pool of pre-allocated objects:

- On init, allocate a pool of pipe objects and a pool of cloud objects (e.g., 10 pipes, 8 clouds — more than can ever be on-screen simultaneously).
- When a new obstacle is needed, take an inactive object from the pool, reset its properties, and mark it active.
- When an obstacle scrolls off-screen, mark it inactive and return it to the pool rather than deleting it.
- The active obstacle arrays (`GameState.pipes`, `GameState.clouds`) hold references to pool objects, not freshly allocated ones.

```
ObstaclePool
  .pipes[]   // pre-allocated pipe objects, each with { active, x, gapTop, gapBottom, width, scored }
  .clouds[]  // pre-allocated cloud objects, each with { active, x, y, width, height }

  .acquirePipe()  → pipe object (reset + marked active)
  .releasePipe(p) → marks p.active = false
  .acquireCloud() → cloud object (reset + marked active)
  .releaseCloud(c)→ marks c.active = false
```

### Efficient Sprite Batching

Minimize canvas state changes (setting `fillStyle`, `strokeStyle`, `lineWidth`, etc.) by grouping draw calls by type:

1. Draw background (single `drawImage` from offscreen canvas — see below)
2. Draw **all pipes** in one pass — set pipe style once, then loop
3. Draw **all clouds** in one pass — set cloud style once, then loop
4. Draw **Ghosty** (single `drawImage`)
5. Draw **Score_Bar** (single fill + text)

Interleaving different object types forces repeated style state changes and is measurably slower on some browsers.

### Background Pre-rendering

The sketch background (off-white fill + faint ruled lines) is expensive to redraw every frame. Pre-render it once at init:

```javascript
// At init:
const bgCanvas = document.createElement('canvas');
bgCanvas.width  = canvas.width;
bgCanvas.height = canvas.height;
const bgCtx = bgCanvas.getContext('2d');
// ... draw sketch texture to bgCtx once ...

// Each frame:
ctx.drawImage(bgCanvas, 0, 0);  // single blit, no line-drawing overhead
```

This replaces per-frame line/texture drawing with a single `drawImage` call.

### Delta Time Clamping

Already specified in Error Handling: if `Delta_Time > 0.1s`, clamp to `0.1s`. This prevents Ghosty from tunneling through obstacles after a tab-switch or GC pause.

### Cache Canvas Dimensions

Do **not** read `canvas.width` or `canvas.height` inside the game loop — these property accesses can trigger layout recalculation in some browsers. Cache them at init:

```javascript
// At init (once):
const canvasW = canvas.width;
const canvasH = canvas.height;
const groundY = canvasH - CONFIG.SCORE_BAR_HEIGHT;

// Game loop uses canvasW, canvasH, groundY — never canvas.width / canvas.height
```

### Frame Budget Summary

| Phase | Target |
|-------|--------|
| Physics update (Ghosty + all obstacles) | < 1 ms |
| Collision detection | < 1 ms |
| Background blit | < 1 ms |
| Obstacle draw pass | < 3 ms |
| Ghosty + UI draw | < 1 ms |
| **Total per frame** | **< 16 ms** |

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Gravity increases downward velocity proportionally to delta time

*For any* Ghosty vertical velocity `vy` and any positive delta time `dt`, after one gravity application step, the new velocity should equal `vy + GRAVITY_CONSTANT * dt` (before terminal velocity clamping).

**Validates: Requirements 3.1, 11.4, 11.5**

---

### Property 2: Position update is velocity times delta time

*For any* Ghosty position `y`, velocity `vy`, and positive delta time `dt`, after one position update step, the new position should equal `y + vy * dt` (before boundary clamping).

**Validates: Requirements 3.4, 11.5**

---

### Property 3: Top boundary clamp prevents Ghosty from going above the play field

*For any* combination of upward velocity and delta time that would produce a negative `y` value, the Physics_Engine SHALL clamp Ghosty's `y` to `0` so that Ghosty never exits the top of the Play_Field.

**Validates: Requirements 3.5**

---

### Property 4: Terminal velocity clamp prevents unbounded downward acceleration

*For any* downward velocity value that exceeds `TERMINAL_VELOCITY` after gravity is applied, the Physics_Engine SHALL clamp `vy` to `TERMINAL_VELOCITY` before computing the position update for that frame.

**Validates: Requirements 3.6, 11.6**

---

### Property 5: Flap unconditionally replaces vertical velocity

*For any* prior vertical velocity value (positive or negative), calling `applyFlap()` SHALL set `vy` to exactly `FLAP_VELOCITY`, preserving no residual momentum from the previous frame.

**Validates: Requirements 11.7**

---

### Property 6: Obstacles scroll leftward at constant speed

*For any* obstacle (pipe or cloud) at horizontal position `x` and any positive delta time `dt`, after one physics update step, the obstacle's `x` should equal `x - SCROLL_SPEED * dt`.

**Validates: Requirements 4.2, 5.2**

---

### Property 7: Off-screen obstacles are removed from the active list

*For any* obstacle (pipe or cloud) whose right edge (`x + width`) is less than or equal to `0`, after one physics update step, that obstacle SHALL no longer appear in the active pipes or clouds array.

**Validates: Requirements 4.5, 5.4**

---

### Property 8: Spawned obstacles are always within Play_Field bounds

*For any* newly spawned pipe gap or cloud, the obstacle's vertical extent SHALL be fully contained within the Play_Field (i.e., `gapTop >= minMargin`, `gapBottom <= groundY - minMargin` for pipes; `y >= 0` and `y + height <= groundY` for clouds).

**Validates: Requirements 4.6, 5.5**

---

### Property 9: AABB collision detection correctly identifies overlapping rectangles

*For any* two axis-aligned bounding boxes, the collision function SHALL return `true` if and only if the rectangles overlap, and `false` otherwise. This covers Ghosty vs. pipe top, Ghosty vs. pipe bottom, and Ghosty vs. cloud obstacle.

**Validates: Requirements 6.1, 6.2**

---

### Property 10: Ground collision triggers game-over for any below-ground position

*For any* Ghosty `y` position such that `y + ghosty.height >= groundY`, the collision check SHALL detect a ground collision and trigger the game-over transition.

**Validates: Requirements 6.3**

---

### Property 11: Score increments by exactly 1 for each pipe crossed

*For any* pipe that Ghosty's horizontal position passes (i.e., `ghosty.x > pipe.x + pipe.width` and `pipe.scored === false`), the Score_Manager SHALL increment the score by exactly 1 and mark the pipe as scored.

**Validates: Requirements 7.1**

---

### Property 12: High score is updated when current score exceeds it

*For any* score value strictly greater than the current high score, after `Score_Manager.update()`, the high score SHALL equal the new score value.

**Validates: Requirements 7.3**

---

### Property 13: High score persistence round-trip

*For any* non-negative integer high score value, after calling `Score_Manager.persist()` and then re-initializing `Score_Manager.init()`, the loaded high score SHALL equal the original value.

**Validates: Requirements 7.4**

---

### Property 14: Score reset preserves high score

*For any* score and high score pair, after calling `Score_Manager.reset()`, the score SHALL be `0` and the high score SHALL be unchanged.

**Validates: Requirements 7.5**

---

### Property 15: Score bar format is correct for any score values

*For any* non-negative integer `score` and `highScore`, the formatted score bar string SHALL match the pattern `Score: {score} | High: {highScore}` exactly.

**Validates: Requirements 2.3**

---

## Error Handling

### Asset Loading Failures

- If `ghosty.png` fails to load, the Asset_Loader sets `GameState.loadError = "Failed to load: assets/ghosty.png"` and the Renderer displays this message centered in the canvas instead of starting the game.
- If `jump.wav` or `game_over.wav` fails to load, the Asset_Loader logs a warning but does **not** block gameplay — sound effects are optional. The game proceeds without audio for the failed asset.
- The Asset_Loader uses `Promise.allSettled` (or equivalent) so that a single audio failure does not prevent the image from being used.

### Physics Edge Cases

- **Zero or negative delta time**: If `Delta_Time <= 0` (e.g., first frame, tab hidden/restored), the physics update is skipped for that frame to avoid NaN or backward movement.
- **Extremely large delta time**: If `Delta_Time > 0.1s` (e.g., tab was backgrounded), it is clamped to `0.1s` to prevent Ghosty from teleporting through obstacles.

### localStorage Unavailability

- If `localStorage` is unavailable (e.g., private browsing with storage blocked), `Score_Manager.persist()` catches the exception and silently continues. The high score is retained in memory for the session but not persisted.

### Canvas Resize

- The canvas dimensions are set once on load. If the window is resized, the game continues at the original dimensions. A full resize handler is out of scope for v1.

---

## Testing Strategy

### Dual Testing Approach

The testing strategy combines **unit/example-based tests** for specific behaviors and **property-based tests** for universal correctness guarantees.

**Property-based testing library**: [fast-check](https://github.com/dubzzz/fast-check) (JavaScript, runs in Node.js with no build tools required for test execution).

Each property-based test runs a minimum of **100 iterations** with randomly generated inputs.

### Unit / Example-Based Tests

These cover specific scenarios, state transitions, and side effects:

- Asset_Loader resolves after all assets load (smoke)
- Asset_Loader displays error message when an asset fails (example)
- Input_Handler triggers flap on Space keydown (example)
- Input_Handler triggers state transition from START → PLAYING (example)
- Input_Handler triggers restart from GAME_OVER → PLAYING (example)
- Jump sound plays on flap (example, mock audio)
- Game-over sound plays on collision (example, mock audio)
- Sound restarts from beginning if already playing (example)
- Game-over overlay is rendered in GAME_OVER state (example)
- Start screen is rendered in START state (example)
- Score bar height is 40px (example)
- Canvas dimensions match viewport minus score bar (example)

### Property-Based Tests

Each test references its design property via a comment tag:
`// Feature: flappy-kiro, Property {N}: {property_text}`

| # | Property | Generator Inputs | Assertion |
|---|----------|-----------------|-----------|
| 1 | Gravity velocity update | `vy: float`, `dt: float(0.001, 0.1)` | `newVy === vy + GRAVITY_CONSTANT * dt` (pre-clamp) |
| 2 | Position update | `y: float`, `vy: float`, `dt: float(0.001, 0.1)` | `newY === y + vy * dt` (pre-clamp) |
| 3 | Top boundary clamp | `vy: float(-∞, -1)`, `dt: float` large enough to push y < 0 | `newY >= 0` |
| 4 | Terminal velocity clamp | `vy: float(TERMINAL_VELOCITY+1, 9999)` | `clampedVy === TERMINAL_VELOCITY` |
| 5 | Flap replaces vy | `priorVy: float(-9999, 9999)` | `afterFlap.vy === FLAP_VELOCITY` |
| 6 | Obstacle scroll | `x: float(0, 2000)`, `dt: float(0.001, 0.1)` | `newX === x - SCROLL_SPEED * dt` |
| 7 | Off-screen removal | `x: float(-9999, -PIPE_WIDTH-1)` | obstacle absent from array after update |
| 8 | Spawn bounds | `n: integer(1, 50)` spawned obstacles | all within Play_Field bounds |
| 9 | AABB collision | `rectA, rectB: random rectangles` | overlap iff rectangles intersect (verified against reference impl) |
| 10 | Ground collision | `y: float(groundY - ghostyH, groundY + 500)` | collision detected |
| 11 | Score increment | `n: integer(1, 20)` pipes crossed | score increases by exactly n |
| 12 | High score update | `score: integer`, `highScore: integer(0, score-1)` | highScore === score after update |
| 13 | High score persistence | `value: integer(0, 999999)` | loaded value === persisted value |
| 14 | Score reset | `score: integer(1, 9999)`, `highScore: integer` | score === 0, highScore unchanged |
| 15 | Score bar format | `score: integer(0, 9999)`, `high: integer(0, 9999)` | string === `Score: ${score} \| High: ${high}` |

### Integration / Manual Tests

- Visual review of retro sketch aesthetic (pipes, background, Ghosty sprite)
- Audio playback on real browser (Chrome, Firefox, Safari)
- Touch input on mobile device
- High score persistence across page reloads
- Performance: stable 60 fps on mid-range hardware
