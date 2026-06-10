import Phaser from 'phaser'
import {
  PLAYER_SPEED,
  PLAYER_RUN_SPEED,
  PLAYER_JUMP_VEL,
  PLAYER_JUMP_HOLD_TIME,
  PLAYER_JUMP_HOLD_ACCEL,
  COYOTE_MS,
  JUMP_BUFFER_MS,
  STATE_SMALL,
  STATE_SUPER,
  SCORE_COIN,
} from '../config/constants.js'

export default class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'characters', 'character_beige_idle')

    scene.add.existing(this)
    scene.physics.add.existing(this)

    // Hitbox: 40x60 centered in 128x128 sprite
    this.body.setSize(40, 60)
    this.body.setOffset(44, 68)
    this.setBounce(0)
    this.setCollideWorldBounds(true)

    // Player properties — persist across restarts via registry
    const reg = scene.registry
    this.state = STATE_SMALL
    this.lives = reg.has('lives') ? reg.get('lives') : 3
    this.score = reg.has('score') ? reg.get('score') : 0
    this.coins = reg.has('coins') ? reg.get('coins') : 0
    this.isDead = false
    this.invulnerable = false
    this.invulnerableTimer = 0

    // Jump tracking
    this.jumpHeldTime = 0
    this.isJumping = false
    this.coyoteTimer = 0
    this.jumpBufferTimer = 0
    this.wasOnFloor = false

    // Create animations
    this._createAnimations()
  }

  _createAnimations() {
    if (!this.scene.anims.exists('player-idle')) {
      this.scene.anims.create({
        key: 'player-idle',
        frames: [{ key: 'characters', frame: 'character_beige_idle' }],
        frameRate: 1,
        repeat: -1,
      })
    }

    if (!this.scene.anims.exists('player-walk')) {
      this.scene.anims.create({
        key: 'player-walk',
        frames: [
          { key: 'characters', frame: 'character_beige_walk_a' },
          { key: 'characters', frame: 'character_beige_walk_b' },
        ],
        frameRate: 8,
        repeat: -1,
      })
    }

    if (!this.scene.anims.exists('player-jump')) {
      this.scene.anims.create({
        key: 'player-jump',
        frames: [{ key: 'characters', frame: 'character_beige_jump' }],
        frameRate: 1,
        repeat: -1,
      })
    }

    if (!this.scene.anims.exists('player-hit')) {
      this.scene.anims.create({
        key: 'player-hit',
        frames: [{ key: 'characters', frame: 'character_beige_hit' }],
        frameRate: 1,
        repeat: 0,
      })
    }
  }

  update(time, delta) {
    if (this.isDead) return

    const cursors = this.scene.cursors
    const onFloor = this.body.blocked.down || this.body.touching.down

    // Coyote time tracking
    if (onFloor) {
      this.coyoteTimer = time + COYOTE_MS
      this.isJumping = false
      this.jumpHeldTime = 0
    }

    // Jump buffer tracking
    if (Phaser.Input.Keyboard.JustDown(cursors.up) || Phaser.Input.Keyboard.JustDown(cursors.space)) {
      this.jumpBufferTimer = time + JUMP_BUFFER_MS
    }

    // Horizontal movement
    const isRunning = this.scene.keys.shift.isDown
    const speed = isRunning ? PLAYER_RUN_SPEED : PLAYER_SPEED
    let moveX = 0

    if (cursors.left.isDown || this.scene.keys.a.isDown) {
      moveX = -speed
      this.setFlipX(true)
    } else if (cursors.right.isDown || this.scene.keys.d.isDown) {
      moveX = speed
      this.setFlipX(false)
    }

    this.setVelocityX(moveX)

    // Jump logic
    const jumpPressed = cursors.up.isDown || cursors.space.isDown
    const canJump = onFloor || time < this.coyoteTimer

    if (jumpPressed && canJump && time < this.jumpBufferTimer) {
      this.setVelocityY(PLAYER_JUMP_VEL)
      this.isJumping = true
      this.jumpHeldTime = 0
      this.jumpBufferTimer = 0
      this.coyoteTimer = 0

      try {
        this.scene.sound.play('sfx_jump')
      } catch (e) { /* ignore */ }
    }

    // Variable jump height
    if (this.isJumping && jumpPressed && this.jumpHeldTime < PLAYER_JUMP_HOLD_TIME) {
      this.jumpHeldTime += delta
      this.body.velocity.y += PLAYER_JUMP_HOLD_ACCEL * (delta / 1000)
    }

    if (!jumpPressed && this.isJumping) {
      this.isJumping = false
    }

    // Animation
    if (!onFloor) {
      this.play('player-jump', true)
    } else if (moveX !== 0) {
      this.play('player-walk', true)
    } else {
      this.play('player-idle', true)
    }

    // Invulnerability flash
    if (this.invulnerable) {
      this.invulnerableTimer -= delta
      this.setAlpha(Math.sin(time * 0.02) > 0 ? 1 : 0.3)
      if (this.invulnerableTimer <= 0) {
        this.invulnerable = false
        this.setAlpha(1)
      }
    }
  }

  collectCoin() {
    this.coins++
    this.score += SCORE_COIN
    this.scene.events.emit('coinCollected', this.coins)
    this.scene.events.emit('scoreChanged', this.score)

    try {
      this.scene.sound.play('sfx_coin')
    } catch (e) { /* ignore */ }
  }

  powerUp() {
    if (this.state === STATE_SUPER) return
    this.state = STATE_SUPER
    this.setScale(1.15)
    // Adjust hitbox for larger player
    this.body.setSize(44, 70)
    this.body.setOffset(42, 58)

    try {
      this.scene.sound.play('sfx_magic')
    } catch (e) { /* ignore */ }
  }

  takeDamage() {
    if (this.invulnerable || this.isDead) return

    if (this.state === STATE_SUPER) {
      // Shrink back to small
      this.state = STATE_SMALL
      this.setScale(1)
      this.body.setSize(40, 60)
      this.body.setOffset(44, 68)
      this.invulnerable = true
      this.invulnerableTimer = 1500

      try {
        this.scene.sound.play('sfx_hurt')
      } catch (e) { /* ignore */ }
    } else {
      this.die()
    }
  }

  die() {
    if (this.isDead) return
    this.isDead = true
    this.lives--

    this.play('player-hit')
    this.setVelocity(0, -300)
    this.body.checkCollision.none = true

    try {
      this.scene.sound.play('sfx_hurt')
    } catch (e) { /* ignore */ }

    this.scene.events.emit('livesChanged', this.lives)
    this.scene.events.emit('playerDied')
  }

  stompBounce() {
    this.setVelocityY(PLAYER_JUMP_VEL * 0.7)
    this.isJumping = true
    this.jumpHeldTime = 0

    try {
      this.scene.sound.play('sfx_jump')
    } catch (e) { /* ignore */ }
  }
}
