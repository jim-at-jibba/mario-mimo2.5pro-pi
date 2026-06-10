import Phaser from 'phaser'
import { TILE, GAME_WIDTH, GAME_HEIGHT, LEVEL_TILES_WIDE, LEVEL_TILES_TALL, SCORE_STOMP, SCORE_FLAG, SCORE_COIN } from '../config/constants.js'
import { LEVEL_CONFIG } from '../config/levelConfig.js'
import { generateLevel } from '../systems/LevelGenerator.js'
import Player from '../entities/Player.js'
import Goomba from '../entities/Goomba.js'

export default class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene')
  }

  create() {
    this.cameras.main.setBackgroundColor('#5c94fc')

    // Generate level
    this.levelData = generateLevel(LEVEL_CONFIG)

    const worldWidth = LEVEL_TILES_WIDE * TILE
    const worldHeight = LEVEL_TILES_TALL * TILE
    this.physics.world.setBounds(0, 0, worldWidth, worldHeight)

    // Parallax backgrounds
    this.bgSky = this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'backgrounds', 'background_solid_sky')
      .setOrigin(0, 0).setScrollFactor(0).setDepth(-10)
    this.bgHills = this.add.tileSprite(0, GAME_HEIGHT - 256, GAME_WIDTH, 256, 'backgrounds', 'background_fade_hills')
      .setOrigin(0, 0).setScrollFactor(0).setDepth(-9)

    // Ground tiles (StaticGroup)
    this.groundGroup = this.physics.add.staticGroup()
    this.groundTiles = []

    for (let r = 0; r < LEVEL_TILES_TALL; r++) {
      for (let c = 0; c < LEVEL_TILES_WIDE; c++) {
        const frame = this.levelData.tileGrid[r][c]
        if (frame) {
          const tile = this.groundGroup.create(c * TILE + TILE / 2, r * TILE + TILE / 2, 'tiles', frame)
          tile.setSize(TILE, TILE)
          tile.setDisplaySize(TILE, TILE)
          tile.refreshBody()
          tile.row = r
          tile.col = c
          this.groundTiles.push(tile)
        }
      }
    }

    // Question blocks
    this.questionBlockSprites = this.physics.add.staticGroup()
    this.questionBlockData = new Map()

    for (const qb of this.levelData.questionBlocks) {
      const sprite = this.questionBlockSprites.create(qb.x, qb.y, 'tiles', 'block_exclamation')
      sprite.setSize(TILE, TILE)
      sprite.setDisplaySize(TILE, TILE)
      sprite.refreshBody()
      this.questionBlockData.set(sprite, { contents: qb.contents, used: false })
    }

    // Brick blocks
    this.brickBlockSprites = this.physics.add.staticGroup()

    for (const bb of this.levelData.brickBlocks) {
      const sprite = this.brickBlockSprites.create(bb.x, bb.y, 'tiles', 'brick_brown')
      sprite.setSize(TILE, TILE)
      sprite.setDisplaySize(TILE, TILE)
      sprite.refreshBody()
    }

    // Player
    this.player = new Player(this, this.levelData.playerStart.x, this.levelData.playerStart.y)
    this.maxPlayerX = this.player.x

    // Enemies
    this.enemies = this.physics.add.group()
    for (const enemyData of this.levelData.enemies) {
      const goomba = new Goomba(this, enemyData.x, enemyData.y)
      this.enemies.add(goomba)
    }

    // Coins
    this.coinGroup = this.physics.add.staticGroup()
    for (const coinData of this.levelData.coins) {
      const coin = this.coinGroup.create(coinData.x, coinData.y, 'tiles', 'coin_gold')
      coin.setSize(40, 40)
      coin.setDisplaySize(TILE * 0.7, TILE * 0.7)
      coin.refreshBody()
    }

    // Mushroom group (for power-ups)
    this.mushroomGroup = this.physics.add.group()

    // Flag
    this.flag = this.physics.add.staticSprite(this.levelData.flag.x, this.levelData.flag.y, 'tiles', 'flag_green_a')
    this.flag.setSize(TILE, TILE)
    this.flag.setDisplaySize(TILE, TILE * 2)
    this.flag.setOrigin(0.5, 1)
    this.flag.refreshBody()

    // Colliders
    this.physics.add.collider(this.player, this.groundGroup)
    this.physics.add.collider(this.enemies, this.groundGroup)
    this.physics.add.collider(this.enemies, this.questionBlockSprites)
    this.physics.add.collider(this.enemies, this.brickBlockSprites)
    this.physics.add.collider(this.mushroomGroup, this.groundGroup)
    this.physics.add.collider(this.mushroomGroup, this.questionBlockSprites)
    this.physics.add.collider(this.mushroomGroup, this.brickBlockSprites)

    // Player-enemy collision
    this.physics.add.collider(this.player, this.enemies, this.handleStomp, this.processStomp, this)

    // Player-coin overlap
    this.physics.add.overlap(this.player, this.coinGroup, this.handleCoinCollect, null, this)

    // Player-question block collision (from below)
    this.physics.add.collider(this.player, this.questionBlockSprites, this.handleQuestionBlock, null, this)

    // Player-brick block collision
    this.physics.add.collider(this.player, this.brickBlockSprites, this.handleBrickBlock, null, this)

    // Player-flag overlap
    this.physics.add.overlap(this.player, this.flag, this.handleFlag, null, this)

    // Player-mushroom overlap
    this.physics.add.overlap(this.player, this.mushroomGroup, this.handleMushroomCollect, null, this)

    // Camera
    this.cameras.main.startFollow(this.player, true, 0.08, 0.08)
    this.cameras.main.setBounds(0, 0, worldWidth, worldHeight)
    this.cameras.main.setDeadzone(100, 50)

    // Input
    this.cursors = this.input.keyboard.createCursorKeys()
    this.keys = {
      a: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      d: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      shift: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
      space: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
    }

    // Bob coins with tweens (set up once in create)
    this.coinGroup.children.each((coin, i) => {
      if (coin.active) {
        const baseY = coin.y
        this.tweens.add({
          targets: coin,
          y: baseY - 6,
          duration: 600,
          yoyo: true,
          repeat: -1,
          delay: i * 100,
          ease: 'Sine.easeInOut',
        })
      }
    })

    // Launch HUD
    this.scene.launch('HUDScene', { player: this.player })

    // Listen for player death
    this.events.on('playerDied', this.playerDied, this)

    // Listen for time-up from HUD
    this.events.on('timeUp', () => {
      if (!this.player.isDead) this.player.die()
    })

    // Level clear flag
    this.levelCleared = false
  }

  update(time, delta) {
    if (this.player.isDead || this.levelCleared) return

    // Update player
    this.player.update(time, delta)

    // Update enemies
    this.enemies.children.each(enemy => {
      if (enemy.active) enemy.update(time)
    })

    // Parallax background scrolling
    const camX = this.cameras.main.scrollX
    this.bgSky.tilePositionX = camX * 0.1
    this.bgHills.tilePositionX = camX * 0.3

    // No-backtrack camera clamp
    if (this.player.x > this.maxPlayerX) {
      this.maxPlayerX = this.player.x
    }
    this.cameras.main.scrollX = Math.max(this.cameras.main.scrollX, this.maxPlayerX - GAME_WIDTH * 0.4)

    // Check if player fell below world
    if (this.player.y > LEVEL_TILES_TALL * TILE + 100) {
      this.player.die()
    }

    // Sync score/lives to registry for persistence
    this.registry.set('score', this.player.score)
    this.registry.set('coins', this.player.coins)
    this.registry.set('lives', this.player.lives)
  }

  processStomp(player, goomba) {
    // Always process collision (return true to run handleStomp callback)
    return true
  }

  handleStomp(player, goomba) {
    if (goomba.isDead) return

    // Check if player is falling and player's bottom is above enemy's top half
    const playerBottom = player.y + player.body.height / 2
    const enemyMidY = goomba.y
    if (player.body.velocity.y > 0 && playerBottom < enemyMidY) {
      goomba.stomp()
      player.stompBounce()
      player.score += SCORE_STOMP
      this.events.emit('scoreChanged', player.score)

      // Floating score text
      this.showFloatingText(goomba.x, goomba.y - 20, '+100')
    } else {
      player.takeDamage()
    }
  }

  handleCoinCollect(player, coin) {
    coin.destroy()
    player.collectCoin()
  }

  handleQuestionBlock(player, block) {
    // Only trigger when player hits from below
    if (!player.body.touching.up || !block.body.touching.down) return

    const data = this.questionBlockData.get(block)
    if (!data || data.used) return

    data.used = true
    block.setFrame('block_empty')

    if (data.contents === 'coin') {
      player.score += SCORE_COIN
      player.coins++
      this.events.emit('scoreChanged', player.score)
      this.events.emit('coinCollected', player.coins)
      this.showFloatingText(block.x, block.y - 40, '+10')

      try {
        this.sound.play('sfx_coin')
      } catch (e) { /* ignore */ }
    } else if (data.contents === 'mushroom') {
      // Spawn mushroom
      const mushroom = this.mushroomGroup.create(block.x, block.y - TILE, 'tiles', 'mushroom_red')
      mushroom.setSize(40, 40)
      mushroom.setDisplaySize(TILE, TILE)
      mushroom.setVelocityX(120)
      mushroom.setBounce(0)
      mushroom.body.setCollideWorldBounds(true)

      try {
        this.sound.play('sfx_magic')
      } catch (e) { /* ignore */ }
    }
  }

  handleBrickBlock(player, block) {
    if (!player.body.touching.up || !block.body.touching.down) return

    try {
      this.sound.play('sfx_bump')
    } catch (e) { /* ignore */ }

    // Animate brick bump
    this.tweens.add({
      targets: block,
      y: block.y - 8,
      duration: 60,
      yoyo: true,
      ease: 'Quad.easeOut',
    })
  }

  handleMushroomCollect(player, mushroom) {
    mushroom.destroy()
    player.powerUp()
  }

  handleFlag(player, flag) {
    if (this.levelCleared) return
    this.levelCleared = true

    player.score += SCORE_FLAG
    this.events.emit('scoreChanged', player.score)

    try {
      this.sound.play('sfx_gem')
    } catch (e) { /* ignore */ }

    player.setVelocity(0, 0)
    player.body.enable = false

    this.time.delayedCall(1000, () => {
      this.scene.stop('HUDScene')
      this.scene.start('LevelClearScene', { score: player.score })
    })
  }

  showFloatingText(x, y, text) {
    const floatText = this.add.text(x, y, text, {
      fontFamily: 'monospace',
      fontSize: '18px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5).setDepth(100)

    this.tweens.add({
      targets: floatText,
      y: y - 40,
      alpha: 0,
      duration: 800,
      onComplete: () => floatText.destroy(),
    })
  }

  playerDied() {
    if (this.player.lives > 0) {
      this.time.delayedCall(1500, () => {
        this.scene.stop('HUDScene')
        this.scene.restart()
      })
    } else {
      this.time.delayedCall(1500, () => {
        this.scene.stop('HUDScene')
        this.scene.start('GameOverScene', { score: this.player.score })
      })
    }
  }
}
