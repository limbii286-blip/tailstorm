import { ARENA, BIOMES, CANVAS_H, CANVAS_W, INK_COLOR } from '../constants';
import type { BiomeId, RunState } from '../types';
import {
  drawCircleOutline,
  drawComicBurst,
  drawRisoCircle,
  drawRisoPoly,
  getHalftonePattern,
  getHatchPattern,
  getPaperGrainPattern,
  roundRectPath,
} from './palette';

function drawRegistrationMark(ctx: CanvasRenderingContext2D, x: number, y: number, color: string): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, Math.PI * 2);
  ctx.moveTo(x - 11, y);
  ctx.lineTo(x + 11, y);
  ctx.moveTo(x, y - 11);
  ctx.lineTo(x, y + 11);
  ctx.stroke();
  ctx.restore();
}

export function drawArena(
  ctx: CanvasRenderingContext2D,
  biomeId: BiomeId,
  time: number,
  state?: RunState,
): void {
  const palette = BIOMES[biomeId];

  // 1. Risograph print-sheet outer backdrop + diagonal comic ink hatching
  ctx.fillStyle = palette.outerBg;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  const hatch = getHatchPattern(ctx, 'rgba(20, 17, 36, 0.16)');
  if (hatch) {
    ctx.fillStyle = hatch;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }

  // Bold graphic accent blocks in corners
  ctx.fillStyle = palette.outerAccent;
  for (let i = 0; i < 14; i++) {
    const px = (i * 191) % CANVAS_W;
    const py = (i * 113) % CANVAS_H;
    const s = 26 + (i % 3) * 16;
    ctx.fillRect(px - s / 2, py - s / 2, s, s);
  }

  // Biome-specific Risograph border motifs
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    const px = CANVAS_W / 2 + Math.cos(ang) * 532;
    const py = CANVAS_H / 2 + Math.sin(ang) * 322;
    const sway = Math.sin(time * 2.2 + i) * 3;
    const col = palette.decorColors[i % palette.decorColors.length];

    if (biomeId === 'meadow') {
      drawComicBurst(ctx, px + sway, py, 6, 13, 6.5, col, '#00D4C8');
      drawCircleOutline(ctx, px + sway, py, 4, '#141124', 0);
    } else if (biomeId === 'cove') {
      ctx.save();
      ctx.translate(px, py);
      drawRisoPoly(
        ctx,
        [
          [-10, 6],
          [0, -10 + sway * 0.4],
          [10, 6],
        ],
        col,
        '#FFD60A',
        2,
      );
      ctx.restore();
    } else if (biomeId === 'canyon') {
      ctx.save();
      ctx.translate(px, py);
      drawRisoPoly(
        ctx,
        [
          [0, -13],
          [9, 0],
          [0, 10],
          [-9, 0],
        ],
        col,
        '#141124',
        2,
      );
      ctx.restore();
    } else {
      const tw = 0.85 + Math.sin(time * 4 + i) * 0.2;
      drawComicBurst(ctx, px, py, 4, 13 * tw, 4.5 * tw, col, '#FF3B6B');
    }
  }

  // Print registration crosshairs in the 4 outer corners
  const regColor = biomeId === 'citadel' ? '#00D4C8' : '#FFF8EC';
  drawRegistrationMark(ctx, 26, 26, regColor);
  drawRegistrationMark(ctx, CANVAS_W - 26, 26, regColor);
  drawRegistrationMark(ctx, 26, CANVAS_H - 26, regColor);
  drawRegistrationMark(ctx, CANVAS_W - 26, CANVAS_H - 26, regColor);

  // 2. Bold Comic Panel Frame (hard offset drop shadow + thick ink border)
  ctx.fillStyle = INK_COLOR;
  roundRectPath(
    ctx,
    ARENA.x - 8,
    ARENA.y - 8,
    ARENA.w + 26,
    ARENA.h + 26,
    8,
  );
  ctx.fill();

  roundRectPath(
    ctx,
    ARENA.x - 14,
    ARENA.y - 14,
    ARENA.w + 28,
    ARENA.h + 28,
    8,
  );
  ctx.fillStyle = palette.fenceInner;
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = INK_COLOR;
  ctx.stroke();

  // 3. Playable Comic Paper Arena Floor (clipped)
  ctx.save();
  roundRectPath(ctx, ARENA.x, ARENA.y, ARENA.w, ARENA.h, 4);
  ctx.clip();

  ctx.fillStyle = palette.floorA;
  ctx.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);

  // Subtle print grid + halftone checkerboard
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

  // Ben-Day halftone corner accents on floor
  const htFloor = getHalftonePattern(ctx, palette.floorLine, 12, 2.0);
  if (htFloor) {
    ctx.fillStyle = htFloor;
    ctx.fillRect(ARENA.x, ARENA.y, 120, 120);
    ctx.fillRect(ARENA.x + ARENA.w - 120, ARENA.y + ARENA.h - 120, 120, 120);
  }

  // Graphic geometric center emblem
  const cx = ARENA.x + ARENA.w / 2;
  const cy = ARENA.y + ARENA.h / 2;
  ctx.strokeStyle = palette.floorLine;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 98, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx - 125, cy);
  ctx.lineTo(cx + 125, cy);
  ctx.moveTo(cx, cy - 125);
  ctx.lineTo(cx, cy + 125);
  ctx.stroke();

  ctx.beginPath();
  ctx.rect(cx - 42, cy - 42, 84, 84);
  ctx.stroke();

  // Tactile paper grain over floor
  const grain = getPaperGrainPattern(ctx);
  if (grain) {
    ctx.fillStyle = grain;
    ctx.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
  }

  // Wave 1 high-contrast comic ribbon tutorial
  if (state && state.phase === 'wave' && state.wave === 1 && state.tutorial.hintAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = state.tutorial.hintAlpha * 0.92;
    ctx.font = '700 14px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    const steerLabel =
      state.controlMode === 'mouse'
        ? 'YÖN: FARE / SÜRÜKLE  •  ATILMA: TIKLA / BOŞLUK'
        : 'YÖN: SÜRÜKLE / A-D / ◀ ▶  •  ATILMA: BOŞLUK';
    const tw = ctx.measureText(steerLabel).width + 26;
    roundRectPath(ctx, cx - tw / 2, ARENA.y + ARENA.h - 42, tw, 28, 4);
    ctx.fillStyle = INK_COLOR;
    ctx.fill();
    ctx.fillStyle = '#FFF8EC';
    ctx.fillText(steerLabel, cx, ARENA.y + ARENA.h - 23);
    ctx.restore();
  }

  ctx.restore();

  // Crisp inner comic-panel border
  roundRectPath(ctx, ARENA.x, ARENA.y, ARENA.w, ARENA.h, 4);
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK_COLOR;
  ctx.stroke();

  // Corner print rivets
  const corners = [
    [ARENA.x - 6, ARENA.y - 6],
    [ARENA.x + ARENA.w + 6, ARENA.y - 6],
    [ARENA.x - 6, ARENA.y + ARENA.h + 6],
    [ARENA.x + ARENA.w + 6, ARENA.y + ARENA.h + 6],
  ];
  for (const [rx, ry] of corners) {
    drawRisoCircle(ctx, rx, ry, 8, '#FFF8EC', '#FF3B6B', 2.5);
  }
}
