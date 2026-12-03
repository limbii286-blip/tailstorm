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
 * Draws a Risograph circle with off-register neon print shadow, Ben-Day halftone shading,
 * and crisp midnight-indigo ink outline.
 */
export function drawRisoCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
  offsetColor = '#00D4C8',
  lineWidth = 2.6,
  stroke = INK_COLOR,
): void {
  // Off-register riso misprint shadow
  if (offsetColor) {
    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.arc(x + 2.4, y + 2.0, r, 0, Math.PI * 2);
    ctx.fillStyle = offsetColor;
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.clip();

  // Halftone Ben-Day dot shadow on bottom-right
  const ht = getHalftonePattern(ctx, 'rgba(20, 17, 36, 0.22)', 6, 1.35);
  if (ht) {
    ctx.fillStyle = ht;
    ctx.beginPath();
    ctx.arc(x + r * 0.36, y + r * 0.42, r * 0.92, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp comic paper highlight slice
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.34, y - r * 0.36, r * 0.32, r * 0.14, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (lineWidth > 0) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

/**
 * Draws an angular polygon with Risograph off-register print shadow, halftone shading,
 * and crisp ink outline.
 */
export function drawRisoPoly(
  ctx: CanvasRenderingContext2D,
  points: readonly [number, number][],
  fill: string,
  offsetColor = '#00D4C8',
  lineWidth = 2.5,
  stroke = INK_COLOR,
): void {
  if (points.length < 3) return;

  const trace = (ox: number, oy: number) => {
    ctx.beginPath();
    ctx.moveTo(points[0][0] + ox, points[0][1] + oy);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i][0] + ox, points[i][1] + oy);
    }
    ctx.closePath();
  };

  if (offsetColor) {
    ctx.save();
    ctx.globalAlpha = 0.72;
    trace(2.5, 2.0);
    ctx.fillStyle = offsetColor;
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  trace(0, 0);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.clip();

  const ht = getHalftonePattern(ctx, 'rgba(20, 17, 36, 0.2)', 6, 1.3);
  if (ht) {
    ctx.fillStyle = ht;
    ctx.fillRect(-120, 2, 240, 120);
  }
  ctx.restore();

  if (lineWidth > 0) {
    trace(0, 0);
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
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
