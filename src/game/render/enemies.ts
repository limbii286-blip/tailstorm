import { INK_COLOR } from '../constants';
import { ENEMIES } from '../data/enemies';
import type { EnemyInstance } from '../types';
import { drawCelCircle, drawCircleOutline, drawGlowCircle, drawStar } from './palette';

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
    ctx.rotate(time * 6);
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * (0.4 + t * 0.75), 0, Math.PI * 2);
    ctx.strokeStyle = e.isElite ? '#FDE047' : def.primaryColor;
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.24)';
    ctx.fill();
    ctx.restore();
    return;
  }

  // Pyroclast Worm segments drawn behind head
  if (e.kind === 'boss_pyroclast' && e.segments) {
    for (let s = e.segments.length - 1; s >= 0; s--) {
      const seg = e.segments[s];
      const sr = Math.max(13, e.radius - s * 1.8);
      drawCelCircle(
        ctx,
        seg.x,
        seg.y,
        sr,
        e.flashTimer > 0 ? '#FFFFFF' : s % 2 === 0 ? '#F97316' : '#EA580C',
        2.8,
      );
      if (e.flashTimer <= 0) {
        drawCircleOutline(ctx, seg.x, seg.y, sr * 0.38, '#FDE047', 1.2);
      }
    }
  }

  // Charger / Snapclaw dash aim line telegraph
  if (
    (e.kind === 'bramble_charger' || e.kind === 'boss_snapclaw') &&
    e.aiState === 'windup'
  ) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 71, 87, 0.8)';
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
        ? '#7DD3FC'
        : def.primaryColor;
  const sec = e.flashTimer > 0 ? '#FFFFFF' : def.secondaryColor;

  ctx.save();
  ctx.translate(e.x, e.y);

  // Elite golden-violet aura
  if (e.isElite && e.flashTimer <= 0) {
    drawGlowCircle(ctx, 0, 0, e.radius + 12, '#FDE047', 0.35);
  }

  // Shadow
  ctx.fillStyle = 'rgba(20, 15, 30, 0.26)';
  ctx.beginPath();
  ctx.ellipse(0, e.radius * 0.82, e.radius * 0.92, e.radius * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();

  const bounce = 1 + Math.sin(time * 7 + e.uid) * 0.06;
  ctx.scale(bounce, 2 - bounce);

  switch (e.kind) {
    case 'slime_hopper': {
      drawCelCircle(ctx, 0, 0, e.radius, fill, 2.5);
      break;
    }

    case 'splitter_slime': {
      drawCelCircle(ctx, 0, 0, e.radius, fill, 2.6);
      if (e.flashTimer <= 0) {
        drawCircleOutline(ctx, -6, 3, 5, '#A5F3FC', 1.4);
        drawCircleOutline(ctx, 6, 4, 4.5, '#A5F3FC', 1.4);
      }
      break;
    }

    case 'spore_puffer': {
      drawStar(ctx, 0, 0, 8, e.radius + 4.5, e.radius * 0.78, sec, INK_COLOR, 2);
      drawCelCircle(ctx, 0, 0, e.radius * 0.86, fill, 2.4);
      break;
    }

    case 'bramble_charger': {
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * 6, -e.radius * 0.6);
        ctx.lineTo(side * 15, -e.radius * 1.28);
        ctx.lineTo(side * 14, -e.radius * 0.3);
        ctx.closePath();
        ctx.fillStyle = '#FEF3C7';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK_COLOR;
        ctx.stroke();
      }
      drawCelCircle(ctx, 0, 0, e.radius, fill, 2.6);
      break;
    }

    case 'hex_turret': {
      ctx.rotate(e.angle);
      drawStar(ctx, 0, 0, 6, e.radius + 3, e.radius * 0.72, fill, INK_COLOR, 2.5);
      drawCelCircle(ctx, 0, 0, e.radius * 0.48, sec, 2);
      break;
    }

    case 'shield_crab': {
      for (const side of [-1, 1]) {
        drawCelCircle(ctx, side * (e.radius + 4), -4, 7.5, sec, 2.2);
      }
      drawCelCircle(ctx, 0, 0, e.radius, fill, 2.8);
      // Metallic frontal shield arc indicating directional armor!
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 3.5, e.angle - 0.95, e.angle + 0.95);
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      break;
    }

    case 'boomling': {
      drawStar(ctx, 0, 0, 7, e.radius + 4, e.radius * 0.75, fill, INK_COLOR, 2.2);
      drawCelCircle(ctx, 0, 0, e.radius * 0.72, sec, 1.8);
      break;
    }

    case 'void_weaver': {
      drawStar(ctx, 0, 0, 4, e.radius + 5, e.radius * 0.65, sec, INK_COLOR, 2.2);
      drawCelCircle(ctx, 0, 0, e.radius * 0.82, fill, 2.4);
      break;
    }

    case 'boss_slimeshroom': {
      drawCelCircle(ctx, 0, 0, e.radius, fill, 3.2);
      ctx.beginPath();
      ctx.arc(0, -e.radius * 0.25, e.radius * 1.1, Math.PI, 0);
      ctx.closePath();
      ctx.fillStyle = sec;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK_COLOR;
      ctx.stroke();
      drawCircleOutline(ctx, -16, -e.radius * 0.65, 6, '#FFF3B0', 1.6);
      drawCircleOutline(ctx, 16, -e.radius * 0.6, 5, '#FFF3B0', 1.6);
      drawStar(ctx, 0, -e.radius * 1.18, 5, 12, 5.5, '#FFE066', INK_COLOR, 2);
      break;
    }

    case 'boss_snapclaw': {
      for (const side of [-1, 1]) {
        drawCelCircle(ctx, side * (e.radius + 9), -8, 16, sec, 3);
      }
      drawCelCircle(ctx, 0, 0, e.radius, fill, 3.2);
      drawStar(ctx, 0, -e.radius * 0.98, 5, 11, 5, '#FFE066', INK_COLOR, 2);
      break;
    }

    case 'boss_pyroclast': {
      drawCelCircle(ctx, 0, 0, e.radius, fill, 3.2);
      drawStar(ctx, 0, -e.radius * 0.84, 5, 10, 5, '#FDE047', INK_COLOR, 2);
      break;
    }

    case 'boss_nyxara': {
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(side * (e.radius + 11), 0, 24, 13, side * Math.sin(time * 5) * 0.35, 0, Math.PI * 2);
        ctx.fillStyle = sec;
        ctx.fill();
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = INK_COLOR;
        ctx.stroke();
      }
      drawStar(ctx, 0, 0, 8, e.radius + 7, e.radius * 0.82, sec, INK_COLOR, 2.4);
      drawCelCircle(ctx, 0, 0, e.radius * 0.88, fill, 3);
      drawStar(ctx, 0, -e.radius * 0.98, 5, 12, 5.5, '#FFE066', INK_COLOR, 2);
      break;
    }
  }

  // Grumpy eyes + angry brows
  const eyeSpread = e.radius * 0.32;
  const eyeR = Math.max(2.6, e.radius * 0.16);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(side * eyeSpread, -e.radius * 0.08, eyeR, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(side * eyeSpread, -e.radius * 0.08, eyeR * 0.56, 0, Math.PI * 2);
    ctx.fillStyle = INK_COLOR;
    ctx.fill();

    // Angry slanted brow
    ctx.beginPath();
    ctx.moveTo(side * (eyeSpread - eyeR), -e.radius * 0.08 - eyeR * 1.2);
    ctx.lineTo(side * (eyeSpread + eyeR), -e.radius * 0.08 - eyeR * 0.55);
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }

  // Elite crown badge
  if (e.isElite) {
    drawStar(ctx, 0, -e.radius - 7, 5, 7.5, 3.5, '#FFE066', INK_COLOR, 1.6);
  }

  // Burn indicator
  if (e.burnTimer > 0) {
    drawCircleOutline(ctx, 0, -e.radius - 6, 4.5, '#FF6B35', 1.4);
  }

  ctx.restore();

  // Mini HP bar when injured (non-boss)
  if (!e.isBoss && e.hp < e.maxHp) {
    const bw = Math.max(26, e.radius * 1.5);
    const bh = 5;
    const bx = e.x - bw / 2;
    const by = e.y + e.radius + 7;
    ctx.fillStyle = INK_COLOR;
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.fillStyle = '#374151';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = e.isElite ? '#FDE047' : '#4ADE80';
    ctx.fillRect(bx, by, bw * Math.max(0, e.hp / e.maxHp), bh);
  }
}
