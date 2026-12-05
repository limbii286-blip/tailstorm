import {
  ARENA,
  CANVAS_H,
  CANVAS_W,
  ENEMY_BULLET_COLOR,
  ENEMY_BULLET_CORE,
  INK_COLOR,
  SEGMENT_SPACING,
} from '../constants';
import { getTrailPointsUpTo } from '../simulation/snake';
import type { RunState } from '../types';
import { drawArena } from './arena';
import { drawHero } from './characters';
import { drawEnemy } from './enemies';
import { drawCircleOutline, drawComicBurst, drawRisoCircle, drawRisoPoly } from './palette';

export function renderGame(
  ctx: CanvasRenderingContext2D,
  state: RunState,
  time: number,
): void {
  ctx.save();

  // Screen shake
  if (state.cameraShake > 0.2) {
    const sx = (Math.random() - 0.5) * state.cameraShake * 1.4;
    const sy = (Math.random() - 0.5) * state.cameraShake * 1.4;
    ctx.translate(sx, sy);
  }

  // 1. Arena & Biome background
  drawArena(ctx, state.biome, time, state);

  // 1.5 Floor Decals (ink splatters, scorch marks, frost cracks, slash arcs)
  for (const d of state.decals) {
    const a = Math.min(1, d.life / d.maxLife) * 0.42;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(d.x, d.y);
    ctx.rotate(d.angle);
    if (d.kind === 'ink_splat') {
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.arc(0, 0, d.radius * 0.52, 0, Math.PI * 2);
      ctx.arc(d.radius * 0.45, -d.radius * 0.2, d.radius * 0.24, 0, Math.PI * 2);
      ctx.arc(-d.radius * 0.4, d.radius * 0.3, d.radius * 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.kind === 'scorch') {
      ctx.fillStyle = '#141124';
      ctx.beginPath();
      ctx.arc(0, 0, d.radius * 0.65, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.kind === 'frost_crack') {
      ctx.strokeStyle = '#00D4C8';
      ctx.lineWidth = 2.5;
      for (let k = 0; k < 5; k++) {
        const ang = (k / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(ang) * d.radius * 0.75, Math.sin(ang) * d.radius * 0.75);
        ctx.stroke();
      }
    } else if (d.kind === 'slash_arc') {
      ctx.strokeStyle = d.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, d.radius, -0.8, 0.8);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 1.7 Interactive Biome Arena Spots
  for (const spot of state.arenaSpots) {
    ctx.save();
    const ready = spot.cooldown <= 0;
    const isLava = spot.kind === 'lava_vent';
    const isErupting = isLava && spot.activeTimer > 0 && spot.activeTimer <= 1.2;
    const isWarning = isLava && spot.activeTimer > 1.2;
    const spotCol =
      spot.kind === 'wind_gust'
        ? '#00D4C8'
        : spot.kind === 'tide_spring'
          ? '#22C55E'
          : spot.kind === 'lava_vent'
            ? '#FF3B6B'
            : '#FFD60A';

    ctx.globalAlpha = isLava ? (isErupting ? 0.65 : isWarning ? 0.45 : 0.25) : ready ? 0.55 : 0.18;
    ctx.beginPath();
    ctx.arc(spot.x, spot.y, spot.radius, 0, Math.PI * 2);
    ctx.fillStyle = spotCol;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK_COLOR;
    ctx.setLineDash(ready || isWarning ? [] : [6, 5]);
    ctx.stroke();
    ctx.setLineDash([]);

    if (ready && !isLava) {
      drawComicBurst(ctx, spot.x, spot.y, 6, 13, 6, spotCol, INK_COLOR);
    } else if (isErupting) {
      drawComicBurst(ctx, spot.x, spot.y, 8, spot.radius * 0.85, spot.radius * 0.4, '#FFD60A', '#FF3B6B');
    }
    ctx.restore();
  }

  // 2. Friendly AoE zones (underneath entities)
  for (const z of state.zones) {
    if (!z.fromPlayer) continue;
    ctx.save();
    if (z.kind === 'fire_pool') {
      const flicker = 1 + Math.sin(time * 12 + z.uid) * 0.08;
      ctx.fillStyle = 'rgba(255, 59, 107, 0.28)';
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.radius * flicker, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FF3B6B';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      drawComicBurst(ctx, z.x, z.y, 7, z.radius * 0.48 * flicker, z.radius * 0.22, '#FFD60A', '#FF7B54');
    } else if (z.kind === 'storm_zone') {
      ctx.fillStyle = 'rgba(128, 255, 219, 0.22)';
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#80FFDB';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 6]);
      ctx.stroke();
    } else if (z.kind === 'solar_flare') {
      const t = Math.min(1, z.timer / z.duration);
      ctx.fillStyle = `rgba(255, 190, 11, ${0.15 + t * 0.28})`;
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.radius * t, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFBE0B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
      ctx.stroke();
    } else if (z.kind === 'ember_mine') {
      const pulse = 1 + Math.sin(time * 8 + z.uid) * 0.14;
      drawCircleOutline(ctx, z.x, z.y, 11 * pulse, '#FF595E', 2.2);
      drawCircleOutline(ctx, z.x, z.y, 5, '#FFE066', 1.4);
    }
    ctx.restore();
  }

  // 3. Snake Ribbon / Tether following the curved trail between alive heroes
  const aliveHeroes = state.squad.filter((h) => h.alive);
  if (aliveHeroes.length >= 2) {
    const ribbonPts =
      state.trail.length >= 2
        ? getTrailPointsUpTo(state.trail, (aliveHeroes.length - 1) * SEGMENT_SPACING)
        : aliveHeroes;
    if (ribbonPts.length >= 2) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const hasStatic = state.relics.includes('static_ribbon');
      ctx.beginPath();
      ctx.moveTo(ribbonPts[0].x, ribbonPts[0].y);
      for (let i = 1; i < ribbonPts.length; i++) {
        ctx.lineTo(ribbonPts[i].x, ribbonPts[i].y);
      }
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = hasStatic ? 12 : 10;
      ctx.stroke();

      ctx.strokeStyle = hasStatic ? '#22D3EE' : '#FFE8A3';
      ctx.lineWidth = hasStatic ? 6 : 5;
      ctx.stroke();
      ctx.restore();
    }
  }

  // 4. Pickups (Risograph coins, hearts & comic stars)
  for (const p of state.pickups) {
    const bobY = p.y + Math.sin(p.bobPhase) * 3;
    if (p.kind === 'gold') {
      drawRisoCircle(ctx, p.x, bobY, 8, '#FFD60A', '#FF3B6B', 2.2);
    } else if (p.kind === 'heart') {
      drawRisoCircle(ctx, p.x, bobY, 9.5, '#00D4C8', '#FF3B6B', 2.2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(p.x - 4, bobY - 1.5, 8, 3);
      ctx.fillRect(p.x - 1.5, bobY - 4, 3, 8);
    } else {
      drawComicBurst(ctx, p.x, bobY, 5, 11, 5, '#FFD60A', '#00D4C8');
    }
  }

  // 5. Enemies
  for (const e of state.enemies) {
    drawEnemy(ctx, e, time);
  }

  // 5.5 Friendly Summons (Puppet, Bee, Armored Turret)
  for (const sm of state.summons) {
    ctx.save();
    ctx.translate(sm.x, sm.y);
    if (sm.kind === 'turret') {
      drawRisoPoly(
        ctx,
        [
          [-12, -12],
          [12, -12],
          [12, 12],
          [-12, 12],
        ],
        '#0284C7',
        '#00D4C8',
        2.4,
      );
      drawCircleOutline(ctx, 0, 0, 5, '#FFD60A', 1.8);
    } else if (sm.kind === 'puppet') {
      drawRisoCircle(ctx, 0, 0, sm.radius, '#14B8A6', '#FFD60A', 2.2);
      drawCircleOutline(ctx, -3, -2, 2, '#FFFFFF', 1);
      drawCircleOutline(ctx, 3, -2, 2, '#FFFFFF', 1);
    } else {
      const buzz = Math.sin(time * 24 + sm.uid) * 2;
      drawRisoCircle(ctx, 0, buzz, sm.radius, '#FFD60A', '#141124', 2);
    }
    ctx.restore();
  }

  // 6. Dash ghosts + Hero Squad (drawn tail-to-head so Head stands on top)
  for (const g of state.dashGhosts) {
    ctx.save();
    ctx.globalAlpha = g.alpha;
    drawHero(ctx, g.defId, {
      x: g.x,
      y: g.y,
      angle: g.angle,
      radius: 14,
      showShadow: false,
    });
    ctx.restore();
  }

  for (let i = aliveHeroes.length - 1; i >= 0; i--) {
    const h = aliveHeroes[i];
    const isHead = i === 0;
    drawHero(ctx, h.defId, {
      x: h.x,
      y: h.y,
      angle: h.angle,
      radius: isHead ? 20 : 17,
      tier: h.tier,
      animPhase: h.animPhase,
      attackAnim: h.attackAnimTimer,
      flash: h.flashTimer > 0,
      isHead,
      hasShield: h.hasShield,
      showWeapon: true,
    });
  }

  // Subtle directional chevron ahead of Head
  if (aliveHeroes.length > 0 && state.phase === 'wave') {
    const head = aliveHeroes[0];
    const ax = head.x + Math.cos(state.headAngle) * 28;
    const ay = head.y + Math.sin(state.headAngle) * 28;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(state.headAngle);
    ctx.beginPath();
    ctx.moveTo(7, 0);
    ctx.lineTo(-4, -5);
    ctx.lineTo(-4, 5);
    ctx.closePath();
    ctx.fillStyle = state.dashTimer > 0 ? '#67E8F9' : '#FFE066';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = INK_COLOR;
    ctx.stroke();
    ctx.restore();
  }

  // 7. Friendly projectiles (with motion trails)
  for (const p of state.projectiles) {
    if (!p.fromPlayer) continue;
    if (p.trail && p.trail.length > 1) {
      ctx.save();
      ctx.lineCap = 'round';
      for (let t = 0; t < p.trail.length - 1; t++) {
        const alpha = (1 - t / p.trail.length) * 0.45;
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = Math.max(2, p.radius * (1 - t / p.trail.length));
        ctx.beginPath();
        ctx.moveTo(p.trail[t].x, p.trail[t].y);
        ctx.lineTo(p.trail[t + 1].x, p.trail[t + 1].y);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.kind === 'boomerang') {
      ctx.rotate(time * 16);
      drawComicBurst(ctx, 0, 0, 4, p.radius, p.radius * 0.45, p.color, '#FF3B6B');
    } else if (p.kind === 'arrow' || p.kind === 'icicle' || p.kind === 'wind_blade') {
      ctx.rotate(Math.atan2(p.vy, p.vx));
      ctx.beginPath();
      ctx.moveTo(p.radius * 1.6, 0);
      ctx.lineTo(-p.radius, -p.radius * 0.7);
      ctx.lineTo(-p.radius * 0.5, 0);
      ctx.lineTo(-p.radius, p.radius * 0.7);
      ctx.closePath();
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = INK_COLOR;
      ctx.stroke();
    } else {
      drawCircleOutline(ctx, 0, 0, p.radius, p.color, 2);
      if (p.glowColor) {
        ctx.fillStyle = p.glowColor;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // 8. Lightning arcs
  for (const arc of state.lightningArcs) {
    if (arc.points.length < 2) continue;
    ctx.save();
    ctx.globalAlpha = arc.life / arc.maxLife;
    ctx.strokeStyle = arc.color;
    ctx.lineWidth = arc.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(arc.points[0].x, arc.points[0].y);
    for (let i = 1; i < arc.points.length; i++) {
      const mx = (arc.points[i - 1].x + arc.points[i].x) / 2 + (Math.random() - 0.5) * 14;
      const my = (arc.points[i - 1].y + arc.points[i].y) / 2 + (Math.random() - 0.5) * 14;
      ctx.lineTo(mx, my);
      ctx.lineTo(arc.points[i].x, arc.points[i].y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // 9. PRIORITY HAZARD LAYER: Enemy telegraphs, lasers & magenta-red enemy bullets
  for (const z of state.zones) {
    if (z.fromPlayer) continue;
    ctx.save();
    if (z.kind === 'lava_pool') {
      ctx.fillStyle = 'rgba(249, 115, 22, 0.38)';
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#EA580C';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else if (z.kind === 'enemy_slam' || z.kind === 'boom_telegraph') {
      const t = Math.min(1, z.timer / z.duration);
      ctx.fillStyle = 'rgba(255, 71, 87, 0.18)';
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 71, 87, 0.34)';
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.radius * t, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FF4757';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (z.kind === 'enemy_laser') {
      const ang = z.angle ?? 0;
      const len = z.length ?? 500;
      const x2 = z.x + Math.cos(ang) * len;
      const y2 = z.y + Math.sin(ang) * len;
      ctx.lineCap = 'round';
      if (z.timer < z.duration * 0.72) {
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.65)';
        ctx.lineWidth = 4;
        ctx.setLineDash([12, 8]);
      } else {
        ctx.strokeStyle = '#FFE4E6';
        ctx.lineWidth = z.radius * 1.2;
        ctx.beginPath();
        ctx.moveTo(z.x, z.y);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.strokeStyle = '#F43F5E';
        ctx.lineWidth = z.radius * 0.75;
      }
      ctx.beginPath();
      ctx.moveTo(z.x, z.y);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  for (const p of state.projectiles) {
    if (p.fromPlayer) continue;
    drawCircleOutline(ctx, p.x, p.y, p.radius, ENEMY_BULLET_COLOR, 2.4);
    ctx.fillStyle = ENEMY_BULLET_CORE;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }

  // 10. Particles & Floating Texts
  for (const pt of state.particles) {
    ctx.save();
    ctx.globalAlpha = pt.alpha;
    if (pt.ring) {
      const progress = 1 - pt.life / pt.maxLife;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * (0.35 + progress * 0.65), 0, Math.PI * 2);
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 3.5 * (1 - progress * 0.6);
      ctx.stroke();
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.textAlign = 'center';
  for (const ft of state.floatingTexts) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, ft.life / ft.maxLife * 1.4);
    ctx.font = `700 ${Math.round(14 * ft.scale)}px "Archivo Black", "Space Grotesk", sans-serif`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK_COLOR;
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  // Radial comic speed lines during Dash or Frenzy!
  if ((state.dashTimer > 0 || state.frenzyTimer > 0) && state.phase === 'wave') {
    ctx.save();
    ctx.strokeStyle = state.dashTimer > 0 ? 'rgba(0, 212, 200, 0.45)' : 'rgba(255, 214, 10, 0.35)';
    ctx.lineWidth = 2.5;
    const cx = CANVAS_W / 2;
    const cy = CANVAS_H / 2;
    for (let s = 0; s < 16; s++) {
      const a = (s / 16) * Math.PI * 2 + time * 3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 390, cy + Math.sin(a) * 230);
      ctx.lineTo(cx + Math.cos(a) * 560, cy + Math.sin(a) * 340);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 11. Wave / Boss / Clear / Combo Banners
  if (state.combo >= 5 && state.phase === 'wave') {
    ctx.save();
    drawComicBurst(ctx, ARENA.x + ARENA.w - 148, ARENA.y + 27, 6, 12, 5.5, '#FFD60A', '#FF3B6B');
    ctx.textAlign = 'right';
    ctx.font = '700 20px "Archivo Black", sans-serif';
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = INK_COLOR;
    const comboText = `x${state.combo} KOMBO!`;
    ctx.strokeText(comboText, ARENA.x + ARENA.w - 16, ARENA.y + 34);
    ctx.fillStyle = '#FFD60A';
    ctx.fillText(comboText, ARENA.x + ARENA.w - 16, ARENA.y + 34);
    ctx.restore();
  }

  if (state.waveBannerTimer > 0 && state.phase === 'wave') {
    const alpha = Math.min(1, state.waveBannerTimer * 1.5);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.font = '700 36px "Archivo Black", sans-serif';
    ctx.lineWidth = 6.5;
    ctx.strokeStyle = INK_COLOR;
    const label = state.bossBannerTimer > 0 ? `BOSS: ${state.bossBannerName}!` : `DALGA ${state.wave}`;
    ctx.strokeText(label, CANVAS_W / 2, ARENA.y + 82);
    ctx.fillStyle = state.bossBannerTimer > 0 ? '#FF3B6B' : '#FFD60A';
    ctx.fillText(label, CANVAS_W / 2, ARENA.y + 82);
    ctx.restore();
  }

  if (state.phase === 'wave_clear') {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '700 42px "Archivo Black", sans-serif';
    ctx.lineWidth = 7.5;
    ctx.strokeStyle = INK_COLOR;
    ctx.strokeText('DALGA TAMAM!', CANVAS_W / 2, CANVAS_H / 2 - 20);
    ctx.fillStyle = '#00D4C8';
    ctx.fillText('DALGA TAMAM!', CANVAS_W / 2, CANVAS_H / 2 - 20);
    ctx.restore();
  }

  ctx.restore();
}
