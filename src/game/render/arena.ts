import { ARENA, BIOMES, CANVAS_H, CANVAS_W, INK_COLOR } from '../constants';
import type { BiomeId, RunState } from '../types';
import { getPaperGrainPattern, roundRectPath } from './palette';

function drawPaperLantern(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  glowColor: string,
  bodyColor: string,
  time: number,
  phase: number,
): void {
  const sway = Math.sin(time * 2.1 + phase) * 2.5;
  const lx = x + sway;
  const ly = y;

  ctx.save();
  // Warm radial lantern light pool
  const grad = ctx.createRadialGradient(lx, ly, 4, lx, ly, 62);
  grad.addColorStop(0, glowColor);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(lx, ly, 62, 0, Math.PI * 2);
  ctx.fill();

  // Lantern body (oval chochin)
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.ellipse(lx, ly, 12, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = INK_COLOR;
  ctx.stroke();

  // Inner bright candle core
  ctx.fillStyle = 'rgba(255, 243, 196, 0.78)';
  ctx.beginPath();
  ctx.ellipse(lx, ly, 5.5, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rib lines
  ctx.strokeStyle = 'rgba(14, 11, 26, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(lx - 11, ly - 5);
  ctx.lineTo(lx + 11, ly - 5);
  ctx.moveTo(lx - 11, ly + 5);
  ctx.lineTo(lx + 11, ly + 5);
  ctx.stroke();

  // Top & bottom lacquer caps
  ctx.fillStyle = '#141124';
  ctx.fillRect(lx - 6, ly - 17, 12, 3.5);
  ctx.fillRect(lx - 5, ly + 14, 10, 3.5);

  // Gold tassel
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(lx, ly + 17.5);
  ctx.lineTo(lx + sway * 0.5, ly + 25);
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

  // 1. Deep night sky / temple courtyard outer backdrop
  ctx.fillStyle = palette.outerBg;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Subtle moonlight gradient behind temple courtyard
  const moonGrad = ctx.createRadialGradient(
    CANVAS_W * 0.5,
    CANVAS_H * 0.48,
    80,
    CANVAS_W * 0.5,
    CANVAS_H * 0.5,
    620,
  );
  moonGrad.addColorStop(0, palette.outerAccent);
  moonGrad.addColorStop(1, palette.outerBg);
  ctx.fillStyle = moonGrad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Subtle decorative temple eaves / roof beams outside arena
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 224, 166, 0.06)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const x = 60 + i * 92;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, ARENA.y - 18);
    ctx.moveTo(x, ARENA.y + ARENA.h + 18);
    ctx.lineTo(x, CANVAS_H);
    ctx.stroke();
  }
  ctx.restore();

  // 2. Lacquered Torii Wood Courtyard Border
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = palette.fenceOuter;
  roundRectPath(ctx, ARENA.x - 14, ARENA.y - 14, ARENA.w + 28, ARENA.h + 28, 12);
  ctx.fill();
  ctx.restore();

  roundRectPath(ctx, ARENA.x - 9, ARENA.y - 9, ARENA.w + 18, ARENA.h + 18, 9);
  ctx.fillStyle = palette.fenceInner;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK_COLOR;
  ctx.stroke();

  // 3. Playable Night Temple Stone Courtyard (clipped)
  ctx.save();
  roundRectPath(ctx, ARENA.x, ARENA.y, ARENA.w, ARENA.h, 6);
  ctx.clip();

  ctx.fillStyle = palette.floorA;
  ctx.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);

  // Handcrafted stone courtyard flagstones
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

  // Soft warm central spirit glow on courtyard floor
  const cx = ARENA.x + ARENA.w / 2;
  const cy = ARENA.y + ARENA.h / 2;
  const centerGlow = ctx.createRadialGradient(cx, cy, 20, cx, cy, 340);
  centerGlow.addColorStop(0, palette.lanternGlow);
  centerGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = centerGlow;
  ctx.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);

  // Sacred Enso (Ink Brush Circle) & Temple Crest in center
  ctx.save();
  ctx.strokeStyle = palette.floorLine;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, 108, 0.35, Math.PI * 2 - 0.15);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 86, 0, Math.PI * 2);
  ctx.stroke();

  // Four cardinal spirit diamonds
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2;
    const dx = cx + Math.cos(a) * 108;
    const dy = cy + Math.sin(a) * 108;
    ctx.fillStyle = palette.floorLine;
    ctx.beginPath();
    ctx.moveTo(dx, dy - 7);
    ctx.lineTo(dx + 7, dy);
    ctx.lineTo(dx, dy + 7);
    ctx.lineTo(dx - 7, dy);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Drifting Sakura Petals / Spirit Embers across the courtyard
  ctx.save();
  for (let i = 0; i < 18; i++) {
    const px = ARENA.x + ((i * 137 + time * (16 + (i % 4) * 6)) % ARENA.w);
    const py =
      ARENA.y +
      ((i * 89 + time * (9 + (i % 3) * 4) + Math.sin(time * 1.6 + i) * 18) % ARENA.h);
    const rot = time * 1.4 + i * 0.9;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    ctx.globalAlpha = 0.28 + (i % 3) * 0.1;
    ctx.fillStyle = palette.petalColor;
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.5, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Subtle washi paper texture over courtyard
  const grain = getPaperGrainPattern(ctx);
  if (grain) {
    ctx.fillStyle = grain;
    ctx.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
  }

  // Wave 1 clean onboarding ribbon
  if (state && state.phase === 'wave' && state.wave === 1 && state.tutorial.hintAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = state.tutorial.hintAlpha * 0.9;
    ctx.font = '700 13px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    const steerLabel =
      state.controlMode === 'mouse'
        ? 'YÖN: FARE  •  ATILMA: TIKLA / BOŞLUK  •  ULTİ: Q / SAĞ TIK'
        : 'YÖN: A / D  •  ATILMA: BOŞLUK  •  ULTİ: Q / SAĞ TIK';
    const tw = ctx.measureText(steerLabel).width + 28;
    roundRectPath(ctx, cx - tw / 2, ARENA.y + ARENA.h - 42, tw, 28, 999);
    ctx.fillStyle = 'rgba(11, 14, 24, 0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#fde68a';
    ctx.fillText(steerLabel, cx, ARENA.y + ARENA.h - 24);
    ctx.restore();
  }

  ctx.restore();

  // Inner dark lacquer frame
  roundRectPath(ctx, ARENA.x, ARENA.y, ARENA.w, ARENA.h, 6);
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK_COLOR;
  ctx.stroke();

  // 4 Glowing Festival Paper Lanterns on the 4 temple corners!
  const lanternBody =
    biomeId === 'cove'
      ? '#00d4c8'
      : biomeId === 'citadel'
        ? '#c084fc'
        : '#ff4d5a';
  drawPaperLantern(ctx, ARENA.x - 14, ARENA.y - 4, palette.lanternGlow, lanternBody, time, 0);
  drawPaperLantern(ctx, ARENA.x + ARENA.w + 14, ARENA.y - 4, palette.lanternGlow, lanternBody, time, 1.5);
  drawPaperLantern(ctx, ARENA.x - 14, ARENA.y + ARENA.h + 2, palette.lanternGlow, lanternBody, time, 3.0);
  drawPaperLantern(ctx, ARENA.x + ARENA.w + 14, ARENA.y + ARENA.h + 2, palette.lanternGlow, lanternBody, time, 4.5);
}
