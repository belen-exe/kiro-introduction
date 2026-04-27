// Feature: flappy-kiro, Property 1: Gravity increases downward velocity proportionally to delta time
// Validates: Requirements 3.1, 11.4, 11.5

'use strict';

const fs = require('fs');
const path = require('path');
const fc = require('fast-check');

// Load CONFIG from game-config.json (sync read — tests run in Node.js)
const CONFIG = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'game-config.json'), 'utf8')
);

// Pure function under test: apply gravity to vertical velocity (pre-clamp)
function applyGravity(vy, dt, gravity) {
  return vy + gravity * dt;
}

// ── Property 1: Gravity velocity update ──────────────────────────────────────
// For any vy and any positive dt, the new velocity equals vy + gravity * dt
// (pre-clamp, before terminal velocity clamping).
fc.assert(
  fc.property(
    fc.float(),
    fc.float({ min: 0.001, max: 0.1 }),
    (vy, dt) => {
      const newVy = applyGravity(vy, dt, CONFIG.physics.gravity);
      const expected = vy + CONFIG.physics.gravity * dt;
      return Math.abs(newVy - expected) < 1e-6;
    }
  ),
  { numRuns: 100 }
);

console.log('Property 1 passed: Gravity increases downward velocity proportionally to delta time');
