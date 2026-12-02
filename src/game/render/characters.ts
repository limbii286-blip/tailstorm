import { INK_COLOR } from '../constants';
import { getHeroDef } from '../data/heroes';
import { drawCelCircle, drawCircleOutline, drawGlowCircle, drawStar } from './palette';

export interface DrawHeroOptions {
  x: number;
  y: number;
  angle: number;
  radius?: number;
  tier?: 1 | 2 | 3;
  animPhase?: number;
  attackAnim?: number;
  flash?: boolean;
  isHead?: boolean;
  hasShield?: boolean;
  showShadow?: boolean;
}

/**
 * Draws any of the 12 original Tailstorm heroes with cel-shaded cartoon silhouettes,
 * rosy cheeks, expressive eyes, and Tier 2/3 badges.
 */
export function drawHero(
  ctx: CanvasRenderingContext2D,
  defId: string,
  opts: DrawHeroOptions,
): void {
  const def = getHeroDef(defId);
  const r = opts.radius ?? 16;
  const tier = opts.tier ?? 1;
  const phase = opts.animPhase ?? 0;
  const atk = opts.attackAnim ?? 0;
  const bob = Math.sin(phase) * 0.06 + (atk > 0 ? Math.sin(atk * 18) * 0.14 : 0);

  ctx.save();
  ctx.translate(opts.x, opts.y);

  // Ground shadow
  if (opts.showShadow !== false) {
    ctx.fillStyle = 'rgba(20, 15, 30, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.82, r * 0.95, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tier 2 / Tier 3 subtle aura
  if (tier === 2 && !opts.flash) {
    drawGlowCircle(ctx, 0, 0, r + 9, '#E2E8F0', 0.32);
  } else if (tier === 3 && !opts.flash) {
    drawGlowCircle(ctx, 0, 0, r + 12, '#FFE066', 0.42);
  }

  // Head indicator ring
  if (opts.isHead) {
    ctx.beginPath();
    ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 224, 102, 0.9)';
    ctx.lineWidth = 2.6;
    ctx.stroke();
  }

  // Squash & stretch
  ctx.scale(1 + bob, 1 - bob);

  const bodyFill = opts.flash ? '#FFFFFF' : def.primaryColor;
  const secFill = opts.flash ? '#FFFFFF' : def.secondaryColor;
  const accFill = opts.flash ? '#FFFFFF' : def.accentColor;

  // Unique back silhouette per hero
  switch (def.id) {
    case 'bramble': {
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + phase * 0.12;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a - 0.24) * r * 0.72, Math.sin(a - 0.24) * r * 0.72);
        ctx.lineTo(Math.cos(a) * (r + 5.5), Math.sin(a) * (r + 5.5));
        ctx.lineTo(Math.cos(a + 0.24) * r * 0.72, Math.sin(a + 0.24) * r * 0.72);
        ctx.closePath();
        ctx.fillStyle = secFill;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK_COLOR;
        ctx.stroke();
      }
      break;
    }
    case 'pip':
    case 'kestrel': {
      const flap = Math.sin(phase * 1.4) * 0.18;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(side * (r * 0.88), 2, r * 0.52, r * 0.3, side * (0.4 + flap), 0, Math.PI * 2);
        ctx.fillStyle = secFill;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK_COLOR;
        ctx.stroke();
      }
      break;
    }
    case 'ember': {
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * r * 0.22, -r * 0.62);
        ctx.lineTo(side * r * 0.88, -r * 1.28);
        ctx.lineTo(side * r * 0.88, -r * 0.32);
        ctx.closePath();
        ctx.fillStyle = secFill;
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK_COLOR;
        ctx.stroke();

        // Inner ear tuft
        ctx.beginPath();
        ctx.moveTo(side * r * 0.4, -r * 0.62);
        ctx.lineTo(side * r * 0.75, -r * 1.05);
        ctx.lineTo(side * r * 0.75, -r * 0.44);
        ctx.closePath();
        ctx.fillStyle = accFill;
        ctx.fill();
      }
      break;
    }
    case 'pebble':
    case 'tumble': {
      drawCelCircle(ctx, 0, 0, r + 3, secFill, 2.6);
      break;
    }
    case 'solara': {
      drawStar(ctx, 0, 0, 12, r + 6, r * 0.82, secFill, INK_COLOR, 2);
      break;
    }
    case 'zephyra': {
      // Dragon wings + horns
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(side * (r * 0.92), 1, r * 0.45, r * 0.25, side * 0.35, 0, Math.PI * 2);
        ctx.fillStyle = secFill;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK_COLOR;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(side * r * 0.28, -r * 0.75);
        ctx.lineTo(side * r * 0.76, -r * 1.32);
        ctx.lineTo(side * r * 0.65, -r * 0.55);
        ctx.closePath();
        ctx.fillStyle = accFill;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK_COLOR;
        ctx.stroke();
      }
      break;
    }
  }

  // Main plump cel-shaded body
  if (opts.flash) {
    drawCircleOutline(ctx, 0, 0, r, '#FFFFFF', 2.6);
  } else {
    drawCelCircle(ctx, 0, 0, r, bodyFill, 2.6);
  }

  // Top hats / caps / crests
  if (def.id === 'ember') {
    // Classic pointy wizard hat with golden band
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.56, r * 0.92, r * 0.22, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#4C1D95';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = INK_COLOR;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-r * 0.56, -r * 0.58);
    ctx.lineTo(0, -r * 1.48);
    ctx.lineTo(r * 0.56, -r * 0.58);
    ctx.closePath();
    ctx.fillStyle = '#5B21B6';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = INK_COLOR;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-r * 0.44, -r * 0.72);
    ctx.lineTo(r * 0.44, -r * 0.72);
    ctx.strokeStyle = accFill;
    ctx.lineWidth = 3;
    ctx.stroke();
  } else if (def.id === 'bramble') {
    // Golden knight helmet plume crest
    ctx.beginPath();
    ctx.arc(0, -r * 0.85, r * 0.34, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = accFill;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK_COLOR;
    ctx.stroke();
  } else if (def.id === 'clover') {
    ctx.beginPath();
    ctx.arc(0, -r * 0.24, r * 1.08, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = secFill;
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = INK_COLOR;
    ctx.stroke();
    drawCircleOutline(ctx, -r * 0.44, -r * 0.65, r * 0.16, accFill, 1.2);
    drawCircleOutline(ctx, r * 0.42, -r * 0.68, r * 0.14, accFill, 1.2);
    // White-green healing cross badge on cap
    const cy = -r * 0.76;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-r * 0.22, cy - r * 0.08, r * 0.44, r * 0.16);
    ctx.fillRect(-r * 0.08, cy - r * 0.22, r * 0.16, r * 0.44);
  } else if (def.id === 'nimbus') {
    drawCelCircle(ctx, -r * 0.45, -r * 0.65, r * 0.42, '#FFFFFF', 2);
    drawCelCircle(ctx, r * 0.42, -r * 0.62, r * 0.4, '#FFFFFF', 2);
    drawCelCircle(ctx, 0, -r * 0.82, r * 0.48, '#FFFFFF', 2);
  } else if (def.id === 'glint') {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * r * 0.28, -r * 0.75);
      ctx.lineTo(side * r * 0.88, -r * 1.15);
      ctx.lineTo(side * r * 0.66, -r * 0.45);
      ctx.closePath();
      ctx.fillStyle = secFill;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK_COLOR;
      ctx.stroke();
    }
  } else if (def.id === 'sizzle') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.28, -r * 0.78);
    ctx.lineTo(0, -r * 1.38);
    ctx.lineTo(r * 0.3, -r * 0.78);
    ctx.closePath();
    ctx.fillStyle = accFill;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK_COLOR;
    ctx.stroke();
  }

  // Expressive eyes + rosy cheeks looking along facing angle
  const lookX = Math.cos(opts.angle) * (r * 0.22);
  const lookY = Math.sin(opts.angle) * (r * 0.16);
  const eyeSpread = r * 0.33;
  const eyeR = Math.max(2.6, r * 0.21);

  if (!opts.flash) {
    ctx.fillStyle = 'rgba(255, 110, 140, 0.42)';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(lookX + side * (eyeSpread + r * 0.12), lookY + r * 0.18, r * 0.16, r * 0.09, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (const side of [-1, 1]) {
    const ex = lookX + side * eyeSpread;
    const ey = lookY - r * 0.06;
    ctx.beginPath();
    ctx.arc(ex, ey, eyeR, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = INK_COLOR;
    ctx.stroke();

    const px = ex + Math.cos(opts.angle) * 1.1;
    const py = ey + Math.sin(opts.angle) * 1.1;
    ctx.beginPath();
    ctx.arc(px, py, eyeR * 0.56, 0, Math.PI * 2);
    ctx.fillStyle = INK_COLOR;
    ctx.fill();

    // Eye catchlight sparkle
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(px - eyeR * 0.18, py - eyeR * 0.18, Math.max(0.8, eyeR * 0.22), 0, Math.PI * 2);
    ctx.fill();
  }

  // Cute beak for Pip / Kestrel
  if (def.id === 'pip' || def.id === 'kestrel') {
    ctx.beginPath();
    ctx.moveTo(lookX - r * 0.14, lookY + r * 0.1);
    ctx.lineTo(lookX + r * 0.14, lookY + r * 0.1);
    ctx.lineTo(lookX, lookY + r * 0.34);
    ctx.closePath();
    ctx.fillStyle = '#FB923C';
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = INK_COLOR;
    ctx.stroke();
  }

  // Vanguard Golden Shield bubble
  if (opts.hasShield) {
    ctx.beginPath();
    ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
    ctx.strokeStyle = '#60A5FA';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = 'rgba(96, 165, 250, 0.2)';
    ctx.fill();
  }

  // Tier 2 / Tier 3 star badge above hero
  if (tier === 2) {
    drawStar(ctx, 0, -r - 7, 5, 6.8, 3.2, '#E2E8F0', INK_COLOR, 1.6);
  } else if (tier === 3) {
    drawStar(ctx, 0, -r - 8, 5, 8.6, 4.0, '#FFE066', INK_COLOR, 1.8);
  }

  ctx.restore();
}
