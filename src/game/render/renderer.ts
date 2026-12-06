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
import { drawCircleOutline, drawComicBurst, drawGlowCircle, drawRisoCircle, drawRisoPoly } from './palette';

export function renderGame(
  ctx: CanvasRenderingContext2D,
  state: RunState,
  time: number,
): void {
  ctx.save();

  // Screen shake
  if (state.cameraShake > 0.2 && (state.phase === 'wave' || state.phase === 'wave_clear')) {
    const sx = (Math.random() - 0.5) * state.cameraShake * 1.4;
    const sy = (Math.random() - 0.5) * state.cameraShake * 1.4;
    ctx.translate(sx, sy);
  }

  // 1. Night Temple Courtyard Arena
  drawArena(ctx, state.biome, time, state);

  // 1.5 Floor Decals (ink brush splatters, scorch marks, frost cracks, slash arcs)
  for (const d of state.decals) {
    const a = Math.min(1, d.life / d.maxLife) * 0.45;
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
      ctx.fillStyle = '#090714';
      ctx.beginPath();
      ctx.arc(0, 0, d.radius * 0.65, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.kind === 'frost_crack') {
      ctx.strokeStyle = '#72EFDD';
      ctx.lineWidth = 2.2;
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

  // 1.7 Interactive Shrine Spots
  for (const spot of state.arenaSpots) {
    ctx.save();
    const ready = spot.cooldown <= 0;
    const isLava = spot.kind === 'lava_vent';
    const isErupting = isLava && spot.activeTimer > 0 && spot.activeTimer <= 1.2;
    const isWarning = isLava && spot.activeTimer > 1.2;
    const spotCol =
      spot.kind === 'wind_gust'
        ? '#72EFDD'
        : spot.kind === 'tide_spring'
          ? '#34D399'
          : spot.kind === 'lava_vent'
            ? '#FF4D5A'
            : '#FFD166';

    if (ready || isErupting) {
      drawGlowCircle(ctx, spot.x, spot.y, spot.radius * 1.45, spotCol, 0.25);
    }
    ctx.globalAlpha = isLava ? (isErupting ? 0.72 : isWarning ? 0.45 : 0.22) : ready ? 0.65 : 0.16;
    ctx.beginPath();
    ctx.arc(spot.x, spot.y, spot.radius, 0, Math.PI * 2);
    ctx.fillStyle = spotCol;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#FFF5E4';
    ctx.setLineDash(ready || isWarning ? [] : [5, 5]);
    ctx.stroke();
    ctx.setLineDash([]);

    if (ready && !isLava) {
      drawComicBurst(ctx, spot.x, spot.y, 6, 12, 5.5, spotCol, INK_COLOR);
    } else if (isErupting) {
      drawComicBurst(ctx, spot.x, spot.y, 8, spot.radius * 0.85, spot.radius * 0.4, '#FFD166', '#FF4D5A');
    }
    ctx.restore();
  }

  // 1.8 Stone Shrine Lantern Pillars (tactical cover)
  if (state.pillars && state.pillars.length > 0) {
    for (const pil of state.pillars) {
      ctx.save();
      drawGlowCircle(ctx, pil.x, pil.y, pil.radius * 1.9, pil.color, 0.22);
      ctx.fillStyle = 'rgba(6, 5, 14, 0.55)';
      ctx.beginPath();
      ctx.arc(pil.x + 3, pil.y + 4, pil.radius, 0, Math.PI * 2);
      ctx.fill();

      // Stone pedestal octagon
      drawCircleOutline(ctx, pil.x, pil.y, pil.radius, '#252942', 2.8, INK_COLOR);
      // Glowing paper lantern core
      drawCircleOutline(ctx, pil.x, pil.y, pil.radius * 0.56, pil.color, 2, INK_COLOR);
      ctx.fillStyle = '#FFF3C4';
      ctx.beginPath();
      ctx.arc(pil.x, pil.y, pil.radius * 0.24, 0, Math.PI * 2);
      ctx.fill();

      if (pil.destructible && pil.hp < pil.maxHp) {
        const ratio = Math.max(0, pil.hp / pil.maxHp);
        ctx.strokeStyle = '#FFD166';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(pil.x, pil.y, pil.radius + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 2. Friendly AoE zones (underneath entities)
  for (const z of state.zones) {
    if (!z.fromPlayer) continue;
    ctx.save();
    if (z.kind === 'fire_pool') {
      const flicker = 1 + Math.sin(time * 12 + z.uid) * 0.08;
      ctx.fillStyle = 'rgba(255, 77, 90, 0.28)';
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.radius * flicker, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FF6B35';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      drawComicBurst(ctx, z.x, z.y, 7, z.radius * 0.45 * flicker, z.radius * 0.2, '#FFD166', '#FF4D5A');
    } else if (z.kind === 'storm_zone') {
      ctx.fillStyle = 'rgba(114, 239, 221, 0.2)';
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#72EFDD';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([8, 6]);
      ctx.stroke();
    } else if (z.kind === 'solar_flare') {
      const t = Math.min(1, z.timer / z.duration);
      ctx.fillStyle = `rgba(255, 209, 102, ${0.15 + t * 0.3})`;
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.radius * t, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
      ctx.stroke();
    } else if (z.kind === 'ember_mine') {
      const pulse = 1 + Math.sin(time * 8 + z.uid) * 0.14;
      drawGlowCircle(ctx, z.x, z.y, 24 * pulse, '#FF4D5A', 0.3);
      drawCircleOutline(ctx, z.x, z.y, 10 * pulse, '#FF4D5A', 2);
      drawCircleOutline(ctx, z.x, z.y, 4.5, '#FFD166', 1.2);
    }
    ctx.restore();
  }

  // 2.5 Whirlpool Vortexes (Gölet Girdabı)
  for (const wp of state.whirlpools) {
    const t = Math.max(0, wp.timer / wp.maxTimer);
    ctx.save();
    // Captured pond loop polygon flash
    if (wp.polygon.length >= 3) {
      ctx.beginPath();
      ctx.moveTo(wp.polygon[0].x, wp.polygon[0].y);
      for (let i = 1; i < wp.polygon.length; i++) {
        ctx.lineTo(wp.polygon[i].x, wp.polygon[i].y);
      }
      ctx.closePath();
      ctx.fillStyle = `rgba(56, 189, 248, ${0.26 * t})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.75 * t})`;
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Rotating water vortex arms at center
    ctx.translate(wp.x, wp.y);
    ctx.rotate(time * 9);
    for (let arm = 0; arm < 4; arm++) {
      const a = (arm / 4) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(0, 0, wp.radius * (0.25 + (1 - t) * 0.55), a, a + 1.1);
      ctx.strokeStyle = `rgba(14, 165, 233, ${0.85 * t})`;
      ctx.lineWidth = 5 * t + 1.5;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3. Duckling Squad (no rope/ribbon by default; subtle electric arc only when static_ribbon is owned)
  const aliveHeroes = state.squad.filter((h) => h.alive);
  if (aliveHeroes.length >= 2 && state.relics.includes('static_ribbon')) {
    const ribbonPts =
      state.trail.length >= 2
        ? getTrailPointsUpTo(state.trail, (aliveHeroes.length - 1) * SEGMENT_SPACING)
        : aliveHeroes;
    if (ribbonPts.length >= 2) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(ribbonPts[0].x, ribbonPts[0].y);
      for (let i = 1; i < ribbonPts.length; i++) {
        ctx.lineTo(ribbonPts[i].x, ribbonPts[i].y);
      }
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 10;
      ctx.stroke();
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }
  }

  // 4. Pickups (Glowing Spirit Orbs / Kitsunebi)
  for (const p of state.pickups) {
    const bobY = p.y + Math.sin(p.bobPhase) * 3;
    if (p.kind === 'gold') {
      drawGlowCircle(ctx, p.x, bobY, 18, '#FFD166', 0.32);
      drawRisoCircle(ctx, p.x, bobY, 7.5, '#FFD166', '#FF4D5A', 2);
    } else if (p.kind === 'heart') {
      drawGlowCircle(ctx, p.x, bobY, 20, '#34D399', 0.35);
      drawRisoCircle(ctx, p.x, bobY, 9, '#34D399', '#00D4C8', 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(p.x - 4, bobY - 1.5, 8, 3);
      ctx.fillRect(p.x - 1.5, bobY - 4, 3, 8);
    } else {
      drawGlowCircle(ctx, p.x, bobY, 22, '#FFD166', 0.4);
      drawComicBurst(ctx, p.x, bobY, 5, 11, 5, '#FFD166', '#FF4D5A');
    }
  }

  // 5. Enemies (Yokai)
  for (const e of state.enemies) {
    drawEnemy(ctx, e, time);
  }

  // 5.5 Friendly Spirit Summons
  for (const sm of state.summons) {
    ctx.save();
    ctx.translate(sm.x, sm.y);
    drawGlowCircle(ctx, 0, 0, sm.radius * 2, sm.color, 0.24);
    if (sm.kind === 'turret') {
      drawRisoPoly(
        ctx,
        [
          [-12, -12],
          [12, -12],
          [12, 12],
          [-12, 12],
        ],
        '#0EA5E9',
        '#FFD166',
        2.4,
      );
      drawCircleOutline(ctx, 0, 0, 5, '#FFD166', 1.8);
    } else if (sm.kind === 'puppet') {
      drawRisoCircle(ctx, 0, 0, sm.radius, '#14B8A6', '#FFD166', 2.2);
      drawCircleOutline(ctx, -3, -2, 2, '#FFFFFF', 1);
      drawCircleOutline(ctx, 3, -2, 2, '#FFFFFF', 1);
    } else {
      const buzz = Math.sin(time * 24 + sm.uid) * 2;
      drawRisoCircle(ctx, 0, buzz, sm.radius, '#FFD166', '#FF4D5A', 2);
    }
    ctx.restore();
  }

  // 6. Dash ghosts + Lantern Dragon Squad (drawn tail-to-head so Dragon Head stands on top)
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
    // Warm festival lantern halo under every dragon segment!
    drawGlowCircle(
      ctx,
      h.x,
      h.y,
      isHead ? 42 : 30,
      isHead ? '#FFD166' : '#FF8FA3',
      isHead ? 0.34 : 0.2,
    );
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
      showWeapon: !isHead,
    });
  }

  // 7. Friendly projectiles (with luminous motion trails)
  for (const p of state.projectiles) {
    if (!p.fromPlayer) continue;
    if (p.trail && p.trail.length > 1) {
      ctx.save();
      ctx.lineCap = 'round';
      for (let t = 0; t < p.trail.length - 1; t++) {
        const alpha = (1 - t / p.trail.length) * 0.5;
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
      drawComicBurst(ctx, 0, 0, 4, p.radius, p.radius * 0.45, p.color, '#FF4D5A');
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
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = INK_COLOR;
      ctx.stroke();
    } else {
      drawCircleOutline(ctx, 0, 0, p.radius, p.color, 1.8);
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

  // 9. PRIORITY HAZARD LAYER: Enemy telegraphs, lasers & crimson-rose bullets
  for (const z of state.zones) {
    if (z.fromPlayer) continue;
    ctx.save();
    if (z.kind === 'lava_pool') {
      const col = z.color || '#FF6B35';
      ctx.save();
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.arc(z.x - z.radius * 0.28, z.y - z.radius * 0.2, 3.2, 0, Math.PI * 2);
      ctx.arc(z.x + z.radius * 0.25, z.y + z.radius * 0.22, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (z.kind === 'enemy_slam' || z.kind === 'boom_telegraph') {
      const t = Math.min(1, z.timer / z.duration);
      const col = z.color || '#FF2E63';
      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.34;
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.radius * t, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.92;
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.8;
      ctx.stroke();
      ctx.restore();
    } else if (z.kind === 'enemy_laser') {
      const ang = z.angle ?? 0;
      const len = z.length ?? 500;
      const x2 = z.x + Math.cos(ang) * len;
      const y2 = z.y + Math.sin(ang) * len;
      ctx.lineCap = 'round';
      if (z.timer < z.duration * 0.72) {
        ctx.strokeStyle = 'rgba(255, 46, 99, 0.65)';
        ctx.lineWidth = 4;
        ctx.setLineDash([12, 8]);
      } else {
        ctx.strokeStyle = '#FFE4E6';
        ctx.lineWidth = z.radius * 1.2;
        ctx.beginPath();
        ctx.moveTo(z.x, z.y);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.strokeStyle = '#FF2E63';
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
    const col = p.color || ENEMY_BULLET_COLOR;
    const ang = Math.atan2(p.vy, p.vx);

    if (p.kind === 'enemy_dart') {
      drawGlowCircle(ctx, p.x, p.y, p.radius * 1.9, col, 0.24);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(p.radius * 1.75, 0);
      ctx.lineTo(-p.radius * 1.05, -p.radius * 0.72);
      ctx.lineTo(-p.radius * 0.55, 0);
      ctx.lineTo(-p.radius * 1.05, p.radius * 0.72);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = INK_COLOR;
      ctx.stroke();
      ctx.fillStyle = '#E0F2FE';
      ctx.fillRect(-p.radius * 0.3, -1.2, p.radius * 1.2, 2.4);
      ctx.restore();
    } else if (p.kind === 'enemy_bubble') {
      drawGlowCircle(ctx, p.x, p.y, p.radius * 1.7, col, 0.2);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(236, 72, 153, 0.28)';
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = col;
      ctx.stroke();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = INK_COLOR;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-p.radius * 0.28, -p.radius * 0.28, p.radius * 0.35, Math.PI, Math.PI * 1.65);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    } else if (p.kind === 'enemy_spike') {
      drawGlowCircle(ctx, p.x, p.y, p.radius * 1.9, col, 0.25);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(time * 9 + p.uid);
      drawComicBurst(ctx, 0, 0, 4, p.radius * 1.35, p.radius * 0.55, col, INK_COLOR);
      ctx.restore();
    } else if (p.kind === 'enemy_wave') {
      drawGlowCircle(ctx, p.x, p.y, p.radius * 1.6, col, 0.22);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.arc(-p.radius * 0.25, 0, p.radius * 1.05, -1.05, 1.05);
      ctx.lineCap = 'round';
      ctx.lineWidth = 6.5;
      ctx.strokeStyle = INK_COLOR;
      ctx.stroke();
      ctx.lineWidth = 4;
      ctx.strokeStyle = col;
      ctx.stroke();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = '#FFF1F2';
      ctx.stroke();
      ctx.restore();
    } else if (p.kind === 'enemy_slime') {
      drawGlowCircle(ctx, p.x, p.y, p.radius * 1.8, col, 0.22);
      ctx.save();
      ctx.translate(p.x, p.y);
      const wobble = 1 + Math.sin(time * 12 + p.uid) * 0.1;
      ctx.scale(wobble, 2 - wobble);
      drawCircleOutline(ctx, 0, 0, p.radius, col, 2);
      ctx.fillStyle = '#DCFCE7';
      ctx.beginPath();
      ctx.arc(-p.radius * 0.28, -p.radius * 0.25, p.radius * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (p.kind === 'enemy_venom') {
      drawGlowCircle(ctx, p.x, p.y, p.radius * 1.9, col, 0.26);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(p.radius * 1.5, 0);
      ctx.lineTo(0, -p.radius * 0.75);
      ctx.lineTo(-p.radius * 1.2, 0);
      ctx.lineTo(0, p.radius * 0.75);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = INK_COLOR;
      ctx.stroke();
      ctx.fillStyle = '#EDE9FE';
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      drawGlowCircle(ctx, p.x, p.y, p.radius * 2.1, col, 0.28);
      drawCircleOutline(ctx, p.x, p.y, p.radius, col, 2);
      ctx.fillStyle = ENEMY_BULLET_CORE;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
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
      ctx.lineWidth = 3.2 * (1 - progress * 0.6);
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
    ctx.globalAlpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
    ctx.font = `700 ${Math.round(14 * ft.scale)}px "Fredoka", "Space Grotesk", sans-serif`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK_COLOR;
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  // Radial spirit wind lines during Dash, Frenzy, Perfect Dash, or Ult!
  if ((state.dashTimer > 0 || state.frenzyTimer > 0 || state.ultFlashTimer > 0 || state.perfectDashTimer > 0) && state.phase === 'wave') {
    ctx.save();
    ctx.strokeStyle =
      state.ultFlashTimer > 0
        ? 'rgba(255, 209, 102, 0.55)'
        : state.perfectDashTimer > 0
          ? 'rgba(114, 239, 221, 0.6)'
          : state.dashTimer > 0
            ? 'rgba(255, 143, 177, 0.45)'
            : 'rgba(255, 209, 102, 0.35)';
    ctx.lineWidth = state.ultFlashTimer > 0 ? 3.5 : 2.2;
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
    drawComicBurst(ctx, ARENA.x + ARENA.w - 148, ARENA.y + 27, 6, 12, 5.5, '#FFD166', '');
    ctx.textAlign = 'right';
    ctx.font = '700 20px "Fredoka", "Archivo Black", sans-serif';
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = INK_COLOR;
    const comboText = `x${state.combo} KOMBO!`;
    ctx.strokeText(comboText, ARENA.x + ARENA.w - 16, ARENA.y + 34);
    ctx.fillStyle = '#FFD166';
    ctx.fillText(comboText, ARENA.x + ARENA.w - 16, ARENA.y + 34);
    ctx.restore();
  }

  if (state.waveBannerTimer > 0 && state.phase === 'wave') {
    const alpha = Math.min(1, state.waveBannerTimer * 1.5);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.font = '700 34px "Fredoka", "Archivo Black", sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeStyle = INK_COLOR;
    const label = state.bossBannerTimer > 0 ? `BOSS: ${state.bossBannerName}!` : `DALGA ${state.wave}`;
    ctx.strokeText(label, CANVAS_W / 2, ARENA.y + 82);
    ctx.fillStyle = state.bossBannerTimer > 0 ? '#FF4D6D' : '#FFD166';
    ctx.fillText(label, CANVAS_W / 2, ARENA.y + 82);
    ctx.restore();
  }

  if (state.phase === 'wave_clear') {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '700 40px "Fredoka", "Archivo Black", sans-serif';
    ctx.lineWidth = 7;
    ctx.strokeStyle = INK_COLOR;
    ctx.strokeText('GÖLET TEMİZLENDİ!', CANVAS_W / 2, CANVAS_H / 2 - 20);
    ctx.fillStyle = '#FFD166';
    ctx.fillText('GÖLET TEMİZLENDİ!', CANVAS_W / 2, CANVAS_H / 2 - 20);
    ctx.restore();
  }

  ctx.restore();
}
