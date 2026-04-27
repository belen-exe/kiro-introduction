# Requirements Document

## Introduction

Flappy Kiro is a browser-based retro endless scroller game inspired by Flappy Bird. The player controls a ghost character (Ghosty) through an infinite series of pipe obstacles and floating cloud/box hazards. The game runs entirely in the browser using HTML, CSS, and vanilla JavaScript with no build tools required. It features a retro sketch/hand-drawn aesthetic, sound effects for jump and game-over events, and a score bar tracking the current and high score.

## Glossary

- **Game**: The Flappy Kiro browser application as a whole.
- **Ghosty**: The player-controlled ghost character sprite rendered using `assets/ghosty.png`.
- **Pipe**: A vertically-oriented green obstacle pair (top pipe + bottom pipe) with a gap that Ghosty must fly through.
- **Gap**: The vertical opening between a top pipe and a bottom pipe through which Ghosty can pass safely.
- **Cloud_Obstacle**: A floating rectangular box/cloud hazard that moves horizontally across the play field.
- **Play_Field**: The main canvas area where gameplay occurs.
- **Score_Bar**: The UI strip at the bottom of the screen displaying the current score and high score.
- **Score**: The count of Pipe pairs Ghosty has successfully passed through in the current session.
- **High_Score**: The highest Score achieved across all sessions, persisted in browser local storage.
- **Jump_Sound**: The audio effect played from `assets/jump.wav` when Ghosty flaps upward.
- **Game_Over_Sound**: The audio effect played from `assets/game_over.wav` when a collision occurs.
- **Gravity**: The constant downward acceleration applied to Ghosty during gameplay, expressed in pixels per second squared.
- **Gravity_Constant**: The tunable numeric value defining the strength of Gravity (e.g., 1800 px/s²).
- **Flap**: A single upward velocity impulse applied to Ghosty in response to a tap or click input.
- **Flap_Velocity**: The tunable upward velocity value (negative Y direction) applied to Ghosty on each Flap (e.g., −520 px/s).
- **Terminal_Velocity**: The maximum downward speed (positive Y direction) Ghosty is permitted to reach, expressed in pixels per second.
- **Delta_Time**: The elapsed time in seconds between the current frame and the previous frame, used to make physics frame-rate independent.
- **Collision**: Contact between Ghosty's bounding box and a Pipe, Cloud_Obstacle, the top boundary, or the ground.
- **Renderer**: The component responsible for drawing all game elements to the canvas each frame.
- **Physics_Engine**: The component responsible for updating positions and velocities each frame.
- **Input_Handler**: The component responsible for capturing keyboard, mouse, and touch input.
- **Score_Manager**: The component responsible for tracking Score and High_Score.
- **Asset_Loader**: The component responsible for loading image and audio assets before gameplay begins.

---

## Requirements

### Requirement 1: Game Initialization and Asset Loading

**User Story:** As a player, I want the game to load all assets before starting, so that gameplay is smooth without missing sprites or sounds.

#### Acceptance Criteria

1. WHEN the browser loads the game page, THE Asset_Loader SHALL load `assets/ghosty.png`, `assets/jump.wav`, and `assets/game_over.wav` before the first game frame is rendered.
2. IF an asset fails to load, THEN THE Asset_Loader SHALL display an error message in the Play_Field indicating which asset could not be loaded.
3. THE Game SHALL render within a single HTML file requiring no build tools, bundlers, or server-side processing.

---

### Requirement 2: Game Canvas and Layout

**User Story:** As a player, I want a clearly defined play area with a score bar, so that I can focus on gameplay and track my progress.

#### Acceptance Criteria

1. THE Renderer SHALL render the Play_Field as an HTML canvas element occupying the full viewport width and height minus the Score_Bar height.
2. THE Score_Bar SHALL be displayed at the bottom of the viewport with a fixed height of 40 pixels.
3. THE Score_Bar SHALL display the current Score and High_Score in the format `Score: {n} | High: {n}`.
4. THE Renderer SHALL draw the Play_Field background using a retro sketch/hand-drawn aesthetic (e.g., lined paper or rough pencil texture).

---

### Requirement 3: Ghosty Physics and Player Input

**User Story:** As a player, I want to control Ghosty by tapping or clicking to flap upward while gravity pulls it down, so that I can navigate through obstacles.

#### Acceptance Criteria

1. WHILE the game is in the playing state, THE Physics_Engine SHALL apply the Gravity_Constant as a downward acceleration to Ghosty's vertical velocity each frame, scaled by Delta_Time.
2. WHEN the player presses the Space key, clicks the mouse, or taps the screen, THE Input_Handler SHALL trigger a Flap that sets Ghosty's vertical velocity to the Flap_Velocity value.
3. WHEN a Flap is triggered, THE Game SHALL play the Jump_Sound.
4. WHILE the game is in the playing state, THE Physics_Engine SHALL update Ghosty's vertical position each frame by adding the product of Ghosty's current vertical velocity and Delta_Time to Ghosty's current vertical position.
5. IF Ghosty's vertical position reaches the top boundary of the Play_Field, THEN THE Physics_Engine SHALL prevent Ghosty from moving above the top boundary.
6. WHILE the game is in the playing state, THE Physics_Engine SHALL cap Ghosty's downward vertical velocity at the Terminal_Velocity value so that Ghosty cannot accelerate beyond it.

---

### Requirement 4: Pipe Obstacles

**User Story:** As a player, I want green pipe pairs to scroll toward me with a gap to fly through, so that I have a consistent challenge to navigate.

#### Acceptance Criteria

1. WHILE the game is in the playing state, THE Renderer SHALL continuously spawn Pipe pairs at the right edge of the Play_Field at regular horizontal intervals.
2. WHILE the game is in the playing state, THE Physics_Engine SHALL move all active Pipe pairs leftward at a constant scroll speed each frame.
3. THE Renderer SHALL draw each Pipe pair as a top pipe extending downward from the top of the Play_Field and a bottom pipe extending upward from the ground, with a Gap between them.
4. THE Renderer SHALL draw Pipes in green with a retro/sketch style consistent with the overall aesthetic.
5. WHEN a Pipe pair moves entirely off the left edge of the Play_Field, THE Game SHALL remove that Pipe pair from the active obstacle list.
6. THE Game SHALL randomize the vertical position of the Gap for each new Pipe pair within bounds that keep the Gap fully within the Play_Field.

---

### Requirement 5: Cloud/Box Obstacles

**User Story:** As a player, I want floating cloud/box obstacles in the play field, so that the game has additional visual variety and challenge.

#### Acceptance Criteria

1. WHILE the game is in the playing state, THE Renderer SHALL spawn Cloud_Obstacle objects at the right edge of the Play_Field at randomized intervals.
2. WHILE the game is in the playing state, THE Physics_Engine SHALL move all active Cloud_Obstacle objects leftward at the same scroll speed as Pipe pairs.
3. THE Renderer SHALL draw each Cloud_Obstacle as a rectangular box with a retro sketch style.
4. WHEN a Cloud_Obstacle moves entirely off the left edge of the Play_Field, THE Game SHALL remove that Cloud_Obstacle from the active obstacle list.
5. THE Game SHALL randomize the vertical position of each Cloud_Obstacle within the Play_Field bounds.

---

### Requirement 6: Collision Detection and Game Over

**User Story:** As a player, I want the game to end when Ghosty hits an obstacle or the ground, so that there are clear failure conditions.

#### Acceptance Criteria

1. WHEN Ghosty's bounding box overlaps with any Pipe, THE Game SHALL transition to the game-over state.
2. WHEN Ghosty's bounding box overlaps with any Cloud_Obstacle, THE Game SHALL transition to the game-over state.
3. WHEN Ghosty's vertical position reaches or exceeds the ground level of the Play_Field, THE Game SHALL transition to the game-over state.
4. WHEN the game transitions to the game-over state, THE Game SHALL play the Game_Over_Sound.
5. WHEN the game transitions to the game-over state, THE Renderer SHALL display a game-over overlay showing the final Score and a prompt to restart.

---

### Requirement 7: Scoring

**User Story:** As a player, I want my score to increase as I pass through pipes, so that I have a measurable goal to improve upon.

#### Acceptance Criteria

1. WHEN Ghosty's horizontal position passes the right edge of a Pipe pair's Gap, THE Score_Manager SHALL increment the Score by 1.
2. THE Score_Bar SHALL update the displayed Score immediately after each increment.
3. WHEN the Score exceeds the current High_Score, THE Score_Manager SHALL update the High_Score to equal the Score.
4. THE Score_Manager SHALL persist the High_Score to browser local storage so that it survives page reloads.
5. WHEN the game restarts after a game-over, THE Score_Manager SHALL reset the Score to 0 while retaining the High_Score.

---

### Requirement 8: Game State Management

**User Story:** As a player, I want clear start, playing, and game-over states, so that I know when the game is active and how to restart.

#### Acceptance Criteria

1. WHEN the game page loads, THE Game SHALL display a start screen prompting the player to press Space, click, or tap to begin.
2. WHEN the player provides input on the start screen, THE Game SHALL transition to the playing state and begin spawning obstacles.
3. WHEN the game is in the game-over state and the player presses Space, clicks, or taps, THE Game SHALL reset all obstacles and Ghosty's position and transition to the playing state.
4. WHILE the game is in the playing state, THE Game SHALL run the game loop at the display's native refresh rate using `requestAnimationFrame`.

---

### Requirement 9: Sound Effects

**User Story:** As a player, I want audio feedback for my actions and game events, so that the game feels responsive and engaging.

#### Acceptance Criteria

1. WHEN a Flap is triggered during the playing state, THE Game SHALL play `assets/jump.wav` from the beginning.
2. WHEN the game transitions to the game-over state, THE Game SHALL play `assets/game_over.wav` from the beginning.
3. IF a sound effect is already playing when triggered again, THE Game SHALL restart the sound from the beginning.

---

### Requirement 10: Retro Visual Aesthetic

**User Story:** As a player, I want the game to have a retro sketch/hand-drawn look, so that it has a distinctive and charming visual style.

#### Acceptance Criteria

1. THE Renderer SHALL draw the Play_Field background to resemble a hand-drawn or sketch-style surface (e.g., off-white with faint ruled lines or a rough texture).
2. THE Renderer SHALL draw all game elements (Pipes, Cloud_Obstacles, Score_Bar) using a consistent retro/sketch visual style with visible outlines and muted colors.
3. THE Renderer SHALL render Ghosty using the `assets/ghosty.png` sprite at a consistent size appropriate for the Play_Field dimensions.

---

### Requirement 11: Physics Constants and Smooth Movement

**User Story:** As a player, I want Ghosty's movement to feel consistent and smooth regardless of frame rate, so that the game is fair and visually fluid on any device.

#### Acceptance Criteria

1. THE Physics_Engine SHALL define Gravity_Constant as a named, tunable constant with a default value of 1800 pixels per second squared.
2. THE Physics_Engine SHALL define Flap_Velocity as a named, tunable constant with a default value of −520 pixels per second (upward).
3. THE Physics_Engine SHALL define Terminal_Velocity as a named, tunable constant with a default value of 600 pixels per second (downward).
4. WHILE the game is in the playing state, THE Physics_Engine SHALL compute Delta_Time as the difference in seconds between the timestamp of the current frame and the timestamp of the previous frame.
5. WHILE the game is in the playing state, THE Physics_Engine SHALL apply all position and velocity updates by multiplying each rate value by Delta_Time so that movement is frame-rate independent.
6. WHEN Ghosty's downward vertical velocity exceeds Terminal_Velocity, THE Physics_Engine SHALL clamp Ghosty's downward vertical velocity to Terminal_Velocity before computing the position update for that frame.
7. WHEN a Flap is triggered, THE Physics_Engine SHALL replace Ghosty's current vertical velocity with Flap_Velocity, preserving no residual downward momentum from the previous frame.
8. WHILE the game is in the playing state, THE Renderer SHALL use Ghosty's floating-point position values directly when drawing to the canvas so that sub-pixel positions produce smooth interpolated movement between frames.
