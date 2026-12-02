import { INK_COLOR } from '../constants';
import { ENEMIES } from '../data/enemies';
import type { EnemyInstance } from '../types';
import { drawCircleOutline, drawStar } from './palette';

export function drawEnemy(
  ctx: CanvasRenderingContext2D,
  e: EnemyInstance,
  time: number,
): void {
  const def = ENEMIES[e.kind];

  // Spawn portal swirl telegraph
  if (e.spawnDelay > 0) {
    const t = 1 - e.spawnDelay / 0.55;
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * (0.4 + t * 0.7), 0, Math.PI * 2);
    ctx.strokeStyle = def.primaryColor;
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fill();
    ctx.restore();
    return;
  }

  // Pyroclast Worm segments drawn behind head
  if (e.kind === 'boss_pyroclast' && e.segments) {
    for (let s = e.segments.length - 1; s >= 0; s--) {
      const seg = e.segments[s];
      const sr = Math.max(14, e.radius - s * 2);
      drawCircleOutline(
        ctx,
        seg.x,
        seg.y,
        sr,
        e.flashTimer > 0 ? '#FFFFFF' : s % 2 === 0 ? '#F97316' : '#EA580C',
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
    ctx.strokeStyle = 'rgba(255, 71, 87, 0.75)';
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.moveTo(e.x, e.y);
    ctx.lineTo(e.x + Math.cos(e.aimAngle) * 240, e.y + Math.sin(e.aimAngle) * 240);
    ctx.stroke();
    ctx.restore();
  }

  const fill =
    e.flashTimer > 0
      ? '#FFFFFF'
      : e.chillTimer > 0
        ? '#7DD3FC'
        : def.primaryColor;
  const sec = e.flashTimer > 0 ? '#FFFFFF' : def.secondaryColor;

  ctx.save();
  ctx.translate(e.x, e.y);

  // Shadow
  ctx.fillStyle = 'rgba(20, 15, 30, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, e.radius * 0.8, e.radius * 0.9, e.radius * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();

  const bounce = 1 + Math.sin(time * 7 + e.uid) * 0.06;
  ctx.scale(bounce, 2 - bounce);

  switch (e.kind) {
    case 'slime_hopper':
    case 'splitter_slime': {
      drawCircleOutline(ctx, 0, 0, e.radius, fill, 2.5);
      // Cute slime highlight
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(-e.radius * 0.32, -e.radius * 0.32, e.radius * 0.24, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'spore_puffer': {
      drawStar(ctx, 0, 0, 8, e.radius + 4, e.radius * 0.78, sec, INK_COLOR, 2);
      drawCircleOutline(ctx, 0, 0, e.radius * 0.85, fill, 2.4);
      break;
    }

    case 'bramble_charger': {
      // Horns
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * 6, -e.radius * 0.6);
        ctx.lineTo(side * 14, -e.radius * 1.25);
        ctx.lineTo(side * 13, -e.radius * 0.3);
        ctx.closePath();
        ctx.fillStyle = '#FEF3C7';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK_COLOR;
        ctx.stroke();
      }
      drawCircleOutline(ctx, 0, 0, e.radius, fill, 2.6);
      break;
    }

    case 'hex_turret': {
      ctx.rotate(e.angle);
      drawStar(ctx, 0, 0, 6, e.radius + 2, e.radius * 0.72, fill, INK_COLOR, 2.5);
      drawCircleOutline(ctx, 0, 0, e.radius * 0.45, sec, 2);
      break;
    }

    case 'shield_crab': {
      // Claws
      for (const side of [-1, 1]) {
        drawCircleOutline(ctx, side * (e.radius + 3), -4, 7, sec, 2.2);
      }
      drawCircleOutline(ctx, 0, 0, e.radius, fill, 2.8);
      break;
    }

    case 'boomling': {
      drawStar(ctx, 0, 0, 7, e.radius + 4, e.radius * 0.75, fill, INK_COLOR, 2.2);
      break;
    }

    case 'void_weaver': {
      drawStar(ctx, 0, 0, 4, e.radius + 5, e.radius * 0.65, sec, INK_COLOR, 2.2);
      drawCircleOutline(ctx, 0, 0, e.radius * 0.8, fill, 2.4);
      break;
    }

    case 'boss_slimeshroom': {
      drawCircleOutline(ctx, 0, 0, e.radius, fill, 3.2);
      // Mushroom crown cap
      ctx.beginPath();
      ctx.arc(0, -e.radius * 0.25, e.radius * 1.08, Math.PI, 0);
      ctx.closePath();
      ctx.fillStyle = sec;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK_COLOR;
      ctx.stroke();
      drawStar(ctx, 0, -e.radius * 1.15, 5, 11, 5, '#FFE066', INK_COLOR, 2);
      break;
    }

    case 'boss_snapclaw': {
      for (const side of [-1, 1]) {
        drawCircleOutline(ctx, side * (e.radius + 8), -8, 15, sec, 3);
      }
      drawCircleOutline(ctx, 0, 0, e.radius, fill, 3.2);
      break;
    }

    case 'boss_pyroclast': {
      drawCircleOutline(ctx, 0, 0, e.radius, fill, 3.2);
      drawStar(ctx, 0, -e.radius * 0.8, 5, 10, 5, '#FDE047', INK_COLOR, 2);
      break;
    }

    case 'boss_nyxara': {
      // Cosmic wings
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(side * (e.radius + 10), 0, 22, 12, side * Math.sin(time * 5) * 0.35, 0, Math.PI * 2);
        ctx.fillStyle = sec;
        ctx.fill();
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = INK_COLOR;
        ctx.stroke();
      }
      drawStar(ctx, 0, 0, 8, e.radius + 6, e.radius * 0.82, sec, INK_COLOR, 2.4);
      drawCircleOutline(ctx, 0, 0, e.radius * 0.88, fill, 3);
      drawStar(ctx, 0, -e.radius * 0.95, 5, 11, 5, '#FFE066', INK_COLOR, 2);
      break;
    }
  }

  // Grumpy / expressive eyes
  const eyeSpread = e.radius * 0.32;
  const eyeR = Math.max(2.6, e.radius * 0.16);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(side * eyeSpread, -e.radius * 0.08, eyeR, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(side * eyeSpread, -e.radius * 0.08, eyeR * 0.55, 0, Math.PI * 2);
    ctx.fillStyle = INK_COLOR;
    ctx.fill();
  }

  // Burn indicator
  if (e.burnTimer > 0) {
    drawCircleOutline(ctx, 0, -e.radius - 6, 4.5, '#FF6B35', 1.4);
  }

  ctx.restore();

  // Mini HP bar when injured (non-boss)
  if (!e.isBoss && e.hp < e.maxHp) {
    const bw = Math.max(24, e.radius * 1.5);
    const bh = 5;
    const bx = e.x - bw / 2;
    const by = e.y + e.radius + 7;
    ctx.fillStyle = INK_COLOR;
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.fillStyle = '#374151';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#4ADE80';
    ctx.fillRect(bx, by, bw * Math.max(0, e.hp / e.maxHp), bh);
  }
}
