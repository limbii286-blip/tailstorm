import {
  ARENA,
  BASE_SPEED,
  DASH_COOLDOWN,
  DASH_DURATION,
  DASH_MULTIPLIER,
  SEGMENT_SPACING,
  TRAIL_SAMPLE_STEP,
  TURN_SPEED,
} from '../constants';
import { computeSynergies, getSynergyTier } from '../data/synergies';
import { angleDiff, clamp, dist, lerp, normalizeAngle } from '../rng';
import type { HeroInstance, InputState, RunState, TrailPoint } from '../types';

export interface SnakeMoveCallbacks {
  onWallBounce?: (x: number, y: number, angle: number) => void;
  onDash?: (x: number, y: number, gale4: boolean) => void;
}

/**
 * Initializes the head trail backward from (startX, startY) along startAngle
 * and places all alive heroes at exact SEGMENT_SPACING intervals.
 */
export function initSnakePositions(
  squad: HeroInstance[],
  startX: number,
  startY: number,
  startAngle: number,
): TrailPoint[] {
  const totalLen = Math.max(4, squad.length + 2) * SEGMENT_SPACING;
  const steps = Math.ceil(totalLen / TRAIL_SAMPLE_STEP);
  const trail: TrailPoint[] = [];
  const dx = Math.cos(startAngle);
  const dy = Math.sin(startAngle);

  for (let i = 0; i <= steps; i++) {
    trail.push({
      x: startX - dx * (i * TRAIL_SAMPLE_STEP),
      y: startY - dy * (i * TRAIL_SAMPLE_STEP),
    });
  }

  positionSquadAlongTrail(squad, trail, startAngle);
  return trail;
}

/**
 * Samples a position and forward tangent angle along `trail` at exact arc length `targetDist`.
 */
export function sampleTrailAtDistance(
  trail: readonly TrailPoint[],
  targetDist: number,
): { x: number; y: number; angle: number } {
  if (trail.length === 0) return { x: 0, y: 0, angle: 0 };
  if (trail.length === 1) return { x: trail[0].x, y: trail[0].y, angle: 0 };

  if (targetDist <= 0) {
    const p0 = trail[0];
    const p1 = trail[1];
    return {
      x: p0.x,
      y: p0.y,
      angle: Math.atan2(p0.y - p1.y, p0.x - p1.x),
    };
  }

  let accumDist = 0;
  for (let i = 0; i < trail.length - 1; i++) {
    const p0 = trail[i];
    const p1 = trail[i + 1];
    const segLen = dist(p0.x, p0.y, p1.x, p1.y);
    if (segLen > 0.0001 && accumDist + segLen >= targetDist) {
      const remain = targetDist - accumDist;
      const t = clamp(remain / segLen, 0, 1);
      const currX = lerp(p0.x, p1.x, t);
      const currY = lerp(p0.y, p1.y, t);

      // Tangent pointing forward toward the head:
      // p0 is closer to head (lower arc length), p1 is farther along the trail
      return {
        x: currX,
        y: currY,
        angle: Math.atan2(p0.y - p1.y, p0.x - p1.x),
      };
    }
    accumDist += segLen;
  }

  const last = trail[trail.length - 1];
  const prev = trail[trail.length - 2];
  return {
    x: last.x,
    y: last.y,
    angle: Math.atan2(prev.y - last.y, prev.x - last.x),
  };
}

/**
 * Returns the polyline points from `trail[0]` up to exact arc length `maxDist`.
 */
export function getTrailPointsUpTo(
  trail: readonly TrailPoint[],
  maxDist: number,
): TrailPoint[] {
  if (trail.length === 0) return [];
  if (trail.length === 1 || maxDist <= 0) return [{ x: trail[0].x, y: trail[0].y }];

  const pts: TrailPoint[] = [{ x: trail[0].x, y: trail[0].y }];
  let accumDist = 0;

  for (let i = 0; i < trail.length - 1; i++) {
    const p0 = trail[i];
    const p1 = trail[i + 1];
    const segLen = dist(p0.x, p0.y, p1.x, p1.y);
    if (segLen <= 0.0001) continue;

    if (accumDist + segLen >= maxDist) {
      const remain = maxDist - accumDist;
      const t = clamp(remain / segLen, 0, 1);
      pts.push({
        x: lerp(p0.x, p1.x, t),
        y: lerp(p0.y, p1.y, t),
      });
      return pts;
    }

    pts.push({ x: p1.x, y: p1.y });
    accumDist += segLen;
  }

  return pts;
}

/**
 * Positions every alive hero at exact arc-length i * SEGMENT_SPACING along the trail.
 * Dead heroes are skipped so the living snake closes ranks cleanly.
 */
export function positionSquadAlongTrail(
  squad: HeroInstance[],
  trail: readonly TrailPoint[],
  headAngle: number,
): void {
  if (trail.length === 0) return;

  const aliveHeroes = squad.filter((h) => h.alive);
  if (aliveHeroes.length === 0) return;

  // Head sits at trail[0]
  aliveHeroes[0].x = trail[0].x;
  aliveHeroes[0].y = trail[0].y;
  aliveHeroes[0].angle = headAngle;

  for (let hIdx = 1; hIdx < aliveHeroes.length; hIdx++) {
    const targetDist = hIdx * SEGMENT_SPACING;
    const sample = sampleTrailAtDistance(trail, targetDist);
    // Use the tangent on the trail at targetDist
    const hero = aliveHeroes[hIdx];
    hero.x = sample.x;
    hero.y = sample.y;
    hero.angle = sample.angle;
  }
}

export function getEffectiveMoveSpeed(state: RunState): number {
  const synergies = computeSynergies(state.squad);
  const galeTier = getSynergyTier(synergies, 'gale');
  let mult = 1;
  if (galeTier >= 2) mult += 0.15;
  if (galeTier >= 4) mult += 0.15; // total +30%
  if (state.relics.includes('turbo_boots')) mult += 0.15;
  if (state.hasteTimer > 0) mult += 0.25;
  if (state.dashTimer > 0) mult *= DASH_MULTIPLIER;
  return BASE_SPEED * mult;
}

export function getEffectiveDashCooldown(state: RunState): number {
  const synergies = computeSynergies(state.squad);
  const galeTier = getSynergyTier(synergies, 'gale');
  let mult = 1;
  if (galeTier >= 2) mult *= 0.8;
  if (state.relics.includes('turbo_boots')) mult *= 0.75;
  return DASH_COOLDOWN * mult;
}

export function updateSnakeMovement(
  state: RunState,
  input: InputState,
  dt: number,
  callbacks?: SnakeMoveCallbacks,
): void {
  const aliveHead = state.squad.find((h) => h.alive);
  if (!aliveHead) return;

  // Head-death handoff: if the previous head died, trim the old front of the trail
  // so the new head leads cleanly from its current position without folding backward.
  if (
    state.trail.length > 1 &&
    dist(aliveHead.x, aliveHead.y, state.trail[0].x, state.trail[0].y) > SEGMENT_SPACING * 0.5
  ) {
    let closestIdx = 0;
    let closestDist = Infinity;
    for (let i = 0; i < state.trail.length; i++) {
      const d = dist(aliveHead.x, aliveHead.y, state.trail[i].x, state.trail[i].y);
      if (d < closestDist) {
        closestDist = d;
        closestIdx = i;
      }
    }
    state.trail = state.trail.slice(closestIdx);
    state.trail[0] = { x: aliveHead.x, y: aliveHead.y };
    state.headAngle = aliveHead.angle;
  }

  // Timers
  if (state.dashTimer > 0) state.dashTimer = Math.max(0, state.dashTimer - dt);
  if (state.dashCooldown > 0) state.dashCooldown = Math.max(0, state.dashCooldown - dt);
  if (state.hasteTimer > 0) state.hasteTimer = Math.max(0, state.hasteTimer - dt);
  if (state.frenzyTimer > 0) state.frenzyTimer = Math.max(0, state.frenzyTimer - dt);
  if (state.critBoostTimer > 0) state.critBoostTimer = Math.max(0, state.critBoostTimer - dt);
  if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - dt);
  if (state.ultFlashTimer > 0) state.ultFlashTimer = Math.max(0, state.ultFlashTimer - dt);
  if (state.perfectDashTimer > 0) state.perfectDashTimer = Math.max(0, state.perfectDashTimer - dt);
  if (state.perfectDashCooldown > 0) state.perfectDashCooldown = Math.max(0, state.perfectDashCooldown - dt);

  // Dash activation
  if (input.dashPressed && state.dashCooldown <= 0 && state.dashTimer <= 0) {
    state.dashTimer = DASH_DURATION;
    state.dashCooldown = getEffectiveDashCooldown(state);
    state.invulnTimer = Math.max(state.invulnTimer, DASH_DURATION);
    state.tutorial.dashed = true;
    const synergies = computeSynergies(state.squad);
    const gale4 = getSynergyTier(synergies, 'gale') >= 4;
    callbacks?.onDash?.(aliveHead.x, aliveHead.y, gale4);
  }

  // Steering (explicit left/right buttons take priority over mouse/touch follow)
  const turnRate = state.dashTimer > 0 ? TURN_SPEED * 1.15 : TURN_SPEED;
  if (input.left || input.right) {
    let steer = 0;
    if (input.left) steer -= 1;
    if (input.right) steer += 1;
    if (steer !== 0) {
      state.headAngle = normalizeAngle(state.headAngle + steer * turnRate * dt);
      state.tutorial.steered = true;
    }
  } else if (input.joyActive && input.joyAngle !== undefined) {
    const diff = angleDiff(state.headAngle, input.joyAngle);
    const maxTurn = turnRate * 1.45 * dt;
    state.headAngle = normalizeAngle(
      state.headAngle + clamp(diff, -maxTurn, maxTurn),
    );
    if (Math.abs(diff) > 0.08) state.tutorial.steered = true;
  } else if ((state.controlMode === 'mouse' && input.mouseActive) || input.touchActive) {
    const d = dist(aliveHead.x, aliveHead.y, input.mouseX, input.mouseY);
    if (d > 14) {
      const targetAngle = Math.atan2(input.mouseY - aliveHead.y, input.mouseX - aliveHead.x);
      const diff = angleDiff(state.headAngle, targetAngle);
      const maxTurn = turnRate * 1.35 * dt;
      state.headAngle = normalizeAngle(
        state.headAngle + clamp(diff, -maxTurn, maxTurn),
      );
      if (Math.abs(diff) > 0.1) state.tutorial.steered = true;
    }
  }

  // Advance head
  const speed = getEffectiveMoveSpeed(state);
  let vx = Math.cos(state.headAngle) * speed;
  let vy = Math.sin(state.headAngle) * speed;

  let nx = aliveHead.x + vx * dt;
  let ny = aliveHead.y + vy * dt;

  // Arena bounds & crisp wall bounce
  const pad = 20;
  const minX = ARENA.x + pad;
  const maxX = ARENA.x + ARENA.w - pad;
  const minY = ARENA.y + pad;
  const maxY = ARENA.y + ARENA.h - pad;

  let bounced = false;
  if (nx < minX) {
    nx = minX;
    vx = Math.abs(vx);
    bounced = true;
  } else if (nx > maxX) {
    nx = maxX;
    vx = -Math.abs(vx);
    bounced = true;
  }

  if (ny < minY) {
    ny = minY;
    vy = Math.abs(vy);
    bounced = true;
  } else if (ny > maxY) {
    ny = maxY;
    vy = -Math.abs(vy);
    bounced = true;
  }

  // Smooth bounce off biome arena pillars
  if (state.pillars && state.pillars.length > 0) {
    for (const pil of state.pillars) {
      const minD = pil.radius + 16;
      const d = dist(nx, ny, pil.x, pil.y);
      if (d < minD && d > 0.001) {
        const pushX = (nx - pil.x) / d;
        const pushY = (ny - pil.y) / d;
        nx = pil.x + pushX * minD;
        ny = pil.y + pushY * minD;
        const dot = vx * pushX + vy * pushY;
        if (dot < 0) {
          vx -= 2 * dot * pushX;
          vy -= 2 * dot * pushY;
        }
        bounced = true;
      }
    }
  }

  if (bounced) {
    state.headAngle = Math.atan2(vy, vx);
    callbacks?.onWallBounce?.(nx, ny, state.headAngle);
  }

  // Update trail polyline with equidistant arc-length points
  if (state.trail.length === 0) {
    state.trail.unshift({ x: nx, y: ny });
  } else {
    // Current head point is trail[0]
    const pPrev = state.trail[0];
    const stepLen = dist(nx, ny, pPrev.x, pPrev.y);
    if (stepLen > 0.0001) {
      if (stepLen >= TRAIL_SAMPLE_STEP) {
        const segments = Math.ceil(stepLen / TRAIL_SAMPLE_STEP);
        for (let s = 1; s <= segments; s++) {
          const t = s / segments;
          state.trail.unshift({
            x: lerp(pPrev.x, nx, t),
            y: lerp(pPrev.y, ny, t),
          });
        }
      } else {
        // When movement is smaller than sampling step, append if accumulated distance exceeds step
        if (state.trail.length > 1) {
          const lastAnchor = state.trail[1];
          if (dist(nx, ny, lastAnchor.x, lastAnchor.y) >= TRAIL_SAMPLE_STEP || bounced) {
            state.trail.unshift({ x: nx, y: ny });
          } else {
            state.trail[0] = { x: nx, y: ny };
          }
        } else {
          state.trail.unshift({ x: nx, y: ny });
        }
      }
    }
  }

  // Trim excess trail (keep at least 480px of water-wake so players can lasso enemies)
  const maxTrailDist = Math.max(480, (state.squad.length + 2) * SEGMENT_SPACING + 80);
  let totalDist = 0;
  let cutIndex = state.trail.length;
  for (let i = 0; i < state.trail.length - 1; i++) {
    totalDist += dist(
      state.trail[i].x,
      state.trail[i].y,
      state.trail[i + 1].x,
      state.trail[i + 1].y,
    );
    if (totalDist > maxTrailDist) {
      cutIndex = i + 2;
      break;
    }
  }
  if (cutIndex < state.trail.length) {
    state.trail.length = cutIndex;
  }

  positionSquadAlongTrail(state.squad, state.trail, state.headAngle);
}

/**
 * Ray-casting point-in-polygon check for whirlpool encircling.
 */
export function pointInPolygon(px: number, py: number, poly: readonly TrailPoint[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 0.00001) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Detects if the head has closed a meaningful loop with its recent water-wake trail.
 */
export function detectClosedTrailLoop(
  trail: readonly TrailPoint[],
): { polygon: TrailPoint[]; cx: number; cy: number; area: number; radius: number } | null {
  if (trail.length < 28) return null;
  const head = trail[0];

  let matchIdx = -1;
  for (let i = 26; i < trail.length; i++) {
    if (dist(head.x, head.y, trail[i].x, trail[i].y) <= 24) {
      matchIdx = i;
      break;
    }
  }
  if (matchIdx === -1) return null;

  const poly: TrailPoint[] = [];
  for (let k = 0; k <= matchIdx; k += 3) {
    poly.push({ x: trail[k].x, y: trail[k].y });
  }
  const lastPt = trail[matchIdx];
  const tailPoly = poly[poly.length - 1];
  if (!tailPoly || dist(tailPoly.x, tailPoly.y, lastPt.x, lastPt.y) > 2) {
    poly.push({ x: lastPt.x, y: lastPt.y });
  }
  if (poly.length < 6) return null;

  let signedArea = 0;
  let sumX = 0;
  let sumY = 0;
  for (let i = 0; i < poly.length; i++) {
    const p0 = poly[i];
    const p1 = poly[(i + 1) % poly.length];
    signedArea += p0.x * p1.y - p1.x * p0.y;
    sumX += p0.x;
    sumY += p0.y;
  }
  const area = Math.abs(signedArea) * 0.5;
  if (area < 2400) return null;

  return {
    polygon: poly,
    cx: sumX / poly.length,
    cy: sumY / poly.length,
    area,
    radius: clamp(Math.sqrt(area / Math.PI), 48, 155),
  };
}
