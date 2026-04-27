# Flappy Kiro — Visual & Audio Design Guidelines

## Visual Style: Retro Sketch / Hand-Drawn

The game uses a hand-drawn sketch aesthetic throughout. Every element should look like it was drawn with a pencil or marker on paper — rough edges, visible outlines, muted colors.

---

## Color Palette

| Element | Fill | Stroke / Outline |
|---|---|---|
| Background | `#b8dce8` (light blue-grey) | — |
| Background lines | `#a0c8d8` (faint ruled lines) | — |
| Pipes | `#4a9e4a` (muted green) | `#2d6e2d` (dark green, 2px) |
| Pipe cap | `#3d8c3d` | `#2d6e2d` (2px) |
| Clouds / boxes | `#dff0f8` (near-white blue) | `#8ab8cc` (1.5px) |
| Score bar | `#2a3a4a` (dark slate) | — |
| Score text | `#ffffff` | — |
| Overlay background | `rgba(0,0,0,0.45)` | — |
| Overlay text | `#ffffff` | — |
| Overlay accent | `#ffe066` (yellow) | — |

---

## Background

- Fill the entire canvas with `#b8dce8`.
- Draw faint horizontal ruled lines every `28px`, color `#a0c8d8`, lineWidth `0.8`.
- Add subtle vertical sketch marks: short random lines (`length 10–30px`, `opacity 0.08–0.15`, `lineWidth 0.5`) scattered across the canvas to simulate pencil texture.
- **Pre-render to an offscreen canvas once at init** — never redraw per frame.

---

## Pipes

- Body: filled rectangle, color `#4a9e4a`, stroke `#2d6e2d`, lineWidth `2`.
- Cap: a slightly wider rectangle (`pipe.width + 8px`, height `16px`) at the open end of each pipe, same colors.
- Sketch effect: draw the stroke with `ctx.setLineDash([4, 2])` for a slightly rough edge, then reset with `ctx.setLineDash([])`.
- Pipes extend fully to the canvas top (top pipe) or `groundY` (bottom pipe).

---

## Cloud / Box Obstacles

- Filled rounded rectangle (`borderRadius ≈ 10px`) or plain rect with rounded corners via `ctx.roundRect`.
- Fill: `#dff0f8`, stroke: `#8ab8cc`, lineWidth `1.5`.
- Sketch effect: slight `ctx.shadowBlur = 3`, `shadowColor = '#8ab8cc'` to give a soft pencil shadow.

---

## Ghosty Sprite

- Rendered with `ctx.drawImage(ghostyImage, ghosty.x, ghosty.y, CONFIG.ghosty.width, CONFIG.ghosty.height)`.
- Size: `48×48px` default.
- Use floating-point coordinates directly — do not round to integers (allows smooth sub-pixel movement).
- No additional filters or effects on the sprite in v1.

---

## Score Bar

- Fixed 40px strip at the bottom of the viewport.
- Background fill: `#2a3a4a`.
- Text: `"Score: {n} | High: {n}"`, font `bold 18px monospace`, color `#ffffff`, centered horizontally, vertically centered in the strip.

---

## Start Screen Overlay

- Semi-transparent overlay: `rgba(0, 0, 0, 0.45)` over the full canvas.
- Title text: `"FLAPPY KIRO"`, font `bold 48px monospace`, color `#ffe066`, centered.
- Subtitle: `"Press Space, click, or tap to start"`, font `20px monospace`, color `#ffffff`, centered below title with `32px` gap.

---

## Game Over Overlay

- Semi-transparent overlay: `rgba(0, 0, 0, 0.55)`.
- Title: `"GAME OVER"`, font `bold 48px monospace`, color `#ff6b6b`, centered.
- Score line: `"Score: {n}"`, font `bold 28px monospace`, color `#ffffff`.
- High score line: `"Best: {n}"`, font `20px monospace`, color `#ffe066`.
- Restart prompt: `"Press Space, click, or tap to restart"`, font `18px monospace`, color `#cccccc`.
- Vertical spacing between lines: `36px`.

---

## Canvas Rendering Settings

Apply these once after getting the 2D context:

```javascript
ctx.imageSmoothingEnabled = true;
ctx.imageSmoothingQuality = 'high';
```

---

## Audio Design

### Sound Effects

| Event | File | Behavior |
|---|---|---|
| Ghosty flaps | `assets/jump.wav` | Play from `currentTime = 0` on every flap |
| Game over | `assets/game_over.wav` | Play from `currentTime = 0` on collision |

### Playback Rules

- Always reset `sound.currentTime = 0` before calling `sound.play()` — this restarts the sound if it is already playing.
- Wrap `sound.play()` in `.catch(() => {})` to silently handle browsers that block autoplay.
- Never create new `Audio()` objects during gameplay — reuse the instances from `Asset_Loader`.
- If an audio asset failed to load, the corresponding `Asset_Loader` property will be `null` — check before playing:

```javascript
function playSound(sound) {
  if (!sound) return;
  sound.currentTime = 0;
  sound.play().catch(() => {});
}
```

### Volume

- No volume control in v1. Both sounds play at default volume (`1.0`).
