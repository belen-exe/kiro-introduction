# Flappy Kiro — Coding Standards & Guidelines

## General Principles

- All game code lives in a single `index.html` file with an inline `<script>` block. No modules, no bundlers, no external dependencies (except fast-check for tests).
- No magic numbers. Every numeric constant must come from the `CONFIG` object or a named local constant derived from it.
- No DOM manipulation during the game loop. All rendering goes through the Canvas 2D API.
- Functions must be short and single-purpose. If a function exceeds ~30 lines, split it.

---

## CONFIG Object

The `CONFIG` object is the single source of truth for all tunable parameters. It is defined at the top of the script and loaded from `game-config.json` at startup.

```javascript
// All components read from CONFIG — never hardcode values
const CONFIG = await loadConfig('game-config.json');
```

- Never copy a CONFIG value into a local variable at module scope — always read `CONFIG.property` at the call site.
- Adding a new tunable value means adding it to `game-config.json` AND documenting its unit in a comment.

---

## Entity-Component Pattern

Entities are plain JavaScript objects (no classes). Components are plain objects or closures that operate on `GameState`.

```javascript
// Entity — plain data object
const pipe = { active: false, x: 0, gapTop: 0, gapBottom: 0, width: 0, scored: false };

// Component — groups related behavior
const Physics_Engine = {
  update(delta) { /* reads + writes GameState */ },
  applyFlap()   { /* writes GameState.ghosty.vy */ },
};
```

Rules:
- Entities hold **only data** — no methods.
- Components hold **only behavior** — no persistent state of their own (state lives in `GameState`).
- Components communicate by reading/writing `GameState`, not by calling each other directly (except `Input_Handler` → `Physics_Engine.applyFlap()`).

---

## Game Loop Structure

The loop follows a strict fixed order every frame:

```
requestAnimationFrame(loop)
  1. Compute delta = clamp((timestamp - prevTimestamp) / 1000, 0, 0.1)
  2. Skip physics if delta <= 0 (first frame or tab restore)
  3. if state === 'PLAYING':
       Physics_Engine.update(delta)   // move everything, detect collisions
       Score_Manager.update()         // check pipe crossings
  4. Renderer.draw()                  // always draw, every frame
  5. prevTimestamp = timestamp
  6. requestAnimationFrame(loop)
```

Rules:
- **Update before draw** — never draw mid-update.
- **No I/O in the loop** — no `localStorage` reads, no DOM queries, no `canvas.width` reads. Cache everything at init.
- **Delta clamping is mandatory** — cap at `0.1s` to prevent tunneling after tab switches or GC pauses.
- The loop must complete all work within **16 ms** (60 FPS budget).

---

## Memory Management

### Object Pooling

Pipes and clouds are never created or destroyed during gameplay. Use the pre-allocated `ObstaclePool`:

```javascript
// Acquiring from pool
const pipe = ObstaclePool.acquirePipe();
pipe.x = canvasW;
pipe.gapTop = randomGapTop();
// ...

// Releasing back to pool (when off-screen)
ObstaclePool.releasePipe(pipe);  // sets pipe.active = false
```

Rules:
- `acquirePipe()` / `acquireCloud()` must always find an inactive slot. Pool sizes (10 pipes, 8 clouds) are sized to exceed the maximum simultaneous on-screen count.
- Never use `Array.push` / `Array.splice` on the active obstacle arrays inside the game loop — iterate the fixed pool arrays and check `.active`.
- Never allocate objects (including temporary ones like `{ x, y }`) inside the game loop. Pre-allocate reusable scratch objects at init if needed.

### Canvas

- Pre-render the background to an offscreen canvas once at init. Each frame: `ctx.drawImage(bgCanvas, 0, 0)`.
- Cache `canvasW`, `canvasH`, and `groundY` as constants at init — never read `canvas.width` / `canvas.height` in the loop.
- Minimize canvas state changes: set `fillStyle` / `strokeStyle` once per object type, then batch all draw calls for that type.

### Audio

- Reuse the same `HTMLAudioElement` instances loaded by `Asset_Loader`. To replay: `sound.currentTime = 0; sound.play()`.
- Never create new `Audio()` objects during gameplay.

---

## Rendering Order

Draw calls must follow this order every frame to ensure correct layering:

1. Background blit (`drawImage bgCanvas`)
2. All pipes (one style setup, one loop)
3. All clouds (one style setup, one loop)
4. Ghosty sprite
5. Score bar (bottom strip)
6. Overlay if applicable (START / GAME_OVER)

---

## Naming Conventions

| Thing | Convention | Example |
|---|---|---|
| Components | PascalCase | `Physics_Engine`, `Score_Manager` |
| Entities / pool objects | camelCase | `pipe`, `cloud`, `ghosty` |
| CONFIG keys | SCREAMING_SNAKE_CASE | `CONFIG.GRAVITY_CONSTANT` |
| Local variables | camelCase | `delta`, `gapTop`, `canvasW` |
| State values | string literals | `'PLAYING'`, `'GAME_OVER'` |
| Event handlers | `on` prefix | `onKeyDown`, `onMouseDown` |

---

## Error Handling

- Wrap all `localStorage` calls in `try/catch` — storage may be blocked in private browsing.
- Asset load failures for audio are non-fatal: log a warning and continue without sound.
- Asset load failure for `ghosty.png` is fatal: display the error message and halt the game loop.
- Never `throw` inside the game loop — catch and handle locally or transition to `GAME_OVER`.

---

## Testing

- Property-based tests use [fast-check](https://github.com/dubzzz/fast-check) and run in Node.js.
- Each property test must include the comment tag: `// Feature: flappy-kiro, Property {N}: {description}`
- Pure physics/logic functions must be extractable and testable without a DOM or canvas.
- Minimum 100 iterations per property test.
