# Flappy Kiro — Game Mechanics & Physics Reference

## Physics Model

All physics are frame-rate independent. Every rate value is multiplied by `delta` (seconds elapsed since last frame) before being applied.

### Ghosty Vertical Motion

```
each frame (delta seconds):
  ghosty.vy += CONFIG.physics.gravity * delta        // apply gravity
  ghosty.vy  = min(ghosty.vy, CONFIG.physics.terminalVelocity)  // clamp downward speed
  ghosty.y  += ghosty.vy * delta                     // integrate position
  ghosty.y   = clamp(ghosty.y, 0, groundY - CONFIG.ghosty.height)  // boundary clamp
```

| Parameter | Config key | Value | Unit |
|---|---|---|---|
| Gravity | `physics.gravity` | 800 | px/s² (downward) |
| Jump velocity | `physics.jumpVelocity` | -300 | px/s (upward, replaces vy) |
| Terminal velocity | `physics.terminalVelocity` | 600 | px/s (downward cap) |

### Flap Mechanic

- On Space / click / tap: `ghosty.vy = CONFIG.physics.jumpVelocity` — **replaces** current velocity, no accumulation.
- Flap is only active in `PLAYING` state.
- Flap triggers `Jump_Sound` on every activation.

### Obstacle Scroll

All obstacles (pipes and clouds) move leftward at a constant speed:

```
each frame:
  obstacle.x -= CONFIG.walls.speed * delta
```

| Parameter | Config key | Value | Unit |
|---|---|---|---|
| Scroll speed | `walls.speed` | 120 | px/s |

---

## Pipe Mechanics

### Spawning

- A new pipe pair spawns at `x = canvasW` every time `timers.pipeTimer >= CONFIG.walls.spacing / CONFIG.walls.speed` seconds.
- Gap vertical center is randomized: `gapCenter = random(minMargin + gapHalf, groundY - minMargin - gapHalf)` where `minMargin = 60px`.
- `gapTop = gapCenter - CONFIG.walls.gapSize / 2`
- `gapBottom = gapCenter + CONFIG.walls.gapSize / 2`

| Parameter | Config key | Value | Unit |
|---|---|---|---|
| Gap size | `walls.gapSize` | 140 | px (vertical opening) |
| Wall spacing | `walls.spacing` | 350 | px (horizontal distance between pipe pairs) |
| Pipe width | `walls.width` | 60 | px |

### Pipe Pair Geometry

```
Top pipe:    rect(x, 0,        width, gapTop)
Bottom pipe: rect(x, gapBottom, width, groundY - gapBottom)
```

### Despawning

When `pipe.x + CONFIG.walls.width <= 0`, release back to pool.

### Scoring

When `ghosty.x > pipe.x + CONFIG.walls.width` and `pipe.scored === false`:
- `score += 1`
- `pipe.scored = true`

---

## Cloud / Box Obstacle Mechanics

### Spawning

- Spawn interval is randomized each time: `nextInterval = random(CONFIG.clouds.intervalMin, CONFIG.clouds.intervalMax)` seconds.
- Vertical position: `cloud.y = random(0, groundY - cloud.height)`
- Width: `random(60, 120)px`, Height: `random(40, 70)px`

### Despawning

When `cloud.x + cloud.width <= 0`, release back to pool.

### Collision

Clouds are **solid obstacles** — hitting one triggers game-over (same as pipes).

---

## Collision Detection

AABB (Axis-Aligned Bounding Box) overlap test:

```javascript
function overlaps(a, b) {
  return a.x < b.x + b.width  &&
         a.x + a.width > b.x  &&
         a.y < b.y + b.height &&
         a.y + a.height > b.y;
}
```

Checks performed each frame (in order):
1. Ghosty vs. top pipe rect
2. Ghosty vs. bottom pipe rect
3. Ghosty vs. each active cloud
4. Ghosty bottom edge vs. ground (`ghosty.y + ghosty.height >= groundY`)
5. Ghosty top edge vs. ceiling (`ghosty.y <= 0` — clamp only, no game-over)

On any hit from checks 1–4: transition to `GAME_OVER`.

---

## Game State Machine

```
LOADING  →  START  →  PLAYING  →  GAME_OVER
                          ↑              |
                          └──────────────┘
                           (Space/click/tap)
```

| State | What happens |
|---|---|
| `LOADING` | Assets loading; show loading indicator |
| `START` | Show start screen; no physics running |
| `PLAYING` | Full game loop active; obstacles spawn and scroll |
| `GAME_OVER` | Physics stopped; overlay shown; high score saved |

### State Transitions

| Trigger | From | To | Side effects |
|---|---|---|---|
| All assets loaded | `LOADING` | `START` | — |
| Space / click / tap | `START` | `PLAYING` | Reset ghosty, reset obstacles, reset score |
| Collision detected | `PLAYING` | `GAME_OVER` | Play `game_over.wav`, persist high score |
| Space / click / tap | `GAME_OVER` | `PLAYING` | Reset ghosty, reset obstacles, reset score |

---

## Delta Time Rules

| Condition | Action |
|---|---|
| `delta <= 0` | Skip physics update entirely |
| `delta > 0.1` | Clamp to `0.1` before use |
| Normal frame | Use as-is |

This prevents tunneling (objects passing through walls) after tab switches, GC pauses, or slow frames.

---

## Difficulty Progression

v1 uses fixed difficulty — no speed increase over time. All `CONFIG.walls.*` values remain constant for the entire session. Difficulty scaling is out of scope for v1.

---

## Ghosty Bounding Box

Ghosty's collision box is slightly inset from the sprite edges to give a more forgiving feel:

```
collision box = {
  x:      ghosty.x + 4,
  y:      ghosty.y + 4,
  width:  CONFIG.ghosty.width  - 8,
  height: CONFIG.ghosty.height - 8,
}
```

This 4px inset on all sides means the player has a small margin before a visible hit registers as a collision.
