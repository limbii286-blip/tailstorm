import { ARENA, BIOMES, CANVAS_H, CANVAS_W, INK_COLOR } from '../constants';
import type { BiomeId, RunState } from '../types';
import { drawKawaiiCircle, roundRectPath } from './palette';

function drawLilyPad(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  notchAngle: number,
  flowerColor: string | null,
  time: number,
  phase: number,
): void {
  const bobY = y + Math.sin(time * 2.1 + phase) * 1.8;
  ctx.save();
  ctx.translate(x, bobY);

  // Subtle water shadow
  ctx.fillStyle = 'rgba(43, 36, 64, 0.12)';
  ctx.beginPath();
  ctx.arc(1.5, 3, r, notchAngle + 0.25, notchAngle + Math.PI * 2 - 0.25);
  ctx.lineTo(1.5, 3);
  ctx.closePath();
  ctx.fill();

  // Lily pad leaf
  ctx.fillStyle = '#4ADE80';
  ctx.beginPath();
  ctx.arc(0, 0, r, notchAngle + 0.25, notchAngle + Math.PI * 2 - 0.25);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK_COLOR;
  ctx.stroke();

  if (flowerColor) {
    drawKawaiiCircle(ctx, -r * 0.16, -r * 0.12, r * 0.36, flowerColor, 1.8, INK_COLOR);
  }
  ctx.restore();
}

const EDGE_PEBBLES: readonly [number, number, number, number][] = [
  [0.08, 0.14, 14, 9],
  [0.19, 0.08, 10, 7],
  [0.78, 0.09, 13, 8],
  [0.91, 0.18, 16, 10],
  [0.92, 0.78, 15, 9],
  [0.82, 0.91, 11, 7],
  [0.14, 0.89, 15, 10],
  [0.06, 0.72, 11, 8],
  [0.48, 0.06, 12, 7],
  [0.54, 0.93, 13, 8],
];

const EDGE_LILY_PADS: readonly [number, number, number, number, boolean][] = [
  [0.06, 0.11, 17, 0.4, true],
  [0.93, 0.12, 16, 2.2, false],
  [0.07, 0.88, 15, 4.9, false],
  [0.93, 0.86, 18, 3.6, true],
  [0.24, 0.06, 13, 1.4, false],
  [0.74, 0.94, 14, 5.4, false],
];

export function drawArena(
  ctx: CanvasRenderingContext2D,
  biomeId: BiomeId,
  time: number,
  state?: RunState,
): void {
  const palette = BIOMES[biomeId];
  const cx = ARENA.x + ARENA.w / 2;
  const cy = ARENA.y + ARENA.h / 2;

  // 1. Lush Meadow / Outer Shoreline Backdrop
  ctx.fillStyle = palette.outerBg;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  const sunGrad = ctx.createRadialGradient(cx, cy, 90, cx, cy, 650);
  sunGrad.addColorStop(0, palette.outerAccent);
  sunGrad.addColorStop(1, palette.outerBg);
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Subtle shoreline grass dots outside the pond bank
  ctx.save();
  for (let i = 0; i < 18; i++) {
    const px = 46 + ((i * 131) % (CANVAS_W - 92));
    const py = i % 2 === 0 ? 24 + (i % 3) * 10 : CANVAS_H - 24 - (i % 3) * 10;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.beginPath();
    ctx.arc(px, py, 4.5 + (i % 3) * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 2. Organic Rounded Pond Bank (Warm Sandy / Pebble Rim)
  ctx.save();
  ctx.shadowColor = 'rgba(20, 34, 28, 0.34)';
  ctx.shadowBlur = 22;
  ctx.fillStyle = palette.fenceOuter;
  roundRectPath(ctx, ARENA.x - 16, ARENA.y - 16, ARENA.w + 32, ARENA.h + 32, 34);
  ctx.fill();
  ctx.restore();

  roundRectPath(ctx, ARENA.x - 11, ARENA.y - 11, ARENA.w + 22, ARENA.h + 22, 30);
  ctx.fillStyle = palette.fenceInner;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK_COLOR;
  ctx.stroke();

  // 3. Layered Pastel Pond Water Interior (Zero Checkerboard!)
  ctx.save();
  roundRectPath(ctx, ARENA.x, ARENA.y, ARENA.w, ARENA.h, 24);
  ctx.clip();

  // Deep calm center -> bright shallow edge water gradient
  const waterGrad = ctx.createRadialGradient(cx, cy, 70, cx, cy, ARENA.w * 0.62);
  waterGrad.addColorStop(0, palette.floorB);
  waterGrad.addColorStop(0.68, palette.floorA);
  waterGrad.addColorStop(1, palette.floorA);
  ctx.fillStyle = waterGrad;
  ctx.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);

  // Breathing white shore foam contour hugging the pond edge
  const foamInset = 7 + Math.sin(time * 1.8) * 1.5;
  roundRectPath(
    ctx,
    ARENA.x + foamInset,
    ARENA.y + foamInset,
    ARENA.w - foamInset * 2,
    ARENA.h - foamInset * 2,
    18,
  );
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Subtle underwater shallow pebbles near the edges
  ctx.fillStyle = 'rgba(43, 36, 64, 0.07)';
  for (const [rx, ry, rw, rh] of EDGE_PEBBLES) {
    ctx.beginPath();
    ctx.ellipse(ARENA.x + ARENA.w * rx, ARENA.y + ARENA.h * ry, rw, rh, rx * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gentle expanding concentric water ripple in the pond center
  const rippleProgress = (time * 0.35) % 1;
  ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - rippleProgress) * 0.34})`;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 34 + rippleProgress * 120, 0, Math.PI * 2);
  ctx.stroke();

  // Minimalist animated water shimmer wave arcs
  ctx.save();
  ctx.strokeStyle = palette.floorLine;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 10; i++) {
    const baseX = ARENA.x + 80 + ((i * 193 + time * 14) % (ARENA.w - 160));
    const baseY = ARENA.y + 65 + ((i * 113) % (ARENA.h - 130)) + Math.sin(time * 1.6 + i) * 4;
    ctx.beginPath();
    ctx.moveTo(baseX - 18, baseY);
    ctx.quadraticCurveTo(baseX, baseY - 5, baseX + 18, baseY);
    ctx.stroke();
  }
  ctx.restore();

  // Calm floating lily pads tucked near pond edges (clear center combat zone)
  const blossom = biomeId === 'cove' ? '#FF8FAB' : biomeId === 'citadel' ? '#FEF08A' : '#FFD166';
  EDGE_LILY_PADS.forEach(([rx, ry, rad, ang, hasFlower], idx) => {
    drawLilyPad(
      ctx,
      ARENA.x + ARENA.w * rx,
      ARENA.y + ARENA.h * ry,
      rad,
      ang,
      hasFlower ? blossom : null,
      time,
      idx * 1.1,
    );
  });

  // Wave 1 clean onboarding pill
  if (state && state.phase === 'wave' && state.wave === 1 && state.tutorial.hintAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = state.tutorial.hintAlpha * 0.94;
    ctx.font = '700 13px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    const steerLabel =
      state.controlMode === 'mouse'
        ? 'YÖN: FARE  •  ATILMA: BOŞLUK  •  ÇEMBER ÇİZ: GİRDAP!  •  ULTİ: Q'
        : 'YÖN: A / D  •  ATILMA: BOŞLUK  •  ÇEMBER ÇİZ: GİRDAP!  •  ULTİ: Q';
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

  // Crisp inner pond bank ink outline
  roundRectPath(ctx, ARENA.x, ARENA.y, ARENA.w, ARENA.h, 24);
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK_COLOR;
  ctx.stroke();
}
