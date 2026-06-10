import Phaser from 'phaser'
import { GAME_WIDTH, GAME_HEIGHT } from '../config/constants.js'

export default class LevelClearScene extends Phaser.Scene {
  constructor() {
    super('LevelClearScene')
  }

  init(data) {
    this.finalScore = data.score || 0
    this.displayScore = 0
  }

  create() {
    this.cameras.main.setBackgroundColor('#001a33')

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 4, 'LEVEL CLEAR!', {
      fontFamily: 'monospace',
      fontSize: '48px',
      color: '#00ff00',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5)

    this.scoreDisplay = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'SCORE: 0', {
      fontFamily: 'monospace',
      fontSize: '28px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5)

    this.instructionText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.7, '', {
      fontFamily: 'monospace',
      fontSize: '18px',
      color: '#aaaaaa',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5)

    // Score tally animation
    this.tweens.addCounter({
      from: 0,
      to: this.finalScore,
      duration: 2000,
      ease: 'Quad.easeOut',
      onUpdate: (tween) => {
        this.displayScore = Math.floor(tween.getValue())
        this.scoreDisplay.setText(`SCORE: ${this.displayScore}`)
      },
      onComplete: () => {
        this.displayScore = this.finalScore
        this.scoreDisplay.setText(`SCORE: ${this.finalScore}`)
        this.instructionText.setText('Press SPACE to play again')

        this.input.keyboard.once('keydown-SPACE', () => {
          this.registry.reset()
          this.scene.start('GameScene')
        })
      },
    })
  }
}
