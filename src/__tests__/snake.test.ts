import { describe, expect, it } from 'vitest';
import { ARENA, SEGMENT_SPACING } from '../game/constants';
import { dist } from '../game/rng';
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
});
