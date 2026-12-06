import { describe, expect, it } from 'vitest';
import { ARENA, SEGMENT_SPACING, TRAIL_SAMPLE_STEP } from '../game/constants';
import { dist } from '../game/rng';
import { spawnEnemy, updateEncircleWhirlpool } from '../game/simulation/combat';
import { createInitialRunState } from '../game/simulation/engine';
import { createHeroInstance } from '../game/simulation/shop';
import { initSnakePositions, updateSnakeMovement } from '../game/simulation/snake';
import type { InputState } from '../game/types';

const idleInput: InputState = {
  left: false,
  right: false,
  dashPressed: false,
  mouseX: 0,
  mouseY: 0,
  mouseActive: false,
};

describe('Snake Kinematics', () => {
  it('maintains constant segment spacing across turns and dashes', () => {
    const state = createInitialRunState('meadow_scouts');
    state.squad.push(createHeroInstance(state.nextUid++, 'ember', 1, state));
    state.squad.push(createHeroInstance(state.nextUid++, 'pebble', 1, state));
    state.trail = initSnakePositions(state.squad, 500, 350, 0);

    for (let step = 0; step < 80; step++) {
      const input: InputState = {
        ...idleInput,
        left: step % 20 < 10,
        right: step % 20 >= 10,
        dashPressed: step === 5 || step === 45,
      };
      updateSnakeMovement(state, input, 0.016);
    }

    for (let i = 0; i < state.squad.length - 1; i++) {
      const d = dist(state.squad[i].x, state.squad[i].y, state.squad[i + 1].x, state.squad[i + 1].y);
      expect(d).toBeGreaterThan(SEGMENT_SPACING * 0.7);
      expect(d).toBeLessThanOrEqual(SEGMENT_SPACING + 1.5);
    }
  });

  it('bounces cleanly off arena walls and stays inside bounds', () => {
    const state = createInitialRunState('meadow_scouts');
    state.headAngle = 0; // pointing right
    state.trail = initSnakePositions(state.squad, ARENA.x + ARENA.w - 25, 350, 0);

    let bounced = false;
    for (let i = 0; i < 15; i++) {
      updateSnakeMovement(state, idleInput, 0.02, {
        onWallBounce: () => {
          bounced = true;
        },
      });
    }

    expect(bounced).toBe(true);
    expect(state.squad[0].x).toBeLessThanOrEqual(ARENA.x + ARENA.w - 20);
    expect(state.squad[0].x).toBeGreaterThanOrEqual(ARENA.x + 20);
    // Velocity x should now point left (cos < 0)
    expect(Math.cos(state.headAngle)).toBeLessThan(0);
  });

  it('closes ranks cleanly when a middle hero is knocked out', () => {
    const state = createInitialRunState('meadow_scouts');
    state.squad.push(createHeroInstance(state.nextUid++, 'ember', 1, state));
    state.trail = initSnakePositions(state.squad, 500, 350, 0);

    // Knock out middle hero (index 1)
    state.squad[1].alive = false;
    updateSnakeMovement(state, idleInput, 0.016);

    const d = dist(state.squad[0].x, state.squad[0].y, state.squad[2].x, state.squad[2].y);
    expect(Math.abs(d - SEGMENT_SPACING)).toBeLessThan(1.5);
  });

  it.each([
    { hz: 60, dt: 1 / 60, steps: 75 },
    { hz: 120, dt: 1 / 120, steps: 150 },
  ])('records dense trail and follows head curve smoothly during 180-deg turn at $hz Hz', ({ dt, steps }) => {
    const state = createInitialRunState('meadow_scouts');
    state.squad.push(createHeroInstance(state.nextUid++, 'ember', 1, state));
    state.squad.push(createHeroInstance(state.nextUid++, 'pebble', 1, state));
    state.trail = initSnakePositions(state.squad, 500, 350, 0);

    const headHistory: { x: number; y: number }[] = state.trail.map((p) => ({ x: p.x, y: p.y }));
    const turnInput: InputState = { ...idleInput, right: true };

    for (let s = 0; s < steps; s++) {
      updateSnakeMovement(state, turnInput, dt);
      headHistory.push({ x: state.squad[0].x, y: state.squad[0].y });

      // No stretched straight-line gap between consecutive trail points
      for (let i = 0; i < state.trail.length - 1; i++) {
        const segLen = dist(
          state.trail[i].x,
          state.trail[i].y,
          state.trail[i + 1].x,
          state.trail[i + 1].y,
        );
        expect(segLen).toBeLessThanOrEqual(TRAIL_SAMPLE_STEP + 0.5);
      }

      // Every follower hero sits directly on the head's recorded historical trajectory
      for (let h = 1; h < state.squad.length; h++) {
        const hero = state.squad[h];
        let minDistToHeadPath = Infinity;
        for (const pt of headHistory) {
          const d = dist(hero.x, hero.y, pt.x, pt.y);
          if (d < minDistToHeadPath) minDistToHeadPath = d;
        }
        expect(minDistToHeadPath).toBeLessThan(3);
      }

      // Adjacent heroes remain smoothly spaced along the curve
      for (let h = 0; h < state.squad.length - 1; h++) {
        const d = dist(state.squad[h].x, state.squad[h].y, state.squad[h + 1].x, state.squad[h + 1].y);
        expect(d).toBeGreaterThan(SEGMENT_SPACING * 0.72);
        expect(d).toBeLessThanOrEqual(SEGMENT_SPACING + 1.5);
      }
    }
  });

  it('hands off trail cleanly without folding backward when the front hero dies mid-turn', () => {
    const state = createInitialRunState('meadow_scouts');
    state.squad.push(createHeroInstance(state.nextUid++, 'ember', 1, state));
    state.squad.push(createHeroInstance(state.nextUid++, 'pebble', 1, state));
    state.trail = initSnakePositions(state.squad, 500, 350, 0);

    const turnInput: InputState = { ...idleInput, left: true };
    for (let s = 0; s < 45; s++) {
      updateSnakeMovement(state, turnInput, 1 / 60);
    }

    const oldSecondX = state.squad[1].x;
    const oldSecondY = state.squad[1].y;

    // Knock out the head mid-turn
    state.squad[0].alive = false;
    updateSnakeMovement(state, turnInput, 1 / 60);

    // New head (squad[1]) advances smoothly from its own position rather than snapping to old head
    expect(dist(state.squad[1].x, state.squad[1].y, oldSecondX, oldSecondY)).toBeLessThan(6);
    // Trail stays smooth and squad[2] remains ~SEGMENT_SPACING behind squad[1]
    const d12 = dist(state.squad[1].x, state.squad[1].y, state.squad[2].x, state.squad[2].y);
    expect(Math.abs(d12 - SEGMENT_SPACING)).toBeLessThan(3);
  });

  it('triggers Gölet Girdabı (whirlpool) when steering a closed loop around an enemy', () => {
    const state = createInitialRunState('meadow_scouts');
    state.headAngle = 0;
    state.trail = initSnakePositions(state.squad, 500, 310, 0);

    // Center of a full right-turn circle from (500, 310) moving east at 158 px/s, turn 3.55 rad/s
    // Turning radius R = 158 / 3.55 ≈ 44.5px -> center ≈ (500, 355)
    const enemy = spawnEnemy(state, 'slime_hopper', 500, 355, 2, 1, 0);
    const startHp = enemy.hp;

    const turnInput: InputState = { ...idleInput, right: true };
    let capturedTotal = 0;
    for (let s = 0; s < 120; s++) {
      updateSnakeMovement(state, turnInput, 1 / 60);
      capturedTotal += updateEncircleWhirlpool(state);
      if (capturedTotal > 0) break;
    }

    expect(capturedTotal).toBe(1);
    expect(enemy.hp).toBeLessThan(startHp);
    expect(state.whirlpools.length).toBe(1);
    expect(state.lassoCooldown).toBeGreaterThan(0);
    expect(state.ultCharge).toBeGreaterThan(0);
  });
});
