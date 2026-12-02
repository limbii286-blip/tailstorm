import { INK_COLOR } from '../constants';
import { getHeroDef } from '../data/heroes';
import { drawCircleOutline, drawStar } from './palette';

export interface DrawHeroOptions {
  x: number;
  y: number;
  angle: number;
  radius?: number;
  tier?: 1 | 2 | 3;
  animPhase?: number;
  flash?: boolean;
  isHead?: boolean;
  hasShield?: boolean;
  showShadow?: boolean;
}

/**
 * Draws any of the 12 original Tailstorm heroes with expressive cartoon silhouettes.
 * Used both on the live arena canvas and for portrait canvases in Shop & HUD.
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
  const bob = Math.sin(phase) * 0.06;

  ctx.save();
  ctx.translate(opts.x, opts.y);

  // Ground shadow
  if (opts.showShadow !== false) {
    ctx.fillStyle = 'rgba(20, 15, 30, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.78, r * 0.92, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head indicator ring
  if (opts.isHead) {
    ctx.beginPath();
    ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 224, 102, 0.85)';
    ctx.lineWidth = 2.5;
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
      // Spiky hedgehog back
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + phase * 0.15;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a - 0.25) * r * 0.7, Math.sin(a - 0.25) * r * 0.7);
        ctx.lineTo(Math.cos(a) * (r + 5), Math.sin(a) * (r + 5));
        ctx.lineTo(Math.cos(a + 0.25) * r * 0.7, Math.sin(a + 0.25) * r * 0.7);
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
      // Feathered side wings
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(side * (r * 0.85), 2, r * 0.48, r * 0.28, side * 0.4, 0, Math.PI * 2);
        ctx.fillStyle = secFill;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK_COLOR;
        ctx.stroke();
      }
      break;
    }
    case 'ember': {
      // Fox ears
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * r * 0.25, -r * 0.65);
        ctx.lineTo(side * r * 0.85, -r * 1.25);
        ctx.lineTo(side * r * 0.85, -r * 0.35);
        ctx.closePath();
        ctx.fillStyle = secFill;
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK_COLOR;
        ctx.stroke();
      }
      break;
    }
    case 'pebble':
    case 'tumble': {
      // Outer shell ring
      drawCircleOutline(ctx, 0, 0, r + 2.5, secFill, 2.5);
      break;
    }
    case 'solara': {
      // Sunburst mane
      drawStar(ctx, 0, 0, 10, r + 5, r * 0.82, secFill, INK_COLOR, 2);
      break;
    }
    case 'zephyra': {
      // Dragon horns
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * r * 0.3, -r * 0.75);
        ctx.lineTo(side * r * 0.75, -r * 1.3);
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

  // Main round body
  drawCircleOutline(ctx, 0, 0, r, bodyFill, 2.6);

  // Cute highlight
  if (!opts.flash) {
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.28, -r * 0.32, r * 0.36, r * 0.2, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Top hats / caps / crests
  if (def.id === 'clover') {
    // Spotted mushroom cap
    ctx.beginPath();
    ctx.arc(0, -r * 0.25, r * 1.05, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = secFill;
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = INK_COLOR;
    ctx.stroke();
    drawCircleOutline(ctx, -r * 0.4, -r * 0.65, 3, accFill, 1.2);
    drawCircleOutline(ctx, r * 0.35, -r * 0.72, 2.6, accFill, 1.2);
  } else if (def.id === 'nimbus') {
    // Puffy cloud tuft
    drawCircleOutline(ctx, -r * 0.45, -r * 0.65, r * 0.42, '#FFFFFF', 2);
    drawCircleOutline(ctx, r * 0.42, -r * 0.62, r * 0.4, '#FFFFFF', 2);
    drawCircleOutline(ctx, 0, -r * 0.8, r * 0.48, '#FFFFFF', 2);
  } else if (def.id === 'glint') {
    // Owl ear tufts
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * r * 0.3, -r * 0.75);
      ctx.lineTo(side * r * 0.85, -r * 1.12);
      ctx.lineTo(side * r * 0.65, -r * 0.45);
      ctx.closePath();
      ctx.fillStyle = secFill;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK_COLOR;
      ctx.stroke();
    }
  } else if (def.id === 'sizzle') {
    // Flame crest
    ctx.beginPath();
    ctx.moveTo(-4, -r * 0.8);
    ctx.lineTo(0, -r * 1.35);
    ctx.lineTo(5, -r * 0.8);
    ctx.closePath();
    ctx.fillStyle = accFill;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK_COLOR;
    ctx.stroke();
  }

  // Expressive eyes looking along facing angle
  const lookX = Math.cos(opts.angle) * (r * 0.22);
  const lookY = Math.sin(opts.angle) * (r * 0.16);
  const eyeSpread = r * 0.32;
  const eyeR = Math.max(2.6, r * 0.2);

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

    ctx.beginPath();
    ctx.arc(ex + Math.cos(opts.angle) * 1.1, ey + Math.sin(opts.angle) * 1.1, eyeR * 0.55, 0, Math.PI * 2);
    ctx.fillStyle = INK_COLOR;
    ctx.fill();
  }

  // Vanguard Golden Shield bubble
  if (opts.hasShield) {
    ctx.beginPath();
    ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
    ctx.strokeStyle = '#60A5FA';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = 'rgba(96, 165, 250, 0.18)';
    ctx.fill();
  }

  // Tier 2 / Tier 3 star badge above hero
  if (tier === 2) {
    drawStar(ctx, 0, -r - 7, 5, 6.5, 3, '#E2E8F0', INK_COLOR, 1.6);
  } else if (tier === 3) {
    drawStar(ctx, 0, -r - 8, 5, 8.2, 3.8, '#FFE066', INK_COLOR, 1.8);
  }

  ctx.restore();
}
