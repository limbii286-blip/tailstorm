import { INK_COLOR } from '../constants';
import { getHeroDef } from '../data/heroes';
import {
  drawCircleOutline,
  drawComicBurst,
  drawRisoCircle,
  drawRisoPoly,
} from './palette';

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
  showWeapon?: boolean;
}

/**
 * Draws any of the 12 Tailstorm classes in bold Risograph Indie Comic Zine style:
 * sharp graphic silhouettes, off-register neon print shadows, halftone shading,
 * and expressive comic eyes/visors.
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

  // Hard comic ink ground shadow
  if (opts.showShadow !== false) {
    ctx.fillStyle = 'rgba(20, 17, 36, 0.32)';
    ctx.beginPath();
    ctx.ellipse(2, r * 0.86, r * 0.92, r * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tier 2 / Tier 3 comic split-print aura
  if (tier === 2 && !opts.flash) {
    ctx.beginPath();
    ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
    ctx.strokeStyle = '#00D4C8';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (tier === 3 && !opts.flash) {
    ctx.save();
    ctx.rotate(phase * 0.25);
    drawComicBurst(ctx, 0, 0, 10, r + 9, r + 3, 'rgba(255, 214, 10, 0.35)', '#FF3B6B');
    ctx.restore();
  }

  // Head indicator bracket
  if (opts.isHead) {
    ctx.beginPath();
    ctx.arc(0, 0, r + 5.5, 0, Math.PI * 2);
    ctx.strokeStyle = '#FFD60A';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  ctx.scale(1 + bob, 1 - bob);

  const bodyFill = opts.flash ? '#FFFFFF' : def.primaryColor;
  const secFill = opts.flash ? '#FFFFFF' : def.secondaryColor;
  const accFill = opts.flash ? '#FFFFFF' : def.accentColor;
  const risoOffset = opts.flash ? '' : '#00D4C8';

  // Sharp graphic class silhouette
  switch (def.id) {
    case 'bramble': {
      // Şövalye: Spiked shoulder crest + angular hexagon knight-helm + gold plume
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + phase * 0.08;
        ctx.save();
        ctx.rotate(a);
        drawRisoPoly(
          ctx,
          [
            [-r * 0.24, -r * 0.72],
            [0, -r * 1.28],
            [r * 0.24, -r * 0.72],
          ],
          secFill,
          '#FF3B6B',
          2,
        );
        ctx.restore();
      }
      drawRisoPoly(
        ctx,
        [
          [-r * 0.65, -r * 0.8],
          [r * 0.65, -r * 0.8],
          [r * 1.02, 0],
          [r * 0.65, r * 0.85],
          [-r * 0.65, r * 0.85],
          [-r * 1.02, 0],
        ],
        bodyFill,
        risoOffset,
        2.6,
      );
      // Gold plume
      drawRisoPoly(
        ctx,
        [
          [-r * 0.28, -r * 0.82],
          [0, -r * 1.32],
          [r * 0.34, -r * 0.82],
        ],
        accFill,
        '#FF3B6B',
        2,
      );
      break;
    }

    case 'pip': {
      // Okçu: Sleek winged diamond cloak + sweeping feather
      for (const side of [-1, 1]) {
        drawRisoPoly(
          ctx,
          [
            [side * r * 0.4, -r * 0.3],
            [side * r * 1.35, -r * 0.15],
            [side * r * 0.95, r * 0.45],
          ],
          secFill,
          '#FFD60A',
          2,
        );
      }
      drawRisoPoly(
        ctx,
        [
          [0, -r * 1.05],
          [r * 0.95, 0],
          [0, r * 0.98],
          [-r * 0.95, 0],
        ],
        bodyFill,
        risoOffset,
        2.6,
      );
      break;
    }

    case 'ember': {
      // Ateş Büyücüsü: Plump body + bold crooked wizard hat with gold band
      drawRisoCircle(ctx, 0, r * 0.12, r * 0.9, bodyFill, '#FFD60A', 2.6);
      // Hat brim
      drawRisoPoly(
        ctx,
        [
          [-r * 1.1, -r * 0.35],
          [r * 1.1, -r * 0.35],
          [r * 0.85, -r * 0.58],
          [-r * 0.85, -r * 0.58],
        ],
        '#2B1B54',
        '#FF3B6B',
        2.2,
      );
      // Crooked pointy cone
      drawRisoPoly(
        ctx,
        [
          [-r * 0.62, -r * 0.54],
          [r * 0.25, -r * 1.48],
          [r * 0.62, -r * 0.54],
        ],
        '#4C1D95',
        '#00D4C8',
        2.4,
      );
      // Gold band
      ctx.fillStyle = accFill;
      ctx.fillRect(-r * 0.54, -r * 0.66, r * 1.08, r * 0.16);
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(-r * 0.54, -r * 0.66, r * 1.08, r * 0.16);
      break;
    }

    case 'pebble': {
      // Buz Muhafızı: Octagonal ice-fortress shield
      drawRisoPoly(
        ctx,
        [
          [-r * 0.45, -r],
          [r * 0.45, -r],
          [r, -r * 0.45],
          [r, r * 0.45],
          [r * 0.45, r],
          [-r * 0.45, r],
          [-r, r * 0.45],
          [-r, -r * 0.45],
        ],
        secFill,
        '#00D4C8',
        2.6,
      );
      drawRisoCircle(ctx, 0, 0, r * 0.72, bodyFill, '', 2.2);
      break;
    }

    case 'clover': {
      // Şifacı: Botanical mushroom-cleric hood + bold healing cross
      drawRisoCircle(ctx, 0, r * 0.08, r * 0.9, bodyFill, risoOffset, 2.5);
      drawRisoPoly(
        ctx,
        [
          [-r * 1.08, -r * 0.15],
          [-r * 0.72, -r * 0.92],
          [0, -r * 1.12],
          [r * 0.72, -r * 0.92],
          [r * 1.08, -r * 0.15],
        ],
        secFill,
        '#FFD60A',
        2.4,
      );
      // Crisp white healing cross sigil
      const cy = -r * 0.65;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-r * 0.24, cy - r * 0.09, r * 0.48, r * 0.18);
      ctx.fillRect(-r * 0.09, cy - r * 0.24, r * 0.18, r * 0.48);
      break;
    }

    case 'sizzle': {
      // Alev Avcısı: Sharp horned flame mask
      drawRisoPoly(
        ctx,
        [
          [-r * 0.35, -r * 0.7],
          [0, -r * 1.4],
          [r * 0.35, -r * 0.7],
        ],
        accFill,
        '#FF3B6B',
        2,
      );
      drawRisoCircle(ctx, 0, 0, r, bodyFill, '#FF3B6B', 2.6);
      break;
    }

    case 'glint': {
      // Keskin Nişancı: Angular horned owl + targeting monocle
      for (const side of [-1, 1]) {
        drawRisoPoly(
          ctx,
          [
            [side * r * 0.25, -r * 0.65],
            [side * r * 0.95, -r * 1.2],
            [side * r * 0.72, -r * 0.35],
          ],
          secFill,
          '#00D4C8',
          2,
        );
      }
      drawRisoPoly(
        ctx,
        [
          [0, -r * 0.92],
          [r * 0.98, 0],
          [0, r],
          [-r * 0.98, 0],
        ],
        bodyFill,
        '#FFD60A',
        2.6,
      );
      break;
    }

    case 'tumble': {
      // Bombacı: Polygonal iron bomb shell + spark fuse
      drawRisoPoly(
        ctx,
        [
          [-r * 0.2, -r * 0.8],
          [r * 0.2, -r * 1.3],
          [r * 0.45, -r * 0.85],
        ],
        '#FFD60A',
        '#FF3B6B',
        1.8,
      );
      drawRisoCircle(ctx, 0, 0, r * 1.04, secFill, '#FF3B6B', 2.6);
      drawRisoCircle(ctx, 0, 0, r * 0.74, bodyFill, '', 2);
      break;
    }

    case 'nimbus': {
      // Fırtına Büyücüsü: Layered graphic cloud + lightning crown
      drawRisoCircle(ctx, -r * 0.48, -r * 0.56, r * 0.44, '#FFFFFF', '#00D4C8', 2);
      drawRisoCircle(ctx, r * 0.48, -r * 0.56, r * 0.44, '#FFFFFF', '#00D4C8', 2);
      drawRisoCircle(ctx, 0, -r * 0.76, r * 0.5, '#FFFFFF', '#FFD60A', 2);
      drawRisoCircle(ctx, 0, r * 0.08, r * 0.92, bodyFill, '#FF3B6B', 2.6);
      break;
    }

    case 'kestrel': {
      // Bumerangçı: Swept razor blades + golden falcon mask
      for (const side of [-1, 1]) {
        drawRisoPoly(
          ctx,
          [
            [side * r * 0.5, -r * 0.2],
            [side * r * 1.42, -r * 0.35],
            [side * r * 1.1, r * 0.45],
          ],
          secFill,
          '#00D4C8',
          2,
        );
      }
      drawRisoCircle(ctx, 0, 0, r, bodyFill, '#FF3B6B', 2.6);
      break;
    }

    case 'solara': {
      // Güneş Büyücüsü: Jagged comic sunburst mane
      drawComicBurst(ctx, 0, 0, 10, r + 6, r * 0.78, secFill, '#FF3B6B');
      drawRisoCircle(ctx, 0, 0, r * 0.88, bodyFill, '#FFD60A', 2.4);
      break;
    }

    case 'phantom': {
      // Suikastçı: Angular ninja cowl + crimson scarf tail
      drawRisoPoly(
        ctx,
        [
          [-r * 0.3, -r * 0.3],
          [-r * 1.35, -r * 0.6],
          [-r * 1.05, r * 0.15],
        ],
        accFill,
        '#00D4C8',
        2,
      );
      drawRisoPoly(
        ctx,
        [
          [0, -r * 1.05],
          [r * 0.95, -r * 0.25],
          [r * 0.72, r * 0.9],
          [-r * 0.72, r * 0.9],
          [-r * 0.95, -r * 0.25],
        ],
        bodyFill,
        '#FF3B6B',
        2.6,
      );
      break;
    }

    case 'wraith': {
      // Hayalet: Tapered spectral cloak + jagged wisps
      drawRisoPoly(
        ctx,
        [
          [0, -r * 1.2],
          [r * 0.95, r * 0.2],
          [r * 0.5, r * 1.0],
          [0, r * 0.72],
          [-r * 0.5, r * 1.0],
          [-r * 0.95, r * 0.2],
        ],
        bodyFill,
        '#00D4C8',
        2.6,
      );
      break;
    }

    case 'nightblade': {
      // Gölge Avcısı: Horned shadow-archer hood
      for (const side of [-1, 1]) {
        drawRisoPoly(
          ctx,
          [
            [side * r * 0.2, -r * 0.6],
            [side * r * 0.95, -r * 1.28],
            [side * r * 0.75, -r * 0.3],
          ],
          accFill,
          '#FF3B6B',
          2,
        );
      }
      drawRisoCircle(ctx, 0, 0, r * 0.95, bodyFill, '#00D4C8', 2.6);
      break;
    }

    case 'puppeteer': {
      // Kukla Ustası: Theatrical mask + wooden control cross on top
      drawRisoCircle(ctx, 0, 0, r * 0.95, bodyFill, '#FFD60A', 2.6);
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.95);
      ctx.lineTo(0, -r * 1.38);
      ctx.moveTo(-r * 0.55, -r * 1.22);
      ctx.lineTo(r * 0.55, -r * 1.22);
      ctx.stroke();
      break;
    }

    case 'beekeeper': {
      // Arı Kovanı: Hexagonal golden hive hood
      drawRisoPoly(
        ctx,
        [
          [-r * 0.55, -r * 0.95],
          [r * 0.55, -r * 0.95],
          [r * 1.05, 0],
          [r * 0.55, r * 0.95],
          [-r * 0.55, r * 0.95],
          [-r * 1.05, 0],
        ],
        bodyFill,
        '#141124',
        2.6,
      );
      ctx.fillStyle = INK_COLOR;
      ctx.fillRect(-r * 0.7, -r * 0.48, r * 1.4, r * 0.16);
      break;
    }

    case 'engineer': {
      // Golem Mühendisi: Riveted brass-cobalt helmet + antenna
      drawRisoPoly(
        ctx,
        [
          [-r * 0.85, -r * 0.75],
          [r * 0.85, -r * 0.75],
          [r, r * 0.85],
          [-r, r * 0.85],
        ],
        bodyFill,
        '#FFD60A',
        2.6,
      );
      drawCircleOutline(ctx, 0, -r * 1.05, 4, accFill, 2);
      break;
    }

    case 'zephyra':
    default: {
      // Yıldırım Şövalyesi: Dragon horns + swept wings
      for (const side of [-1, 1]) {
        drawRisoPoly(
          ctx,
          [
            [side * r * 0.25, -r * 0.7],
            [side * r * 0.85, -r * 1.35],
            [side * r * 0.68, -r * 0.45],
          ],
          accFill,
          '#FF3B6B',
          2,
        );
      }
      drawRisoCircle(ctx, 0, 0, r, bodyFill, '#00D4C8', 2.6);
      break;
    }
  }

  // Sharp Comic Eyes / Visor tracking facing angle
  const lookX = Math.cos(opts.angle) * (r * 0.22);
  const lookY = Math.sin(opts.angle) * (r * 0.16);
  const eyeSpread = r * 0.33;
  const eyeR = Math.max(2.6, r * 0.22);

  for (const side of [-1, 1]) {
    const ex = lookX + side * eyeSpread;
    const ey = lookY - r * 0.02;
    drawCircleOutline(ctx, ex, ey, eyeR, '#FFFFFF', 1.6);

    const px = ex + Math.cos(opts.angle) * 1.2;
    const py = ey + Math.sin(opts.angle) * 1.2;
    ctx.beginPath();
    ctx.arc(px, py, eyeR * 0.54, 0, Math.PI * 2);
    ctx.fillStyle = INK_COLOR;
    ctx.fill();

    // Sharp cyan targeting monocle for Keskin Nişancı
    if (def.id === 'glint' && side === 1) {
      ctx.beginPath();
      ctx.arc(ex, ey, eyeR + 2.4, 0, Math.PI * 2);
      ctx.strokeStyle = '#00D4C8';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  // Vanguard Golden Shield
  if (opts.hasShield) {
    ctx.beginPath();
    ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
    ctx.strokeStyle = '#00D4C8';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = 'rgba(0, 212, 200, 0.16)';
    ctx.fill();
  }

  // Tier 2 / Tier 3 comic star badge
  if (tier === 2) {
    drawComicBurst(ctx, 0, -r - 7, 4, 7.5, 3, '#E2E8F0', '#00D4C8');
  } else if (tier === 3) {
    drawComicBurst(ctx, 0, -r - 8, 5, 9.2, 4, '#FFD60A', '#FF3B6B');
  }

  // Distinct held weapon / gear oriented along facing angle
  if (opts.showWeapon) {
    const recoil = atk > 0 ? Math.sin(atk * 18) * 6 : 0;
    ctx.save();
    ctx.rotate(opts.angle);
    ctx.translate(r * 0.85 + recoil, r * 0.48);

    if (def.id === 'bramble' || def.id === 'zephyra') {
      // Broad comic blade / storm lance
      drawRisoPoly(
        ctx,
        [
          [-3, -2.5],
          [14, 0],
          [-3, 2.5],
        ],
        def.id === 'zephyra' ? '#00D4C8' : '#FFF8EC',
        '#FFD60A',
        2,
      );
    } else if (def.id === 'pip') {
      // Drawn curved bow
      ctx.beginPath();
      ctx.arc(-2, 0, 10, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.strokeStyle = '#FFD60A';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else if (def.id === 'ember' || def.id === 'clover' || def.id === 'nimbus' || def.id === 'solara') {
      // Wizard / Cleric / Solar Staff
      ctx.beginPath();
      ctx.moveTo(-6, 3);
      ctx.lineTo(12, -3);
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = 3.5;
      ctx.stroke();
      drawCircleOutline(ctx, 13, -3.5, 4.5, accFill, 1.8);
    } else if (def.id === 'pebble') {
      // Ice tower shield
      drawRisoPoly(
        ctx,
        [
          [-2, -8],
          [6, -6],
          [6, 6],
          [-2, 8],
        ],
        '#00D4C8',
        '#FFF8EC',
        2,
      );
    } else if (def.id === 'sizzle' || def.id === 'glint') {
      // Flame blaster / sniper lance
      drawRisoPoly(
        ctx,
        [
          [-4, -3],
          [15, -1.5],
          [15, 1.5],
          [-4, 3],
        ],
        def.id === 'glint' ? '#A0C4FF' : '#FF7B54',
        '#FFD60A',
        1.8,
      );
    } else if (def.id === 'tumble') {
      drawCircleOutline(ctx, 4, 0, 5, '#141124', 1.5);
      drawCircleOutline(ctx, 7, -4, 2.5, '#FFD60A', 1);
    } else if (def.id === 'kestrel') {
      drawComicBurst(ctx, 5, 0, 4, 7, 3, '#FFD60A', '#FF3B6B');
    } else if (def.id === 'phantom') {
      drawRisoPoly(
        ctx,
        [
          [-2, -2],
          [13, -1],
          [-2, 2],
        ],
        '#FF3B6B',
        '#00D4C8',
        1.8,
      );
    } else if (def.id === 'wraith') {
      ctx.beginPath();
      ctx.moveTo(-4, 4);
      ctx.lineTo(10, -4);
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(10, -1, 7, -Math.PI * 0.5, Math.PI * 0.3);
      ctx.strokeStyle = '#00D4C8';
      ctx.lineWidth = 3.5;
      ctx.stroke();
    } else if (def.id === 'nightblade') {
      ctx.beginPath();
      ctx.arc(-2, 0, 10, -Math.PI * 0.44, Math.PI * 0.44);
      ctx.strokeStyle = '#FFD60A';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (def.id === 'puppeteer' || def.id === 'beekeeper') {
      drawCircleOutline(ctx, 6, 0, 4.5, accFill, 1.8);
    } else if (def.id === 'engineer') {
      drawRisoPoly(
        ctx,
        [
          [-3, -3],
          [13, -3],
          [13, 3],
          [-3, 3],
        ],
        '#00D4C8',
        '#FFD60A',
        1.8,
      );
    }
    ctx.restore();
  }

  ctx.restore();
}
