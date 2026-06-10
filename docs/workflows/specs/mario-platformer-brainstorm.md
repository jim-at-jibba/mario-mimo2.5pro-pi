# Brainstorm – Mushroom Kingdom Side-Scroller

## Key Decisions

### Tile System
- **Kenney tiles are 64×64** (not 16×16 as PRD assumed). The XML confirms all tiles are 64×64, characters are 128×128.
- Use `load.atlasXML()` for Kenney's Starling/Sparrow format.
- For procedural level: use `this.make.tilemap({ createBlankLayer })` + `putTilesAt()` with a 2D array.
- Tile index mapping: need to build a frame-name-to-index lookup from the XML.

### Character Sprites
- Kenney characters are 128×128 with frames: idle, walk_a, walk_b, jump, hit, duck, climb_a, climb_b, front.
- Use `character_beige_*` as the player character.
- Animations: idle (1 frame), walk (walk_a → walk_b, 8fps), jump (1 frame), hit (1 frame).

### Enemy Sprites
- **Slime (normal)** as Goomba equivalent: slime_normal_rest, slime_normal_walk_a, slime_normal_walk_b, slime_normal_flat (squished).
- **Snail** as Koopa equivalent (stretch): snail_rest, snail_walk_a, snail_walk_b, snail_shell.
- Enemies are 64×64 — half the size of characters. Need to scale or use as-is.

### Background Parallax
- Kenney backgrounds are 256×256 tiles.
- Use `background_color_hills` for far layer, `background_fade_hills` for mid layer.
- Use TileSprite with `setScrollFactor(0)` and scroll `tilePositionX` in update.

### Level Generation
- 60 tiles wide, ~12 tiles tall (world height).
- Ground at row 10 (from top), leaving rows 0-9 for sky/platforms.
- Use seeded RNG (simple LCG or mulberry32) for reproducibility.
- Zone-based density: opening (0-10) flat, mid (10-40) platforms/enemies, climax (40-55) harder, end (55-60) flag.

### Physics
- Arcade physics with gravity ~900.
- Player body: smaller hitbox than 128×128 sprite (set size ~40×60, offset to center).
- Enemy body: size ~40×40 for 64×64 sprite.
- Collision: player vs ground layer, enemies vs ground layer, player vs enemies (collider with stomp logic).

### Scene Flow
```
Boot → Game (launches HUD in parallel) → GameOver / LevelClear
```
- HUD runs as parallel scene, receives events from Game.
- GameOver/LevelClear are separate scenes started via `scene.start()`.

### Audio
- Load OGG files (all Kenney SFX are .ogg).
- BGM: no music file in Kenney pack — will skip or use a placeholder.
- SFX: jump, coin, bump, magic, hurt, disappear, gem.

### UI/HUD
- Bitmap text or Phaser text objects, fixed to camera (scrollFactor 0).
- Score, coins, lives, time — updated via events from Game scene.
- Timer countdown from 400, decrements every second.

## Architecture

```
src/
  main.js              – Phaser.Game config + bootstrap
  scenes/
    BootScene.js       – preload all assets, show loading bar
    GameScene.js       – main gameplay, level gen, player, enemies, items
    HUDScene.js        – overlay UI, launched in parallel
    GameOverScene.js   – game over screen
    LevelClearScene.js – win screen with score tally
  entities/
    Player.js          – player sprite, movement, jump, damage, power-up state
    Goomba.js          – enemy AI: walk, reverse on edge/wall, stompable
  systems/
    LevelGenerator.js  – procedural level from config
    AudioManager.js    – centralized sound playback
  config/
    levelConfig.js     – generation knobs (seed, density, etc.)
    constants.js       – physics values, tile size, game settings
```

## Risk Mitigation

| Risk | Mitigation |
|---|---|
| Kenney XML frame names don't match expectations | Parse XML at build time, create constants file |
| Procedural level has soft-locks | Path validation: ensure every gap is jumpable |
| Player/enemy size mismatch (128 vs 64) | Scale enemies up or player down, adjust hitboxes |
| No BGM in Kenney pack | Skip BGM for v1, add placeholder later |
| Timer kills player unfairly | Grace period on death, respawn at checkpoint |

## Open Questions (Resolved)

1. **Tile size**: 64×64 (Kenney default), not 16×16.
2. **Player sprite**: Use `character_beige_*` frames.
3. **Enemy sprite**: Use `slime_normal_*` for Goomba.
4. **BGM**: Not available in Kenney pack — skip for v1.
5. **Level storage**: Procedural from JS config, no Tiled dependency.
