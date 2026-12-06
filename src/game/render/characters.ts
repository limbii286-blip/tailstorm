import { INK_COLOR } from '../constants';
import { getHeroDef } from '../data/heroes';
import {
  drawCircleOutline,
  drawComicBurst,
  drawKawaiiCircle,
  drawKawaiiPoly,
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
 * Draws any of the 18 Duckstorm costumed duckling heroes in Kawaii flat-vector style:
 * plump rounded bodies, flapping little wings, rosy cheeks, glossy eyes, orange duck bills,
 * distinct class costume hats/accessories, and a golden crown/feather when leading the caravan.
 */
export function drawHero(
  ctx: CanvasRenderingContext2D,
  defId: string,
  opts: DrawHeroOptions,
): void {
  const def = getHeroDef(defId);
  const r = opts.radius ?? 17;
  const tier = opts.tier ?? 1;
  const phase = opts.animPhase ?? 0;
  const atk = opts.attackAnim ?? 0;
  const bob = Math.sin(phase) * 0.06 + (atk > 0 ? Math.sin(atk * 18) * 0.14 : 0);
  const wingFlap = Math.sin(phase * 1.6) * 0.18;

  ctx.save();
  ctx.translate(opts.x, opts.y);

  // Soft kawaii oval ground shadow
  if (opts.showShadow !== false) {
    ctx.fillStyle = 'rgba(43, 36, 64, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.88, r * 0.88, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tier 2 / Tier 3 sparkle aura
  if (tier === 2 && !opts.flash) {
    ctx.beginPath();
    ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (tier === 3 && !opts.flash) {
    ctx.save();
    ctx.rotate(phase * 0.25);
    drawComicBurst(ctx, 0, 0, 10, r + 9, r + 3, 'rgba(255, 209, 102, 0.4)', '#FF8FAB');
    ctx.restore();
  }

  // Leader Duckling Golden Halo
  if (opts.isHead) {
    ctx.beginPath();
    ctx.arc(0, 0, r + 5.5, 0, Math.PI * 2);
    ctx.strokeStyle = '#FFD166';
    ctx.lineWidth = 3.2;
    ctx.stroke();
  }

  ctx.scale(1 + bob, 1 - bob);

  const bodyFill = opts.flash ? '#FFFFFF' : def.primaryColor;
  const secFill = opts.flash ? '#FFFFFF' : def.secondaryColor;
  const accFill = opts.flash ? '#FFFFFF' : def.accentColor;

  // 1. Little flapping duckling wings on left & right
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * r * 0.88, r * 0.14);
    ctx.rotate(side * (0.28 + wingFlap));
    ctx.fillStyle = secFill;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.28, r * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = INK_COLOR;
    ctx.stroke();
    ctx.restore();
  }

  // 2. Plump Kawaii Duckling Body
  drawKawaiiCircle(ctx, 0, 0, r, bodyFill, 2.8, INK_COLOR);

  // Ghost sheet hem for Çarşaflı Hayalet (wraith)
  if (def.id === 'wraith' && !opts.flash) {
    drawKawaiiPoly(
      ctx,
      [
        [-r * 0.92, r * 0.3],
        [-r * 0.6, r * 1.0],
        [-r * 0.2, r * 0.72],
        [r * 0.2, r * 1.0],
        [r * 0.6, r * 0.72],
        [r * 0.92, r * 0.3],
      ],
      '#F8FAFC',
      2.4,
    );
  }

  // Soft cream belly patch
  if (!opts.flash && def.id !== 'wraith') {
    ctx.fillStyle = 'rgba(255, 251, 235, 0.48)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.38, r * 0.54, r * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Cute Rosy Cheeks
  if (!opts.flash) {
    const lookX = Math.cos(opts.angle) * (r * 0.16);
    const lookY = Math.sin(opts.angle) * (r * 0.12);
    ctx.fillStyle = 'rgba(255, 117, 143, 0.58)';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(lookX + side * r * 0.48, lookY + r * 0.16, r * 0.18, r * 0.11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 4. Glossy Kawaii Eyes tracking facing angle
  const lookX = Math.cos(opts.angle) * (r * 0.2);
  const lookY = Math.sin(opts.angle) * (r * 0.14);
  const eyeSpread = r * 0.34;
  const eyeR = Math.max(2.8, r * 0.18);

  for (const side of [-1, 1]) {
    const ex = lookX + side * eyeSpread;
    const ey = lookY - r * 0.12;
    ctx.beginPath();
    ctx.arc(ex, ey, eyeR, 0, Math.PI * 2);
    ctx.fillStyle = def.id === 'wraith' ? '#2B2440' : INK_COLOR;
    ctx.fill();

    // Big glossy white sparkle catchlight
    ctx.beginPath();
    ctx.arc(ex - eyeR * 0.28, ey - eyeR * 0.32, eyeR * 0.38, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    // Pirate / Sniper monocle / eyepatch for Korsan Yavru (glint)
    if (def.id === 'glint' && side === -1) {
      ctx.beginPath();
      ctx.arc(ex, ey, eyeR + 1.5, 0, Math.PI * 2);
      ctx.fillStyle = INK_COLOR;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(ex - r * 0.4, ey - r * 0.25);
      ctx.lineTo(ex + r * 0.35, ey + r * 0.15);
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (def.id === 'kestrel' && !opts.flash) {
      // Cool sunglasses for Frizbi Ustası
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(ex - eyeR * 1.35, ey - eyeR * 0.85, eyeR * 2.7, eyeR * 1.7);
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(ex - eyeR * 1.35, ey - eyeR * 0.85, eyeR * 2.7, eyeR * 1.7);
    }
  }

  // 5. Cute Rounded Orange Duck Bill!
  const bx = lookX + Math.cos(opts.angle) * (r * 0.16);
  const by = lookY + r * 0.12 + Math.sin(opts.angle) * (r * 0.06);
  ctx.fillStyle = opts.flash ? '#FFFFFF' : '#FF9F1C';
  ctx.beginPath();
  ctx.ellipse(bx, by, r * 0.32, r * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = INK_COLOR;
  ctx.stroke();

  // Smile line on bill
  ctx.beginPath();
  ctx.arc(bx, by - 0.5, r * 0.18, 0.2, Math.PI - 0.2);
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = INK_COLOR;
  ctx.stroke();

  // 6. Distinct Kawaii Class Costume Hats & Accessories
  switch (def.id) {
    case 'bramble': {
      // Şövalye Yavru: Cute tin pot helmet + red plume
      drawKawaiiPoly(
        ctx,
        [
          [-r * 0.82, -r * 0.55],
          [-r * 0.65, -r * 1.15],
          [r * 0.65, -r * 1.15],
          [r * 0.82, -r * 0.55],
        ],
        secFill,
        2.4,
      );
      drawKawaiiPoly(
        ctx,
        [
          [-r * 0.22, -r * 1.15],
          [0, -r * 1.52],
          [r * 0.26, -r * 1.15],
        ],
        '#FF4D6D',
        2,
      );
      break;
    }

    case 'pip': {
      // Okçu Yavru: Robin Hood feathered green cap
      drawKawaiiPoly(
        ctx,
        [
          [-r * 0.85, -r * 0.55],
          [0, -r * 1.25],
          [r * 0.85, -r * 0.55],
        ],
        secFill,
        2.4,
      );
      drawKawaiiPoly(
        ctx,
        [
          [r * 0.25, -r * 0.85],
          [r * 0.88, -r * 1.38],
          [r * 0.58, -r * 0.7],
        ],
        '#FFD166',
        1.8,
      );
      break;
    }

    case 'ember': {
      // Büyücü Yavru: Pointy starry wizard hat
      drawKawaiiPoly(
        ctx,
        [
          [-r * 1.05, -r * 0.48],
          [r * 1.05, -r * 0.48],
          [r * 0.78, -r * 0.68],
          [-r * 0.78, -r * 0.68],
        ],
        '#5B21B6',
        2.2,
      );
      drawKawaiiPoly(
        ctx,
        [
          [-r * 0.58, -r * 0.65],
          [r * 0.18, -r * 1.5],
          [r * 0.58, -r * 0.65],
        ],
        '#7C3AED',
        2.4,
      );
      drawCircleOutline(ctx, 0, -r * 0.95, 3, '#FFD166', 1.4);
      break;
    }

    case 'pebble': {
      // Buzlu Yavru: Cozy winter earmuffs & scarf
      drawKawaiiCircle(ctx, -r * 0.92, -r * 0.22, r * 0.28, '#38BDF8', 2.2);
      drawKawaiiCircle(ctx, r * 0.92, -r * 0.22, r * 0.28, '#38BDF8', 2.2);
      ctx.beginPath();
      ctx.arc(0, -r * 0.2, r * 0.96, Math.PI * 1.12, Math.PI * 1.88);
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 4;
      ctx.stroke();
      break;
    }

    case 'clover': {
      // Doktor Yavru: Nurse/doctor cap with bright cross
      drawKawaiiPoly(
        ctx,
        [
          [-r * 0.62, -r * 0.65],
          [-r * 0.5, -r * 1.15],
          [r * 0.5, -r * 1.15],
          [r * 0.62, -r * 0.65],
        ],
        '#FFFFFF',
        2.4,
      );
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(-r * 0.2, -r * 0.95, r * 0.4, r * 0.14);
      ctx.fillRect(-r * 0.07, -r * 1.08, r * 0.14, r * 0.4);
      break;
    }

    case 'sizzle': {
      // Biberli Yavru: Puffy chef hat
      drawKawaiiCircle(ctx, -r * 0.34, -r * 0.96, r * 0.34, '#FFFFFF', 2.2);
      drawKawaiiCircle(ctx, r * 0.34, -r * 0.96, r * 0.34, '#FFFFFF', 2.2);
      drawKawaiiCircle(ctx, 0, -r * 1.08, r * 0.38, '#FFFFFF', 2.2);
      break;
    }

    case 'glint': {
      // Korsan Yavru: Tricorn pirate bandana/hat
      drawKawaiiPoly(
        ctx,
        [
          [-r * 1.02, -r * 0.55],
          [0, -r * 1.25],
          [r * 1.02, -r * 0.55],
          [r * 0.65, -r * 0.45],
          [-r * 0.65, -r * 0.45],
        ],
        '#1E293B',
        2.4,
      );
      drawCircleOutline(ctx, 0, -r * 0.84, 3.2, '#FFD166', 1.5);
      break;
    }

    case 'tumble': {
      // Kestane Bombacı: Miner helmet with glowing lamp
      drawKawaiiPoly(
        ctx,
        [
          [-r * 0.85, -r * 0.58],
          [-r * 0.55, -r * 1.12],
          [r * 0.55, -r * 1.12],
          [r * 0.85, -r * 0.58],
        ],
        '#F59E0B',
        2.4,
      );
      drawCircleOutline(ctx, 0, -r * 0.88, 4.2, '#FEF08A', 1.8);
      break;
    }

    case 'nimbus': {
      // Bulut Yavru: Fluffy cloud hat
      drawKawaiiCircle(ctx, -r * 0.42, -r * 0.78, r * 0.36, '#FFFFFF', 2.2);
      drawKawaiiCircle(ctx, r * 0.42, -r * 0.78, r * 0.36, '#FFFFFF', 2.2);
      drawKawaiiCircle(ctx, 0, -r * 0.95, r * 0.42, '#FFFFFF', 2.2);
      break;
    }

    case 'kestrel': {
      // Frizbi Ustası: Backward sporty cap
      drawKawaiiPoly(
        ctx,
        [
          [-r * 0.72, -r * 0.62],
          [0, -r * 1.14],
          [r * 1.05, -r * 0.62],
        ],
        '#FF6B6B',
        2.4,
      );
      break;
    }

    case 'solara': {
      // Güneş Kralı Yavru: Sunflower petal crown
      drawComicBurst(ctx, 0, -r * 0.08, 10, r + 5, r * 0.84, '#FFD166', '');
      break;
    }

    case 'zephyra': {
      // Şimşek Kanat: Pilot goggles on forehead
      drawKawaiiCircle(ctx, -r * 0.34, -r * 0.76, r * 0.26, '#38BDF8', 2.2);
      drawKawaiiCircle(ctx, r * 0.34, -r * 0.76, r * 0.26, '#38BDF8', 2.2);
      break;
    }

    case 'phantom': {
      // Ninja Yavru: Headband with trailing tails
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(-r * 0.86, -r * 0.72, r * 1.72, r * 0.24);
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = 2;
      ctx.strokeRect(-r * 0.86, -r * 0.72, r * 1.72, r * 0.24);
      break;
    }

    case 'nightblade': {
      // Gece Baykuşu: Cute owl ear tufts
      for (const side of [-1, 1]) {
        drawKawaiiPoly(
          ctx,
          [
            [side * r * 0.22, -r * 0.72],
            [side * r * 0.88, -r * 1.25],
            [side * r * 0.68, -r * 0.42],
          ],
          secFill,
          2.2,
        );
      }
      break;
    }

    case 'puppeteer': {
      // Oyuncakçı Yavru: Cute wind-up key on top!
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.92);
      ctx.lineTo(0, -r * 1.3);
      ctx.stroke();
      drawCircleOutline(ctx, -4.5, -r * 1.35, 4.5, '#FFD166', 2);
      drawCircleOutline(ctx, 4.5, -r * 1.35, 4.5, '#FFD166', 2);
      break;
    }

    case 'beekeeper': {
      // Arıcı Yavru: Round straw beekeeper hat
      drawKawaiiPoly(
        ctx,
        [
          [-r * 1.08, -r * 0.56],
          [r * 1.08, -r * 0.56],
          [r * 0.65, -r * 1.06],
          [-r * 0.65, -r * 1.06],
        ],
        '#FDE68A',
        2.4,
      );
      break;
    }

    case 'engineer': {
      // Mühendis Yavru: Yellow construction hard hat
      drawKawaiiPoly(
        ctx,
        [
          [-r * 0.96, -r * 0.58],
          [r * 0.96, -r * 0.58],
          [r * 0.68, -r * 1.1],
          [-r * 0.68, -r * 1.1],
        ],
        '#FBBF24',
        2.4,
      );
      break;
    }

    default:
      break;
  }

  // 7. Leader Duckling Golden Crown + Mother Feather Tuft
  if (opts.isHead && !opts.flash) {
    drawKawaiiPoly(
      ctx,
      [
        [-r * 0.44, -r * 1.02],
        [-r * 0.48, -r * 1.44],
        [-r * 0.16, -r * 1.2],
        [0, -r * 1.52],
        [r * 0.16, -r * 1.2],
        [r * 0.48, -r * 1.44],
        [r * 0.44, -r * 1.02],
      ],
      '#FFD166',
      2.2,
    );
  }

  // Vanguard Shield bubble
  if (opts.hasShield) {
    ctx.beginPath();
    ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.fill();
  }

  // Tier 2 / Tier 3 star badge
  if (tier === 2) {
    drawComicBurst(ctx, r * 0.72, -r * 0.72, 4, 7, 3, '#E2E8F0', '');
  } else if (tier === 3) {
    drawComicBurst(ctx, r * 0.74, -r * 0.74, 5, 8.8, 3.8, '#FFD166', '');
  }

  // 8. Cute held weapon / prop oriented along facing angle
  if (opts.showWeapon) {
    const recoil = atk > 0 ? Math.sin(atk * 18) * 5 : 0;
    ctx.save();
    ctx.rotate(opts.angle);
    ctx.translate(r * 0.85 + recoil, r * 0.46);

    if (def.id === 'bramble' || def.id === 'zephyra') {
      drawKawaiiPoly(
        ctx,
        [
          [-3, -2.5],
          [13, 0],
          [-3, 2.5],
        ],
        def.id === 'zephyra' ? '#38BDF8' : '#FFFBEB',
        2,
      );
    } else if (def.id === 'pip' || def.id === 'nightblade') {
      ctx.beginPath();
      ctx.arc(-2, 0, 9, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else if (def.id === 'ember' || def.id === 'clover' || def.id === 'nimbus' || def.id === 'solara') {
      ctx.beginPath();
      ctx.moveTo(-5, 3);
      ctx.lineTo(11, -3);
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = 3.2;
      ctx.stroke();
      drawCircleOutline(ctx, 12, -3.5, 4.2, accFill, 1.8);
    } else if (def.id === 'pebble') {
      drawKawaiiPoly(
        ctx,
        [
          [-2, -7],
          [5, -5],
          [5, 5],
          [-2, 7],
        ],
        '#7DD3FC',
        2,
      );
    } else if (def.id === 'kestrel') {
      drawComicBurst(ctx, 5, 0, 4, 6.5, 3, '#FFD166', '');
    } else {
      drawCircleOutline(ctx, 4, 0, 4.2, accFill, 1.8);
    }
    ctx.restore();
  }

  ctx.restore();
}
