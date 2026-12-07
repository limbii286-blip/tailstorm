import { INK_COLOR } from '../constants';
import { ENEMIES } from '../data/enemies';
import type { EnemyInstance } from '../types';
import {
  drawCircleOutline,
  drawComicBurst,
  drawKawaiiCircle,
  drawKawaiiPoly,
} from './palette';

/**
 * Draws fierce/mischievous eyes with `\ /` angled eyebrows
 * (outer brow higher than inner brow — never sad).
 */
function drawFierceEyes(
  ctx: CanvasRenderingContext2D,
  spread: number,
  y: number,
  eyeR: number,
  pupilColor = INK_COLOR,
  scleraColor = '#FFFFFF',
): void {
  for (const side of [-1, 1]) {
    const ex = side * spread;
    drawCircleOutline(ctx, ex, y, eyeR, scleraColor, 1.8);

    ctx.beginPath();
    ctx.arc(ex + side * eyeR * 0.1, y + eyeR * 0.06, eyeR * 0.54, 0, Math.PI * 2);
    ctx.fillStyle = pupilColor;
    ctx.fill();

    // Crisp catchlight
    ctx.beginPath();
    ctx.arc(ex - eyeR * 0.25, y - eyeR * 0.25, eyeR * 0.24, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    // Fierce `\ /` eyebrow: outer edge is HIGHER (more negative Y) than inner edge!
    ctx.beginPath();
    ctx.moveTo(side * (spread + eyeR * 1.1), y - eyeR * 1.25);
    ctx.lineTo(side * (spread - eyeR * 0.9), y - eyeR * 0.32);
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = Math.max(2.2, eyeR * 0.48);
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

function drawEllipseOutline(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill: string,
  lineWidth = 2.6,
  rot = 0,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK_COLOR;
  ctx.stroke();
  ctx.restore();
}

export function drawEnemy(
  ctx: CanvasRenderingContext2D,
  e: EnemyInstance,
  time: number,
): void {
  const def = ENEMIES[e.kind];

  // Pond water-ripple spawn telegraph
  if (e.spawnDelay > 0) {
    const t = Math.max(0, Math.min(1, 1 - e.spawnDelay / 0.95));
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(time * 6);
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(4, e.radius * (0.4 + t * 0.78)), 0, Math.PI * 2);
    ctx.strokeStyle = e.isElite ? '#FFD166' : '#FF2E63';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 4]);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Dev Yılanbalığı (boss_pyroclast) undulating electric eel segments
  if (e.kind === 'boss_pyroclast' && e.segments) {
    for (let s = e.segments.length - 1; s >= 0; s--) {
      const seg = e.segments[s];
      const sr = Math.max(10, e.radius - s * 1.9);
      // Dorsal fin ridge on alternating segments
      if (s % 2 === 0) {
        drawKawaiiPoly(
          ctx,
          [
            [seg.x - sr * 0.4, seg.y],
            [seg.x, seg.y - sr * 1.25],
            [seg.x + sr * 0.4, seg.y],
          ],
          '#FDE047',
          2,
        );
      }
      drawKawaiiCircle(
        ctx,
        seg.x,
        seg.y,
        sr,
        e.flashTimer > 0 ? '#FFFFFF' : s % 2 === 0 ? '#0EA5E9' : '#0284C7',
        2.6,
      );
    }
  }

  // Charger / Snapclaw dash aim line telegraph
  if (
    (e.kind === 'bramble_charger' || e.kind === 'boss_snapclaw') &&
    e.aiState === 'windup'
  ) {
    ctx.save();
    ctx.strokeStyle = '#FF2E63';
    ctx.lineWidth = 4.5;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.moveTo(e.x, e.y);
    ctx.lineTo(e.x + Math.cos(e.aimAngle) * 250, e.y + Math.sin(e.aimAngle) * 250);
    ctx.stroke();
    ctx.restore();
  }

  const fill =
    e.flashTimer > 0
      ? '#FFFFFF'
      : e.chillTimer > 0
        ? '#7DD3FC'
        : def.primaryColor;
  const sec = e.flashTimer > 0 ? '#FFFFFF' : def.secondaryColor;

  ctx.save();
  ctx.translate(e.x, e.y);

  // Elite golden starburst aura
  if (e.isElite && e.flashTimer <= 0) {
    ctx.save();
    ctx.rotate(-time * 2);
    drawComicBurst(ctx, 0, 0, 8, e.radius + 9, e.radius + 2, 'rgba(255, 209, 102, 0.42)', '');
    ctx.restore();
  }

  // Leader Aura Ring
  if (e.auraKind && e.flashTimer <= 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 11, 0, Math.PI * 2);
    ctx.strokeStyle =
      e.auraKind === 'healer' ? '#22C55E' : e.auraKind === 'haster' ? '#FBBF24' : '#38BDF8';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.restore();
  }

  // Soft oval shadow
  ctx.fillStyle = 'rgba(43, 36, 64, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, e.radius * 0.86, e.radius * 0.92, e.radius * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();

  const bounce = 1 + Math.sin(time * 7 + e.uid) * 0.06;
  ctx.scale(bounce, 2 - bounce);

  const r = e.radius;

  switch (e.kind) {
    case 'slime_hopper': {
      // Sinsi Kurbağa: Squat wide frog + webbed hind legs + perched top eyes + cheeky grin
      for (const side of [-1, 1]) {
        drawEllipseOutline(ctx, side * r * 0.82, r * 0.42, r * 0.42, r * 0.26, sec, 2.2, side * 0.45);
      }
      drawEllipseOutline(ctx, 0, r * 0.1, r * 1.08, r * 0.78, fill, 2.6);
      // Cream belly
      if (e.flashTimer <= 0) {
        ctx.fillStyle = '#DCFCE7';
        ctx.beginPath();
        ctx.ellipse(0, r * 0.34, r * 0.68, r * 0.36, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Perched frog eye bumps
      drawCircleOutline(ctx, -r * 0.42, -r * 0.56, r * 0.38, fill, 2.4);
      drawCircleOutline(ctx, r * 0.42, -r * 0.56, r * 0.38, fill, 2.4);
      drawFierceEyes(ctx, r * 0.42, -r * 0.56, Math.max(3, r * 0.23), '#14532D');
      // Wide cheeky frog grin + tongue flick
      ctx.beginPath();
      ctx.arc(0, r * 0.02, r * 0.56, 0.2, Math.PI - 0.2);
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      break;
    }

    case 'spore_puffer': {
      // Kızgın Yusufçuk: Slender dragonfly body + 4 fluttering iridescent wings + big amber eyes
      const wingFlap = Math.sin(time * 32 + e.uid) * 0.22;
      for (const side of [-1, 1]) {
        drawEllipseOutline(
          ctx,
          side * r * 0.95,
          -r * 0.28,
          r * 0.85,
          r * 0.24,
          'rgba(224, 242, 254, 0.88)',
          2,
          side * (-0.28 + wingFlap),
        );
        drawEllipseOutline(
          ctx,
          side * r * 0.82,
          r * 0.16,
          r * 0.72,
          r * 0.2,
          'rgba(186, 230, 253, 0.82)',
          2,
          side * (0.25 - wingFlap),
        );
      }
      // Segmented tail + thorax
      drawEllipseOutline(ctx, 0, r * 0.48, r * 0.28, r * 0.68, sec, 2.2);
      drawEllipseOutline(ctx, 0, -r * 0.15, r * 0.48, r * 0.52, fill, 2.6);
      drawFierceEyes(ctx, r * 0.34, -r * 0.32, Math.max(3.4, r * 0.25), '#7C2D12', '#FEF08A');
      break;
    }

    case 'bramble_charger': {
      // Hırçın Kaplumbağa: Hexagonal domed turtle shell + 4 stubby legs + snapping head
      for (const lx of [-r * 0.72, r * 0.72]) {
        for (const ly of [-r * 0.45, r * 0.55]) {
          drawCircleOutline(ctx, lx, ly, r * 0.24, fill, 2);
        }
      }
      drawKawaiiPoly(
        ctx,
        [
          [-r * 0.52, -r * 0.82],
          [r * 0.52, -r * 0.82],
          [r * 0.96, 0],
          [r * 0.52, r * 0.85],
          [-r * 0.52, r * 0.85],
          [-r * 0.96, 0],
        ],
        sec,
        2.8,
      );
      // Shell scute lines
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = 1.8;
      ctx.strokeRect(-r * 0.38, -r * 0.38, r * 0.76, r * 0.76);
      // Snapping turtle head at front
      drawCircleOutline(ctx, 0, -r * 0.86, r * 0.44, fill, 2.4);
      drawFierceEyes(ctx, r * 0.24, -r * 0.9, Math.max(2.6, r * 0.17));
      break;
    }

    case 'splitter_slime': {
      // Şişkin Balon Balığı: Puffed spiky pufferfish + fluttering side fins + grumpy mouth
      for (const side of [-1, 1]) {
        drawKawaiiPoly(
          ctx,
          [
            [side * r * 0.85, -r * 0.18],
            [side * r * 1.32, -r * 0.36],
            [side * r * 1.25, r * 0.28],
          ],
          '#FEF08A',
          2,
        );
      }
      drawComicBurst(ctx, 0, 0, 12, r + 5, r * 0.84, sec, '');
      drawKawaiiCircle(ctx, 0, 0, r * 0.88, fill, 2.6);
      drawFierceEyes(ctx, r * 0.34, -r * 0.14, Math.max(3, r * 0.19));
      drawCircleOutline(ctx, 0, r * 0.26, r * 0.16, '#9A3412', 1.8);
      break;
    }

    case 'hex_turret': {
      // Sazlık Salyangozu: Coiled spiral shell + soft snail body + bobbing eyestalks
      drawEllipseOutline(ctx, 0, r * 0.52, r * 0.95, r * 0.34, '#FBCFE8', 2.4);
      drawKawaiiCircle(ctx, r * 0.12, -r * 0.04, r * 0.76, fill, 2.6);
      // Spiral shell detail
      ctx.strokeStyle = sec;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(r * 0.12, -r * 0.04, r * 0.42, 0, Math.PI * 1.65);
      ctx.stroke();
      // Two eyestalks
      for (const side of [-1, 1]) {
        ctx.strokeStyle = INK_COLOR;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-r * 0.38 + side * 4, r * 0.3);
        ctx.lineTo(-r * 0.5 + side * 7, -r * 0.55);
        ctx.stroke();
      }
      drawFierceEyes(ctx, r * 0.28, -r * 0.58, Math.max(2.6, r * 0.18));
      break;
    }

    case 'shield_crab': {
      // Kıskaçlı Kerevit: Segmented crawdad carapace + fanned tail + snapping V-pincers + water shield
      for (const side of [-1, 1]) {
        drawKawaiiPoly(
          ctx,
          [
            [side * r * 0.55, -r * 0.4],
            [side * r * 1.18, -r * 1.05],
            [side * r * 0.78, -r * 1.18],
            [side * r * 0.95, -r * 0.8],
          ],
          sec,
          2.4,
        );
      }
      drawEllipseOutline(ctx, 0, r * 0.1, r * 0.86, r * 0.96, fill, 2.8);
      // Shimmering water-shell shield arc
      ctx.beginPath();
      ctx.arc(0, 0, r + 4, e.angle - 0.95, e.angle + 0.95);
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      drawFierceEyes(ctx, r * 0.32, -r * 0.22, Math.max(2.8, r * 0.18));
      break;
    }

    case 'boomling': {
      // Kızgın Su Böceği: Glossy oval diving beetle + rowing legs + warning stripe + mandibles
      for (const side of [-1, 1]) {
        for (const ly of [-r * 0.25, r * 0.25]) {
          ctx.beginPath();
          ctx.moveTo(side * r * 0.65, ly);
          ctx.lineTo(side * r * 1.15, ly + Math.sin(time * 22 + e.uid) * 4);
          ctx.strokeStyle = INK_COLOR;
          ctx.lineWidth = 2.6;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
      }
      drawEllipseOutline(ctx, 0, 0, r * 0.78, r * 1.02, sec, 2.6);
      drawEllipseOutline(ctx, 0, r * 0.14, r * 0.54, r * 0.72, fill, 2);
      drawFierceEyes(ctx, r * 0.28, -r * 0.38, Math.max(2.6, r * 0.2), '#FF2E63', '#FEF08A');
      break;
    }

    case 'void_weaver': {
      // Kurnaz Su Yılanı: Coiled water-viper loop + diamond snake head + forked red tongue
      drawEllipseOutline(ctx, 0, r * 0.42, r * 1.05, r * 0.46, sec, 2.6);
      drawKawaiiPoly(
        ctx,
        [
          [0, -r * 0.98],
          [r * 0.82, -r * 0.28],
          [r * 0.48, r * 0.38],
          [-r * 0.48, r * 0.38],
          [-r * 0.82, -r * 0.28],
        ],
        fill,
        2.6,
      );
      // Forked red tongue flick
      if (Math.sin(time * 9 + e.uid) > -0.2) {
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, r * 0.38);
        ctx.lineTo(0, r * 0.75);
        ctx.lineTo(-4, r * 0.92);
        ctx.moveTo(0, r * 0.75);
        ctx.lineTo(4, r * 0.92);
        ctx.stroke();
      }
      drawFierceEyes(ctx, r * 0.34, -r * 0.26, Math.max(2.8, r * 0.19), '#4C1D95', '#FDE047');
      break;
    }

    case 'boss_slimeshroom': {
      // Kral Boğa Kurbağa: Giant squat bullfrog + pulsing throat sac + webbed feet + golden crown
      for (const side of [-1, 1]) {
        drawEllipseOutline(ctx, side * r * 0.86, r * 0.44, r * 0.42, r * 0.26, sec, 2.8, side * 0.4);
      }
      drawEllipseOutline(ctx, 0, r * 0.1, r * 1.08, r * 0.82, fill, 3.2);
      // Pulsing vocal sac
      const sacR = r * (0.48 + Math.sin(time * 6) * 0.06);
      drawCircleOutline(ctx, 0, r * 0.42, sacR, '#BBF7D0', 2.4);
      drawCircleOutline(ctx, -r * 0.42, -r * 0.62, r * 0.36, fill, 2.8);
      drawCircleOutline(ctx, r * 0.42, -r * 0.62, r * 0.36, fill, 2.8);
      drawFierceEyes(ctx, r * 0.42, -r * 0.62, r * 0.22, '#14532D');
      // Golden Crown
      drawKawaiiPoly(
        ctx,
        [
          [-r * 0.32, -r * 0.82],
          [-r * 0.36, -r * 1.24],
          [0, -r * 1.0],
          [r * 0.36, -r * 1.24],
          [r * 0.32, -r * 0.82],
        ],
        '#FFD166',
        2.6,
      );
      break;
    }

    case 'boss_snapclaw': {
      // Dev Kerevit Paşa: Giant crimson crawdad + snapping mega-pincers + pirate tricorne hat
      const pinch = Math.sin(time * 7) * 0.18;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.rotate(side * pinch);
        drawKawaiiPoly(
          ctx,
          [
            [side * r * 0.55, -r * 0.3],
            [side * (r + 22), -r * 0.95],
            [side * (r + 4), -r * 1.15],
            [side * (r + 6), -r * 0.68],
          ],
          sec,
          3,
        );
        ctx.restore();
      }
      drawEllipseOutline(ctx, 0, r * 0.08, r * 0.92, r * 0.98, fill, 3.2);
      drawFierceEyes(ctx, r * 0.32, -r * 0.22, r * 0.18);
      // Pirate Hat
      drawKawaiiPoly(
        ctx,
        [
          [-r * 0.92, -r * 0.58],
          [0, -r * 1.28],
          [r * 0.92, -r * 0.58],
        ],
        '#1E293B',
        2.8,
      );
      drawCircleOutline(ctx, 0, -r * 0.86, 5, '#FFD166', 1.8);
      break;
    }

    case 'boss_pyroclast': {
      // Dev Yılanbalığı: Sleek electric eel head + yellow cheek sparks + jagged grin + fierce eyes
      drawEllipseOutline(ctx, 0, 0, r * 1.08, r * 0.9, fill, 3.2);
      drawCircleOutline(ctx, -r * 0.62, r * 0.22, r * 0.22, '#FDE047', 2);
      drawCircleOutline(ctx, r * 0.62, r * 0.22, r * 0.22, '#FDE047', 2);
      drawFierceEyes(ctx, r * 0.34, -r * 0.2, r * 0.2, '#1E3A8A', '#FEF08A');
      break;
    }

    case 'boss_nyxara': {
      // Büyük Balıkçıl Kraliçe: Regal heron/swan queen with wide feathered wings, sharp golden beak, crown
      const flap = Math.sin(time * 5.5) * 10;
      for (const side of [-1, 1]) {
        drawKawaiiPoly(
          ctx,
          [
            [side * r * 0.55, -8],
            [side * (r + 34), -22 + flap],
            [side * (r + 24), 16 + flap * 0.5],
          ],
          sec,
          2.8,
        );
      }
      drawEllipseOutline(ctx, 0, 0, r * 0.86, r * 0.96, fill, 3.2);
      drawFierceEyes(ctx, r * 0.34, -r * 0.18, r * 0.19, '#4C1D95', '#FFFFFF');
      // Sharp golden heron beak
      drawKawaiiPoly(
        ctx,
        [
          [-r * 0.24, r * 0.08],
          [r * 0.24, r * 0.08],
          [0, r * 0.68],
        ],
        '#FFD166',
        2.4,
      );
      // Queen Crown
      drawKawaiiPoly(
        ctx,
        [
          [-r * 0.34, -r * 0.84],
          [-r * 0.4, -r * 1.28],
          [0, -r * 1.04],
          [r * 0.4, -r * 1.28],
          [r * 0.34, -r * 0.84],
        ],
        '#FFD166',
        2.6,
      );
      break;
    }
  }

  if (e.isElite) {
    drawComicBurst(ctx, 0, -r - 10, 5, 8.5, 4, '#FFD166', '');
  }

  if (e.burnTimer > 0) {
    drawCircleOutline(ctx, 0, -r - 6, 4.5, '#FF6B35', 1.6);
  }

  ctx.restore();

  // Crisp HP bar when injured (non-boss)
  if (!e.isBoss && e.hp < e.maxHp) {
    const bw = Math.max(26, e.radius * 1.5);
    const bh = 5;
    const bx = e.x - bw / 2;
    const by = e.y + e.radius + 8;
    ctx.fillStyle = INK_COLOR;
    ctx.fillRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = e.isElite ? '#F59E0B' : '#22C55E';
    ctx.fillRect(bx, by, bw * Math.max(0, e.hp / e.maxHp), bh);
  }
}
