import { ARENA, BIOMES, CANVAS_H, CANVAS_W, INK_COLOR } from '../constants';
import type { BiomeId, RunState } from '../types';
import { drawKawaiiCircle, roundRectPath } from './palette';

function drawCornerProp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  biomeId: BiomeId,
  time: number,
  phase: number,
): void {
  const bob = Math.sin(time * 2.4 + phase) * 2.2;
  const cx = x;
  const cy = y + bob;

  ctx.save();
  if (biomeId === 'canyon') {
    // Cute red-and-gold picnic rosette / berry basket corner badge
    drawKawaiiCircle(ctx, cx, cy, 15, '#FF6B6B', 2.6, INK_COLOR);
    drawKawaiiCircle(ctx, cx, cy, 7.5, '#FFD166', 2, INK_COLOR);
  } else if (biomeId === 'citadel') {
    // Golden royal kitchen star-macaron badge
    drawKawaiiCircle(ctx, cx, cy, 15, '#FBBF24', 2.6, INK_COLOR);
    drawKawaiiCircle(ctx, cx, cy, 7.5, '#FFFBEB', 2, INK_COLOR);
  } else {
    // Floating lily pad with pink/cream lotus blossom
    ctx.fillStyle = '#34D399';
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0.35, Math.PI * 2 - 0.15);
    ctx.lineTo(cx, cy);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK_COLOR;
    ctx.stroke();

    const flowerCol = biomeId === 'cove' ? '#FF8FAB' : '#FFD166';
    drawKawaiiCircle(ctx, cx - 2, cy - 2, 6.5, flowerCol, 2, INK_COLOR);
  }
  ctx.restore();
}

export function drawArena(
  ctx: CanvasRenderingContext2D,
  biomeId: BiomeId,
  time: number,
  state?: RunState,
): void {
  const palette = BIOMES[biomeId];

  // 1. Cozy outdoor meadow / pond outer backdrop
  ctx.fillStyle = palette.outerBg;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Soft sunny radial glow behind the arena
  const sunGrad = ctx.createRadialGradient(
    CANVAS_W * 0.5,
    CANVAS_H * 0.48,
    90,
    CANVAS_W * 0.5,
    CANVAS_H * 0.5,
    640,
  );
  sunGrad.addColorStop(0, palette.outerAccent);
  sunGrad.addColorStop(1, palette.outerBg);
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Subtle decorative grass tufts / water dots outside the fence
  ctx.save();
  for (let i = 0; i < 16; i++) {
    const px = 42 + ((i * 139) % (CANVAS_W - 84));
    const py = i % 2 === 0 ? 28 + (i % 3) * 8 : CANVAS_H - 28 - (i % 3) * 8;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath();
    ctx.arc(px, py, 5 + (i % 3) * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 2. Rounded Cozy Garden / Pond Fence Border
  ctx.save();
  ctx.shadowColor = 'rgba(43, 36, 64, 0.35)';
  ctx.shadowBlur = 22;
  ctx.fillStyle = palette.fenceOuter;
  roundRectPath(ctx, ARENA.x - 14, ARENA.y - 14, ARENA.w + 28, ARENA.h + 28, 18);
  ctx.fill();
  ctx.restore();

  roundRectPath(ctx, ARENA.x - 9, ARENA.y - 9, ARENA.w + 18, ARENA.h + 18, 14);
  ctx.fillStyle = palette.fenceInner;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK_COLOR;
  ctx.stroke();

  // 3. Playable Bright Pastel Arena Floor (clipped)
  ctx.save();
  roundRectPath(ctx, ARENA.x, ARENA.y, ARENA.w, ARENA.h, 10);
  ctx.clip();

  ctx.fillStyle = palette.floorA;
  ctx.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);

  // Soft rounded checkerboard tiles (picnic cloth / pond stones / kitchen marble)
  const tile = 80;
  ctx.fillStyle = palette.floorB;
  for (let tx = ARENA.x; tx < ARENA.x + ARENA.w; tx += tile) {
    for (let ty = ARENA.y; ty < ARENA.y + ARENA.h; ty += tile) {
      const ix = Math.floor((tx - ARENA.x) / tile);
      const iy = Math.floor((ty - ARENA.y) / tile);
      if ((ix + iy) % 2 === 0) {
        ctx.fillRect(tx + 1, ty + 1, tile - 2, tile - 2);
      }
    }
  }

  // Soft warm central glow
  const cx = ARENA.x + ARENA.w / 2;
  const cy = ARENA.y + ARENA.h / 2;
  const centerGlow = ctx.createRadialGradient(cx, cy, 20, cx, cy, 320);
  centerGlow.addColorStop(0, palette.lanternGlow);
  centerGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = centerGlow;
  ctx.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);

  // Center Pond Ripple Rings & Cute Emblem
  ctx.save();
  ctx.strokeStyle = palette.floorLine;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2.5;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.arc(cx, cy, 80, time * 0.12, time * 0.12 + Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // 4 cute little clover/petal dots around center ring
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2;
    const dx = cx + Math.cos(a) * 108;
    const dy = cy + Math.sin(a) * 108;
    ctx.fillStyle = palette.floorLine;
    ctx.beginPath();
    ctx.arc(dx, dy, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Drifting Daisies / Petals / Sparkles across the pond
  ctx.save();
  for (let i = 0; i < 16; i++) {
    const px = ARENA.x + ((i * 137 + time * (14 + (i % 4) * 5)) % ARENA.w);
    const py =
      ARENA.y +
      ((i * 89 + time * (8 + (i % 3) * 4) + Math.sin(time * 1.6 + i) * 16) % ARENA.h);
    const rot = time * 1.2 + i * 0.8;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    ctx.globalAlpha = 0.38 + (i % 3) * 0.1;
    ctx.fillStyle = palette.petalColor;
    ctx.beginPath();
    ctx.ellipse(0, 0, 5, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Wave 1 clean onboarding pill
  if (state && state.phase === 'wave' && state.wave === 1 && state.tutorial.hintAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = state.tutorial.hintAlpha * 0.94;
    ctx.font = '700 13px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    const steerLabel =
      state.controlMode === 'mouse'
        ? 'YÖN: FARE  •  ATILMA: TIKLA / BOŞLUK  •  ULTİ: Q / SAĞ TIK'
        : 'YÖN: A / D  •  ATILMA: BOŞLUK  •  ULTİ: Q / SAĞ TIK';
    const tw = ctx.measureText(steerLabel).width + 28;
    roundRectPath(ctx, cx - tw / 2, ARENA.y + ARENA.h - 42, tw, 28, 999);
    ctx.fillStyle = 'rgba(43, 36, 64, 0.9)';
    ctx.fill();
    ctx.strokeStyle = '#FFD166';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#FFFBEB';
    ctx.fillText(steerLabel, cx, ARENA.y + ARENA.h - 24);
    ctx.restore();
  }

  ctx.restore();

  // Inner crisp ink frame
  roundRectPath(ctx, ARENA.x, ARENA.y, ARENA.w, ARENA.h, 10);
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK_COLOR;
  ctx.stroke();

  // 4 Cute Corner Props (Lily pads / Picnic rosettes / Royal macarons)
  drawCornerProp(ctx, ARENA.x - 10, ARENA.y - 6, biomeId, time, 0);
  drawCornerProp(ctx, ARENA.x + ARENA.w + 10, ARENA.y - 6, biomeId, time, 1.5);
  drawCornerProp(ctx, ARENA.x - 10, ARENA.y + ARENA.h + 4, biomeId, time, 3.0);
  drawCornerProp(ctx, ARENA.x + ARENA.w + 10, ARENA.y + ARENA.h + 4, biomeId, time, 4.5);
}
