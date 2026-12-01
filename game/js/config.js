// LUMEN DRIFT — tuning constants. One place holds every number the
// designers tune: arena size, player feel, enemy stats, scoring values,
// wave scaling and juice. Nothing else in the game hard-codes a number
// that belongs here.
export const ARENA = { width: 960, height: 640 };

export const PLAYER = {
  radius: 14,
  accel: 2600,
  maxSpeed: 340,
  drag: 0.86,
  fireCooldown: 0.16,
  bulletSpeed: 640,
  bulletRadius: 5,
  startLives: 3,
  startBombs: 2,
  invulnSeconds: 2.0,
  grazeRadius: 46,
  magnetRadius: 110,
};

export const SCORING = {
  mote: 10,
  braveMote: 25,
  graze: 15,
  waveClear: 150,
  bossKill: 2000,
  comboWindow: 3.0,
  maxMultiplier: 8,
  overdriveSeconds: 8,
};

// Enemy table: every creature in the game, its body and its behaviour.
// hp scales with wave (see waveHpMultiplier in waves.js).
export const ENEMIES = {
  gnasher:  { hp: 2,  speed: 62,  radius: 18, score: 50,  color: '#b06cff', name: 'Gnasher' },
  darter:   { hp: 1,  speed: 96,  radius: 12, score: 80,  color: '#ff9a3d', name: 'Darter' },
  weaver:   { hp: 3,  speed: 74,  radius: 16, score: 120, color: '#3ddbd9', name: 'Weaver' },
  splitter: { hp: 5,  speed: 46,  radius: 26, score: 150, color: '#7ee081', name: 'Splitter' },
  shard:    { hp: 1,  speed: 150, radius: 9,  score: 30,  color: '#a8f0a0', name: 'Shard' },
  orbiter:  { hp: 3,  speed: 120, radius: 14, score: 140, color: '#ff5d8f', name: 'Orbiter' },
  herald:   { hp: 90, speed: 42,  radius: 52, score: 2000, color: '#ff2e63', name: 'Gloom Herald' },
};

export const POWERUPS = {
  spread: { color: '#ffd23f', label: 'SPREAD', seconds: 12 },
  rapid:  { color: '#4dc3ff', label: 'RAPID',  seconds: 10 },
  shield: { color: '#8affc1', label: 'SHIELD', seconds: 0 },
  magnet: { color: '#ff8ad8', label: 'MAGNET', seconds: 14 },
  bomb:   { color: '#ff6b6b', label: '+BOMB',  seconds: 0 },
  life:   { color: '#fff3b0', label: '+1 LIFE', seconds: 0 },
};

export const PALETTE = {
  backgroundTop: '#0b0620',
  backgroundBottom: '#160a33',
  arenaEdge: '#3b2a6e',
  playerCore: '#ffe9a8',
  playerGlow: '#ffb347',
  mote: '#ffe066',
  text: '#f4f1ff',
  dimText: '#b9aede',
  danger: '#ff4d6d',
};

export const WAVES = {
  bossEvery: 5,
  intermissionSeconds: 2.4,
  spawnIntervalBase: 1.15,
  spawnIntervalMin: 0.38,
};
