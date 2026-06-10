import Phaser from 'phaser'

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene')
  }

  preload() {
    const { width, height } = this.scale
    const text = this.add.text(width / 2, height / 2, 'Loading...', {
      fontFamily: 'monospace',
      fontSize: '32px',
      color: '#ffffff',
    }).setOrigin(0.5)

    // Load atlases
    this.load.atlasXML('tiles', 'assets/spritesheet-tiles-default.png', 'assets/spritesheet-tiles-default.xml')
    this.load.atlasXML('characters', 'assets/spritesheet-characters-default.png', 'assets/spritesheet-characters-default.xml')
    this.load.atlasXML('enemies', 'assets/spritesheet-enemies-default.png', 'assets/spritesheet-enemies-default.xml')
    this.load.atlasXML('backgrounds', 'assets/spritesheet-backgrounds-default.png', 'assets/spritesheet-backgrounds-default.xml')

    // Load audio
    this.load.audio('sfx_jump', 'assets/sfx_jump.ogg')
    this.load.audio('sfx_coin', 'assets/sfx_coin.ogg')
    this.load.audio('sfx_bump', 'assets/sfx_bump.ogg')
    this.load.audio('sfx_magic', 'assets/sfx_magic.ogg')
    this.load.audio('sfx_hurt', 'assets/sfx_hurt.ogg')
    this.load.audio('sfx_disappear', 'assets/sfx_disappear.ogg')
    this.load.audio('sfx_gem', 'assets/sfx_gem.ogg')
  }

  create() {
    this.scene.start('GameScene')
  }
}
