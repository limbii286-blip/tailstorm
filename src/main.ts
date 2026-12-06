import './style.css';
import { SoundManager } from './game/audio/sound';
import { CANVAS_H, CANVAS_W } from './game/constants';
import { renderGame } from './game/render/renderer';
import { GameEngine, savePersistentData } from './game/simulation/engine';
import { getEffectiveDashCooldown } from './game/simulation/snake';
import type { InputState } from './game/types';
import { GameHud } from './game/ui/hud';
import { svgIcon } from './game/ui/icons';

const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = `
  <div class="stage-wrap">
    <canvas id="game-canvas" width="${CANVAS_W}" height="${CANVAS_H}"></canvas>
  </div>
  <div class="ui-layer" id="ui-layer"></div>
  <div class="mobile-controls" id="mobile-controls" aria-hidden="true">
    <div class="mobile-joy-zone" id="mobile-joy-zone">
      <div class="joy-base" id="joy-base">
        <div class="joy-knob" id="joy-knob"></div>
      </div>
    </div>
    <div class="mobile-action-group">
      <button type="button" class="touch-btn touch-ult" id="touch-ult" aria-label="Sinerji Ultisi">
        <span>${svgIcon('spark', 15)} ULTİ</span>
        <span class="touch-dash-bar"><span class="touch-ult-fill" id="touch-ult-fill"></span></span>
      </button>
      <button type="button" class="touch-btn touch-dash" id="touch-dash" aria-label="Atıl">
        <span>${svgIcon('bolt', 16)} ATIL</span>
        <span class="touch-dash-bar"><span class="touch-dash-fill" id="touch-dash-fill"></span></span>
      </button>
    </div>
  </div>
`;

const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas')!;
const ctx = canvas.getContext('2d')!;
const uiLayer = document.querySelector<HTMLDivElement>('#ui-layer')!;
const mobileControls = document.querySelector<HTMLDivElement>('#mobile-controls')!;
const joyZone = document.querySelector<HTMLDivElement>('#mobile-joy-zone')!;
const joyBase = document.querySelector<HTMLDivElement>('#joy-base')!;
const joyKnob = document.querySelector<HTMLDivElement>('#joy-knob')!;
const touchDashBtn = document.querySelector<HTMLButtonElement>('#touch-dash')!;
const touchDashFill = document.querySelector<HTMLSpanElement>('#touch-dash-fill')!;
const touchUltBtn = document.querySelector<HTMLButtonElement>('#touch-ult')!;
const touchUltFill = document.querySelector<HTMLSpanElement>('#touch-ult-fill')!;

function haptic(pattern: number | number[]): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore vibration errors on unsupported browsers
  }
}

function setupCanvasDpr(): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = CANVAS_W * dpr;
  canvas.height = CANVAS_H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
setupCanvasDpr();
window.addEventListener('resize', setupCanvasDpr);

const sound = new SoundManager();

const engine = new GameEngine({
  onAttack: (style) => sound.playAttack(style),
  onHit: (isCrit) => sound.playHit(isCrit),
  onEnemyPop: (isBoss) => sound.playEnemyPop(isBoss),
  onHeroHurt: () => {
    sound.playHeroHurt();
    haptic(16);
  },
  onCoin: (combo) => sound.playCoin(combo),
  onHeal: () => sound.playHeal(),
  onWallBounce: () => sound.playBounce(),
  onDash: () => {
    sound.playDash();
    haptic(10);
  },
  onPerfectDash: () => {
    sound.playPerfectDash();
    haptic([14, 26, 14]);
  },
  onUlt: () => {
    sound.playUlt();
    haptic([22, 28, 36]);
  },
  onWaveStart: (_wave, isBoss) => {
    sound.setMusicMood(isBoss, false, engine.state.biome);
    sound.playWaveStart(isBoss);
  },
  onWaveClear: () => {
    sound.setMusicMood(false, true, engine.state.biome);
    sound.playWaveClear();
  },
  onVictory: () => {
    sound.setMusicMood(false, true, engine.state.biome);
    sound.playVictory();
  },
  onGameOver: () => {
    sound.setMusicMood(false, true, engine.state.biome);
    sound.playGameOver();
  },
});

sound.setPrefs(engine.persistent.sfxEnabled, engine.persistent.musicEnabled);

const hud = new GameHud(uiLayer, engine, {
  onPlayClick: () => sound.unlock(),
  onBuy: () => {
    sound.playBuy();
    haptic(8);
    engine.saveActiveRun();
  },
  onMerge: (tier) => {
    sound.playMerge(tier);
    haptic([16, 22, 26]);
    engine.saveActiveRun();
  },
  onToggleAudio: () => {
    sound.setPrefs(engine.persistent.sfxEnabled, engine.persistent.musicEnabled);
    savePersistentData(engine.persistent);
  },
});

const input: InputState = {
  left: false,
  right: false,
  dashPressed: false,
  ultPressed: false,
  mouseX: CANVAS_W / 2,
  mouseY: CANVAS_H / 2,
  mouseActive: false,
  touchActive: false,
  joyActive: false,
  joyAngle: 0,
};

let joyPointerId: number | null = null;
let joyOriginX = 0;
let joyOriginY = 0;
let prevGamepadDash = false;
let prevGamepadUlt = false;
const keysDown = new Set<string>();

function resetJoystick(): void {
  joyPointerId = null;
  input.joyActive = false;
  joyBase.classList.remove('active');
  joyBase.style.left = '';
  joyBase.style.top = '';
  joyKnob.style.transform = '';
}

joyZone.addEventListener('pointerdown', (e) => {
  if (joyPointerId !== null) return;
  e.preventDefault();
  sound.unlock();
  joyPointerId = e.pointerId;
  joyZone.setPointerCapture?.(e.pointerId);
  joyOriginX = e.clientX;
  joyOriginY = e.clientY;
  joyBase.style.left = `${e.clientX}px`;
  joyBase.style.top = `${e.clientY}px`;
  joyBase.classList.add('active');
  joyKnob.style.transform = 'translate(0px, 0px)';
});

joyZone.addEventListener('pointermove', (e) => {
  if (e.pointerId !== joyPointerId) return;
  e.preventDefault();
  const dx = e.clientX - joyOriginX;
  const dy = e.clientY - joyOriginY;
  const d = Math.hypot(dx, dy);
  const maxR = 46;
  const scale = d > maxR && d > 0 ? maxR / d : 1;
  const kx = dx * scale;
  const ky = dy * scale;
  joyKnob.style.transform = `translate(${kx}px, ${ky}px)`;
  if (d >= 8) {
    input.joyActive = true;
    input.joyAngle = Math.atan2(dy, dx);
  } else {
    input.joyActive = false;
  }
});

const endJoy = (e: PointerEvent) => {
  if (e.pointerId !== joyPointerId) return;
  resetJoystick();
};
joyZone.addEventListener('pointerup', endJoy);
joyZone.addEventListener('pointercancel', endJoy);
joyZone.addEventListener('lostpointercapture', endJoy);

const triggerDashBtn = (e: PointerEvent) => {
  e.preventDefault();
  e.stopPropagation();
  sound.unlock();
  input.dashPressed = true;
  touchDashBtn.classList.add('active');
  setTimeout(() => touchDashBtn.classList.remove('active'), 140);
};
touchDashBtn.addEventListener('pointerdown', triggerDashBtn);

const triggerUltBtn = (e: PointerEvent) => {
  e.preventDefault();
  e.stopPropagation();
  sound.unlock();
  input.ultPressed = true;
  touchUltBtn.classList.add('active');
  setTimeout(() => touchUltBtn.classList.remove('active'), 160);
};
touchUltBtn.addEventListener('pointerdown', triggerUltBtn);

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    sound.suspend();
    keysDown.clear();
    resetJoystick();
    input.touchActive = false;
    if (engine.state.phase === 'wave' && !engine.state.paused) {
      engine.state.paused = true;
      hud.render(true);
    }
  } else {
    sound.resume();
  }
});

window.addEventListener('keydown', (e) => {
  sound.unlock();
  const code = e.code;
  keysDown.add(code);

  if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyW' || code === 'ArrowUp') {
    input.dashPressed = true;
    if (engine.state.phase === 'wave') e.preventDefault();
  }
  if ((code === 'KeyQ' || code === 'KeyE') && engine.state.phase === 'wave') {
    input.ultPressed = true;
    e.preventDefault();
  }
  if (code === 'KeyM' && engine.state.phase === 'wave') {
    engine.setControlMode(engine.state.controlMode === 'keys' ? 'mouse' : 'keys');
  }
  if ((code === 'Escape' || code === 'KeyP') && (engine.state.phase === 'wave' || engine.state.phase === 'wave_clear')) {
    engine.state.paused = !engine.state.paused;
    hud.render(true);
  }
});

window.addEventListener('keyup', (e) => {
  keysDown.delete(e.code);
});

function mapClientToCanvas(clientX: number, clientY: number): void {
  const rect = canvas.getBoundingClientRect();
  input.mouseX = ((clientX - rect.left) / rect.width) * CANVAS_W;
  input.mouseY = ((clientY - rect.top) / rect.height) * CANVAS_H;
}

canvas.addEventListener('mousemove', (e) => {
  mapClientToCanvas(e.clientX, e.clientY);
  input.mouseActive = true;
});

canvas.addEventListener('mousedown', (e) => {
  sound.unlock();
  if (e.button === 2 && engine.state.phase === 'wave') {
    input.ultPressed = true;
    return;
  }
  if (engine.state.controlMode === 'mouse' && engine.state.phase === 'wave') {
    input.dashPressed = true;
  }
});

canvas.addEventListener('contextmenu', (e) => {
  if (engine.state.phase === 'wave') e.preventDefault();
});

canvas.addEventListener(
  'touchstart',
  (e) => {
    sound.unlock();
    if (engine.state.phase === 'wave' || engine.state.phase === 'wave_clear') {
      e.preventDefault();
    }
    if (e.touches.length >= 2) {
      input.dashPressed = true;
    }
    if (e.touches[0]) {
      mapClientToCanvas(e.touches[0].clientX, e.touches[0].clientY);
      input.touchActive = true;
    }
  },
  { passive: false },
);

canvas.addEventListener(
  'touchmove',
  (e) => {
    if (engine.state.phase === 'wave' || engine.state.phase === 'wave_clear') {
      e.preventDefault();
    }
    if (e.touches[0]) {
      mapClientToCanvas(e.touches[0].clientX, e.touches[0].clientY);
      input.touchActive = true;
    }
  },
  { passive: false },
);

const endCanvasTouch = () => {
  input.touchActive = false;
};
canvas.addEventListener('touchend', endCanvasTouch);
canvas.addEventListener('touchcancel', endCanvasTouch);

function pollGamepad(): { left: boolean; right: boolean } {
  let gpLeft = false;
  let gpRight = false;
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const pad of pads) {
    if (!pad) continue;
    const axisX = pad.axes[0] ?? 0;
    if (axisX < -0.25 || pad.buttons[14]?.pressed) gpLeft = true;
    if (axisX > 0.25 || pad.buttons[15]?.pressed) gpRight = true;

    const dashBtn = Boolean(pad.buttons[0]?.pressed || pad.buttons[2]?.pressed);
    if (dashBtn && !prevGamepadDash) input.dashPressed = true;
    prevGamepadDash = dashBtn;

    const ultBtn = Boolean(pad.buttons[1]?.pressed || pad.buttons[3]?.pressed || pad.buttons[5]?.pressed);
    if (ultBtn && !prevGamepadUlt) input.ultPressed = true;
    prevGamepadUlt = ultBtn;
    break;
  }
  return { left: gpLeft, right: gpRight };
}

let lastTime = performance.now();

function frame(now: number): void {
  const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;

  const gp = pollGamepad();
  input.left = keysDown.has('KeyA') || keysDown.has('ArrowLeft') || gp.left;
  input.right = keysDown.has('KeyD') || keysDown.has('ArrowRight') || gp.right;

  engine.update(dt, input);
  sound.setIntensity(engine.state.combo);
  input.dashPressed = false;
  input.ultPressed = false;

  renderGame(ctx, engine.state, now / 1000);
  hud.render();

  const showMobileControls =
    (engine.state.phase === 'wave' || engine.state.phase === 'wave_clear') &&
    !engine.state.paused;
  mobileControls.classList.toggle('visible', showMobileControls);
  if (!showMobileControls && joyPointerId !== null) {
    resetJoystick();
  }
  if (showMobileControls) {
    const cd = getEffectiveDashCooldown(engine.state);
    const pct =
      engine.state.dashCooldown <= 0
        ? 100
        : Math.max(0, 100 - (engine.state.dashCooldown / cd) * 100);
    touchDashFill.style.width = `${pct}%`;
    touchDashBtn.classList.toggle('ready', engine.state.dashCooldown <= 0);

    const ultPct = Math.min(100, Math.max(0, engine.state.ultCharge));
    touchUltFill.style.width = `${ultPct}%`;
    touchUltBtn.classList.toggle('ready', ultPct >= 100);
  }

  requestAnimationFrame(frame);
}

hud.render(true);
requestAnimationFrame(frame);

// Expose read-only/debug hook for testing
(window as unknown as { __tailstorm?: unknown }).__tailstorm = {
  engine,
};
