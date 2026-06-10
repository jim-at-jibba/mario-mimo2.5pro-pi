import Phaser from 'phaser'

const GOOMBA_SPEED = 80

export default class Goomba extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'enemies', 'slime_normal_rest')

    scene.add.existing(this)
    scene.physics.add.existing(this)

    this.body.setSize(40, 40)
    this.body.setOffset(12, 24)
    this.setBounce(0)
    this.setCollideWorldBounds(false)
    this.setVelocityX(-GOOMBA_SPEED)
    this.direction = -1
    this.isDead = false
    this.edgeCheckTimer = 0

    this._createAnimations()
    this.play('slime-walk')
  }

  _createAnimations() {
    if (!this.scene.anims.exists('slime-walk')) {
      this.scene.anims.create({
        key: 'slime-walk',
        frames: [
          { key: 'enemies', frame: 'slime_normal_walk_a' },
          { key: 'enemies', frame: 'slime_normal_walk_b' },
        ],
        frameRate: 4,
        repeat: -1,
      })
    }

    if (!this.scene.anims.exists('slime-flat')) {
      this.scene.anims.create({
        key: 'slime-flat',
        frames: [{ key: 'enemies', frame: 'slime_normal_flat' }],
        frameRate: 1,
        repeat: 0,
      })
    }
  }

  update(time) {
    if (this.isDead) return

    // Wall collision check
    if (this.body.blocked.left || this.body.blocked.right) {
      this.reverse()
      return
    }

    // Edge detection: every 200ms, check if there's ground ahead and below
    if (time > this.edgeCheckTimer) {
      this.edgeCheckTimer = time + 200

      const onFloor = this.body.blocked.down || this.body.touching.down
      if (onFloor) {
        // Check ahead: look for ground tiles in the ground group
        const checkX = this.x + this.direction * 28
        const checkY = this.y + 48

        // Check if any ground tile is at the check position
        const groundGroup = this.scene.groundGroup
        if (groundGroup) {
          let foundGround = false
          groundGroup.children.each(tile => {
            if (!tile.active) return
            const tileBounds = tile.body || tile
            const tx = tile.x
            const ty = tile.y
            // Check if tile is near the check position
            if (Math.abs(tx - checkX) < 32 && Math.abs(ty - checkY) < 32) {
              foundGround = true
            }
          })

          if (!foundGround) {
            this.reverse()
          }
        }
      }
    }
  }

  reverse() {
    this.direction *= -1
    this.setVelocityX(GOOMBA_SPEED * this.direction)
    this.setFlipX(this.direction > 0)
  }

  stomp() {
    if (this.isDead) return
    this.isDead = true
    this.play('slime-flat')
    this.setVelocity(0, 0)
    this.body.enable = false

    try {
      this.scene.sound.play('sfx_bump')
    } catch (e) { /* ignore */ }

    this.scene.time.delayedCall(500, () => {
      this.destroy()
    })
  }
}
