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

  let trailIdx = 0;
  let accumDist = 0;

  for (let hIdx = 1; hIdx < aliveHeroes.length; hIdx++) {
    const targetDist = hIdx * SEGMENT_SPACING;

    while (trailIdx < trail.length - 1) {
      const p0 = trail[trailIdx];
      const p1 = trail[trailIdx + 1];
      const segLen = dist(p0.x, p0.y, p1.x, p1.y);

      if (accumDist + segLen >= targetDist && segLen > 0.0001) {
        const remain = targetDist - accumDist;
        const t = clamp(remain / segLen, 0, 1);
        const hx = lerp(p0.x, p1.x, t);
        const hy = lerp(p0.y, p1.y, t);
        const hero = aliveHeroes[hIdx];
        hero.x = hx;
        hero.y = hy;
        hero.angle = Math.atan2(p0.y - p1.y, p0.x - p1.x);
        break;
      }

      accumDist += segLen;
      trailIdx++;
    }

    // Fallback if trail wasn't long enough
    if (trailIdx >= trail.length - 1) {
      const last = trail[trail.length - 1];
      const prev = trail[Math.max(0, trail.length - 2)];
      aliveHeroes[hIdx].x = last.x;
      aliveHeroes[hIdx].y = last.y;
      aliveHeroes[hIdx].angle = Math.atan2(prev.y - last.y, prev.x - last.x);
    }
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

  // Timers
  if (state.dashTimer > 0) state.dashTimer = Math.max(0, state.dashTimer - dt);
  if (state.dashCooldown > 0) state.dashCooldown = Math.max(0, state.dashCooldown - dt);
  if (state.hasteTimer > 0) state.hasteTimer = Math.max(0, state.hasteTimer - dt);
  if (state.frenzyTimer > 0) state.frenzyTimer = Math.max(0, state.frenzyTimer - dt);
  if (state.critBoostTimer > 0) state.critBoostTimer = Math.max(0, state.critBoostTimer - dt);
  if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - dt);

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

  if (bounced) {
    state.headAngle = Math.atan2(vy, vx);
    callbacks?.onWallBounce?.(nx, ny, state.headAngle);
  }

  // Update trail polyline
  if (state.trail.length === 0) {
    state.trail.unshift({ x: nx, y: ny });
  } else {
    const first = state.trail[0];
    const stepDist = dist(nx, ny, first.x, first.y);
    if (stepDist >= TRAIL_SAMPLE_STEP) {
      // Subdivide large jumps so trail remains smooth
      const segments = Math.min(8, Math.floor(stepDist / TRAIL_SAMPLE_STEP));
      for (let s = 1; s <= segments; s++) {
        const t = s / segments;
        state.trail.unshift({
          x: lerp(first.x, nx, t),
          y: lerp(first.y, ny, t),
        });
      }
    } else {
      state.trail[0] = { x: nx, y: ny };
    }
  }

  // Trim excess trail
  const maxTrailDist = (state.squad.length + 2) * SEGMENT_SPACING + 40;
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
