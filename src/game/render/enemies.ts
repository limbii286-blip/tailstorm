import { INK_COLOR } from '../constants';
import { ENEMIES } from '../data/enemies';
import type { EnemyInstance } from '../types';
import {
  drawCircleOutline,
  drawComicBurst,
  drawKawaiiCircle,
  drawKawaiiPoly,
} from './palette';

export function drawEnemy(
  ctx: CanvasRenderingContext2D,
  e: EnemyInstance,
  time: number,
): void {
  const def = ENEMIES[e.kind];

  // Cute spawn ripple telegraph
  if (e.spawnDelay > 0) {
    const t = 1 - e.spawnDelay / 0.55;
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(time * 6);
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * (0.4 + t * 0.78), 0, Math.PI * 2);
    ctx.strokeStyle = e.isElite ? '#FFD166' : '#FF4D6D';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 4]);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Dev Piknik Tırtılı (boss_pyroclast) segments drawn behind head
  if (e.kind === 'boss_pyroclast' && e.segments) {
    for (let s = e.segments.length - 1; s >= 0; s--) {
      const seg = e.segments[s];
      const sr = Math.max(13, e.radius - s * 1.6);
      drawKawaiiCircle(
        ctx,
        seg.x,
        seg.y,
        sr,
        e.flashTimer > 0 ? '#FFFFFF' : s % 2 === 0 ? '#FB923C' : '#FBBF24',
        2.8,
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

  // Leader Aura Ring (Healer / Haster / Shielder)
  if (e.auraKind && e.flashTimer <= 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 10, 0, Math.PI * 2);
    ctx.strokeStyle =
      e.auraKind === 'healer' ? '#22C55E' : e.auraKind === 'haster' ? '#FBBF24' : '#38BDF8';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.restore();
  }

  // Soft kawaii ground shadow
  ctx.fillStyle = 'rgba(43, 36, 64, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, e.radius * 0.86, e.radius * 0.88, e.radius * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();

  const bounce = 1 + Math.sin(time * 7 + e.uid) * 0.06;
  ctx.scale(bounce, 2 - bounce);

  switch (e.kind) {
    case 'slime_hopper': {
      // Yaramaz Tekir Yavru: Pointy tabby cat ears + plump body + stripes
      for (const side of [-1, 1]) {
        drawKawaiiPoly(
          ctx,
          [
            [side * e.radius * 0.25, -e.radius * 0.72],
            [side * e.radius * 0.82, -e.radius * 1.24],
            [side * e.radius * 0.86, -e.radius * 0.4],
          ],
          fill,
          2.4,
        );
      }
      drawKawaiiCircle(ctx, 0, 0, e.radius, fill, 2.6);
      // Forehead tabby stripes
      ctx.strokeStyle = sec;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -e.radius * 0.86);
      ctx.lineTo(0, -e.radius * 0.56);
      ctx.stroke();
      break;
    }

    case 'spore_puffer': {
      // Sinirli Eşek Arısı: Flapping translucent wings + striped plump bee/wasp body
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * e.radius * 0.72, -e.radius * 0.65);
        ctx.rotate(side * (0.4 + Math.sin(time * 22 + e.uid) * 0.25));
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.ellipse(0, 0, e.radius * 0.36, e.radius * 0.54, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK_COLOR;
        ctx.stroke();
        ctx.restore();
      }
      drawKawaiiCircle(ctx, 0, 0, e.radius, fill, 2.6);
      ctx.fillStyle = sec;
      ctx.fillRect(-e.radius * 0.78, e.radius * 0.16, e.radius * 1.56, e.radius * 0.22);
      break;
    }

    case 'bramble_charger': {
      // Hızlı Kirpi: Spiky hedgehog back + cream round face
      drawComicBurst(ctx, 0, 0, 9, e.radius + 5, e.radius * 0.8, sec, '');
      drawKawaiiCircle(ctx, 0, 1, e.radius * 0.86, fill, 2.5);
      break;
    }

    case 'splitter_slime': {
      // Büyük Sabun Köpüğü: Glossy sky-blue soap bubble
      drawKawaiiCircle(ctx, 0, 0, e.radius, fill, 2.6);
      if (e.flashTimer <= 0) {
        drawCircleOutline(ctx, -6, 4, 4.5, '#FFFFFF', 1.4);
        drawCircleOutline(ctx, 6, 5, 3.5, '#FFFFFF', 1.4);
      }
      break;
    }

    case 'hex_turret': {
      // Bahçe Fıskiyesi / Cüce: Pointy red gnome hat + round body
      drawKawaiiCircle(ctx, 0, 2, e.radius * 0.9, fill, 2.5);
      drawKawaiiPoly(
        ctx,
        [
          [-e.radius * 0.88, -e.radius * 0.35],
          [0, -e.radius * 1.38],
          [e.radius * 0.88, -e.radius * 0.35],
        ],
        sec,
        2.4,
      );
      break;
    }

    case 'shield_crab': {
      // Kovadaki Yengeç: Pincers + coral crab + blue beach bucket shield arc
      for (const side of [-1, 1]) {
        drawKawaiiCircle(ctx, side * (e.radius + 4), -4, 7.5, sec, 2.2);
      }
      drawKawaiiCircle(ctx, 0, 0, e.radius, fill, 2.8);
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 4, e.angle - 0.95, e.angle + 0.95);
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      break;
    }

    case 'boomling': {
      // Kızgın Fişek: Round party firecracker + sparking star fuse
      drawKawaiiCircle(ctx, 0, 0, e.radius, fill, 2.5);
      drawComicBurst(ctx, 0, -e.radius - 4, 5, 7, 3.2, '#FFD166', '');
      break;
    }

    case 'void_weaver': {
      // Kurnaz Tilki Büyücü: Big sly fox ears + round fox face
      for (const side of [-1, 1]) {
        drawKawaiiPoly(
          ctx,
          [
            [side * e.radius * 0.25, -e.radius * 0.65],
            [side * e.radius * 0.96, -e.radius * 1.3],
            [side * e.radius * 0.88, -e.radius * 0.32],
          ],
          sec,
          2.2,
        );
      }
      drawKawaiiCircle(ctx, 0, 0, e.radius * 0.92, fill, 2.5);
      break;
    }

    case 'boss_slimeshroom': {
      // Kral Kurbağa: Giant green pond frog + puff cheeks + golden crown
      for (const side of [-1, 1]) {
        drawKawaiiCircle(ctx, side * e.radius * 0.45, -e.radius * 0.84, e.radius * 0.32, fill, 2.8);
      }
      drawKawaiiCircle(ctx, 0, 0, e.radius, fill, 3.2);
      drawKawaiiPoly(
        ctx,
        [
          [-e.radius * 0.36, -e.radius * 0.95],
          [-e.radius * 0.4, -e.radius * 1.38],
          [0, -e.radius * 1.15],
          [e.radius * 0.4, -e.radius * 1.38],
          [e.radius * 0.36, -e.radius * 0.95],
        ],
        '#FFD166',
        2.6,
      );
      break;
    }

    case 'boss_snapclaw': {
      // Korsan Yengeç Paşa: Giant pincers + pirate hat
      for (const side of [-1, 1]) {
        drawKawaiiCircle(ctx, side * (e.radius + 9), -8, 16, sec, 3);
      }
      drawKawaiiCircle(ctx, 0, 0, e.radius, fill, 3.2);
      drawKawaiiPoly(
        ctx,
        [
          [-e.radius * 0.95, -e.radius * 0.65],
          [0, -e.radius * 1.35],
          [e.radius * 0.95, -e.radius * 0.65],
        ],
        '#1E293B',
        2.8,
      );
      drawCircleOutline(ctx, 0, -e.radius * 0.94, 5, '#FFD166', 1.8);
      break;
    }

    case 'boss_pyroclast': {
      // Dev Piknik Tırtılı: Cute round caterpillar head + antennae
      for (const side of [-1, 1]) {
        ctx.strokeStyle = INK_COLOR;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(side * 8, -e.radius * 0.85);
        ctx.lineTo(side * 16, -e.radius * 1.35);
        ctx.stroke();
        drawCircleOutline(ctx, side * 16, -e.radius * 1.35, 5, '#FFD166', 2);
      }
      drawKawaiiCircle(ctx, 0, 0, e.radius, fill, 3.2);
      break;
    }

    case 'boss_nyxara': {
      // Kraliçe Pisi Miyav: Regal cat ears + ribbon wings + golden queen crown
      for (const side of [-1, 1]) {
        drawKawaiiPoly(
          ctx,
          [
            [side * e.radius * 0.65, -8],
            [side * (e.radius + 28), -18 + Math.sin(time * 5) * 7],
            [side * (e.radius + 18), 14],
          ],
          sec,
          2.6,
        );
        drawKawaiiPoly(
          ctx,
          [
            [side * e.radius * 0.25, -e.radius * 0.72],
            [side * e.radius * 0.82, -e.radius * 1.28],
            [side * e.radius * 0.84, -e.radius * 0.4],
          ],
          fill,
          2.8,
        );
      }
      drawKawaiiCircle(ctx, 0, 0, e.radius * 0.92, fill, 3.2);
      drawComicBurst(ctx, 0, -e.radius * 1.05, 5, 13, 6, '#FFD166', '');
      break;
    }
  }

  // Mischievous Kawaii Eyes + Angled Brows
  const eyeSpread = e.radius * 0.32;
  const eyeR = Math.max(2.6, e.radius * 0.17);
  for (const side of [-1, 1]) {
    drawCircleOutline(ctx, side * eyeSpread, -e.radius * 0.06, eyeR, '#FFFFFF', 1.6);
    ctx.beginPath();
    ctx.arc(side * eyeSpread, -e.radius * 0.06, eyeR * 0.56, 0, Math.PI * 2);
    ctx.fillStyle = INK_COLOR;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(side * (eyeSpread - eyeR), -e.radius * 0.06 - eyeR * 1.25);
    ctx.lineTo(side * (eyeSpread + eyeR), -e.radius * 0.06 - eyeR * 0.5);
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  if (e.isElite) {
    drawComicBurst(ctx, 0, -e.radius - 8, 5, 8.5, 4, '#FFD166', '');
  }

  if (e.burnTimer > 0) {
    drawCircleOutline(ctx, 0, -e.radius - 6, 4.5, '#FF6B35', 1.6);
  }

  ctx.restore();

  // Crisp Kawaii HP bar when injured (non-boss)
  if (!e.isBoss && e.hp < e.maxHp) {
    const bw = Math.max(26, e.radius * 1.5);
    const bh = 5;
    const bx = e.x - bw / 2;
    const by = e.y + e.radius + 7;
    ctx.fillStyle = INK_COLOR;
    ctx.fillRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = e.isElite ? '#F59E0B' : '#22C55E';
    ctx.fillRect(bx, by, bw * Math.max(0, e.hp / e.maxHp), bh);
  }
}
