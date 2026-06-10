# Implementation Plan – Mushroom Kingdom Side-Scroller

## Phase 0: Project Setup
1. Initialize npm project with Vite
2. Install Phaser 3
3. Create directory structure
4. Copy Kenney assets to `public/assets/`
5. Configure Vite + `index.html` entry point

## Phase 1: Boot & Asset Loading
1. Create `src/main.js` — Phaser.Game config (800×480, Arcade physics, gravity 900)
2. Create `src/scenes/BootScene.js` — load all 4 atlases (tiles, characters, enemies, backgrounds) via `atlasXML()`, load audio files
3. Create `index.html` with canvas container

## Phase 2: Level Generation
1. Create `src/config/levelConfig.js` — widthTiles=60, gapFrequency, platformDensity, enemyDensity, powerUpRate
2. Create `src/config/constants.js` — TILE_SIZE=64, physics values, player states
3. Create `src/systems/LevelGenerator.js`:
   - Generate 2D tile array (60 wide × 12 tall)
   - Ground tiles at bottom, gaps punched based on frequency
   - Floating platforms at varying heights
   - Question blocks and brick blocks placed above ground/platforms
   - Pipe placement with minimum spacing
   - Enemy spawn positions based on zone density
   - Coin and power-up placement in ? blocks
   - Path validation: ensure all gaps are ≤3 tiles (jumpable)
4. Create `src/scenes/GameScene.js` — instantiate tilemap from generated data, place tiles, spawn entities

## Phase 3: Player
1. Create `src/entities/Player.js`:
   - Sprite from `character_beige_idle` atlas
   - Animations: idle, walk, jump, hit
   - Arcade physics body (size ~40×60, offset centered)
   - Movement: arrow keys / WASD, shift for run
   - Jump with coyote time (100ms) and jump buffering (80ms)
   - Variable jump height (hold for higher)
   - Camera follow with deadzone
   - No-backtrack camera clamp (camera minX updates as player moves right)
   - Power-up states: Small → Super (mushroom hit buffer)
   - Damage: Super → Small, Small → death

## Phase 4: Enemies
1. Create `src/entities/Goomba.js`:
   - Sprite from `slime_normal_walk_a/b` atlas
   - Walk animation, reverse on edge/wall collision
   - Stomp detection: player velocity.y > 0 AND player.y < enemy.y → kill + bounce
   - Side hit: player takes damage
   - Death: play squish animation, destroy after delay

## Phase 5: Collectibles & Power-ups
1. Coins: static sprites from `coin_gold` frame, overlap detection → collect, +10 pts, play sfx
2. Question blocks: `block_exclamation` frame, hit from below → spawn contents (coin or mushroom)
3. Brick blocks: `brick_brown` frame, hit from below → break (if Small) or bump (if Super)
4. Super Mushroom: `mushroom_red` frame, spawns from ? block, walks right, collect → player grows
5. Flag pole at end: `flag_green_a` frame, overlap → level clear

## Phase 6: Camera & Parallax
1. Camera follow player with lerp (0.08)
2. No-backtrack: track furthest X, clamp camera minX
3. Parallax backgrounds: 2 TileSprites with scrollFactor 0.2 and 0.5
4. World bounds set to level dimensions

## Phase 7: HUD
1. Create `src/scenes/HUDScene.js`:
   - Launched in parallel from GameScene
   - Score, coins, lives, time display (fixed position, scrollFactor 0)
   - Timer countdown from 400 (1 decrement per second)
   - Mute toggle button
   - Listen to GameScene events for updates

## Phase 8: Game Flow
1. GameOver scene: "GAME OVER" text, final score, restart button
2. LevelClear scene: "LEVEL CLEAR" text, score tally, restart button
3. Death flow: play death SFX, brief pause, respawn or game over
4. Timer reaching 0 → player death

## Phase 9: Audio
1. Play SFX on: jump, coin collect, stomp, power-up, damage, death, level clear
2. No BGM (not in Kenney pack) — add placeholder comment
3. Mute toggle in HUD

## Phase 10: Polish & Deploy
1. Add `netlify.toml` for deployment
2. Test full playthrough start to finish
3. Ensure 60fps on mid-range laptop
4. Verify all success metrics from PRD

## File List (Creation Order)

| # | File | Description |
|---|---|---|
| 1 | `package.json` | npm project |
| 2 | `vite.config.js` | Vite config |
| 3 | `index.html` | Entry HTML |
| 4 | `public/assets/` | Copied Kenney assets |
| 5 | `src/config/constants.js` | Game constants |
| 6 | `src/config/levelConfig.js` | Level generation config |
| 7 | `src/main.js` | Phaser bootstrap |
| 8 | `src/scenes/BootScene.js` | Asset loading |
| 9 | `src/systems/LevelGenerator.js` | Procedural level gen |
| 10 | `src/entities/Player.js` | Player entity |
| 11 | `src/entities/Goomba.js` | Enemy entity |
| 12 | `src/scenes/GameScene.js` | Main game scene |
| 13 | `src/scenes/HUDScene.js` | HUD overlay |
| 14 | `src/scenes/GameOverScene.js` | Game over screen |
| 15 | `src/scenes/LevelClearScene.js` | Win screen |
| 16 | `netlify.toml` | Deploy config |

## Unresolved Questions
- None — all decisions resolved in brainstorm.
