import Phaser from 'phaser'
import { TIMER_START } from '../config/constants.js'

export default class HUDScene extends Phaser.Scene {
  constructor() {
    super('HUDScene')
  }

  init(data) {
    this.player = data.player
    this.timeLeft = TIMER_START
    this.lastTimerTick = 0
  }

  create() {
    const style = {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 3,
    }

    // HUD texts — show current player values
    const p = this.player
    this.scoreText = this.add.text(10, 10, `SCORE: ${String(p.score).padStart(6, '0')}`, style)
    this.coinsText = this.add.text(200, 10, `COINS: x${String(p.coins).padStart(2, '0')}`, style)
    this.livesText = this.add.text(400, 10, `LIVES: x${p.lives}`, style)
    this.timerText = this.add.text(620, 10, `TIME: ${this.timeLeft}`, style)

    // Mute button
    this.muteText = this.add.text(740, 10, '🔊', { fontSize: '20px' })
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        this.sound.mute = !this.sound.mute
        this.muteText.setText(this.sound.mute ? '🔇' : '🔊')
      })

    // Listen for GameScene events
    const gameScene = this.scene.get('GameScene')

    gameScene.events.on('scoreChanged', (score) => {
      this.scoreText.setText(`SCORE: ${String(score).padStart(6, '0')}`)
    })

    gameScene.events.on('coinCollected', (coins) => {
      this.coinsText.setText(`COINS: x${String(coins).padStart(2, '0')}`)
    })

    gameScene.events.on('livesChanged', (lives) => {
      this.livesText.setText(`LIVES: x${lives}`)
    })

    // Timer
    this.lastTimerTick = this.time.now
  }

  update(time, delta) {
    // Timer countdown
    if (time - this.lastTimerTick >= 1000) {
      this.lastTimerTick = time
      this.timeLeft--
      this.timerText.setText(`TIME: ${this.timeLeft}`)

      if (this.timeLeft <= 0) {
        this.timeLeft = 0
        const gameScene = this.scene.get('GameScene')
        gameScene.events.emit('timeUp')
      }
    }
  }
}
