import { INK_COLOR } from '../constants';

const patternCache = new Map<string, CanvasPattern | null>();

function makePattern(
  ctx: CanvasRenderingContext2D,
  key: string,
  size: number,
  draw: (pctx: CanvasRenderingContext2D) => void,
): CanvasPattern | null {
  if (patternCache.has(key)) return patternCache.get(key) ?? null;
  if (typeof document === 'undefined') return null;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const pctx = off.getContext('2d');
  if (!pctx) return null;
  draw(pctx);
  const pat = ctx.createPattern(off, 'repeat');
  patternCache.set(key, pat);
  return pat;
}

export function getHalftonePattern(
  ctx: CanvasRenderingContext2D,
  color = 'rgba(20, 17, 36, 0.24)',
  size = 8,
  dotR = 1.6,
): CanvasPattern | null {
  return makePattern(ctx, `halftone:${color}:${size}:${dotR}`, size, (pctx) => {
    pctx.fillStyle = color;
    pctx.beginPath();
    pctx.arc(size * 0.25, size * 0.25, dotR, 0, Math.PI * 2);
    pctx.arc(size * 0.75, size * 0.75, dotR, 0, Math.PI * 2);
    pctx.fill();
  });
}

export function getPaperGrainPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  return makePattern(ctx, 'paper_grain_v1', 64, (pctx) => {
    for (let i = 0; i < 90; i++) {
      const x = (i * 37) % 64;
      const y = (i * 53) % 64;
      pctx.fillStyle = i % 2 === 0 ? 'rgba(20, 17, 36, 0.045)' : 'rgba(255, 255, 255, 0.05)';
      pctx.fillRect(x, y, 1.5, 1.5);
    }
  });
}

export function getHatchPattern(
  ctx: CanvasRenderingContext2D,
  color = 'rgba(20, 17, 36, 0.16)',
): CanvasPattern | null {
  return makePattern(ctx, `hatch:${color}`, 12, (pctx) => {
    pctx.strokeStyle = color;
    pctx.lineWidth = 2;
    pctx.beginPath();
    pctx.moveTo(-2, 12);
    pctx.lineTo(12, -2);
    pctx.moveTo(4, 14);
    pctx.lineTo(14, 4);
    pctx.stroke();
  });
}

export function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function drawCircleOutline(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
  lineWidth = 2.6,
  stroke = INK_COLOR,
): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (lineWidth > 0) {
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

/**
 * Draws a plump Kawaii flat-vector circle with soft bottom crescent shade,
 * crisp white pill highlight, and thick rounded outline.
 */
export function drawKawaiiCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
  lineWidth = 2.8,
  stroke = INK_COLOR,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.clip();

  // Soft warm shadow crescent on bottom-right
  ctx.fillStyle = 'rgba(43, 36, 64, 0.11)';
  ctx.beginPath();
  ctx.arc(x + r * 0.22, y + r * 0.28, r * 0.96, 0, Math.PI * 2);
  ctx.fill();

  // Re-fill upper-left body so crescent remains clean
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x - r * 0.1, y - r * 0.14, r * 0.92, 0, Math.PI * 2);
  ctx.fill();

  // Glossy kawaii pill highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.34, y - r * 0.36, r * 0.28, r * 0.13, -0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (lineWidth > 0) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

/**
 * Draws a clean Kawaii flat-vector polygon with rounded joins and soft highlight.
 */
export function drawKawaiiPoly(
  ctx: CanvasRenderingContext2D,
  points: readonly [number, number][],
  fill: string,
  lineWidth = 2.6,
  stroke = INK_COLOR,
): void {
  if (points.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i][0], points[i][1]);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (lineWidth > 0) {
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

/**
 * Compatibility wrapper: renders circles in clean Kawaii flat-vector style.
 */
export function drawRisoCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
  _offsetColor = '',
  lineWidth = 2.6,
  stroke = INK_COLOR,
): void {
  drawKawaiiCircle(ctx, x, y, r, fill, lineWidth, stroke);
}

/**
 * Compatibility wrapper: renders polygons in clean Kawaii flat-vector style.
 */
export function drawRisoPoly(
  ctx: CanvasRenderingContext2D,
  points: readonly [number, number][],
  fill: string,
  _offsetColor = '',
  lineWidth = 2.5,
  stroke = INK_COLOR,
): void {
  drawKawaiiPoly(ctx, points, fill, lineWidth, stroke);
}

export function drawCelCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
  lineWidth = 2.6,
  stroke = INK_COLOR,
): void {
  drawRisoCircle(ctx, x, y, r, fill, '#00D4C8', lineWidth, stroke);
}

export function drawGlowCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  alpha = 0.28,
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  const grad = ctx.createRadialGradient(x, y, r * 0.15, x, y, r);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerR: number,
  innerR: number,
  fill: string,
  stroke = INK_COLOR,
  lineWidth = 1.8,
): void {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (lineWidth > 0) {
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

export function drawComicBurst(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerR: number,
  innerR: number,
  fill: string,
  offsetColor = '#FF3B6B',
): void {
  if (offsetColor) {
    ctx.save();
    ctx.globalAlpha = 0.7;
    drawStar(ctx, cx + 2.5, cy + 2, spikes, outerR, innerR, offsetColor, 'transparent', 0);
    ctx.restore();
  }
  drawStar(ctx, cx, cy, spikes, outerR, innerR, fill, INK_COLOR, 2);
}
