import { TILE } from '../config/constants.js'

// Mulberry32 seeded PRNG
function mulberry32(seed) {
  return function () {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function generateLevel(config) {
  const {
    seed,
    widthTiles,
    heightTiles,
    groundRow,
    gapFrequency,
    platformDensity,
    enemyDensity,
    powerUpRate,
    pipeSpacing,
  } = config

  const rng = seed !== null ? mulberry32(seed) : Math.random

  // Initialize grids
  const tileGrid = []
  const groundGrid = []
  for (let r = 0; r < heightTiles; r++) {
    tileGrid[r] = new Array(widthTiles).fill(null)
    groundGrid[r] = new Array(widthTiles).fill(null)
  }

  // Fill ground rows 10-11
  for (let c = 0; c < widthTiles; c++) {
    tileGrid[groundRow][c] = 'terrain_grass_block'
    tileGrid[groundRow + 1][c] = 'terrain_dirt_block'
  }

  // Punch gaps
  const gaps = []
  let lastGapEnd = -5
  for (let c = 5; c < widthTiles - 5; c++) {
    if (c - lastGapEnd < 5) continue
    if (rng() < gapFrequency) {
      const gapWidth = Math.floor(rng() * 3) + 1
      for (let g = 0; g < gapWidth && c + g < widthTiles - 3; g++) {
        tileGrid[groundRow][c + g] = null
        tileGrid[groundRow + 1][c + g] = null
        gaps.push(c + g)
      }
      lastGapEnd = c + gapWidth
      c += gapWidth
    }
  }

  // Floating platforms
  const platforms = []
  for (let c = 3; c < widthTiles - 5; c++) {
    if (rng() < platformDensity * 0.15) {
      const platWidth = Math.floor(rng() * 4) + 1
      const platRow = Math.floor(rng() * 4) + 5 // rows 5-8
      const plat = []
      for (let p = 0; p < platWidth && c + p < widthTiles - 2; p++) {
        tileGrid[platRow][c + p] = 'brick_brown'
        plat.push({ row: platRow, col: c + p })
      }
      if (plat.length > 0) platforms.push(plat)
      c += platWidth + 1
    }
  }

  // Question blocks (3-5)
  const questionBlocks = []
  const numQuestions = Math.floor(rng() * 3) + 3
  const questionPositions = new Set()
  
  for (let i = 0; i < numQuestions; i++) {
    let placed = false
    for (let attempt = 0; attempt < 50 && !placed; attempt++) {
      const col = Math.floor(rng() * (widthTiles - 10)) + 5
      // Place above ground or on a platform
      let row = groundRow - 2 - Math.floor(rng() * 3) // rows 7-9
      
      // Check if there's ground below
      const hasGroundBelow = tileGrid[groundRow][col] !== null
      const key = `${row},${col}`
      
      if (!questionPositions.has(key) && hasGroundBelow && row >= 3 && row < groundRow) {
        const contents = rng() < powerUpRate ? 'mushroom' : 'coin'
        tileGrid[row][col] = 'block_exclamation'
        questionBlocks.push({ row, col, contents })
        questionPositions.add(key)
        placed = true
      }
    }
  }

  // Brick blocks (4-6)
  const brickBlocks = []
  const numBricks = Math.floor(rng() * 3) + 4
  
  for (let i = 0; i < numBricks; i++) {
    let placed = false
    for (let attempt = 0; attempt < 50 && !placed; attempt++) {
      const col = Math.floor(rng() * (widthTiles - 10)) + 5
      const row = groundRow - 2 - Math.floor(rng() * 3)
      const key = `${row},${col}`
      
      if (!questionPositions.has(key) && tileGrid[groundRow][col] !== null && row >= 3 && row < groundRow) {
        tileGrid[row][col] = 'brick_brown'
        brickBlocks.push({ row, col })
        questionPositions.add(key)
        placed = true
      }
    }
  }

  // Pipes (2-3)
  const pipes = []
  let lastPipeCol = -pipeSpacing
  const numPipes = Math.floor(rng() * 2) + 2
  
  for (let i = 0; i < numPipes; i++) {
    let placed = false
    for (let attempt = 0; attempt < 30 && !placed; attempt++) {
      const col = Math.floor(rng() * (widthTiles - 12)) + 6
      if (col - lastPipeCol < pipeSpacing) continue
      if (gaps.includes(col) || gaps.includes(col + 1)) continue
      
      const pipeHeight = Math.floor(rng() * 2) + 2 // 2-3 tiles tall
      const pipeRow = groundRow - pipeHeight
      
      // Place pipe blocks
      for (let h = 0; h < pipeHeight; h++) {
        tileGrid[pipeRow + h][col] = h === 0 ? 'block_green' : 'block_blue'
        tileGrid[pipeRow + h][col + 1] = h === 0 ? 'block_green' : 'block_blue'
      }
      
      pipes.push({ col, row: pipeRow, height: pipeHeight })
      lastPipeCol = col
      placed = true
    }
  }

  // Enemies
  const enemies = []
  const zones = [
    { start: 2, end: 10, count: 1 },
    { start: 10, end: 40, count: Math.floor(rng() * 2) + 2 },
    { start: 40, end: 55, count: Math.floor(rng() * 2) + 3 },
    { start: 55, end: 58, count: 0 },
  ]

  for (const zone of zones) {
    let placed = 0
    for (let attempt = 0; attempt < zone.count * 10 && placed < zone.count; attempt++) {
      const col = Math.floor(rng() * (zone.end - zone.start)) + zone.start
      if (gaps.includes(col)) continue
      if (tileGrid[groundRow][col] === null) continue
      
      // Check not too close to another enemy
      const tooClose = enemies.some(e => Math.abs(e.x / TILE - col) < 3)
      if (tooClose) continue
      
      enemies.push({
        x: col * TILE + TILE / 2,
        y: (groundRow - 1) * TILE,
        type: 'slime',
      })
      placed++
    }
  }

  // Floating coins (8-12)
  const coins = []
  const numCoins = Math.floor(rng() * 5) + 8
  
  for (let i = 0; i < numCoins; i++) {
    let placed = false
    for (let attempt = 0; attempt < 50 && !placed; attempt++) {
      const col = Math.floor(rng() * (widthTiles - 6)) + 3
      const row = Math.floor(rng() * 4) + 4 // rows 4-7
      
      if (gaps.includes(col)) continue
      if (tileGrid[row][col] !== null) continue
      
      // Check not on a question/brick block position
      const key = `${row},${col}`
      if (questionPositions.has(key)) continue
      
      coins.push({
        x: col * TILE + TILE / 2,
        y: row * TILE + TILE / 2,
      })
      placed = true
    }
  }

  // Convert question/brick blocks to world coordinates
  const questionBlocksWorld = questionBlocks.map(qb => ({
    x: qb.col * TILE + TILE / 2,
    y: qb.row * TILE + TILE / 2,
    contents: qb.contents,
  }))

  const brickBlocksWorld = brickBlocks.map(bb => ({
    x: bb.col * TILE + TILE / 2,
    y: bb.row * TILE + TILE / 2,
  }))

  return {
    tileGrid,
    groundGrid,
    enemies,
    coins,
    questionBlocks: questionBlocksWorld,
    brickBlocks: brickBlocksWorld,
    pipes,
    flag: { x: 58 * TILE + TILE / 2, y: (groundRow - 1) * TILE },
    playerStart: { x: 2 * TILE + TILE / 2, y: (groundRow - 1) * TILE },
    gaps,
  }
}
