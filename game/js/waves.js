// The wave director: builds each wave's roster, trickles enemies in,
// watches for the clear, and stages the Gloom Herald every 5th wave.
// Wave composition is readable escalation — new types arrive one at a
// time, counts and speed grow, and the mix changes as waves climb.
import { WAVES } from './config.js';
import { randInt } from './utils.js';
import { Enemy, spawnPoint } from './enemies.js';

export class WaveDirector {
  constructor(rng) {
    this.rng = rng;
    this.wave = 0;
    this.queue = [];
    this.spawnTimer = 0;
    this.spawnInterval = 1;
    this.active = false;
    this.betweenWaves = false;
    this.intermission = 0;
    this.bossSpawned = false;
  }

  get isBossWave() {
    return this.wave > 0 && this.wave % WAVES.bossEvery === 0;
  }

  startRun() {
    this.wave = 0;
    this.startNextWave();
  }

  startNextWave() {
    this.wave++;
    this.queue = this.buildWave(this.wave);
    this.spawnInterval = Math.max(
      WAVES.spawnIntervalMin,
      WAVES.spawnIntervalBase - this.wave * 0.055,
    );
    this.spawnTimer = 0.6;
    this.active = true;
    this.betweenWaves = false;
    this.bossSpawned = false;
  }

  buildWave(wave) {
    const q = [];
    const push = (type, n) => {
      for (let i = 0; i < n; i++) q.push(type);
    };
    // Readable escalation: each wave adds a few of what came before, and
    // a new creature type joins at waves 2, 3, 4 and 6.
    push('gnasher', 3 + wave);
    if (wave >= 2) push('darter', 1 + Math.floor(wave * 0.8));
    if (wave >= 3) push('weaver', 1 + Math.floor(wave * 0.5));
    if (wave >= 4) push('splitter', 1 + Math.floor(wave * 0.4));
    if (wave >= 6) push('orbiter', 1 + Math.floor(wave * 0.4));
    if (this.isBossWave) push('herald', 1);
    // Shuffle so the wave never arrives in one predictable clump.
    for (let i = q.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [q[i], q[j]] = [q[j], q[i]];
    }
    // Boss always enters last, announced by the banner.
    if (this.isBossWave) {
      const bi = q.indexOf('herald');
      if (bi >= 0) q.splice(bi, 1);
      q.push('herald');
    }
    return q;
  }

  // Returns freshly spawned enemies (or an empty list). The game adds
  // them to its world and plays the spawn sound.
  update(dt, player, enemyCount) {
    const spawned = [];
    if (!this.active) return spawned;
    if (this.queue.length === 0) return spawned;
    this.spawnTimer -= dt;
    // Keep at most 14 creatures live at once so the screen stays readable.
    if (this.spawnTimer <= 0 && enemyCount < 14) {
      const type = this.queue.shift();
      const pt = spawnPoint(this.rng, player);
      spawned.push(new Enemy(type, pt.x, pt.y, this.rng, this.wave));
      this.spawnTimer = this.spawnInterval * randInt(this.rng, 80, 130) / 100;
    }
    return spawned;
  }

  // True when the wave is fully spawned and nothing is left alive.
  isCleared(enemyCount) {
    return this.active && this.queue.length === 0 && enemyCount === 0;
  }

  beginIntermission() {
    this.active = false;
    this.betweenWaves = true;
    this.intermission = WAVES.intermissionSeconds;
  }

  updateIntermission(dt) {
    if (!this.betweenWaves) return false;
    this.intermission -= dt;
    if (this.intermission <= 0) {
      this.startNextWave();
      return true;
    }
    return false;
  }
}
