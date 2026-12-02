import './style.css';
import { SoundManager } from './game/audio/sound';
import { CANVAS_H, CANVAS_W } from './game/constants';
import { renderGame } from './game/render/renderer';
import { GameEngine, savePersistentData } from './game/simulation/engine';
import type { InputState } from './game/types';
import { GameHud } from './game/ui/hud';

const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = `
  <div class="stage-wrap">
    <canvas id="game-canvas" width="${CANVAS_W}" height="${CANVAS_H}"></canvas>
    <div class="ui-layer" id="ui-layer"></div>
  </div>
`;

const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas')!;
const ctx = canvas.getContext('2d')!;
const uiLayer = document.querySelector<HTMLDivElement>('#ui-layer')!;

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
  onHeroHurt: () => sound.playHeroHurt(),
  onCoin: (combo) => sound.playCoin(combo),
  onHeal: () => sound.playHeal(),
  onWallBounce: () => sound.playBounce(),
  onDash: () => sound.playDash(),
  onWaveStart: (_wave, isBoss) => {
    sound.setMusicMood(isBoss, false);
    sound.playWaveStart(isBoss);
  },
  onWaveClear: () => {
    sound.setMusicMood(false, true);
    sound.playWaveClear();
  },
  onVictory: () => {
    sound.setMusicMood(false, true);
    sound.playVictory();
  },
  onGameOver: () => {
    sound.setMusicMood(false, true);
    sound.playGameOver();
  },
});

sound.setPrefs(engine.persistent.sfxEnabled, engine.persistent.musicEnabled);

const hud = new GameHud(uiLayer, engine, {
  onPlayClick: () => sound.unlock(),
  onBuy: () => sound.playBuy(),
  onMerge: (tier) => sound.playMerge(tier),
  onToggleAudio: () => {
    sound.setPrefs(engine.persistent.sfxEnabled, engine.persistent.musicEnabled);
    savePersistentData(engine.persistent);
  },
});

const input: InputState = {
  left: false,
  right: false,
  dashPressed: false,
  mouseX: CANVAS_W / 2,
  mouseY: CANVAS_H / 2,
  mouseActive: false,
};

const keysDown = new Set<string>();

window.addEventListener('keydown', (e) => {
  sound.unlock();
  const code = e.code;
  keysDown.add(code);

  if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyW' || code === 'ArrowUp') {
    input.dashPressed = true;
    if (engine.state.phase === 'wave') e.preventDefault();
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

canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  input.mouseX = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
  input.mouseY = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
  input.mouseActive = true;
});

canvas.addEventListener('mousedown', () => {
  sound.unlock();
  if (engine.state.controlMode === 'mouse' && engine.state.phase === 'wave') {
    input.dashPressed = true;
  }
});

let lastTime = performance.now();

function frame(now: number): void {
  const dt = (now - lastTime) / 1000;
  lastTime = now;

  input.left = keysDown.has('KeyA') || keysDown.has('ArrowLeft');
  input.right = keysDown.has('KeyD') || keysDown.has('ArrowRight');

  engine.update(dt, input);
  input.dashPressed = false;

  renderGame(ctx, engine.state, now / 1000);
  hud.render();

  requestAnimationFrame(frame);
}

hud.render(true);
requestAnimationFrame(frame);

// Expose read-only/debug hook for testing
(window as unknown as { __tailstorm?: unknown }).__tailstorm = {
  engine,
};
