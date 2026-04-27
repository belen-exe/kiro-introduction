# Flappy Kiro — Domain-Specific Steering

## Project Identity

- Game name: **Flappy Kiro**
- Deliverable: single file `index.html` at workspace root
- Config file: `game-config.json` at workspace root (loaded at runtime via `fetch`)
- Assets: `assets/ghosty.png`, `assets/jump.wav`, `assets/game_over.wav`
- Tests: `tests/` directory, run with Node.js + fast-check, no browser required

---

## Domain Vocabulary

Always use these exact terms in code, comments, and variable names:

| Term | Meaning | Code name |
|---|---|---|
| Ghosty | The player character | `ghosty` |
| Pipe | A vertical obstacle pair (top + bottom) | `pipe` |
| Gap | The opening between top and bottom pipe | `gapTop`, `gapBottom` |
| Cloud | A floating rectangular box obstacle | `cloud` |
| Play Field | The canvas area above the score bar | canvas minus `groundY` |
| Ground | The top edge of the score bar | `groundY` |
| Flap | The upward jump action | `applyFlap()` |
| Scroll | Leftward movement of all obstacles | `SCROLL_SPEED` / `walls.speed` |
| Score | Pipes successfully passed | `score` |
| High Score | Best score across sessions | `highScore` |

Do not use synonyms like "bird", "player", "obstacle" (use specific type), "floor" (use `groundY`), "jump" (use `flap`).

---

## File & Component Map

```
index.html
  └── <script>
        ├── CONFIG          — loaded from game-config.json
        ├── GameState       — shared mutable state
        ├── ObstaclePool    — pre-allocated pipe + cloud objects
        ├── Asset_Loader    — loads ghosty.png, jump.wav, game_over.wav
        ├── Physics_Engine  — update(delta), applyFlap()
        ├── Score_Manager   — init(), update(), reset(), persist()
        ├── Input_Handler   — init() — keyboard, mouse, touch
        ├── Renderer        — draw() — canvas 2D, offscreen bgCanvas
        └── loop()          — requestAnimationFrame game loop

game-config.json            — all tunable constants (physics, walls, clouds, ghosty, ui)
assets/ghosty.png           — ghost sprite (48×48 recommended render size)
assets/jump.wav             — flap sound effect
assets/game_over.wav        — collision sound effect
tests/physics.test.js       — property-based tests for Physics_Engine
tests/score.test.js         — property-based tests for Score_Manager
tests/collision.test.js     — property-based tests for AABB overlap
tests/renderer.test.js      — property-based tests for score bar format
```

---

## CONFIG Structure

The `CONFIG` object mirrors `game-config.json` exactly:

```javascript
CONFIG = {
  physics: {
    gravity,          // px/s² downward
    jumpVelocity,     // px/s upward (negative)
    terminalVelocity  // px/s downward cap
  },
  walls: {
    speed,    // px/s scroll speed
    gapSize,  // px vertical opening
    spacing,  // px horizontal distance between pipe pairs
    width     // px pipe width
  },
  clouds: {
    intervalMin,  // seconds
    intervalMax   // seconds
  },
  ghosty: {
    width,   // px render size
    height   // px render size
  },
  ui: {
    scoreBarHeight  // px
  }
}
```

---

## GameState Structure

```javascript
GameState = {
  state,        // 'LOADING' | 'START' | 'PLAYING' | 'GAME_OVER'
  loadError,    // string | null

  ghosty: { x, y, vy, width, height },

  // These are references into ObstaclePool — not new allocations
  // Iterate ObstaclePool.pipes / ObstaclePool.clouds and check .active
  // Do NOT use GameState.pipes / GameState.clouds as push/splice arrays

  canvas: { width, height, groundY },
  timers: { pipeTimer, cloudTimer },
  prevTimestamp   // number | null
}
```

---

## Constraints & Invariants

These must hold at all times during gameplay:

1. `ghosty.y >= 0` and `ghosty.y + ghosty.height <= groundY`
2. `ghosty.vy <= CONFIG.physics.terminalVelocity`
3. Every active pipe: `gapBottom - gapTop === CONFIG.walls.gapSize`
4. Every active pipe: `gapTop >= 60` and `gapBottom <= groundY - 60`
5. `Score_Manager.score >= 0` at all times
6. `Score_Manager.highScore >= Score_Manager.score` at all times
7. ObstaclePool never has more active pipes than can fit on screen simultaneously
8. No `new` allocations inside the game loop (no objects, arrays, or closures)

---

## Out of Scope for v1

Do not implement these unless explicitly requested:

- Difficulty scaling (speed increase over time)
- Multiple lives or continues
- Animations on Ghosty (rotation on fall, wing flap)
- Particle effects on collision
- Background music / looping audio
- Mobile viewport meta / responsive scaling
- Leaderboard or remote score storage
- Pause functionality
- Settings UI for CONFIG values
