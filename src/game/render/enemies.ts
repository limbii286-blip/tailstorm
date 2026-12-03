import { INK_COLOR } from '../constants';
import { ENEMIES } from '../data/enemies';
import type { EnemyInstance } from '../types';
import {
  drawCircleOutline,
  drawComicBurst,
  drawRisoCircle,
  drawRisoPoly,
} from './palette';

export function drawEnemy(
  ctx: CanvasRenderingContext2D,
  e: EnemyInstance,
  time: number,
): void {
  const def = ENEMIES[e.kind];

  // Risograph spawn portal telegraph
  if (e.spawnDelay > 0) {
    const t = 1 - e.spawnDelay / 0.55;
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(time * 7);
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * (0.4 + t * 0.78), 0, Math.PI * 2);
    ctx.strokeStyle = e.isElite ? '#FFD60A' : '#FF1E6E';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 4]);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Pyroclast Worm segments drawn behind head
  if (e.kind === 'boss_pyroclast' && e.segments) {
    for (let s = e.segments.length - 1; s >= 0; s--) {
      const seg = e.segments[s];
      const sr = Math.max(13, e.radius - s * 1.8);
      drawRisoCircle(
        ctx,
        seg.x,
        seg.y,
        sr,
        e.flashTimer > 0 ? '#FFFFFF' : s % 2 === 0 ? '#FF6B35' : '#EA580C',
        '#FFD60A',
        2.8,
      );
    }
  }

  // Charger / Snapclaw dash aim line telegraph
  if (
    (e.kind === 'bramble_charger' || e.kind === 'boss_snapclaw') &&
    e.aiState === 'windup'
  ) {
    ctx.save();
    ctx.strokeStyle = '#FF1E6E';
    ctx.lineWidth = 4.5;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.moveTo(e.x, e.y);
    ctx.lineTo(e.x + Math.cos(e.aimAngle) * 250, e.y + Math.sin(e.aimAngle) * 250);
    ctx.stroke();
    ctx.restore();
  }

  const fill =
    e.flashTimer > 0
      ? '#FFFFFF'
      : e.chillTimer > 0
        ? '#00D4C8'
        : def.primaryColor;
  const sec = e.flashTimer > 0 ? '#FFFFFF' : def.secondaryColor;
  const risoOff = e.flashTimer > 0 ? '' : e.isElite ? '#FFD60A' : '#FF1E6E';

  ctx.save();
  ctx.translate(e.x, e.y);

  // Elite comic starburst aura
  if (e.isElite && e.flashTimer <= 0) {
    ctx.save();
    ctx.rotate(-time * 2);
    drawComicBurst(ctx, 0, 0, 8, e.radius + 9, e.radius + 2, 'rgba(255, 214, 10, 0.35)', '#FF1E6E');
    ctx.restore();
  }

  // Leader Aura Ring (Healer / Haster / Shielder)
  if (e.auraKind && e.flashTimer <= 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 11, 0, Math.PI * 2);
    ctx.strokeStyle =
      e.auraKind === 'healer' ? '#22C55E' : e.auraKind === 'haster' ? '#FFD60A' : '#00D4C8';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.restore();
  }

  // Hard comic ink shadow
  ctx.fillStyle = 'rgba(20, 17, 36, 0.3)';
  ctx.beginPath();
  ctx.ellipse(2, e.radius * 0.84, e.radius * 0.9, e.radius * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();

  const bounce = 1 + Math.sin(time * 7 + e.uid) * 0.06;
  ctx.scale(bounce, 2 - bounce);

  switch (e.kind) {
    case 'slime_hopper': {
      drawRisoCircle(ctx, 0, 0, e.radius, fill, risoOff, 2.5);
      break;
    }

    case 'splitter_slime': {
      drawRisoCircle(ctx, 0, 0, e.radius, fill, risoOff, 2.6);
      if (e.flashTimer <= 0) {
        drawCircleOutline(ctx, -6, 4, 4.8, '#FFF8EC', 1.4);
        drawCircleOutline(ctx, 6, 4, 4.2, '#FFF8EC', 1.4);
      }
      break;
    }

    case 'spore_puffer': {
      drawComicBurst(ctx, 0, 0, 8, e.radius + 5, e.radius * 0.78, sec, '#00D4C8');
      drawRisoCircle(ctx, 0, 0, e.radius * 0.85, fill, '', 2.4);
      break;
    }

    case 'bramble_charger': {
      for (const side of [-1, 1]) {
        drawRisoPoly(
          ctx,
          [
            [side * 5, -e.radius * 0.55],
            [side * 16, -e.radius * 1.32],
            [side * 14, -e.radius * 0.25],
          ],
          '#FFF8EC',
          '#FF1E6E',
          2,
        );
      }
      drawRisoCircle(ctx, 0, 0, e.radius, fill, risoOff, 2.6);
      break;
    }

    case 'hex_turret': {
      ctx.rotate(e.angle);
      drawComicBurst(ctx, 0, 0, 6, e.radius + 3, e.radius * 0.72, fill, '#00D4C8');
      drawRisoCircle(ctx, 0, 0, e.radius * 0.48, sec, '', 2);
      break;
    }

    case 'shield_crab': {
      for (const side of [-1, 1]) {
        drawRisoCircle(ctx, side * (e.radius + 4), -4, 7.5, sec, '#FFD60A', 2.2);
      }
      drawRisoCircle(ctx, 0, 0, e.radius, fill, risoOff, 2.8);
      // Bold metallic comic shield arc
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 4, e.angle - 0.95, e.angle + 0.95);
      ctx.strokeStyle = '#FFF8EC';
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      break;
    }

    case 'boomling': {
      drawComicBurst(ctx, 0, 0, 7, e.radius + 4.5, e.radius * 0.75, fill, '#FF1E6E');
      drawRisoCircle(ctx, 0, 0, e.radius * 0.7, sec, '', 1.8);
      break;
    }

    case 'void_weaver': {
      drawComicBurst(ctx, 0, 0, 4, e.radius + 6, e.radius * 0.65, sec, '#00D4C8');
      drawRisoCircle(ctx, 0, 0, e.radius * 0.82, fill, '', 2.4);
      break;
    }

    case 'boss_slimeshroom': {
      drawRisoCircle(ctx, 0, 0, e.radius, fill, '#FF1E6E', 3.4);
      drawRisoPoly(
        ctx,
        [
          [-e.radius * 1.12, -e.radius * 0.22],
          [-e.radius * 0.85, -e.radius * 0.95],
          [0, -e.radius * 1.18],
          [e.radius * 0.85, -e.radius * 0.95],
          [e.radius * 1.12, -e.radius * 0.22],
        ],
        sec,
        '#FFD60A',
        3,
      );
      drawComicBurst(ctx, 0, -e.radius * 1.24, 5, 13, 6, '#FFD60A', '#FF1E6E');
      break;
    }

    case 'boss_snapclaw': {
      for (const side of [-1, 1]) {
        drawRisoCircle(ctx, side * (e.radius + 9), -8, 16, sec, '#00D4C8', 3);
      }
      drawRisoCircle(ctx, 0, 0, e.radius, fill, '#FFD60A', 3.4);
      drawComicBurst(ctx, 0, -e.radius * 1.02, 5, 12, 5, '#FFD60A', '#FF1E6E');
      break;
    }

    case 'boss_pyroclast': {
      drawRisoCircle(ctx, 0, 0, e.radius, fill, '#FFD60A', 3.4);
      drawComicBurst(ctx, 0, -e.radius * 0.86, 5, 11, 5, '#FFD60A', '#FF1E6E');
      break;
    }

    case 'boss_nyxara': {
      for (const side of [-1, 1]) {
        drawRisoPoly(
          ctx,
          [
            [side * e.radius * 0.7, -8],
            [side * (e.radius + 32), -18 + Math.sin(time * 5) * 8],
            [side * (e.radius + 22), 14],
          ],
          sec,
          '#00D4C8',
          2.6,
        );
      }
      drawComicBurst(ctx, 0, 0, 8, e.radius + 8, e.radius * 0.82, sec, '#FF1E6E');
      drawRisoCircle(ctx, 0, 0, e.radius * 0.88, fill, '', 3.2);
      drawComicBurst(ctx, 0, -e.radius * 1.02, 5, 13, 6, '#FFD60A', '#00D4C8');
      break;
    }
  }

  // Fierce comic eyes + angled brows
  const eyeSpread = e.radius * 0.32;
  const eyeR = Math.max(2.6, e.radius * 0.17);
  for (const side of [-1, 1]) {
    drawCircleOutline(ctx, side * eyeSpread, -e.radius * 0.06, eyeR, '#FFFFFF', 1.4);
    ctx.beginPath();
    ctx.arc(side * eyeSpread, -e.radius * 0.06, eyeR * 0.56, 0, Math.PI * 2);
    ctx.fillStyle = INK_COLOR;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(side * (eyeSpread - eyeR), -e.radius * 0.06 - eyeR * 1.25);
    ctx.lineTo(side * (eyeSpread + eyeR), -e.radius * 0.06 - eyeR * 0.5);
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  if (e.isElite) {
    drawComicBurst(ctx, 0, -e.radius - 8, 5, 8.5, 4, '#FFD60A', '#FF1E6E');
  }

  if (e.burnTimer > 0) {
    drawCircleOutline(ctx, 0, -e.radius - 6, 4.5, '#FF6B35', 1.4);
  }

  ctx.restore();

  // Sharp comic HP bar when injured (non-boss)
  if (!e.isBoss && e.hp < e.maxHp) {
    const bw = Math.max(26, e.radius * 1.5);
    const bh = 5;
    const bx = e.x - bw / 2;
    const by = e.y + e.radius + 7;
    ctx.fillStyle = INK_COLOR;
    ctx.fillRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
    ctx.fillStyle = '#374151';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = e.isElite ? '#FFD60A' : '#00D4C8';
    ctx.fillRect(bx, by, bw * Math.max(0, e.hp / e.maxHp), bh);
  }
}
