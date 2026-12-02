import { ARENA, BIOMES, CANVAS_H, CANVAS_W, INK_COLOR } from '../constants';
import type { BiomeId, RunState } from '../types';
import { drawCircleOutline, drawGlowCircle, drawStar, roundRectPath } from './palette';

function drawFlower(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  petalColor: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  for (let p = 0; p < 5; p++) {
    const a = (p / 5) * Math.PI * 2;
    drawCircleOutline(
      ctx,
      Math.cos(a) * size * 0.6,
      Math.sin(a) * size * 0.6,
      size * 0.45,
      petalColor,
      1.4,
    );
  }
  drawCircleOutline(ctx, 0, 0, size * 0.42, '#FFE066', 1.4);
  ctx.restore();
}

function drawCrystal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, -size * 1.2);
  ctx.lineTo(size * 0.65, 0);
  ctx.lineTo(0, size * 0.7);
  ctx.lineTo(-size * 0.65, 0);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK_COLOR;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.beginPath();
  ctx.moveTo(0, -size * 1.1);
  ctx.lineTo(size * 0.25, -size * 0.1);
  ctx.lineTo(0, size * 0.5);
  ctx.lineTo(-size * 0.5, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawArena(
  ctx: CanvasRenderingContext2D,
  biomeId: BiomeId,
  time: number,
  state?: RunState,
): void {
  const palette = BIOMES[biomeId];

  // Outer biome backdrop
  ctx.fillStyle = palette.outerBg;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Soft decorative outer blobs
  ctx.fillStyle = palette.outerAccent;
  for (let i = 0; i < 16; i++) {
    const px = (i * 173) % CANVAS_W;
    const py = (i * 97) % CANVAS_H;
    const r = 24 + (i % 4) * 14;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Biome-specific outer props around the arena border
  for (let i = 0; i < 18; i++) {
    const t = i / 18;
    const ang = t * Math.PI * 2;
    const px = CANVAS_W / 2 + Math.cos(ang) * 525;
    const py = CANVAS_H / 2 + Math.sin(ang) * 320;
    const sway = Math.sin(time * 2 + i) * 3;
    const col = palette.decorColors[i % palette.decorColors.length];

    if (biomeId === 'meadow') {
      drawFlower(ctx, px + sway, py, 7 + (i % 3) * 1.5, col);
    } else if (biomeId === 'cove') {
      // Starfish & tide ripples
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 14 + Math.sin(time * 2 + i) * 3, 0, Math.PI * 2);
      ctx.stroke();
      drawStar(ctx, px + sway * 0.4, py, 5, 8, 3.5, col, INK_COLOR, 1.6);
    } else if (biomeId === 'canyon') {
      drawCrystal(ctx, px, py + sway * 0.3, 9 + (i % 3) * 2, col);
    } else {
      // Twinkling citadel stars
      const twinkle = 0.8 + Math.sin(time * 4 + i * 1.7) * 0.25;
      drawGlowCircle(ctx, px, py, 18 * twinkle, col, 0.35);
      drawStar(ctx, px, py, 4, 8 * twinkle, 3 * twinkle, col, INK_COLOR, 1.4);
    }
  }

  // Chunky Arena Fence / Wall
  roundRectPath(
    ctx,
    ARENA.x - 14,
    ARENA.y - 14,
    ARENA.w + 28,
    ARENA.h + 28,
    ARENA.radius + 8,
  );
  ctx.fillStyle = palette.fenceOuter;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK_COLOR;
  ctx.stroke();

  roundRectPath(
    ctx,
    ARENA.x - 6,
    ARENA.y - 6,
    ARENA.w + 12,
    ARENA.h + 12,
    ARENA.radius + 3,
  );
  ctx.fillStyle = palette.fenceInner;
  ctx.fill();

  // Playable Arena Floor (clipped)
  ctx.save();
  roundRectPath(ctx, ARENA.x, ARENA.y, ARENA.w, ARENA.h, ARENA.radius);
  ctx.clip();

  ctx.fillStyle = palette.floorA;
  ctx.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);

  // Subtle checkerboard tiles
  const tile = 60;
  ctx.fillStyle = palette.floorB;
  for (let tx = ARENA.x; tx < ARENA.x + ARENA.w; tx += tile) {
    for (let ty = ARENA.y; ty < ARENA.y + ARENA.h; ty += tile) {
      const ix = Math.floor((tx - ARENA.x) / tile);
      const iy = Math.floor((ty - ARENA.y) / tile);
      if ((ix + iy) % 2 === 0) {
        ctx.fillRect(tx, ty, tile, tile);
      }
    }
  }

  // Soft floor ambient details (grass tufts, shells, pebbles, star runes)
  ctx.fillStyle = palette.floorLine;
  for (let d = 0; d < 12; d++) {
    const dx = ARENA.x + 80 + ((d * 193) % (ARENA.w - 160));
    const dy = ARENA.y + 70 + ((d * 137) % (ARENA.h - 140));
    ctx.beginPath();
    ctx.arc(dx, dy, 6 + (d % 3) * 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Center arena emblem
  ctx.strokeStyle = palette.floorLine;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(ARENA.x + ARENA.w / 2, ARENA.y + ARENA.h / 2, 96, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(ARENA.x + ARENA.w / 2, ARENA.y + ARENA.h / 2, 58, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(ARENA.x + ARENA.w / 2, ARENA.y + ARENA.h / 2, 16, 0, Math.PI * 2);
  ctx.stroke();

  // Inner wall drop-shadow around the arena floor
  ctx.strokeStyle = 'rgba(20, 12, 32, 0.18)';
  ctx.lineWidth = 14;
  roundRectPath(ctx, ARENA.x, ARENA.y, ARENA.w, ARENA.h, ARENA.radius);
  ctx.stroke();

  // Soft radial sunlit center highlight
  const sunGrad = ctx.createRadialGradient(
    ARENA.x + ARENA.w / 2,
    ARENA.y + ARENA.h / 2,
    60,
    ARENA.x + ARENA.w / 2,
    ARENA.y + ARENA.h / 2,
    560,
  );
  sunGrad.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
  sunGrad.addColorStop(1, 'rgba(15, 10, 25, 0.14)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);

  // Gentle Wave 1 floor chalk tutorial
  if (state && state.phase === 'wave' && state.wave === 1 && state.tutorial.hintAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = state.tutorial.hintAlpha * 0.78;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 17px Nunito, sans-serif';
    ctx.textAlign = 'center';
    const steerLabel =
      state.controlMode === 'mouse'
        ? 'Yön: FARE / SÜRÜKLE  •  Atılma: TIKLA / ⚡'
        : 'Yön: SÜRÜKLE / A-D / ◀ ▶  •  Atılma: ⚡ / BOŞLUK';
    ctx.fillText(steerLabel, ARENA.x + ARENA.w / 2, ARENA.y + ARENA.h - 28);
    ctx.restore();
  }

  ctx.restore();

  // Crisp inner arena border
  roundRectPath(ctx, ARENA.x, ARENA.y, ARENA.w, ARENA.h, ARENA.radius);
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = INK_COLOR;
  ctx.stroke();

  // Corner brass/crystal posts
  const corners = [
    [ARENA.x - 4, ARENA.y - 4],
    [ARENA.x + ARENA.w + 4, ARENA.y - 4],
    [ARENA.x - 4, ARENA.y + ARENA.h + 4],
    [ARENA.x + ARENA.w + 4, ARENA.y + ARENA.h + 4],
  ];
  for (const [cx, cy] of corners) {
    drawCircleOutline(ctx, cx, cy, 11, palette.fenceInner, 3);
    drawCircleOutline(ctx, cx, cy, 4.5, '#FFE066', 1.5);
  }
}
