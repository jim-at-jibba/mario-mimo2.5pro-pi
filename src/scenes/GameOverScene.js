import Phaser from 'phaser'
import { GAME_WIDTH, GAME_HEIGHT } from '../config/constants.js'

export default class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOverScene')
  }

  init(data) {
    this.finalScore = data.score || 0
  }

  create() {
    this.cameras.main.setBackgroundColor('#000000')

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 3, 'GAME OVER', {
      fontFamily: 'monospace',
      fontSize: '48px',
      color: '#ff0000',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5)

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, `FINAL SCORE: ${this.finalScore}`, {
      fontFamily: 'monospace',
      fontSize: '24px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5)

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.65, 'Press SPACE to restart', {
      fontFamily: 'monospace',
      fontSize: '18px',
      color: '#aaaaaa',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5)

    this.input.keyboard.once('keydown-SPACE', () => {
      this.registry.reset()
      this.scene.start('GameScene')
    })
  }
}
