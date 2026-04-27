# Implementation Plan: Flappy Kiro

## Overview

Implement Flappy Kiro as a single `index.html` file with inline vanilla JavaScript and HTML5 Canvas 2D rendering. The implementation follows the component architecture defined in the design: `Asset_Loader`, `Physics_Engine` (with object pooling), `Renderer` (with offscreen background canvas), `Input_Handler`, and `Score_Manager`, all sharing a central `GameState` and `CONFIG` object.

## Tasks

- [ ] 1. Scaffold `index.html` with canvas, CONFIG, and GameState
  - Create `index.html` with a single `<canvas>` element and an inline `<script>` block
  - Define the `CONFIG` object with all tunable constants (GRAVITY_CONSTANT, FLAP_VELOCITY, TERMINAL_VELOCITY, SCROLL_SPEED, PIPE_WIDTH, PIPE_GAP, PIPE_INTERVAL, CLOUD_INTERVAL_MIN, CLOUD_INTERVAL_MAX, GHOSTY_WIDTH, GHOSTY_HEIGHT, SCORE_BAR_HEIGHT)
  - Define the `GameState` object with all fields (state, loadError, ghosty, pipes, clouds, canvas, timers, prevTimestamp)
  - Set canvas dimensions to fill the viewport; cache `canvasW`, `canvasH`, `groundY` as local constants (do not read `canvas.width`/`canvas.height` in the loop)
  - _Requirements: 1.3, 2.1, 2.2, 11.1, 11.2, 11.3_

- [ ] 2. Implement Asset_Loader
  - [ ] 2.1 Implement `Asset_Loader.load()` using `Promise.allSettled`
    - Load `assets/ghosty.png` as an `HTMLImageElement`; on failure set `GameState.loadError` and transition to error display
    - Load `assets/jump.wav` and `assets/game_over.wav` as `HTMLAudioElement`; on failure log a warning but do not block gameplay
    - Expose `.ghostyImage`, `.jumpSound`, `.gameOverSound` on the object
    - _Requirements: 1.1, 1.2_

- [ ] 3. Implement ObstaclePool and core data structures
  - [ ] 3.1 Implement `ObstaclePool` with pre-allocated pipe and cloud arrays
    - Pre-allocate 10 pipe objects `{ active, x, gapTop, gapBottom, width, scored }` and 8 cloud objects `{ active, x, y, width, height }`
    - Implement `acquirePipe()`, `releasePipe(p)`, `acquireCloud()`, `releaseCloud(c)`
    - _Requirements: 4.1, 5.1_

- [ ] 4. Implement Physics_Engine
  - [ ] 4.1 Implement `Physics_Engine.update(delta)`
    - Skip update if `delta <= 0`; clamp `delta` to `0.1` if `delta > 0.1`
    - Apply `CONFIG.GRAVITY_CONSTANT * delta` to `ghosty.vy`; clamp to `CONFIG.TERMINAL_VELOCITY`
    - Update `ghosty.y += ghosty.vy * delta`; clamp `ghosty.y` to `[0, groundY - CONFIG.GHOSTY_HEIGHT]`
    - Move all active pipes and clouds leftward by `CONFIG.SCROLL_SPEED * delta`
    - Advance `timers.pipeTimer` and `timers.cloudTimer`; spawn new obstacles via `ObstaclePool` when intervals elapse; randomize gap/cloud vertical positions within Play_Field bounds
    - Release off-screen obstacles back to the pool
    - Run AABB collision detection against all active pipes (top rect + bottom rect) and clouds; on hit, trigger game-over
    - Check ground collision (`ghosty.y + ghosty.height >= groundY`); on hit, trigger game-over
    - _Requirements: 3.1, 3.4, 3.5, 3.6, 4.1, 4.2, 4.5, 4.6, 5.1, 5.2, 5.4, 5.5, 6.1, 6.2, 6.3, 11.4, 11.5, 11.6_

  - [ ]* 4.2 Write property test — Property 1: Gravity velocity update
    - **Property 1: Gravity increases downward velocity proportionally to delta time**
    - Use `fc.float` for `vy` and `fc.float({ min: 0.001, max: 0.1 })` for `dt`
    - Assert `newVy === vy + CONFIG.GRAVITY_CONSTANT * dt` (pre-clamp)
    - `// Feature: flappy-kiro, Property 1`
    - **Validates: Requirements 3.1, 11.4, 11.5**

  - [ ]* 4.3 Write property test — Property 2: Position update
    - **Property 2: Position update is velocity times delta time**
    - Use `fc.float` for `y` and `vy`, `fc.float({ min: 0.001, max: 0.1 })` for `dt`
    - Assert `newY === y + vy * dt` (pre-clamp)
    - `// Feature: flappy-kiro, Property 2`
    - **Validates: Requirements 3.4, 11.5**

  - [ ]* 4.4 Write property test — Property 3: Top boundary clamp
    - **Property 3: Top boundary clamp prevents Ghosty from going above the play field**
    - Generate inputs that would produce `y < 0`; assert `newY >= 0`
    - `// Feature: flappy-kiro, Property 3`
    - **Validates: Requirements 3.5**

  - [ ]* 4.5 Write property test — Property 4: Terminal velocity clamp
    - **Property 4: Terminal velocity clamp prevents unbounded downward acceleration**
    - Use `fc.float({ min: CONFIG.TERMINAL_VELOCITY + 1, max: 9999 })` for `vy`
    - Assert `clampedVy === CONFIG.TERMINAL_VELOCITY`
    - `// Feature: flappy-kiro, Property 4`
    - **Validates: Requirements 3.6, 11.6**

  - [ ]* 4.6 Write property test — Property 6: Obstacles scroll leftward
    - **Property 6: Obstacles scroll leftward at constant speed**
    - Use `fc.float({ min: 0, max: 2000 })` for `x`, `fc.float({ min: 0.001, max: 0.1 })` for `dt`
    - Assert `newX === x - CONFIG.SCROLL_SPEED * dt`
    - `// Feature: flappy-kiro, Property 6`
    - **Validates: Requirements 4.2, 5.2**

  - [ ]* 4.7 Write property test — Property 7: Off-screen obstacle removal
    - **Property 7: Off-screen obstacles are removed from the active list**
    - Place obstacle at `x` such that `x + width <= 0`; run one update step
    - Assert obstacle is no longer in active pipes/clouds array
    - `// Feature: flappy-kiro, Property 7`
    - **Validates: Requirements 4.5, 5.4**

  - [ ]* 4.8 Write property test — Property 8: Spawned obstacles within Play_Field bounds
    - **Property 8: Spawned obstacles are always within Play_Field bounds**
    - Spawn `fc.integer({ min: 1, max: 50 })` obstacles; assert all vertical extents are within Play_Field
    - `// Feature: flappy-kiro, Property 8`
    - **Validates: Requirements 4.6, 5.5**

  - [ ]* 4.9 Write property test — Property 10: Ground collision triggers game-over
    - **Property 10: Ground collision triggers game-over for any below-ground position**
    - Use `fc.float({ min: groundY - ghostyH, max: groundY + 500 })` for `ghosty.y`
    - Assert game-over transition is triggered
    - `// Feature: flappy-kiro, Property 10`
    - **Validates: Requirements 6.3**

- [ ] 5. Implement AABB collision helper
  - [ ] 5.1 Implement `overlaps(a, b)` function
    - Return `true` iff `a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y`
    - _Requirements: 6.1, 6.2_

  - [ ]* 5.2 Write property test — Property 9: AABB collision correctness
    - **Property 9: AABB collision detection correctly identifies overlapping rectangles**
    - Generate random rect pairs with `fc.record`; assert `overlaps` matches a reference geometry check
    - `// Feature: flappy-kiro, Property 9`
    - **Validates: Requirements 6.1, 6.2**

- [ ] 6. Implement Physics_Engine.applyFlap()
  - Set `ghosty.vy = CONFIG.FLAP_VELOCITY` unconditionally (replace, do not add)
  - _Requirements: 3.2, 11.7_

  - [ ]* 6.1 Write property test — Property 5: Flap replaces vy
    - **Property 5: Flap unconditionally replaces vertical velocity**
    - Use `fc.float({ min: -9999, max: 9999 })` for prior `vy`
    - Assert `ghosty.vy === CONFIG.FLAP_VELOCITY` after `applyFlap()`
    - `// Feature: flappy-kiro, Property 5`
    - **Validates: Requirements 11.7**

- [ ] 7. Checkpoint — Ensure all physics and collision tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 8. Implement Score_Manager
  - [ ] 8.1 Implement `Score_Manager.init()`, `update()`, `reset()`, and `persist()`
    - `init()`: load `highScore` from `localStorage` key `'flappyKiroHigh'`; default to `0`; wrap in try/catch for private-browsing environments
    - `update()`: for each active pipe where `ghosty.x > pipe.x + pipe.width` and `pipe.scored === false`, increment `score` and set `pipe.scored = true`; if `score > highScore`, update `highScore` and call `persist()`
    - `reset()`: set `score = 0`
    - `persist()`: `localStorage.setItem('flappyKiroHigh', highScore)` wrapped in try/catch
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

  - [ ]* 8.2 Write property test — Property 11: Score increments by exactly 1 per pipe
    - **Property 11: Score increments by exactly 1 for each pipe crossed**
    - Simulate `fc.integer({ min: 1, max: 20 })` pipes crossed; assert score increases by exactly that count
    - `// Feature: flappy-kiro, Property 11`
    - **Validates: Requirements 7.1**

  - [ ]* 8.3 Write property test — Property 12: High score update
    - **Property 12: High score is updated when current score exceeds it**
    - Use `fc.integer` for `score` and `fc.integer({ min: 0, max: score - 1 })` for `highScore`
    - Assert `highScore === score` after `update()`
    - `// Feature: flappy-kiro, Property 12`
    - **Validates: Requirements 7.3**

  - [ ]* 8.4 Write property test — Property 13: High score persistence round-trip
    - **Property 13: High score persistence round-trip**
    - Use `fc.integer({ min: 0, max: 999999 })` for value; call `persist()` then `init()`; assert loaded value equals original
    - `// Feature: flappy-kiro, Property 13`
    - **Validates: Requirements 7.4**

  - [ ]* 8.5 Write property test — Property 14: Score reset preserves high score
    - **Property 14: Score reset preserves high score**
    - Use `fc.integer` for `score` and `highScore`; call `reset()`; assert `score === 0` and `highScore` unchanged
    - `// Feature: flappy-kiro, Property 14`
    - **Validates: Requirements 7.5**

- [ ] 9. Implement Input_Handler
  - [ ] 9.1 Implement `Input_Handler.init()`
    - Attach `keydown` (Space), `mousedown` (canvas), and `touchstart` (canvas) listeners
    - If `state === 'START'` or `'GAME_OVER'`: reset obstacles, reset `Score_Manager`, reset `ghosty` position/velocity, transition to `'PLAYING'`
    - If `state === 'PLAYING'`: call `Physics_Engine.applyFlap()`, restart `Asset_Loader.jumpSound` from beginning
    - _Requirements: 3.2, 3.3, 8.1, 8.2, 8.3, 9.1, 9.3_

- [ ] 10. Implement Renderer
  - [ ] 10.1 Pre-render offscreen background canvas at init
    - Create `bgCanvas` matching viewport dimensions
    - Draw off-white fill and faint horizontal ruled lines to `bgCtx` once
    - _Requirements: 2.4, 10.1_

  - [ ] 10.2 Implement `Renderer.draw()`
    - Blit `bgCanvas` with a single `ctx.drawImage(bgCanvas, 0, 0)`
    - Draw all active pipes in one pass (set green sketch style once, then loop): top pipe rect from `y=0` to `gapTop`, bottom pipe rect from `gapBottom` to `groundY`
    - Draw all active clouds in one pass (set cloud sketch style once, then loop)
    - Draw Ghosty sprite using `ctx.drawImage(ghostyImage, ghosty.x, ghosty.y, ghosty.width, ghosty.height)` with floating-point coords
    - Draw Score_Bar strip (40px, bottom): fill background, render `Score: {n} | High: {n}` text
    - If `state === 'START'`: draw start overlay with prompt
    - If `state === 'GAME_OVER'`: draw game-over overlay with final score and restart prompt
    - If `state === 'LOADING'` and `loadError`: draw error message centered on canvas
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 4.3, 4.4, 5.3, 6.5, 8.1, 10.1, 10.2, 10.3, 11.8_

  - [ ]* 10.3 Write property test — Property 15: Score bar format
    - **Property 15: Score bar format is correct for any score values**
    - Use `fc.integer({ min: 0, max: 9999 })` for `score` and `high`
    - Assert formatted string matches `Score: ${score} | High: ${high}` exactly
    - `// Feature: flappy-kiro, Property 15`
    - **Validates: Requirements 2.3**

- [ ] 11. Implement the requestAnimationFrame game loop
  - Compute `delta = (timestamp - prevTimestamp) / 1000`; handle first frame (`prevTimestamp === null`) by skipping physics
  - Clamp `delta` to `0.1` if `delta > 0.1`
  - If `state === 'PLAYING'`: call `Physics_Engine.update(delta)`, then `Score_Manager.update()`
  - Always call `Renderer.draw()`
  - Store `prevTimestamp = timestamp`; call `requestAnimationFrame(loop)` to continue
  - Wire game-over transition: play `gameOverSound` from beginning, set `state = 'GAME_OVER'`
  - _Requirements: 8.4, 9.2, 11.4, 11.5_

- [ ] 12. Wire everything together and boot the game
  - Call `Asset_Loader.load()`, then on success: call `Score_Manager.init()`, `Input_Handler.init()`, set `state = 'START'`, call `requestAnimationFrame(loop)`
  - On asset load failure: set `GameState.loadError`, call `Renderer.draw()` once to show error
  - Verify the full state machine: LOADING → START → PLAYING → GAME_OVER → PLAYING
  - _Requirements: 1.1, 1.2, 8.1, 8.2, 8.3_

- [ ] 13. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Property tests use [fast-check](https://github.com/dubzzz/fast-check) and run in Node.js with no build tools required
- Each property test references its design document property number via a comment tag
- All constants are read from `CONFIG` — no magic numbers elsewhere in the code
- The offscreen `bgCanvas` is created once at init; each frame uses a single `drawImage` blit
- Object pooling (Task 3) prevents GC pauses from pipe/cloud allocation during gameplay
