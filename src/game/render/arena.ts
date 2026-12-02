import { ARENA, BIOMES, CANVAS_H, CANVAS_W, INK_COLOR } from '../constants';
import type { BiomeId, RunState } from '../types';
import { roundRectPath } from './palette';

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

  // Subtle decorative outer stripes/blobs
  ctx.fillStyle = palette.outerAccent;
  for (let i = 0; i < 16; i++) {
    const px = ((i * 173) % CANVAS_W);
    const py = ((i * 97) % CANVAS_H);
    const r = 24 + (i % 4) * 14;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Outer scenic props around the arena border
  for (let i = 0; i < 18; i++) {
    const t = i / 18;
    const ang = t * Math.PI * 2;
    const px = CANVAS_W / 2 + Math.cos(ang) * 525;
    const py = CANVAS_H / 2 + Math.sin(ang) * 320;
    const sway = Math.sin(time * 2 + i) * 3;
    const col = palette.decorColors[i % palette.decorColors.length];
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(px + sway, py, 8 + (i % 3) * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK_COLOR;
    ctx.stroke();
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

  // Center arena emblem
  ctx.strokeStyle = palette.floorLine;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(ARENA.x + ARENA.w / 2, ARENA.y + ARENA.h / 2, 92, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(ARENA.x + ARENA.w / 2, ARENA.y + ARENA.h / 2, 16, 0, Math.PI * 2);
  ctx.stroke();

  // Gentle Wave 1 floor chalk tutorial
  if (state && state.phase === 'wave' && state.wave === 1 && state.tutorial.hintAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = state.tutorial.hintAlpha * 0.72;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 17px Nunito, sans-serif';
    ctx.textAlign = 'center';
    const steerLabel =
      state.controlMode === 'mouse'
        ? 'MOVE MOUSE to Steer  •  CLICK / SPACE to Dash'
        : 'A / D or ◀ / ▶ to Steer  •  SPACE to Dash  •  M for Mouse';
    ctx.fillText(steerLabel, ARENA.x + ARENA.w / 2, ARENA.y + ARENA.h - 28);
    ctx.restore();
  }

  ctx.restore();

  // Crisp inner arena border
  roundRectPath(ctx, ARENA.x, ARENA.y, ARENA.w, ARENA.h, ARENA.radius);
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = INK_COLOR;
  ctx.stroke();

  // Corner posts
  const corners = [
    [ARENA.x - 4, ARENA.y - 4],
    [ARENA.x + ARENA.w + 4, ARENA.y - 4],
    [ARENA.x - 4, ARENA.y + ARENA.h + 4],
    [ARENA.x + ARENA.w + 4, ARENA.y + ARENA.h + 4],
  ];
  for (const [cx, cy] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fillStyle = palette.fenceInner;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK_COLOR;
    ctx.stroke();
  }
}
