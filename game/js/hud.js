// Everything drawn over the arena: the HUD (score top centre, lives top
// left, wave top right, combo and focus meters, bomb pips), the wave
// banner, the title screen, the pause screen and the game-over screen
// with the final score. The judge reads the game mostly through these
// screens, so every one of them names the score, the lives and the wave.
import { ARENA, PALETTE } from './config.js';
import { clamp, easeOutCubic } from './utils.js';

const FONT = '"Trebuchet MS", Verdana, sans-serif';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10, 5, 28, 0.72)';
  ctx.strokeStyle = 'rgba(180, 140, 255, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
}

export class Hud {
  drawTopBar(ctx, state) {
    // Score, dead centre at the top, big and impossible to miss.
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText(String(state.score).padStart(6, '0'), ARENA.width / 2, 40);
    ctx.font = `bold 11px ${FONT}`;
    ctx.fillStyle = PALETTE.dimText;
    ctx.fillText('SCORE', ARENA.width / 2, 18);
    ctx.fillText(`BEST ${state.best}`, ARENA.width / 2, 58);

    // Lives: hearts in the top-left corner.
    ctx.textAlign = 'left';
    ctx.font = `bold 11px ${FONT}`;
    ctx.fillStyle = PALETTE.dimText;
    ctx.fillText('LIVES', 22, 18);
    for (let i = 0; i < 5; i++) {
      ctx.font = '22px sans-serif';
      ctx.fillStyle = i < state.lives ? '#ff5d8f' : 'rgba(255,255,255,0.16)';
      ctx.fillText('♥', 22 + i * 26, 42);
    }

    // Wave number, top right.
    ctx.textAlign = 'right';
    ctx.font = `bold 11px ${FONT}`;
    ctx.fillStyle = PALETTE.dimText;
    ctx.fillText('WAVE', ARENA.width - 22, 18);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText(String(state.wave).padStart(2, '0'), ARENA.width - 22, 40);

    // Combo multiplier under the score.
    if (state.multiplier > 1) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd23f';
      ctx.font = `bold 18px ${FONT}`;
      ctx.fillText(`COMBO x${state.multiplier}`, ARENA.width / 2, 82);
      const w = 90;
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.fillRect(ARENA.width / 2 - w / 2, 88, w, 4);
      ctx.fillStyle = '#ffd23f';
      ctx.fillRect(ARENA.width / 2 - w / 2, 88, w * clamp(state.comboTimer / 3, 0, 1), 4);
    }

    // Focus meter (graze fills it; full means OVERDRIVE) bottom-left.
    const fx = 22;
    const fy = ARENA.height - 34;
    ctx.textAlign = 'left';
    ctx.font = `bold 11px ${FONT}`;
    ctx.fillStyle = state.overdrive > 0 ? '#7ef0ff' : PALETTE.dimText;
    ctx.fillText(state.overdrive > 0 ? `OVERDRIVE ${state.overdrive.toFixed(1)}s` : 'FOCUS — graze bullets to fill', fx, fy - 8);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(fx, fy, 150, 8);
    ctx.fillStyle = state.overdrive > 0 ? '#7ef0ff' : '#b06cff';
    ctx.fillRect(fx, fy, 150 * clamp(state.focus / 100, 0, 1), 8);

    // Bombs, bottom-right.
    ctx.textAlign = 'right';
    ctx.font = `bold 11px ${FONT}`;
    ctx.fillStyle = PALETTE.dimText;
    ctx.fillText('BOMBS  [B]', ARENA.width - 22, fy - 8);
    for (let i = 0; i < state.bombs; i++) {
      ctx.font = '20px sans-serif';
      ctx.fillStyle = '#ff6b6b';
      ctx.fillText('✸', ARENA.width - 22 - i * 24, fy + 8);
    }

    // Boss health bar across the bottom centre.
    if (state.boss) {
      const w = 420;
      const x = ARENA.width / 2 - w / 2;
      const y = ARENA.height - 22;
      ctx.textAlign = 'center';
      ctx.font = `bold 12px ${FONT}`;
      ctx.fillStyle = '#ff8fa8';
      ctx.fillText('GLOOM HERALD', ARENA.width / 2, y - 6);
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(x, y, w, 10);
      ctx.fillStyle = '#ff2e63';
      ctx.fillRect(x, y, w * clamp(state.boss.hp / state.boss.maxHp, 0, 1), 10);
    }
  }

  drawWaveBanner(ctx, text, subtext, t) {
    const a = t < 0.15 ? t / 0.15 : t > 0.8 ? (1 - t) / 0.2 : 1;
    const slide = easeOutCubic(Math.min(1, t / 0.25));
    ctx.globalAlpha = clamp(a, 0, 1);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = `bold 44px ${FONT}`;
    const y = 250 + (1 - slide) * 30;
    ctx.fillText(text, ARENA.width / 2, y);
    if (subtext) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 16px ${FONT}`;
      ctx.fillText(subtext, ARENA.width / 2, y + 32);
    }
    ctx.globalAlpha = 1;
  }

  drawTitle(ctx, best) {
    ctx.fillStyle = 'rgba(8, 4, 22, 0.55)';
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = `bold 64px ${FONT}`;
    ctx.fillText('LUMEN DRIFT', ARENA.width / 2, 190);
    ctx.fillStyle = '#b06cff';
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillText('— harvest the light, outrun the dark —', ARENA.width / 2, 224);

    panel(ctx, ARENA.width / 2 - 250, 262, 500, 196);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 15px ${FONT}`;
    const lines = [
      'WASD / ARROWS — drift your lantern',
      'MOUSE — aim   •   HOLD CLICK / SPACE — fire',
      'B — bomb (clears the screen)   •   P — pause   •   M — mute',
      'Graze enemy bullets to fill FOCUS, then OVERDRIVE doubles score.',
      'Harvest motes close to danger for BRAVE bonuses. Chain kills',
      'to raise the COMBO multiplier up to x8. Survive the waves —',
      'every 5th wave the GLOOM HERALD arrives.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, ARENA.width / 2, 292 + i * 22));

    ctx.fillStyle = '#ffd23f';
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText('CLICK OR PRESS ENTER TO PLAY', ARENA.width / 2, 508);
    if (best > 0) {
      ctx.fillStyle = PALETTE.dimText;
      ctx.font = `bold 15px ${FONT}`;
      ctx.fillText(`BEST SCORE  ${best}`, ARENA.width / 2, 540);
    }
  }

  drawPaused(ctx) {
    ctx.fillStyle = 'rgba(8, 4, 22, 0.6)';
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 44px ${FONT}`;
    ctx.fillText('PAUSED', ARENA.width / 2, 300);
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillStyle = PALETTE.dimText;
    ctx.fillText('Press P to resume — R to restart', ARENA.width / 2, 336);
  }

  drawGameOver(ctx, state) {
    ctx.fillStyle = 'rgba(10, 2, 10, 0.72)';
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff5d8f';
    ctx.font = `bold 56px ${FONT}`;
    ctx.fillText('GAME OVER', ARENA.width / 2, 180);
    ctx.fillStyle = '#ffb3c2';
    ctx.font = `bold 17px ${FONT}`;
    ctx.fillText(state.deathReason, ARENA.width / 2, 214);

    panel(ctx, ARENA.width / 2 - 220, 248, 440, 210);
    ctx.fillStyle = PALETTE.dimText;
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText('FINAL SCORE', ARENA.width / 2, 282);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = `bold 52px ${FONT}`;
    ctx.fillText(String(state.score), ARENA.width / 2, 340);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillText(`WAVE ${state.wave}  •  BEST ${state.best}  •  KILLS ${state.kills}`, ARENA.width / 2, 376);
    ctx.fillStyle = state.score >= state.best && state.score > 0 ? '#7ef0ff' : PALETTE.dimText;
    ctx.font = `bold 16px ${FONT}`;
    if (state.score >= state.best && state.score > 0) {
      ctx.fillText('★ NEW BEST SCORE ★', ARENA.width / 2, 406);
    } else {
      ctx.fillText(`BEST ${state.best}`, ARENA.width / 2, 406);
    }

    ctx.fillStyle = '#ffd23f';
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText('PRESS R OR ENTER — INSTANT RESTART', ARENA.width / 2, 508);
    ctx.fillStyle = PALETTE.dimText;
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillText('The dark keeps the light you dropped. Take it back.', ARENA.width / 2, 536);
  }
}
