import {
  ARENA,
  ENEMY_BULLET_COLOR,
  MAX_DECALS,
  MAX_FLOATING_TEXTS,
  MAX_PARTICLES,
} from '../constants';
import { ENEMIES } from '../data/enemies';
import { getHeroDef, getHeroTierMultipliers } from '../data/heroes';
import { computeSynergies, getDominantSynergy, getSynergyTier, SYNERGIES } from '../data/synergies';
import { getWaveDef } from '../data/waves';
import { angleDiff, clamp, dist, distSq, lerp, normalizeAngle, randRange } from '../rng';
import { detectClosedTrailLoop, pointInPolygon, sampleTrailAtDistance } from './snake';
import type {
  ActiveSynergy,
  ArenaPillar,
  ArenaSpot,
  BiomeId,
  EnemyInstance,
  EnemyKind,
  HeroInstance,
  RunState,
} from '../types';

export interface CombatCallbacks {
  onAttack?: (style: string) => void;
  onHit?: (isCrit: boolean) => void;
  onEnemyPop?: (isBoss: boolean) => void;
  onHeroHurt?: () => void;
  onCoin?: (combo: number) => void;
  onHeal?: () => void;
  onPerfectDash?: () => void;
  onUlt?: () => void;
}

export function spawnParticles(
  state: RunState,
  x: number,
  y: number,
  color: string,
  count: number,
  speed = 110,
  size = 4.5,
  life = 0.42,
): void {
  for (let i = 0; i < count; i++) {
    if (state.particles.length >= MAX_PARTICLES) state.particles.shift();
    const ang = Math.random() * Math.PI * 2;
    const spd = randRange(speed * 0.35, speed * 1.15);
    state.particles.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      size: randRange(size * 0.65, size * 1.3),
      color,
      alpha: 1,
      life,
      maxLife: life,
    });
  }
}

export function spawnRingParticle(
  state: RunState,
  x: number,
  y: number,
  color: string,
  size = 38,
  life = 0.3,
): void {
  if (state.particles.length >= MAX_PARTICLES) state.particles.shift();
  state.particles.push({
    x,
    y,
    vx: 0,
    vy: 0,
    size,
    color,
    alpha: 0.85,
    life,
    maxLife: life,
    ring: true,
  });
}

export function spawnDecal(
  state: RunState,
  kind: 'ink_splat' | 'scorch' | 'frost_crack' | 'slash_arc',
  x: number,
  y: number,
  radius: number,
  color: string,
  angle = 0,
): void {
  if (state.decals.length >= MAX_DECALS) {
    state.decals.shift();
  }
  state.decals.push({
    kind,
    x,
    y,
    radius,
    angle,
    color,
    life: 5.5,
    maxLife: 5.5,
  });
}

export function spawnFloatingText(
  state: RunState,
  x: number,
  y: number,
  text: string,
  color: string,
  scale = 1,
): void {
  if (state.floatingTexts.length >= MAX_FLOATING_TEXTS) {
    state.floatingTexts.shift();
  }
  state.floatingTexts.push({
    x: x + randRange(-8, 8),
    y: y - 8,
    vy: -38,
    text,
    color,
    scale,
    life: 0.72,
    maxLife: 0.72,
  });
}

export function spawnEnemy(
  state: RunState,
  kind: EnemyKind,
  x: number,
  y: number,
  hpScale: number,
  speedScale: number,
  spawnDelay = 0.55,
  isElite = false,
): EnemyInstance {
  const def = ENEMIES[kind];
  const eliteHp = isElite && !def.isBoss ? 2.1 : 1;
  const eliteRad = isElite && !def.isBoss ? 1.22 : 1;
  const eliteSpd = isElite && !def.isBoss ? 1.12 : 1;
  const eliteDmg = isElite && !def.isBoss ? 1.25 : 1;
  const hp = Math.round(def.baseHp * hpScale * eliteHp);
  const rad = Math.round(def.radius * eliteRad);
  const enemy: EnemyInstance = {
    uid: state.nextUid++,
    kind,
    isBoss: def.isBoss,
    isElite: isElite && !def.isBoss,
    name: def.name,
    x: clamp(x, ARENA.x + rad + 10, ARENA.x + ARENA.w - rad - 10),
    y: clamp(y, ARENA.y + rad + 10, ARENA.y + ARENA.h - rad - 10),
    vx: 0,
    vy: 0,
    angle: Math.random() * Math.PI * 2,
    radius: rad,
    hp,
    maxHp: hp,
    speed: def.speed * speedScale * eliteSpd * 1.1,
    contactDamage: Math.round(def.contactDamage * (1 + (state.wave - 1) * 0.065) * eliteDmg),
    spawnDelay,
    flashTimer: 0,
    burnTimer: 0,
    burnDps: 0,
    chillTimer: 0,
    aiTimer: randRange(0.7, 1.5),
    aiState: 'chase',
    aimAngle: 0,
    targetX: x,
    targetY: y,
    ribbonCooldown: 0,
    phase2: false,
  };

  // Wave 4+ non-boss enemies have a chance to carry a Leader Aura
  if (!def.isBoss && state.wave >= 4 && Math.random() < (isElite ? 0.35 : 0.12)) {
    const auras = ['healer', 'haster', 'shielder'] as const;
    enemy.auraKind = auras[Math.floor(Math.random() * auras.length)];
    enemy.auraTimer = 1.6;
  }

  if (kind === 'boss_pyroclast') {
    enemy.segments = [];
    enemy.trail = [];
    const totalTrail = 10 * 22 + 20;
    for (let d = 0; d <= totalTrail; d += 4) {
      enemy.trail.push({ x: enemy.x - d, y: enemy.y });
    }
    for (let i = 0; i < 10; i++) {
      enemy.segments.push({ x: enemy.x - (i + 1) * 22, y: enemy.y });
    }
  }

  state.enemies.push(enemy);
  return enemy;
}

function getSafeSpawnPosition(
  state: RunState,
  formation: 'ring' | 'cluster' | 'edges' = 'edges',
  index = 0,
  total = 1,
  clusterCenter?: { x: number; y: number },
): { x: number; y: number } {
  const aliveSquad = state.squad.filter((h) => h.alive);
  const head = aliveSquad[0] ?? state.squad[0];
  const hx = head ? head.x : ARENA.x + ARENA.w / 2;
  const hy = head ? head.y : ARENA.y + ARENA.h / 2;
  const aheadX = hx + Math.cos(state.headAngle) * 165;
  const aheadY = hy + Math.sin(state.headAngle) * 165;

  const minDistToSquad = (x: number, y: number): number => {
    let minD = dist(x, y, aheadX, aheadY);
    for (const h of aliveSquad) {
      minD = Math.min(minD, dist(x, y, h.x, h.y));
    }
    return minD;
  };

  const isSafe = (x: number, y: number, minSquadDist: number, minAheadDist: number): boolean => {
    if (dist(x, y, aheadX, aheadY) < minAheadDist) return false;
    for (const h of aliveSquad) {
      if (dist(x, y, h.x, h.y) < minSquadDist) return false;
    }
    return true;
  };

  for (let attempt = 0; attempt < 20; attempt++) {
    let x = ARENA.x + ARENA.w / 2;
    let y = ARENA.y + ARENA.h / 2;
    const useEdgesFallback = attempt >= 12;

    if (!useEdgesFallback && formation === 'ring') {
      const ang = (index / Math.max(1, total)) * Math.PI * 2 + Math.random() * 0.3;
      x = ARENA.x + ARENA.w / 2 + Math.cos(ang) * randRange(240, 390);
      y = ARENA.y + ARENA.h / 2 + Math.sin(ang) * randRange(150, 230);
    } else if (!useEdgesFallback && formation === 'cluster' && clusterCenter) {
      x = clusterCenter.x + randRange(-55, 55);
      y = clusterCenter.y + randRange(-55, 55);
    } else {
      const side = Math.floor(Math.random() * 4);
      if (side === 0) {
        x = randRange(ARENA.x + 40, ARENA.x + ARENA.w - 40);
        y = ARENA.y + 42;
      } else if (side === 1) {
        x = randRange(ARENA.x + 40, ARENA.x + ARENA.w - 40);
        y = ARENA.y + ARENA.h - 42;
      } else if (side === 2) {
        x = ARENA.x + 42;
        y = randRange(ARENA.y + 40, ARENA.y + ARENA.h - 40);
      } else {
        x = ARENA.x + ARENA.w - 42;
        y = randRange(ARENA.y + 40, ARENA.y + ARENA.h - 40);
      }
    }

    x = clamp(x, ARENA.x + 36, ARENA.x + ARENA.w - 36);
    y = clamp(y, ARENA.y + 36, ARENA.y + ARENA.h - 36);
    if (isSafe(x, y, 220, 185)) {
      return { x, y };
    }
  }

  // Guaranteed safe fallback: pick corner/edge midpoint farthest from squad & forward path
  const candidates = [
    { x: ARENA.x + 48, y: ARENA.y + 48 },
    { x: ARENA.x + ARENA.w - 48, y: ARENA.y + 48 },
    { x: ARENA.x + 48, y: ARENA.y + ARENA.h - 48 },
    { x: ARENA.x + ARENA.w - 48, y: ARENA.y + ARENA.h - 48 },
    { x: ARENA.x + ARENA.w / 2, y: ARENA.y + 44 },
    { x: ARENA.x + ARENA.w / 2, y: ARENA.y + ARENA.h - 44 },
    { x: ARENA.x + 44, y: ARENA.y + ARENA.h / 2 },
    { x: ARENA.x + ARENA.w - 44, y: ARENA.y + ARENA.h / 2 },
  ];
  let best = candidates[0];
  let bestScore = -1;
  for (const c of candidates) {
    const score = minDistToSquad(c.x, c.y);
    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }
  return best;
}

export function updateWaveSpawning(state: RunState, dt: number): void {
  const prevElapsed = state.waveElapsed;
  state.waveElapsed += dt;
  const waveDef = getWaveDef(state.wave);
  const diffMultHp = 1 + (state.difficulty - 1) * 0.22;
  const diffMultSpd = 1 + (state.difficulty - 1) * 0.08;
  const eliteBoost = state.nextWaveEliteBoost ? 0.35 : 0;
  const eliteChance = Math.min(
    0.75,
    (waveDef.eliteChance ?? 0) + (state.difficulty - 1) * 0.06 + eliteBoost,
  );
  if (state.nextWaveEliteBoost && state.waveElapsed > 0.5) {
    state.nextWaveEliteBoost = false;
  }

  // Mid-wave risk-reward star/gold chest near arena center every ~14s
  if (!waveDef.isBossWave && Math.floor(prevElapsed / 14) < Math.floor(state.waveElapsed / 14)) {
    const cx = ARENA.x + ARENA.w / 2 + randRange(-140, 140);
    const cy = ARENA.y + ARENA.h / 2 + randRange(-90, 90);
    state.pickups.push({
      uid: state.nextUid++,
      kind: Math.random() < 0.45 ? 'star' : 'gold',
      x: cx,
      y: cy,
      vx: 0,
      vy: 0,
      value: 3,
      life: 16,
      bobPhase: 0,
    });
  }

  for (let i = state.pendingGroups.length - 1; i >= 0; i--) {
    const group = state.pendingGroups[i];
    if (state.waveElapsed >= group.delay) {
      const clusterCenter =
        group.formation === 'cluster'
          ? getSafeSpawnPosition(state, 'edges')
          : undefined;

      const head = state.squad.find((h) => h.alive) ?? state.squad[0];
      const hx = head ? head.x : ARENA.x + ARENA.w / 2;
      const hy = head ? head.y : ARENA.y + ARENA.h / 2;
      const topBoss = { x: ARENA.x + ARENA.w / 2, y: ARENA.y + 115 };
      const botBoss = { x: ARENA.x + ARENA.w / 2, y: ARENA.y + ARENA.h - 115 };
      const bossPos =
        dist(topBoss.x, topBoss.y, hx, hy) >= dist(botBoss.x, botBoss.y, hx, hy)
          ? topBoss
          : botBoss;

      for (let c = 0; c < group.count; c++) {
        const pos = ENEMIES[group.kind].isBoss
          ? bossPos
          : getSafeSpawnPosition(state, group.formation, c, group.count, clusterCenter);
        const isElite = !ENEMIES[group.kind].isBoss && eliteChance > 0 && Math.random() < eliteChance;
        spawnEnemy(
          state,
          group.kind,
          pos.x,
          pos.y,
          waveDef.hpScale * diffMultHp,
          waveDef.speedScale * diffMultSpd,
          0.95,
          isElite,
        );
      }
      state.pendingGroups.splice(i, 1);
    }
  }
}

export function damageEnemy(
  state: RunState,
  enemy: EnemyInstance,
  rawAmount: number,
  synergies: readonly ActiveSynergy[],
  options: {
    ownerHeroUid?: number;
    isCrit?: boolean;
    applyChill?: boolean;
    applyBurn?: boolean;
    knockbackX?: number;
    knockbackY?: number;
    incomingAngle?: number;
    callbacks?: CombatCallbacks;
  } = {},
): void {
  if (enemy.hp <= 0 || enemy.spawnDelay > 0) return;

  const frostTier = getSynergyTier(synergies, 'frost');
  const blazeTier = getSynergyTier(synergies, 'blaze');
  const shadowTier = getSynergyTier(synergies, 'shadow');

  let dmg = rawAmount;
  let blockedByArmor = false;
  let didCrit = Boolean(options.isCrit);

  const owner = options.ownerHeroUid !== undefined
    ? state.squad.find((h) => h.uid === options.ownerHeroUid)
    : undefined;
  const aliveHeroes = state.squad.filter((h) => h.alive);
  const isTailOwner = Boolean(owner && aliveHeroes.length >= 2 && aliveHeroes[aliveHeroes.length - 1].uid === owner.uid);
  const phantomBonusCrit = owner?.defId === 'phantom' ? (owner.tier >= 3 ? 1.0 : 0.28) : 0;

  // Shadow synergy, Astral Amp, Tail position & Phantom crit roll
  const critChance =
    (shadowTier >= 4 ? 0.4 : shadowTier >= 2 ? 0.2 : 0) +
    (state.critBoostTimer > 0 ? 0.3 : 0) +
    (isTailOwner ? 0.15 : 0) +
    phantomBonusCrit;
  if (!didCrit && critChance > 0 && Math.random() < critChance) {
    didCrit = true;
    dmg *= shadowTier >= 4 ? 2.2 : 1.75;
  }

  // Shield Crab directional frontal armor (bypassed by Shadow-4 crits!)
  if (
    enemy.kind === 'shield_crab' &&
    options.incomingAngle !== undefined &&
    !(didCrit && shadowTier >= 4)
  ) {
    const hitFromAngle = normalizeAngle(options.incomingAngle + Math.PI);
    if (Math.abs(angleDiff(enemy.angle, hitFromAngle)) < 1.1) {
      dmg *= 0.45;
      blockedByArmor = true;
    }
  }

  // Nearby Shielder leader aura (-25% damage taken)
  for (const ally of state.enemies) {
    if (
      ally.uid !== enemy.uid &&
      ally.hp > 0 &&
      ally.spawnDelay <= 0 &&
      ally.auraKind === 'shielder' &&
      distSq(enemy.x, enemy.y, ally.x, ally.y) <= 115 * 115
    ) {
      dmg *= 0.75;
      break;
    }
  }

  if (enemy.chillTimer > 0) {
    if (frostTier >= 4) dmg *= 1.3;
    if (state.relics.includes('frostbite_core')) dmg *= 1.25;
  }
  const finalDmg = Math.max(1, Math.round(dmg));
  enemy.hp -= finalDmg;
  enemy.flashTimer = 0.09;
  state.stats.damageDealt += finalDmg;
  state.ultCharge = Math.min(100, state.ultCharge + Math.min(2.5, finalDmg * 0.035));

  if (owner) {
    owner.totalDamage += finalDmg;
    // Wraith (Hayalet) innate crit lifesteal
    if (didCrit && owner.defId === 'wraith' && owner.alive) {
      const leechRatio = owner.tier === 3 ? 0.18 : owner.tier === 2 ? 0.12 : 0.08;
      const heal = Math.max(3, Math.round(finalDmg * leechRatio));
      const healTarget =
        owner.hp < owner.maxHp
          ? owner
          : state.squad.filter((h) => h.alive && h.hp < h.maxHp).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0] ?? owner;
      if (healTarget.hp < healTarget.maxHp) {
        healTarget.hp = Math.min(healTarget.maxHp, healTarget.hp + heal);
        spawnFloatingText(state, healTarget.x, healTarget.y - 16, `+${heal}`, '#34D399', 0.9);
        options.callbacks?.onHeal?.();
      }
    }
  }

  if (options.applyChill || frostTier >= 2) {
    enemy.chillTimer = Math.max(enemy.chillTimer, 2.4);
  }
  if (options.applyBurn || blazeTier >= 2) {
    const wickMult = state.relics.includes('wildfire_wick') ? 1.6 : 1;
    enemy.burnTimer = Math.max(enemy.burnTimer, state.relics.includes('wildfire_wick') ? 3.5 : 2.5);
    enemy.burnDps = Math.max(enemy.burnDps, (6 + state.wave * 1.1) * wickMult);
  }

  if (options.knockbackX || options.knockbackY) {
    const resist = enemy.isBoss ? 0.12 : 1;
    const vMult = getSynergyTier(synergies, 'vanguard') >= 2 ? 1.35 : 1;
    enemy.x = clamp(
      enemy.x + (options.knockbackX ?? 0) * resist * vMult,
      ARENA.x + enemy.radius + 6,
      ARENA.x + ARENA.w - enemy.radius - 6,
    );
    enemy.y = clamp(
      enemy.y + (options.knockbackY ?? 0) * resist * vMult,
      ARENA.y + enemy.radius + 6,
      ARENA.y + ARENA.h - enemy.radius - 6,
    );
  }

  spawnFloatingText(
    state,
    enemy.x,
    enemy.y - enemy.radius * 0.6,
    blockedByArmor ? `ZIRH! ${finalDmg}` : didCrit ? `KRİTİK ${finalDmg}!` : `${finalDmg}`,
    blockedByArmor ? '#94A3B8' : didCrit ? '#FFD60A' : '#FFFFFF',
    didCrit ? 1.25 : blockedByArmor ? 0.85 : 0.95,
  );
  options.callbacks?.onHit?.(didCrit);

  if (enemy.hp <= 0) {
    handleEnemyDeath(state, enemy, synergies, options.callbacks);
  }
}

function handleEnemyDeath(
  state: RunState,
  enemy: EnemyInstance,
  synergies: readonly ActiveSynergy[],
  callbacks?: CombatCallbacks,
): void {
  const def = ENEMIES[enemy.kind];
  state.stats.enemiesDefeated += 1;
  state.combo += 1;
  state.comboTimer = 3.5;
  state.ultCharge = Math.min(100, state.ultCharge + (enemy.isBoss ? 35 : enemy.isElite ? 12 : 6));
  const comboMult = 1 + Math.floor(state.combo / 5) * 0.1;
  const diffScoreMult = 1 + (state.difficulty - 1) * 0.2;
  state.score += Math.round(def.scoreValue * (enemy.isElite ? 2 : 1) * comboMult * diffScoreMult);
  callbacks?.onEnemyPop?.(enemy.isBoss);

  spawnDecal(state, 'ink_splat', enemy.x, enemy.y, enemy.radius * 1.15, def.primaryColor, Math.random() * Math.PI * 2);
  spawnParticles(state, enemy.x, enemy.y, def.primaryColor, enemy.isBoss ? 34 : enemy.isElite ? 20 : 12, enemy.isBoss ? 240 : 140, enemy.isBoss ? 7 : 4.5, 0.5);
  spawnRingParticle(state, enemy.x, enemy.y, enemy.isElite ? '#FDE047' : def.primaryColor, enemy.radius * 1.8, 0.28);

  if (enemy.isElite && state.wave >= 6) {
    for (let k = 0; k < 6; k++) {
      fireEnemyBullet(state, enemy.x, enemy.y, (k / 6) * Math.PI * 2, 165, Math.round(11 + state.wave * 0.8));
    }
  }

  if (enemy.isBoss) {
    state.cameraShake = Math.max(state.cameraShake, 12);
    state.hitstopTimer = Math.max(state.hitstopTimer, 0.045);
  }

  // Blaze-4 explosion
  if (enemy.burnTimer > 0 && getSynergyTier(synergies, 'blaze') >= 4) {
    spawnRingParticle(state, enemy.x, enemy.y, '#FF6B35', 74, 0.32);
    spawnParticles(state, enemy.x, enemy.y, '#FF9F1C', 14, 170, 5, 0.4);
    for (const other of state.enemies) {
      if (other.uid !== enemy.uid && other.hp > 0 && other.spawnDelay <= 0) {
        if (dist(enemy.x, enemy.y, other.x, other.y) <= 78 + other.radius) {
          damageEnemy(state, other, 24 + state.wave * 3, synergies, { callbacks });
        }
      }
    }
  }

  // Frost-4 shatter shards
  if (enemy.chillTimer > 0 && getSynergyTier(synergies, 'frost') >= 4) {
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.random() * 0.4;
      state.projectiles.push({
        uid: state.nextUid++,
        fromPlayer: true,
        kind: 'ice_shard',
        x: enemy.x,
        y: enemy.y,
        vx: Math.cos(ang) * 320,
        vy: Math.sin(ang) * 320,
        radius: 6,
        damage: 16 + state.wave * 2,
        life: 0.65,
        maxLife: 0.65,
        pierce: 1,
        bouncesLeft: 0,
        color: '#67E8F9',
        hitIds: new Set([enemy.uid]),
        applyChill: true,
      });
    }
  }

  // Splitter Slime splits into 2 Slimes
  if (enemy.kind === 'splitter_slime') {
    const waveDef = getWaveDef(state.wave);
    for (const offset of [-18, 18]) {
      spawnEnemy(
        state,
        'slime_hopper',
        enemy.x + offset,
        enemy.y + (Math.random() - 0.5) * 20,
        waveDef.hpScale * 0.65,
        waveDef.speedScale * 1.1,
        0.15,
      );
    }
  }

  // Vampiric Fang heal
  if (state.relics.includes('vampiric_fang') && Math.random() < 0.2) {
    const wounded = state.squad.filter((h) => h.alive && h.hp < h.maxHp);
    if (wounded.length > 0) {
      const target = wounded[Math.floor(Math.random() * wounded.length)];
      const heal = Math.max(4, Math.round(target.maxHp * 0.06));
      target.hp = Math.min(target.maxHp, target.hp + heal);
      spawnFloatingText(state, target.x, target.y - 16, `+${heal}`, '#4ADE80', 0.9);
    }
  }

  // Pickups
  const bonusGold = enemy.isElite ? 1 : 0;
  const goldBonusChance = state.combo >= 10 ? 0.08 : 0;
  const coinCount = enemy.isBoss ? 5 : bonusGold + (Math.random() < def.goldChance + goldBonusChance ? 1 : 0);
  for (let i = 0; i < coinCount; i++) {
    state.pickups.push({
      uid: state.nextUid++,
      kind: 'gold',
      x: enemy.x + randRange(-12, 12),
      y: enemy.y + randRange(-12, 12),
      vx: randRange(-60, 60),
      vy: randRange(-60, 60),
      value: 1,
      life: 18,
      bobPhase: Math.random() * Math.PI * 2,
    });
  }

  if (enemy.isBoss || enemy.isElite || Math.random() < 0.075) {
    state.pickups.push({
      uid: state.nextUid++,
      kind: 'heart',
      x: enemy.x,
      y: enemy.y,
      vx: randRange(-35, 35),
      vy: randRange(-35, 35),
      value: 20,
      life: 18,
      bobPhase: Math.random() * Math.PI * 2,
    });
  } else if (Math.random() < 0.025) {
    state.pickups.push({
      uid: state.nextUid++,
      kind: 'star',
      x: enemy.x,
      y: enemy.y,
      vx: randRange(-35, 35),
      vy: randRange(-35, 35),
      value: 1,
      life: 16,
      bobPhase: Math.random() * Math.PI * 2,
    });
  }
}

export function damageHero(
  state: RunState,
  hero: HeroInstance,
  amount: number,
  callbacks?: CombatCallbacks,
): void {
  if (!hero.alive || state.invulnTimer > 0) return;

  if (hero.hasShield) {
    hero.hasShield = false;
    hero.shieldTimer = 8;
    spawnRingParticle(state, hero.x, hero.y, '#60A5FA', 32, 0.25);
    spawnFloatingText(state, hero.x, hero.y - 16, 'ENGELLENDİ!', '#60A5FA', 0.95);
    return;
  }

  // Head position bonus: first alive hero takes 20% less damage when squad has 2+ alive
  const aliveHeroes = state.squad.filter((h) => h.alive);
  const isHeadArmor = aliveHeroes.length >= 2 && aliveHeroes[0].uid === hero.uid;
  const mitigated = isHeadArmor ? amount * 0.8 : amount;

  const dmg = Math.max(1, Math.round(mitigated));
  hero.hp -= dmg;
  hero.flashTimer = 0.14;
  state.cameraShake = Math.max(state.cameraShake, 5.5);
  callbacks?.onHeroHurt?.();
  spawnFloatingText(state, hero.x, hero.y - 18, `-${dmg}`, '#FF4D6D', 1.05);
  spawnParticles(state, hero.x, hero.y, '#FF4D6D', 7, 95, 4, 0.35);

  if (hero.hp <= 0) {
    hero.hp = 0;
    hero.alive = false;
    spawnParticles(state, hero.x, hero.y, '#FFFFFF', 16, 130, 5, 0.45);
    spawnFloatingText(state, hero.x, hero.y - 24, 'DÜŞTÜ!', '#FF4D6D', 1.25);
  }
}

function findNearestEnemy(
  state: RunState,
  x: number,
  y: number,
  maxRange: number,
): EnemyInstance | null {
  let best: EnemyInstance | null = null;
  let bestD2 = maxRange * maxRange;
  for (const e of state.enemies) {
    if (e.hp <= 0 || e.spawnDelay > 0) continue;
    const d2 = distSq(x, y, e.x, e.y);
    if (d2 < bestD2) {
      bestD2 = d2;
      best = e;
    }
  }
  return best;
}

function findHighestHpEnemy(
  state: RunState,
  x: number,
  y: number,
  maxRange: number,
): EnemyInstance | null {
  let best: EnemyInstance | null = null;
  let bestHp = -1;
  const r2 = maxRange * maxRange;
  for (const e of state.enemies) {
    if (e.hp <= 0 || e.spawnDelay > 0) continue;
    if (distSq(x, y, e.x, e.y) <= r2 && e.hp > bestHp) {
      bestHp = e.hp;
      best = e;
    }
  }
  return best;
}

function findDensestEnemy(
  state: RunState,
  x: number,
  y: number,
  maxRange: number,
): EnemyInstance | null {
  let best: EnemyInstance | null = null;
  let bestScore = -1;
  const r2 = maxRange * maxRange;
  for (const e of state.enemies) {
    if (e.hp <= 0 || e.spawnDelay > 0) continue;
    if (distSq(x, y, e.x, e.y) > r2) continue;
    let neighbors = 0;
    for (const o of state.enemies) {
      if (o.hp > 0 && o.spawnDelay <= 0 && distSq(e.x, e.y, o.x, o.y) < 90 * 90) {
        neighbors++;
      }
    }
    if (neighbors > bestScore) {
      bestScore = neighbors;
      best = e;
    }
  }
  return best;
}

export function fireHeroAttack(
  state: RunState,
  hero: HeroInstance,
  heroIndex: number,
  synergies: readonly ActiveSynergy[],
  callbacks?: CombatCallbacks,
): boolean {
  const def = getHeroDef(hero.defId);
  const mult = getHeroTierMultipliers(hero.tier);
  const rangerTier = getSynergyTier(synergies, 'ranger');
  const arcaneTier = getSynergyTier(synergies, 'arcane');
  const prismBounce = state.relics.includes('prism_lens') ? 1 : 0;
  const rangerPierce = rangerTier >= 4 ? 1 : 0;

  let range = def.range;
  if (def.traits.includes('ranger') || rangerTier >= 2) {
    if (rangerTier >= 2) range *= 1.15;
  }

  let dmg = def.baseDamage * mult.dmg;
  if (def.traits.includes('arcane')) {
    if (arcaneTier === 2) dmg *= 1.25;
    else if (arcaneTier === 4) dmg *= 1.55;
  } else if (arcaneTier >= 2) {
    dmg *= arcaneTier === 4 ? 1.25 : 1.12;
  }

  // Middle position bonus: +12% damage aura for middle squad members
  const aliveList = state.squad.filter((h) => h.alive);
  const alivePos = aliveList.findIndex((h) => h.uid === hero.uid);
  if (aliveList.length >= 3 && alivePos > 0 && alivePos < aliveList.length - 1) {
    dmg *= 1.12;
  }

  const aoeScale = arcaneTier >= 2 ? 1.25 : 1;

  const target =
    def.attackStyle === 'icicle_snipe'
      ? findHighestHpEnemy(state, hero.x, hero.y, range)
      : def.attackStyle === 'solar_flare'
        ? findDensestEnemy(state, hero.x, hero.y, range)
        : findNearestEnemy(state, hero.x, hero.y, range);

  // Mine-dropper, healer, and summoners can act without a target in tight range
  const needsTarget =
    def.attackStyle !== 'ember_mine' &&
    def.attackStyle !== 'heal_spore' &&
    def.attackStyle !== 'summon_puppet' &&
    def.attackStyle !== 'summon_bees' &&
    def.attackStyle !== 'summon_turret';
  if (needsTarget && !target) return false;

  const aimAngle = target
    ? Math.atan2(target.y - hero.y, target.x - hero.x)
    : hero.angle;

  callbacks?.onAttack?.(def.attackStyle);
  hero.attackAnimTimer = 0.18;

  switch (def.attackStyle) {
    case 'spin_slash': {
      const spinRadius = (hero.tier === 1 ? 95 : hero.tier === 2 ? 124 : 148) * aoeScale;
      spawnDecal(state, 'slash_arc', hero.x, hero.y, spinRadius * 0.72, def.primaryColor, hero.angle);
      spawnRingParticle(state, hero.x, hero.y, def.primaryColor, spinRadius, 0.25);
      spawnParticles(state, hero.x, hero.y, def.accentColor, 10, 140, 4, 0.28);
      for (const e of state.enemies) {
        if (e.hp > 0 && e.spawnDelay <= 0 && dist(hero.x, hero.y, e.x, e.y) <= spinRadius + e.radius) {
          const ang = Math.atan2(e.y - hero.y, e.x - hero.x);
          damageEnemy(state, e, dmg, synergies, {
            ownerHeroUid: hero.uid,
            knockbackX: Math.cos(ang) * 24,
            knockbackY: Math.sin(ang) * 24,
            callbacks,
          });
        }
      }
      if (hero.tier >= 2) {
        const needleCount = hero.tier === 2 ? 4 : 8;
        for (let i = 0; i < needleCount; i++) {
          const ang = (i / needleCount) * Math.PI * 2 + hero.animPhase;
          state.projectiles.push({
            uid: state.nextUid++,
            fromPlayer: true,
            ownerHeroUid: hero.uid,
            kind: 'arrow',
            x: hero.x,
            y: hero.y,
            vx: Math.cos(ang) * 340,
            vy: Math.sin(ang) * 340,
            radius: 6,
            damage: dmg * 0.55,
            life: 0.55,
            maxLife: 0.55,
            pierce: (hero.tier === 3 ? 2 : 1) + rangerPierce,
            bouncesLeft: prismBounce,
            color: def.primaryColor,
            hitIds: new Set(),
          });
        }
      }
      break;
    }

    case 'twin_arrows': {
      const count = hero.tier === 1 ? 2 : hero.tier === 2 ? 3 : 5;
      const spread = 0.14;
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * spread;
        const ang = aimAngle + offset;
        state.projectiles.push({
          uid: state.nextUid++,
          fromPlayer: true,
          ownerHeroUid: hero.uid,
          kind: 'arrow',
          x: hero.x,
          y: hero.y,
          vx: Math.cos(ang) * 440,
          vy: Math.sin(ang) * 440,
          radius: 6,
          damage: dmg,
          life: 1.0,
          maxLife: 1.0,
          pierce: (hero.tier === 3 ? 2 : 1) + rangerPierce,
          bouncesLeft: prismBounce,
          color: def.primaryColor,
          hitIds: new Set(),
        });
      }
      break;
    }

    case 'bouncing_fire': {
      const count = hero.tier;
      for (let i = 0; i < count; i++) {
        const ang = aimAngle + (i - (count - 1) / 2) * 0.25;
        state.projectiles.push({
          uid: state.nextUid++,
          fromPlayer: true,
          ownerHeroUid: hero.uid,
          kind: 'fireball',
          x: hero.x,
          y: hero.y,
          vx: Math.cos(ang) * 310,
          vy: Math.sin(ang) * 310,
          radius: hero.tier === 3 ? 11 : 9,
          damage: dmg,
          life: 1.45,
          maxLife: 1.45,
          pierce: 1 + rangerPierce,
          bouncesLeft: 1 + prismBounce,
          color: '#FF7B54',
          glowColor: '#FFD166',
          hitIds: new Set(),
          applyBurn: true,
          leaveFirePool: true,
        });
      }
      break;
    }

    case 'frost_pulse': {
      const r = (hero.tier === 1 ? 115 : hero.tier === 2 ? 150 : 175) * aoeScale;
      spawnDecal(state, 'frost_crack', hero.x, hero.y, r * 0.6, '#00D4C8', hero.angle);
      spawnRingParticle(state, hero.x, hero.y, '#72EFDD', r, 0.32);
      for (const e of state.enemies) {
        if (e.hp > 0 && e.spawnDelay <= 0 && dist(hero.x, hero.y, e.x, e.y) <= r + e.radius) {
          damageEnemy(state, e, dmg, synergies, {
            ownerHeroUid: hero.uid,
            applyChill: true,
            callbacks,
          });
        }
      }
      if (hero.tier >= 3) {
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          state.projectiles.push({
            uid: state.nextUid++,
            fromPlayer: true,
            ownerHeroUid: hero.uid,
            kind: 'ice_shard',
            x: hero.x,
            y: hero.y,
            vx: Math.cos(ang) * 300,
            vy: Math.sin(ang) * 300,
            radius: 7,
            damage: dmg * 0.75,
            life: 0.7,
            maxLife: 0.7,
            pierce: 2 + rangerPierce,
            bouncesLeft: prismBounce,
            color: '#72EFDD',
            hitIds: new Set(),
            applyChill: true,
          });
        }
      }
      break;
    }

    case 'heal_spore': {
      // Heal wounded allies
      const wounded = state.squad
        .filter((h) => h.alive && h.hp < h.maxHp)
        .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
      const healAmount = Math.round((8 + hero.tier * 6) * (arcaneTier >= 2 ? 1.25 : 1));
      const healTargets =
        hero.tier === 3 ? wounded : wounded.slice(0, hero.tier === 2 ? 2 : 1);
      for (const ally of healTargets) {
        ally.hp = Math.min(ally.maxHp, ally.hp + healAmount);
        spawnFloatingText(state, ally.x, ally.y - 18, `+${healAmount}`, '#4ADE80', 0.95);
        spawnRingParticle(state, ally.x, ally.y, '#86EFAC', 26, 0.25);
        callbacks?.onHeal?.();
      }
      // Fire homing spore bolts if enemy exists
      if (target) {
        const bolts = hero.tier;
        for (let i = 0; i < bolts; i++) {
          const ang = aimAngle + (i - (bolts - 1) / 2) * 0.3;
          state.projectiles.push({
            uid: state.nextUid++,
            fromPlayer: true,
            ownerHeroUid: hero.uid,
            kind: 'spore',
            x: hero.x,
            y: hero.y,
            vx: Math.cos(ang) * 280,
            vy: Math.sin(ang) * 280,
            radius: 7,
            damage: dmg,
            life: 1.5,
            maxLife: 1.5,
            pierce: 1 + rangerPierce,
            bouncesLeft: prismBounce,
            color: '#95D5B2',
            glowColor: '#FFF3B0',
            hitIds: new Set(),
            homing: true,
          });
        }
      } else if (healTargets.length === 0) {
        return false;
      }
      break;
    }

    case 'flame_fan': {
      const count = hero.tier === 1 ? 3 : hero.tier === 2 ? 5 : 7;
      const spread = 0.16;
      for (let i = 0; i < count; i++) {
        const ang = aimAngle + (i - (count - 1) / 2) * spread;
        state.projectiles.push({
          uid: state.nextUid++,
          fromPlayer: true,
          ownerHeroUid: hero.uid,
          kind: 'flame',
          x: hero.x,
          y: hero.y,
          vx: Math.cos(ang) * 370,
          vy: Math.sin(ang) * 370,
          radius: 8,
          damage: dmg,
          life: 0.78,
          maxLife: 0.78,
          pierce: 2 + rangerPierce,
          bouncesLeft: prismBounce,
          color: '#FF9F1C',
          glowColor: '#FFF3B0',
          hitIds: new Set(),
          applyBurn: true,
        });
      }
      break;
    }

    case 'icicle_snipe': {
      const count = hero.tier === 3 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const ang = aimAngle + (i - (count - 1) / 2) * 0.08;
        state.projectiles.push({
          uid: state.nextUid++,
          fromPlayer: true,
          ownerHeroUid: hero.uid,
          kind: 'icicle',
          x: hero.x,
          y: hero.y,
          vx: Math.cos(ang) * 620,
          vy: Math.sin(ang) * 620,
          radius: 8,
          damage: dmg,
          life: 1.1,
          maxLife: 1.1,
          pierce: (hero.tier === 1 ? 2 : 5) + rangerPierce,
          bouncesLeft: prismBounce,
          color: '#A0C4FF',
          glowColor: '#E0FBFC',
          hitIds: new Set(),
          applyChill: true,
        });
      }
      break;
    }

    case 'ember_mine': {
      const mines = hero.tier;
      for (let i = 0; i < mines; i++) {
        state.zones.push({
          uid: state.nextUid++,
          fromPlayer: true,
          ownerHeroUid: hero.uid,
          kind: 'ember_mine',
          x: hero.x + randRange(-14, 14),
          y: hero.y + randRange(-14, 14),
          radius: (hero.tier === 1 ? 58 : hero.tier === 2 ? 72 : 88) * aoeScale,
          damage: dmg,
          timer: 0,
          duration: 7.5,
          triggered: false,
          color: '#FF595E',
        });
      }
      break;
    }

    case 'storm_zone': {
      if (!target) return false;
      const clouds = hero.tier === 3 ? 2 : 1;
      for (let i = 0; i < clouds; i++) {
        const ox = i === 0 ? target.x : target.x + randRange(-55, 55);
        const oy = i === 0 ? target.y : target.y + randRange(-55, 55);
        state.zones.push({
          uid: state.nextUid++,
          fromPlayer: true,
          ownerHeroUid: hero.uid,
          kind: 'storm_zone',
          x: clamp(ox, ARENA.x + 50, ARENA.x + ARENA.w - 50),
          y: clamp(oy, ARENA.y + 50, ARENA.y + ARENA.h - 50),
          radius: (hero.tier === 1 ? 74 : 94) * aoeScale,
          damage: dmg * 0.65,
          timer: 0,
          duration: 2.8,
          triggered: false,
          tickTimer: 0.05,
          color: '#80FFDB',
        });
      }
      break;
    }

    case 'boomerang': {
      const count = hero.tier;
      for (let i = 0; i < count; i++) {
        const ang = aimAngle + (i - (count - 1) / 2) * 0.35;
        state.projectiles.push({
          uid: state.nextUid++,
          fromPlayer: true,
          ownerHeroUid: hero.uid,
          kind: 'boomerang',
          x: hero.x,
          y: hero.y,
          vx: Math.cos(ang) * 410,
          vy: Math.sin(ang) * 410,
          radius: hero.tier === 3 ? 16 : 13,
          damage: dmg,
          life: 1.35,
          maxLife: 1.35,
          pierce: 99,
          bouncesLeft: prismBounce,
          returning: false,
          color: '#FFD166',
          glowColor: '#FFFFFF',
          hitIds: new Set(),
        });
      }
      break;
    }

    case 'solar_flare': {
      if (!target) return false;
      const count = hero.tier;
      for (let i = 0; i < count; i++) {
        const ox = i === 0 ? target.x : target.x + randRange(-65, 65);
        const oy = i === 0 ? target.y : target.y + randRange(-65, 65);
        state.zones.push({
          uid: state.nextUid++,
          fromPlayer: true,
          ownerHeroUid: hero.uid,
          kind: 'solar_flare',
          x: clamp(ox, ARENA.x + 50, ARENA.x + ARENA.w - 50),
          y: clamp(oy, ARENA.y + 50, ARENA.y + ARENA.h - 50),
          radius: (hero.tier === 3 ? 96 : 76) * aoeScale,
          damage: dmg,
          timer: 0,
          duration: 0.55,
          triggered: false,
          color: '#FFBE0B',
        });
      }
      break;
    }

    case 'chain_lightning': {
      if (!target) return false;
      const bolts = hero.tier === 3 ? 2 : 1;
      const maxBounces = hero.tier === 1 ? 5 : hero.tier === 2 ? 7 : 9;
      state.hasteTimer = Math.max(state.hasteTimer, hero.tier >= 2 ? 1.6 : 1.1);

      for (let b = 0; b < bolts; b++) {
        const hitSet = new Set<number>();
        const points: { x: number; y: number }[] = [{ x: hero.x, y: hero.y }];
        let curX = hero.x;
        let curY = hero.y;
        let curTarget: EnemyInstance | null = target;

        for (let step = 0; step < maxBounces && curTarget; step++) {
          hitSet.add(curTarget.uid);
          points.push({ x: curTarget.x, y: curTarget.y });
          damageEnemy(state, curTarget, dmg * Math.pow(0.88, step), synergies, {
            ownerHeroUid: hero.uid,
            callbacks,
          });
          curX = curTarget.x;
          curY = curTarget.y;

          // Find next closest unhit enemy
          let nextBest: EnemyInstance | null = null;
          let nextD2 = 175 * 175;
          for (const e of state.enemies) {
            if (e.hp > 0 && e.spawnDelay <= 0 && !hitSet.has(e.uid)) {
              const d2 = distSq(curX, curY, e.x, e.y);
              if (d2 < nextD2) {
                nextD2 = d2;
                nextBest = e;
              }
            }
          }
          curTarget = nextBest;
        }

        state.lightningArcs.push({
          points,
          color: '#38BDF8',
          life: 0.22,
          maxLife: 0.22,
          width: 3.5,
        });
      }
      break;
    }

    case 'shadow_blink': {
      spawnRingParticle(state, hero.x, hero.y, '#7C3AED', 34, 0.2);
      spawnParticles(state, hero.x, hero.y, '#FF3B6B', 5, 90, 3.5, 0.22);
      const count = hero.tier;
      for (let i = 0; i < count; i++) {
        const ang = aimAngle + (i - (count - 1) / 2) * 0.18;
        state.projectiles.push({
          uid: state.nextUid++,
          fromPlayer: true,
          ownerHeroUid: hero.uid,
          kind: 'arrow',
          x: hero.x,
          y: hero.y,
          vx: Math.cos(ang) * 540,
          vy: Math.sin(ang) * 540,
          radius: 7,
          damage: dmg,
          life: 0.85,
          maxLife: 0.85,
          pierce: (hero.tier >= 2 ? 2 : 1) + rangerPierce,
          bouncesLeft: prismBounce,
          color: '#7C3AED',
          glowColor: '#FF3B6B',
          hitIds: new Set(),
        });
      }
      break;
    }

    case 'phantom_scythe': {
      const count = hero.tier;
      for (let i = 0; i < count; i++) {
        const ang = aimAngle + (i - (count - 1) / 2) * 0.32;
        state.projectiles.push({
          uid: state.nextUid++,
          fromPlayer: true,
          ownerHeroUid: hero.uid,
          kind: 'boomerang',
          x: hero.x,
          y: hero.y,
          vx: Math.cos(ang) * 390,
          vy: Math.sin(ang) * 390,
          radius: hero.tier === 3 ? 16 : 13,
          damage: dmg,
          life: 1.3,
          maxLife: 1.3,
          pierce: 99,
          bouncesLeft: prismBounce,
          returning: false,
          color: '#8B5CF6',
          glowColor: '#00D4C8',
          hitIds: new Set(),
        });
      }
      break;
    }

    case 'shadow_volley': {
      const count = hero.tier === 1 ? 3 : hero.tier === 2 ? 5 : 7;
      for (let i = 0; i < count; i++) {
        const ang = aimAngle + (i - (count - 1) / 2) * 0.13;
        state.projectiles.push({
          uid: state.nextUid++,
          fromPlayer: true,
          ownerHeroUid: hero.uid,
          kind: 'arrow',
          x: hero.x,
          y: hero.y,
          vx: Math.cos(ang) * 540,
          vy: Math.sin(ang) * 540,
          radius: 7,
          damage: dmg,
          life: 1.0,
          maxLife: 1.0,
          pierce: (hero.tier >= 2 ? 2 : 1) + rangerPierce,
          bouncesLeft: 1 + prismBounce,
          color: '#FFD60A',
          hitIds: new Set(),
        });
      }
      break;
    }

    case 'summon_puppet':
    case 'summon_bees':
    case 'summon_turret': {
      const summonerTier = getSynergyTier(synergies, 'summoner');
      const lifeMult = summonerTier >= 2 ? 1.35 : 1;
      const dmgMult = summonerTier >= 2 ? 1.3 : 1;
      const extra = summonerTier >= 4 ? 1 : 0;
      const explodeOnDeath = summonerTier >= 4;
      const sKind =
        def.attackStyle === 'summon_puppet'
          ? 'puppet'
          : def.attackStyle === 'summon_bees'
            ? 'bee'
            : 'turret';
      const baseCount =
        sKind === 'bee'
          ? hero.tier === 1
            ? 2
            : hero.tier === 2
              ? 3
              : 5
          : hero.tier;
      const total = baseCount + extra;
      for (let i = 0; i < total; i++) {
        if (state.summons.length >= 22) state.summons.shift();
        const ang = (i / Math.max(1, total)) * Math.PI * 2 + hero.angle;
        state.summons.push({
          uid: state.nextUid++,
          ownerHeroUid: hero.uid,
          kind: sKind,
          x: clamp(hero.x + Math.cos(ang) * 24, ARENA.x + 20, ARENA.x + ARENA.w - 20),
          y: clamp(hero.y + Math.sin(ang) * 24, ARENA.y + 20, ARENA.y + ARENA.h - 20),
          vx: 0,
          vy: 0,
          radius: sKind === 'turret' ? 14 : sKind === 'puppet' ? 12 : 8,
          damage: dmg * dmgMult,
          life: (sKind === 'turret' ? 9.5 : sKind === 'bee' ? 6.5 : 7.0) * lifeMult,
          maxLife: (sKind === 'turret' ? 9.5 : sKind === 'bee' ? 6.5 : 7.0) * lifeMult,
          attackCooldown: 0.15,
          explodeOnDeath,
          color: def.primaryColor,
        });
      }
      spawnRingParticle(state, hero.x, hero.y, def.primaryColor, 32, 0.25);
      break;
    }
  }

  // Track tail-whip / echo counter
  void heroIndex;
  return true;
}

export function updateHeroesCombat(
  state: RunState,
  dt: number,
  callbacks?: CombatCallbacks,
): void {
  const synergies = computeSynergies(state.squad);
  const rangerTier = getSynergyTier(synergies, 'ranger');
  const arcaneTier = getSynergyTier(synergies, 'arcane');
  const vanguardTier = getSynergyTier(synergies, 'vanguard');

  let baseSpeedBonus = 1;
  if (rangerTier === 2) baseSpeedBonus += 0.2;
  else if (rangerTier === 4) baseSpeedBonus += 0.45;
  if (state.relics.includes('echo_drum')) baseSpeedBonus += 0.18;
  if (state.frenzyTimer > 0) baseSpeedBonus += 0.45;
  if (state.hasteTimer > 0) baseSpeedBonus += 0.18;

  const aliveIndices: number[] = [];
  for (let i = 0; i < state.squad.length; i++) {
    if (state.squad[i].alive) aliveIndices.push(i);
  }
  const lastAliveIdx = aliveIndices[aliveIndices.length - 1] ?? -1;

  for (let i = 0; i < state.squad.length; i++) {
    const hero = state.squad[i];
    if (!hero.alive) continue;

    hero.animPhase += dt * 7;
    if (hero.flashTimer > 0) hero.flashTimer = Math.max(0, hero.flashTimer - dt);
    if (hero.attackAnimTimer > 0) hero.attackAnimTimer = Math.max(0, hero.attackAnimTimer - dt);

    // Vanguard-4 regenerating Golden Shield
    if (vanguardTier >= 4 && !hero.hasShield) {
      hero.shieldTimer -= dt;
      if (hero.shieldTimer <= 0) {
        hero.hasShield = true;
        hero.shieldTimer = 8;
      }
    }

    let speedMult = baseSpeedBonus;
    if (hero.tier === 3) speedMult += 0.4; // Clean 3-star attack speed surge!
    // Tail position bonus: +20% attack speed for the last alive hero in a 2+ squad
    if (aliveIndices.length >= 2 && i === lastAliveIdx) {
      speedMult += 0.2;
      if (state.relics.includes('tail_whip')) {
        speedMult += 0.45;
      }
    }

    hero.attackCooldown -= dt * speedMult;
    if (hero.attackCooldown <= 0) {
      const def = getHeroDef(hero.defId);
      const fired = fireHeroAttack(state, hero, i, synergies, callbacks);
      if (fired) {
        hero.attackCounter += 1;
        // Arcane-4 every 3rd attack echoes; 3-star heroes echo every 2nd attack!
        if (
          (arcaneTier >= 4 && hero.attackCounter % 3 === 0) ||
          (hero.tier === 3 && hero.attackCounter % 2 === 0)
        ) {
          fireHeroAttack(state, hero, i, synergies, callbacks);
        }
        hero.attackCooldown = def.attackInterval;
      } else {
        hero.attackCooldown = 0.14;
      }
    }
  }

  // Static Ribbon relic: zap enemies touching segments between alive heroes
  if (state.relics.includes('static_ribbon') && aliveIndices.length >= 2) {
    for (const enemy of state.enemies) {
      if (enemy.hp <= 0 || enemy.spawnDelay > 0 || enemy.ribbonCooldown > 0) continue;
      for (let k = 0; k < aliveIndices.length - 1; k++) {
        const a = state.squad[aliveIndices[k]];
        const b = state.squad[aliveIndices[k + 1]];
        const d = pointToSegmentDist(enemy.x, enemy.y, a.x, a.y, b.x, b.y);
        if (d <= enemy.radius + 7) {
          enemy.ribbonCooldown = 0.45;
          damageEnemy(state, enemy, 14 + state.wave * 2, synergies, {
            ownerHeroUid: a.uid,
            callbacks,
          });
          state.lightningArcs.push({
            points: [
              { x: a.x, y: a.y },
              { x: enemy.x, y: enemy.y },
              { x: b.x, y: b.y },
            ],
            color: '#22D3EE',
            life: 0.16,
            maxLife: 0.16,
            width: 2.5,
          });
          break;
        }
      }
    }
  }
}

function pointToSegmentDist(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return dist(px, py, x1, y1);
  const t = clamp(((px - x1) * dx + (py - y1) * dy) / len2, 0, 1);
  return dist(px, py, x1 + t * dx, y1 + t * dy);
}

export function updateEnemies(
  state: RunState,
  dt: number,
  callbacks?: CombatCallbacks,
): void {
  const synergies = computeSynergies(state.squad);
  const aliveHeroes = state.squad.filter((h) => h.alive);
  if (aliveHeroes.length === 0) return;

  for (let i = state.enemies.length - 1; i >= 0; i--) {
    const e = state.enemies[i];
    if (e.hp <= 0) {
      state.enemies.splice(i, 1);
      continue;
    }

    if (e.spawnDelay > 0) {
      e.spawnDelay = Math.max(0, e.spawnDelay - dt);
      continue;
    }

    if (e.flashTimer > 0) e.flashTimer = Math.max(0, e.flashTimer - dt);
    if (e.ribbonCooldown > 0) e.ribbonCooldown = Math.max(0, e.ribbonCooldown - dt);
    if (e.chillTimer > 0) e.chillTimer = Math.max(0, e.chillTimer - dt);

    // Burn DoT
    if (e.burnTimer > 0) {
      e.burnTimer -= dt;
      e.hp -= e.burnDps * dt;
      if (Math.random() < dt * 8) {
        spawnParticles(state, e.x, e.y, '#FF9F1C', 1, 40, 3, 0.25);
      }
      if (e.hp <= 0) {
        handleEnemyDeath(state, e, synergies, callbacks);
        state.enemies.splice(i, 1);
        continue;
      }
    }

    // Closest alive hero
    let targetHero = aliveHeroes[0];
    let bestD2 = distSq(e.x, e.y, targetHero.x, targetHero.y);
    for (let h = 1; h < aliveHeroes.length; h++) {
      const d2 = distSq(e.x, e.y, aliveHeroes[h].x, aliveHeroes[h].y);
      if (d2 < bestD2) {
        bestD2 = d2;
        targetHero = aliveHeroes[h];
      }
    }

    // Leader Auras: Healer / Haster
    let auraSpeedBoost = 1;
    for (const ally of state.enemies) {
      if (
        ally.uid !== e.uid &&
        ally.hp > 0 &&
        ally.spawnDelay <= 0 &&
        ally.auraKind === 'haster' &&
        distSq(e.x, e.y, ally.x, ally.y) <= 120 * 120
      ) {
        auraSpeedBoost = 1.28;
        break;
      }
    }
    if (e.auraKind === 'healer') {
      e.auraTimer = (e.auraTimer ?? 2.8) - dt;
      if (e.auraTimer <= 0) {
        e.auraTimer = 2.8;
        spawnRingParticle(state, e.x, e.y, '#22C55E', 115, 0.32);
        for (const ally of state.enemies) {
          if (ally.hp > 0 && ally.spawnDelay <= 0 && distSq(e.x, e.y, ally.x, ally.y) <= 115 * 115) {
            ally.hp = Math.min(ally.maxHp, ally.hp + Math.round(ally.maxHp * 0.1));
          }
        }
      }
    }

    const chillMult = e.chillTimer > 0 ? 0.75 : 1;
    const spd = e.speed * chillMult * auraSpeedBoost;
    const toTargetAng = Math.atan2(targetHero.y - e.y, targetHero.x - e.x);

    updateEnemyBehavior(state, e, targetHero, toTargetAng, spd, dt);

    // Keep inside arena
    e.x = clamp(e.x, ARENA.x + e.radius + 4, ARENA.x + ARENA.w - e.radius - 4);
    e.y = clamp(e.y, ARENA.y + e.radius + 4, ARENA.y + ARENA.h - e.radius - 4);

    // Contact collision with heroes (forgiving 0.85x radius)
    for (let hIdx = 0; hIdx < state.squad.length; hIdx++) {
      const hero = state.squad[hIdx];
      if (!hero.alive) continue;
      let hit = false;
      const hitDist = e.radius * 0.85 + 14;
      if (distSq(e.x, e.y, hero.x, hero.y) <= hitDist * hitDist) {
        hit = true;
      } else if (e.kind === 'boss_pyroclast' && e.segments) {
        for (const seg of e.segments) {
          if (distSq(seg.x, seg.y, hero.x, hero.y) <= 24 * 24) {
            hit = true;
            break;
          }
        }
      }
      if (hit) {
        // Headstrong Crown dash slam!
        if (
          hIdx === 0 &&
          state.dashTimer > 0 &&
          state.relics.includes('headstrong_crown')
        ) {
          damageEnemy(state, e, 36 + state.wave * 4, synergies, {
            ownerHeroUid: hero.uid,
            isCrit: true,
            knockbackX: Math.cos(toTargetAng + Math.PI) * 35,
            knockbackY: Math.sin(toTargetAng + Math.PI) * 35,
            callbacks,
          });
        } else {
          damageHero(state, hero, e.contactDamage, callbacks);
          // Push enemy slightly away so it doesn't multi-tick instantly
          const pushAng = Math.atan2(e.y - hero.y, e.x - hero.x);
          e.x += Math.cos(pushAng) * 14;
          e.y += Math.sin(pushAng) * 14;
        }
      }
    }
  }
}

type EnemyBulletKind =
  | 'enemy_orb'
  | 'enemy_star'
  | 'enemy_bubble'
  | 'enemy_dart'
  | 'enemy_spike'
  | 'enemy_wave'
  | 'enemy_slime'
  | 'enemy_venom';

function fireEnemyBullet(
  state: RunState,
  x: number,
  y: number,
  angle: number,
  speed: number,
  damage: number,
  kind: EnemyBulletKind = 'enemy_orb',
  radius = 7,
  life = 3.2,
  color = ENEMY_BULLET_COLOR,
  bouncesLeft = 0,
): void {
  state.projectiles.push({
    uid: state.nextUid++,
    fromPlayer: false,
    kind,
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius,
    damage,
    life,
    maxLife: life,
    pierce: 1,
    bouncesLeft,
    color,
    hitIds: new Set(),
  });
}

function updateEnemyBehavior(
  state: RunState,
  e: EnemyInstance,
  targetHero: HeroInstance,
  toTargetAng: number,
  spd: number,
  dt: number,
): void {
  const bulletDmg = Math.round(11 + state.wave * 0.8);

  switch (e.kind) {
    case 'slime_hopper': {
      // Sinsi Kurbağa: rhythmic burst-hop movement; wave 2+ spits slow green slime globs
      const hopMult = Math.sin(state.waveElapsed * 5.2 + e.uid) > 0.15 ? 1.55 : 0.45;
      const leadAng = Math.atan2(
        targetHero.y + Math.sin(state.headAngle) * 26 - e.y,
        targetHero.x + Math.cos(state.headAngle) * 26 - e.x,
      );
      e.angle = leadAng;
      e.x += Math.cos(leadAng) * spd * hopMult * dt;
      e.y += Math.sin(leadAng) * spd * hopMult * dt;
      if (state.wave >= 2) {
        e.aiTimer -= dt;
        if (e.aiTimer <= 0) {
          e.aiTimer = 3.1;
          fireEnemyBullet(state, e.x, e.y, toTargetAng, 140, bulletDmg, 'enemy_slime', 7.5, 2.2, '#22C55E');
        }
      }
      break;
    }

    case 'splitter_slime': {
      // Şişkin Balon Balığı: chases & puffs out a 6-way golden puffer-spike ring
      e.angle = toTargetAng;
      e.x += Math.cos(toTargetAng) * spd * dt;
      e.y += Math.sin(toTargetAng) * spd * dt;
      e.aiTimer -= dt;
      if (e.aiTimer <= 0) {
        e.aiTimer = 2.7;
        spawnRingParticle(state, e.x, e.y, '#F59E0B', 38, 0.25);
        for (let k = 0; k < 6; k++) {
          fireEnemyBullet(
            state,
            e.x,
            e.y,
            (k / 6) * Math.PI * 2 + e.angle,
            155,
            bulletDmg,
            'enemy_spike',
            8,
            2.2,
            '#F59E0B',
          );
        }
      }
      break;
    }

    case 'shield_crab': {
      // Kıskaçlı Kerevit: frontal armor + short-range wide coral water-wave snap
      e.angle = toTargetAng;
      e.x += Math.cos(toTargetAng) * spd * dt;
      e.y += Math.sin(toTargetAng) * spd * dt;
      e.aiTimer -= dt;
      if (e.aiTimer <= 0 && dist(e.x, e.y, targetHero.x, targetHero.y) < 240) {
        e.aiTimer = 2.4;
        fireEnemyBullet(state, e.x, e.y, toTargetAng, 205, bulletDmg, 'enemy_wave', 13, 1.05, '#FB7185');
      }
      break;
    }

    case 'spore_puffer': {
      // Kızgın Yusufçuk: strafes & fires a snappy 3-shot aimed fan of fast cyan wind darts
      const d = dist(e.x, e.y, targetHero.x, targetHero.y);
      if (d > 175) {
        e.x += Math.cos(toTargetAng) * spd * dt;
        e.y += Math.sin(toTargetAng) * spd * dt;
      } else {
        const strafe = toTargetAng + (e.uid % 2 === 0 ? 1.15 : -1.15);
        e.x += Math.cos(strafe) * spd * 0.72 * dt;
        e.y += Math.sin(strafe) * spd * 0.72 * dt;
      }
      e.aiTimer -= dt;
      if (e.aiTimer <= 0) {
        e.aiTimer = 2.0;
        for (let k = -1; k <= 1; k++) {
          fireEnemyBullet(
            state,
            e.x,
            e.y,
            toTargetAng + k * 0.2,
            245,
            bulletDmg,
            'enemy_dart',
            6.5,
            2.4,
            '#0EA5E9',
          );
        }
        e.angle = toTargetAng;
      }
      break;
    }

    case 'hex_turret': {
      // Sazlık Salyangozu: fires slow, large bouncing magenta bubbles that ricochet off pond walls
      e.angle += dt * 1.4;
      e.aiTimer -= dt;
      if (e.aiTimer <= 0) {
        e.aiTimer = 2.25;
        e.phase2 = !e.phase2;
        if (e.phase2) {
          for (let k = -1; k <= 1; k++) {
            fireEnemyBullet(
              state,
              e.x,
              e.y,
              toTargetAng + k * 0.34,
              138,
              bulletDmg,
              'enemy_bubble',
              10,
              4.2,
              '#EC4899',
              1,
            );
          }
        } else {
          for (let k = 0; k < 4; k++) {
            fireEnemyBullet(
              state,
              e.x,
              e.y,
              (k / 4) * Math.PI * 2 + e.angle,
              130,
              bulletDmg,
              'enemy_bubble',
              10,
              4.2,
              '#EC4899',
              1,
            );
          }
        }
      }
      break;
    }

    case 'bramble_charger': {
      e.aiTimer -= dt;
      if (e.aiState === 'chase') {
        e.x += Math.cos(toTargetAng) * spd * dt;
        e.y += Math.sin(toTargetAng) * spd * dt;
        e.angle = toTargetAng;
        if (e.aiTimer <= 0 && dist(e.x, e.y, targetHero.x, targetHero.y) < 300) {
          e.aiState = 'windup';
          e.aiTimer = 0.52;
          const predX = targetHero.x + Math.cos(state.headAngle) * 48;
          const predY = targetHero.y + Math.sin(state.headAngle) * 48;
          e.aimAngle = Math.atan2(predY - e.y, predX - e.x);
        }
      } else if (e.aiState === 'windup') {
        if (e.aiTimer <= 0) {
          e.aiState = 'dash';
          e.aiTimer = 0.45;
        }
      } else if (e.aiState === 'dash') {
        e.x += Math.cos(e.aimAngle) * spd * 3.8 * dt;
        e.y += Math.sin(e.aimAngle) * spd * 3.8 * dt;
        if (e.aiTimer <= 0) {
          e.aiState = 'chase';
          e.aiTimer = 1.65;
          spawnRingParticle(state, e.x, e.y, '#84CC16', 36, 0.24);
          for (let k = 0; k < 4; k++) {
            fireEnemyBullet(
              state,
              e.x,
              e.y,
              (k / 4) * Math.PI * 2 + 0.78,
              150,
              bulletDmg,
              'enemy_spike',
              6.5,
              0.9,
              '#84CC16',
            );
          }
        }
      }
      break;
    }

    case 'boomling': {
      if (e.aiState === 'chase') {
        e.x += Math.cos(toTargetAng) * spd * dt;
        e.y += Math.sin(toTargetAng) * spd * dt;
        e.angle = toTargetAng;
        if (dist(e.x, e.y, targetHero.x, targetHero.y) < 64) {
          e.aiState = 'windup';
          e.aiTimer = 0.72;
          state.zones.push({
            uid: state.nextUid++,
            fromPlayer: false,
            kind: 'boom_telegraph',
            x: e.x,
            y: e.y,
            radius: 68,
            damage: Math.round(bulletDmg * 1.45),
            timer: 0,
            duration: 0.72,
            triggered: false,
            color: '#FB923C',
          });
        }
      } else if (e.aiState === 'windup') {
        e.aiTimer -= dt;
        if (e.aiTimer <= 0) {
          e.hp = 0;
          spawnParticles(state, e.x, e.y, '#FACC15', 14, 160, 5, 0.35);
          for (let k = 0; k < 4; k++) {
            fireEnemyBullet(
              state,
              e.x,
              e.y,
              (k / 4) * Math.PI * 2 + 0.4,
              165,
              bulletDmg,
              'enemy_orb',
              5.5,
              0.75,
              '#FB923C',
            );
          }
        }
      }
      break;
    }

    case 'void_weaver': {
      // Kurnaz Su Yılanı: strafes, fires 2 fast violet venom fangs & leaves purple venom pools
      const d = dist(e.x, e.y, targetHero.x, targetHero.y);
      const strafe = toTargetAng + (d < 170 ? Math.PI * 0.7 : 0.45);
      e.x += Math.cos(strafe) * spd * dt;
      e.y += Math.sin(strafe) * spd * dt;
      e.aiTimer -= dt;
      if (e.aiTimer <= 0) {
        e.aiTimer = 1.75;
        e.phase2 = !e.phase2;
        for (const offset of [-0.14, 0.14]) {
          fireEnemyBullet(
            state,
            e.x,
            e.y,
            toTargetAng + offset,
            240,
            bulletDmg,
            'enemy_venom',
            7.5,
            2.6,
            '#8B5CF6',
          );
        }
        if (e.phase2) {
          state.zones.push({
            uid: state.nextUid++,
            fromPlayer: false,
            kind: 'lava_pool',
            x: e.x,
            y: e.y,
            radius: 34,
            damage: Math.round(bulletDmg * 0.9),
            timer: 0,
            duration: 2.8,
            triggered: false,
            color: '#A78BFA',
          });
        }
      }
      break;
    }

    case 'boss_slimeshroom': {
      if (!e.enraged && e.hp < e.maxHp * 0.45) {
        e.enraged = true;
        e.speed *= 1.25;
        spawnFloatingText(state, e.x, e.y - 45, 'ÖFKELENDİ!', '#FF4757', 1.35);
      }
      e.aiTimer -= dt;
      if (e.aiState === 'chase') {
        e.x += Math.cos(toTargetAng) * spd * dt;
        e.y += Math.sin(toTargetAng) * spd * dt;
        if (e.aiTimer <= 0) {
          if (Math.random() < 0.55) {
            e.aiState = 'windup';
            e.aiTimer = e.enraged ? 0.56 : 0.72;
            e.targetX = targetHero.x;
            e.targetY = targetHero.y;
            state.zones.push({
              uid: state.nextUid++,
              fromPlayer: false,
              kind: 'enemy_slam',
              x: e.targetX,
              y: e.targetY,
              radius: 100,
              damage: 26,
              timer: 0,
              duration: e.aiTimer,
              triggered: false,
              color: '#FF4757',
            });
          } else {
            e.aiTimer = e.enraged ? 1.45 : 1.8;
            for (let k = 0; k < 12; k++) {
              fireEnemyBullet(state, e.x, e.y, (k / 12) * Math.PI * 2, 185, 16, 'enemy_slime', 8.5, 2.8, '#22C55E');
            }
          }
        }
      } else if (e.aiState === 'windup') {
        if (e.aiTimer <= 0) {
          e.x = e.targetX;
          e.y = e.targetY;
          e.aiState = 'chase';
          e.aiTimer = e.enraged ? 1.4 : 1.85;
          state.cameraShake = Math.max(state.cameraShake, 6);
          spawnRingParticle(state, e.x, e.y, '#84CC16', 100, 0.35);
          if (state.enemies.length < 15) {
            spawnEnemy(state, 'slime_hopper', e.x + 28, e.y, 0.9, 1.05, 0.25);
            spawnEnemy(state, 'slime_hopper', e.x - 28, e.y, 0.9, 1.05, 0.25);
          }
        }
      }
      break;
    }

    case 'boss_snapclaw': {
      if (!e.phase2 && e.hp < e.maxHp * 0.5) {
        e.phase2 = true;
        e.enraged = true;
        e.speed *= 1.2;
        spawnRingParticle(state, e.x, e.y, '#FF6B6B', 110, 0.4);
        spawnFloatingText(state, e.x, e.y - 46, '2. AŞAMA! ÖFKE!', '#FFD60A', 1.4);
      }
      e.aiTimer -= dt;
      if (e.aiState === 'chase') {
        e.x += Math.cos(toTargetAng) * spd * dt;
        e.y += Math.sin(toTargetAng) * spd * dt;
        e.angle = toTargetAng;
        if (e.aiTimer <= 0) {
          if (Math.random() < 0.52) {
            e.aiState = 'windup';
            e.aiTimer = e.phase2 ? 0.42 : 0.55;
            e.aimAngle = toTargetAng;
          } else {
            e.aiTimer = e.phase2 ? 1.45 : 1.85;
            const count = e.phase2 ? 18 : 14;
            for (let k = 0; k < count; k++) {
              fireEnemyBullet(
                state,
                e.x,
                e.y,
                (k / count) * Math.PI * 2 + e.angle,
                e.phase2 ? 215 : 195,
                17,
                'enemy_bubble',
                8,
              );
            }
          }
        }
      } else if (e.aiState === 'windup') {
        if (e.aiTimer <= 0) {
          e.aiState = 'dash';
          e.aiTimer = 0.52;
        }
      } else if (e.aiState === 'dash') {
        e.x += Math.cos(e.aimAngle) * spd * (e.phase2 ? 4.5 : 4.1) * dt;
        e.y += Math.sin(e.aimAngle) * spd * (e.phase2 ? 4.5 : 4.1) * dt;
        if (e.aiTimer <= 0) {
          e.aiState = 'chase';
          e.aiTimer = e.phase2 ? 1.25 : 1.65;
          if (e.phase2) {
            for (let k = 0; k < 8; k++) {
              fireEnemyBullet(state, e.x, e.y, (k / 8) * Math.PI * 2, 185, 16, 'enemy_bubble', 7);
            }
          }
        }
      }
      break;
    }

    case 'boss_pyroclast': {
      if (!e.phase2 && e.hp < e.maxHp * 0.5) {
        e.phase2 = true;
        e.enraged = true;
        e.speed *= 1.18;
        spawnRingParticle(state, e.x, e.y, '#F97316', 110, 0.4);
        spawnFloatingText(state, e.x, e.y - 46, '2. AŞAMA! MAGMA!', '#FFD60A', 1.4);
      }
      // Slithers smoothly toward hero while curving
      const diff = normalizeAngle(toTargetAng - e.angle);
      e.angle = normalizeAngle(e.angle + clamp(diff, -2.4 * dt, 2.4 * dt));
      e.x += Math.cos(e.angle) * spd * dt;
      e.y += Math.sin(e.angle) * spd * dt;

      if (e.segments && e.trail) {
        if (e.trail.length <= 1 || dist(e.x, e.y, e.trail[1].x, e.trail[1].y) >= 2) {
          e.trail.unshift({ x: e.x, y: e.y });
        } else {
          e.trail[0] = { x: e.x, y: e.y };
        }
        const maxBossTrail = e.segments.length * 22 + 40;
        let accum = 0;
        let cut = e.trail.length;
        for (let i = 0; i < e.trail.length - 1; i++) {
          accum += dist(e.trail[i].x, e.trail[i].y, e.trail[i + 1].x, e.trail[i + 1].y);
          if (accum > maxBossTrail) {
            cut = i + 2;
            break;
          }
        }
        if (cut < e.trail.length) e.trail.length = cut;

        for (let s = 0; s < e.segments.length; s++) {
          const sample = sampleTrailAtDistance(e.trail, (s + 1) * 22);
          e.segments[s].x = sample.x;
          e.segments[s].y = sample.y;
        }
      }

      e.aiTimer -= dt;
      if (e.aiTimer <= 0) {
        e.aiTimer = e.phase2 ? 1.1 : 1.4;
        const fanHalf = e.phase2 ? 4 : 3;
        for (let k = -fanHalf; k <= fanHalf; k++) {
          fireEnemyBullet(state, e.x, e.y, e.angle + k * 0.2, e.phase2 ? 225 : 205, 18, 'enemy_orb', 8);
        }
        state.zones.push({
          uid: state.nextUid++,
          fromPlayer: false,
          kind: 'lava_pool',
          x: e.x,
          y: e.y,
          radius: e.phase2 ? 56 : 48,
          damage: 13,
          timer: 0,
          duration: 4.5,
          triggered: false,
          tickTimer: 0.35,
          color: '#F97316',
        });
      }
      break;
    }

    case 'boss_nyxara': {
      if (!e.phase2 && e.hp < e.maxHp * 0.55) {
        e.phase2 = true;
        spawnRingParticle(state, e.x, e.y, '#C084FC', 120, 0.45);
        spawnFloatingText(state, e.x, e.y - 45, '2. AŞAMA!', '#FDE047', 1.45);
      }

      const cx = ARENA.x + ARENA.w / 2;
      const cy = ARENA.y + ARENA.h / 2;
      const hoverAng = Math.atan2(cy - e.y, cx - e.x);
      e.x += Math.cos(e.phase2 ? toTargetAng : hoverAng * 0.4 + toTargetAng * 0.6) * spd * 0.75 * dt;
      e.y += Math.sin(e.phase2 ? toTargetAng : hoverAng * 0.4 + toTargetAng * 0.6) * spd * 0.75 * dt;
      e.angle += dt * (e.phase2 ? 2.6 : 1.5);

      e.aiTimer -= dt;
      if (e.aiTimer <= 0) {
        e.aiTimer = e.phase2 ? 1.4 : 1.85;
        const count = e.phase2 ? 16 : 12;
        for (let k = 0; k < count; k++) {
          fireEnemyBullet(
            state,
            e.x,
            e.y,
            (k / count) * Math.PI * 2 + e.angle,
            e.phase2 ? 225 : 190,
            19,
            'enemy_star',
            8,
          );
        }
        if (e.phase2) {
          for (const offset of [-0.32, 0.32]) {
            state.zones.push({
              uid: state.nextUid++,
              fromPlayer: false,
              kind: 'enemy_laser',
              x: e.x,
              y: e.y,
              radius: 22,
              damage: 26,
              timer: 0,
              duration: 1.0,
              triggered: false,
              angle: toTargetAng + offset,
              length: 540,
              color: '#F43F5E',
            });
          }
          if (state.enemies.length < 4) {
            spawnEnemy(state, 'void_weaver', e.x + 60, e.y, 1.8, 1.1, 0.45);
          }
        }
      }
      break;
    }
  }
}

export function updateProjectiles(
  state: RunState,
  dt: number,
  callbacks?: CombatCallbacks,
): void {
  const synergies = computeSynergies(state.squad);

  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const p = state.projectiles[i];
    p.life -= dt;
    if (p.life <= 0) {
      state.projectiles.splice(i, 1);
      continue;
    }

    // Homing spores
    if (p.homing && p.fromPlayer) {
      const nearest = findNearestEnemy(state, p.x, p.y, 260);
      if (nearest) {
        const desired = Math.atan2(nearest.y - p.y, nearest.x - p.x);
        const speed = Math.hypot(p.vx, p.vy);
        const cur = Math.atan2(p.vy, p.vx);
        const next = cur + clamp(normalizeAngle(desired - cur), -5 * dt, 5 * dt);
        p.vx = Math.cos(next) * speed;
        p.vy = Math.sin(next) * speed;
      }
    }

    // Boomerang curve back
    if (p.kind === 'boomerang' && p.fromPlayer) {
      if (!p.returning && p.life < p.maxLife * 0.55) {
        p.returning = true;
        p.hitIds.clear(); // Can hit enemies again on return!
      }
      if (p.returning) {
        const owner =
          state.squad.find((h) => h.uid === p.ownerHeroUid && h.alive) ??
          state.squad.find((h) => h.alive);
        if (owner) {
          const ang = Math.atan2(owner.y - p.y, owner.x - p.x);
          p.vx = Math.cos(ang) * 440;
          p.vy = Math.sin(ang) * 440;
          if (dist(p.x, p.y, owner.x, owner.y) < 22) {
            state.projectiles.splice(i, 1);
            continue;
          }
        }
      }
    }

    if (
      p.kind === 'arrow' ||
      p.kind === 'icicle' ||
      p.kind === 'fireball' ||
      p.kind === 'boomerang' ||
      p.kind === 'wind_blade' ||
      p.kind === 'enemy_star'
    ) {
      if (!p.trail) p.trail = [];
      p.trail.unshift({ x: p.x, y: p.y });
      if (p.trail.length > 6) p.trail.pop();
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    // Arena wall collision / bounce
    let hitWall = false;
    if (p.x < ARENA.x + p.radius || p.x > ARENA.x + ARENA.w - p.radius) {
      if (p.bouncesLeft > 0) {
        p.vx = -p.vx;
        p.x = clamp(p.x, ARENA.x + p.radius, ARENA.x + ARENA.w - p.radius);
        p.bouncesLeft--;
      } else {
        hitWall = true;
      }
    }
    if (p.y < ARENA.y + p.radius || p.y > ARENA.y + ARENA.h - p.radius) {
      if (p.bouncesLeft > 0) {
        p.vy = -p.vy;
        p.y = clamp(p.y, ARENA.y + p.radius, ARENA.y + ARENA.h - p.radius);
        p.bouncesLeft--;
      } else {
        hitWall = true;
      }
    }
    if (hitWall) {
      state.projectiles.splice(i, 1);
      continue;
    }

    if (p.fromPlayer) {
      let consumed = false;
      for (const e of state.enemies) {
        if (e.hp <= 0 || e.spawnDelay > 0 || p.hitIds.has(e.uid)) continue;
        const hitR = p.radius * 1.15 + e.radius;
        if (distSq(p.x, p.y, e.x, e.y) <= hitR * hitR) {
          p.hitIds.add(e.uid);
          const isCrit = p.kind === 'icicle' && e.chillTimer > 0;
          const dmg = isCrit ? p.damage * 1.65 : p.damage;
          damageEnemy(state, e, dmg, synergies, {
            ownerHeroUid: p.ownerHeroUid,
            isCrit,
            applyChill: p.applyChill,
            applyBurn: p.applyBurn,
            incomingAngle: Math.atan2(p.vy, p.vx),
            callbacks,
          });
          if (p.leaveFirePool) {
            state.zones.push({
              uid: state.nextUid++,
              fromPlayer: true,
              ownerHeroUid: p.ownerHeroUid,
              kind: 'fire_pool',
              x: p.x,
              y: p.y,
              radius: 44,
              damage: p.damage * 0.45,
              timer: 0,
              duration: 2.2,
              triggered: false,
              tickTimer: 0.1,
              color: '#FF7B54',
            });
          }
          p.pierce -= 1;
          if (p.pierce <= 0) {
            consumed = true;
            break;
          }
        }
      }
      if (consumed) {
        state.projectiles.splice(i, 1);
      }
    } else {
      // Enemy projectile vs Arena Pillars (tactical cover!)
      let hitPillar = false;
      for (let pi = state.pillars.length - 1; pi >= 0; pi--) {
        const pil = state.pillars[pi];
        const pr = pil.radius + p.radius;
        if (distSq(p.x, p.y, pil.x, pil.y) <= pr * pr) {
          hitPillar = true;
          spawnParticles(state, p.x, p.y, pil.color, 4, 80, 3, 0.22);
          if (pil.destructible) {
            pil.hp -= p.damage;
            if (pil.hp <= 0) {
              spawnRingParticle(state, pil.x, pil.y, pil.color, pil.radius * 2, 0.28);
              state.pillars.splice(pi, 1);
            }
          }
          break;
        }
      }
      if (hitPillar) {
        state.projectiles.splice(i, 1);
        continue;
      }

      // Perfect Dash check: grazing an enemy bullet during dash!
      const head = state.squad.find((h) => h.alive);
      if (
        head &&
        state.dashTimer > 0 &&
        state.perfectDashCooldown <= 0 &&
        distSq(p.x, p.y, head.x, head.y) <= 38 * 38
      ) {
        state.perfectDashCooldown = 1.8;
        state.perfectDashTimer = 0.45;
        state.gold += 2;
        state.stats.goldEarned += 2;
        state.ultCharge = Math.min(100, state.ultCharge + 20);
        state.critBoostTimer = Math.max(state.critBoostTimer, 2.6);
        state.hasteTimer = Math.max(state.hasteTimer, 2.0);
        state.hitstopTimer = Math.max(state.hitstopTimer, 0.035);
        spawnRingParticle(state, head.x, head.y, '#00D4C8', 62, 0.32);
        spawnFloatingText(state, head.x, head.y - 26, 'KUSURSUZ! +2g', '#00D4C8', 1.25);
        callbacks?.onPerfectDash?.();
        state.projectiles.splice(i, 1);
        continue;
      }

      // Enemy projectile vs alive heroes (forgiving 0.85x radius)
      let hitHero = false;
      for (const hero of state.squad) {
        if (!hero.alive) continue;
        const hitR = p.radius * 0.85 + 12;
        if (distSq(p.x, p.y, hero.x, hero.y) <= hitR * hitR) {
          damageHero(state, hero, p.damage, callbacks);
          hitHero = true;
          break;
        }
      }
      if (hitHero) {
        state.projectiles.splice(i, 1);
      }
    }
  }
}

export function updateZones(
  state: RunState,
  dt: number,
  callbacks?: CombatCallbacks,
): void {
  const synergies = computeSynergies(state.squad);

  for (let i = state.zones.length - 1; i >= 0; i--) {
    const z = state.zones[i];
    z.timer += dt;

    if (z.kind === 'ember_mine') {
      let triggered = false;
      for (const e of state.enemies) {
        if (e.hp > 0 && e.spawnDelay <= 0 && dist(z.x, z.y, e.x, e.y) <= 36 + e.radius) {
          triggered = true;
          break;
        }
      }
      if (triggered) {
        spawnDecal(state, 'scorch', z.x, z.y, z.radius * 0.75, '#141124', 0);
        spawnRingParticle(state, z.x, z.y, '#FF595E', z.radius, 0.3);
        spawnParticles(state, z.x, z.y, '#FF9F1C', 14, 170, 5, 0.4);
        for (const e of state.enemies) {
          if (e.hp > 0 && e.spawnDelay <= 0 && dist(z.x, z.y, e.x, e.y) <= z.radius + e.radius) {
            const ang = Math.atan2(e.y - z.y, e.x - z.x);
            damageEnemy(state, e, z.damage, synergies, {
              ownerHeroUid: z.ownerHeroUid,
              applyBurn: true,
              knockbackX: Math.cos(ang) * 24,
              knockbackY: Math.sin(ang) * 24,
              callbacks,
            });
          }
        }
        state.zones.splice(i, 1);
        continue;
      }
    } else if (z.kind === 'fire_pool' || z.kind === 'storm_zone') {
      z.tickTimer = (z.tickTimer ?? 0) - dt;
      if (z.tickTimer <= 0) {
        z.tickTimer = 0.45;
        for (const e of state.enemies) {
          if (e.hp > 0 && e.spawnDelay <= 0 && dist(z.x, z.y, e.x, e.y) <= z.radius + e.radius) {
            damageEnemy(state, e, z.damage, synergies, {
              ownerHeroUid: z.ownerHeroUid,
              applyChill: z.kind === 'storm_zone',
              applyBurn: z.kind === 'fire_pool',
              callbacks,
            });
          }
        }
      }
    } else if (z.kind === 'solar_flare') {
      if (!z.triggered && z.timer >= z.duration) {
        z.triggered = true;
        spawnDecal(state, 'scorch', z.x, z.y, z.radius * 0.75, '#FF7B54', 0);
        spawnRingParticle(state, z.x, z.y, '#FFBE0B', z.radius, 0.35);
        spawnParticles(state, z.x, z.y, '#FFF3B0', 18, 190, 5, 0.45);
        for (const e of state.enemies) {
          if (e.hp > 0 && e.spawnDelay <= 0 && dist(z.x, z.y, e.x, e.y) <= z.radius + e.radius) {
            damageEnemy(state, e, z.damage, synergies, {
              ownerHeroUid: z.ownerHeroUid,
              isCrit: true,
              applyBurn: true,
              callbacks,
            });
          }
        }
      }
    } else if (z.kind === 'lava_pool') {
      z.tickTimer = (z.tickTimer ?? 0) - dt;
      if (z.tickTimer <= 0) {
        z.tickTimer = 0.55;
        for (const hero of state.squad) {
          if (hero.alive && dist(z.x, z.y, hero.x, hero.y) <= z.radius * 0.85) {
            damageHero(state, hero, z.damage, callbacks);
          }
        }
      }
    } else if (z.kind === 'enemy_slam' || z.kind === 'boom_telegraph') {
      if (!z.triggered && z.timer >= z.duration) {
        z.triggered = true;
        spawnRingParticle(state, z.x, z.y, z.color, z.radius, 0.28);
        for (const hero of state.squad) {
          if (hero.alive && dist(z.x, z.y, hero.x, hero.y) <= z.radius * 0.88) {
            damageHero(state, hero, z.damage, callbacks);
          }
        }
      }
    } else if (z.kind === 'enemy_laser') {
      if (!z.triggered && z.timer >= z.duration * 0.72) {
        z.triggered = true;
        const ang = z.angle ?? 0;
        const len = z.length ?? 500;
        const x2 = z.x + Math.cos(ang) * len;
        const y2 = z.y + Math.sin(ang) * len;
        for (const hero of state.squad) {
          if (hero.alive && pointToSegmentDist(hero.x, hero.y, z.x, z.y, x2, y2) <= z.radius * 0.85) {
            damageHero(state, hero, z.damage, callbacks);
          }
        }
      }
    }

    if (z.timer >= z.duration) {
      state.zones.splice(i, 1);
    }
  }
}

export function updatePickups(
  state: RunState,
  dt: number,
  vacuumAll = false,
  callbacks?: CombatCallbacks,
): void {
  const head = state.squad.find((h) => h.alive) ?? state.squad[0];
  if (!head) return;

  if (state.coinComboTimer > 0) {
    state.coinComboTimer = Math.max(0, state.coinComboTimer - dt);
    if (state.coinComboTimer === 0) state.coinCombo = 0;
  }

  const magnetRange = vacuumAll
    ? 2000
    : state.relics.includes('magnet_bell')
      ? 210
      : 110;

  for (let i = state.pickups.length - 1; i >= 0; i--) {
    const p = state.pickups[i];
    p.life -= dt;
    p.bobPhase += dt * 5;
    if (p.life <= 0 && !vacuumAll) {
      state.pickups.splice(i, 1);
      continue;
    }

    p.vx *= 0.92;
    p.vy *= 0.92;
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    const d = dist(p.x, p.y, head.x, head.y);
    if (d < magnetRange) {
      const pull = vacuumAll ? 680 : 340;
      const ang = Math.atan2(head.y - p.y, head.x - p.x);
      p.x += Math.cos(ang) * pull * dt;
      p.y += Math.sin(ang) * pull * dt;
    }

    if (dist(p.x, p.y, head.x, head.y) <= 26) {
      if (p.kind === 'gold') {
        state.gold += p.value;
        state.stats.goldEarned += p.value;
        state.coinCombo = Math.min(7, state.coinCombo + 1);
        state.coinComboTimer = 1.1;
        callbacks?.onCoin?.(state.coinCombo);
        spawnFloatingText(state, head.x, head.y - 16, `+${p.value} Altın`, '#FFE066', 0.95);
      } else if (p.kind === 'heart') {
        const wounded = state.squad
          .filter((h) => h.alive && h.hp < h.maxHp)
          .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
        const target = wounded[0] ?? head;
        const heal = Math.max(12, Math.round(target.maxHp * 0.22));
        target.hp = Math.min(target.maxHp, target.hp + heal);
        callbacks?.onHeal?.();
        spawnFloatingText(state, target.x, target.y - 18, `+${heal} Can`, '#4ADE80', 1.0);
      } else if (p.kind === 'star') {
        state.frenzyTimer = Math.max(state.frenzyTimer, 5.0);
        callbacks?.onHeal?.();
        spawnFloatingText(state, head.x, head.y - 22, 'COŞKU!', '#FDE047', 1.2);
      }
      state.pickups.splice(i, 1);
    }
  }
}

export function updateVfx(state: RunState, dt: number): void {
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.life -= dt;
    if (pt.life <= 0) {
      state.particles.splice(i, 1);
      continue;
    }
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.94;
    pt.vy *= 0.94;
    pt.alpha = clamp(pt.life / pt.maxLife, 0, 1);
  }

  for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
    const ft = state.floatingTexts[i];
    ft.life -= dt;
    if (ft.life <= 0) {
      state.floatingTexts.splice(i, 1);
      continue;
    }
    ft.y += ft.vy * dt;
  }

  for (let i = state.lightningArcs.length - 1; i >= 0; i--) {
    state.lightningArcs[i].life -= dt;
    if (state.lightningArcs[i].life <= 0) {
      state.lightningArcs.splice(i, 1);
    }
  }

  for (let i = state.decals.length - 1; i >= 0; i--) {
    state.decals[i].life -= dt;
    if (state.decals[i].life <= 0) {
      state.decals.splice(i, 1);
    }
  }
}

export function updateSummons(
  state: RunState,
  dt: number,
  callbacks?: CombatCallbacks,
): void {
  const synergies = computeSynergies(state.squad);

  for (let i = state.summons.length - 1; i >= 0; i--) {
    const s = state.summons[i];
    s.life -= dt;
    if (s.attackCooldown > 0) s.attackCooldown = Math.max(0, s.attackCooldown - dt);

    if (s.life <= 0) {
      if (s.explodeOnDeath) {
        spawnRingParticle(state, s.x, s.y, '#FF3B6B', 56, 0.25);
        for (const e of state.enemies) {
          if (e.hp > 0 && e.spawnDelay <= 0 && dist(s.x, s.y, e.x, e.y) <= 56 + e.radius) {
            damageEnemy(state, e, s.damage * 1.1, synergies, {
              ownerHeroUid: s.ownerHeroUid,
              callbacks,
            });
          }
        }
      }
      state.summons.splice(i, 1);
      continue;
    }

    const target = findNearestEnemy(state, s.x, s.y, 420);
    if (s.kind === 'turret') {
      if (target && s.attackCooldown <= 0 && dist(s.x, s.y, target.x, target.y) <= 270) {
        s.attackCooldown = 0.65;
        const ang = Math.atan2(target.y - s.y, target.x - s.x);
        state.projectiles.push({
          uid: state.nextUid++,
          fromPlayer: true,
          ownerHeroUid: s.ownerHeroUid,
          kind: 'arrow',
          x: s.x,
          y: s.y,
          vx: Math.cos(ang) * 430,
          vy: Math.sin(ang) * 430,
          radius: 6,
          damage: s.damage,
          life: 0.75,
          maxLife: 0.75,
          pierce: 1,
          bouncesLeft: 0,
          color: '#00D4C8',
          hitIds: new Set(),
        });
      }
    } else if (target) {
      const spd = s.kind === 'bee' ? 230 : 175;
      const ang = Math.atan2(target.y - s.y, target.x - s.x);
      s.x = clamp(s.x + Math.cos(ang) * spd * dt, ARENA.x + 14, ARENA.x + ARENA.w - 14);
      s.y = clamp(s.y + Math.sin(ang) * spd * dt, ARENA.y + 14, ARENA.y + ARENA.h - 14);

      if (dist(s.x, s.y, target.x, target.y) <= s.radius + target.radius + 4) {
        if (s.kind === 'puppet') {
          spawnRingParticle(state, s.x, s.y, '#14B8A6', 64, 0.28);
          spawnDecal(state, 'scorch', s.x, s.y, 34, '#141124', 0);
          for (const e of state.enemies) {
            if (e.hp > 0 && e.spawnDelay <= 0 && dist(s.x, s.y, e.x, e.y) <= 64 + e.radius) {
              damageEnemy(state, e, s.damage * 1.4, synergies, {
                ownerHeroUid: s.ownerHeroUid,
                callbacks,
              });
            }
          }
          state.summons.splice(i, 1);
          continue;
        } else if (s.attackCooldown <= 0) {
          s.attackCooldown = 0.35;
          damageEnemy(state, target, s.damage, synergies, {
            ownerHeroUid: s.ownerHeroUid,
            callbacks,
          });
        }
      }
    }
  }
}

export function createBiomeArenaSpots(
  biome: BiomeId,
  nextUid: () => number,
): ArenaSpot[] {
  const kind: ArenaSpot['kind'] =
    biome === 'meadow'
      ? 'wind_gust'
      : biome === 'cove'
        ? 'tide_spring'
        : biome === 'canyon'
          ? 'lava_vent'
          : 'astral_amp';
  const maxCd = kind === 'tide_spring' ? 9 : kind === 'lava_vent' ? 7 : 6;
  return [
    {
      uid: nextUid(),
      kind,
      x: ARENA.x + ARENA.w * 0.28,
      y: ARENA.y + ARENA.h * 0.36,
      radius: 32,
      cooldown: 1.5,
      maxCooldown: maxCd,
      activeTimer: 0,
    },
    {
      uid: nextUid(),
      kind,
      x: ARENA.x + ARENA.w * 0.72,
      y: ARENA.y + ARENA.h * 0.64,
      radius: 32,
      cooldown: 3.5,
      maxCooldown: maxCd,
      activeTimer: 0,
    },
  ];
}

export function updateArenaSpots(
  state: RunState,
  dt: number,
  callbacks?: CombatCallbacks,
): void {
  const synergies = computeSynergies(state.squad);
  const head = state.squad.find((h) => h.alive);

  for (const spot of state.arenaSpots) {
    if (spot.kind === 'lava_vent') {
      if (spot.activeTimer > 0) {
        spot.activeTimer -= dt;
        // Erupting for the last 1.2s of activeTimer
        if (spot.activeTimer <= 1.2 && Math.random() < dt * 5) {
          for (const e of state.enemies) {
            if (e.hp > 0 && e.spawnDelay <= 0 && dist(spot.x, spot.y, e.x, e.y) <= spot.radius + e.radius) {
              damageEnemy(state, e, 24 + state.wave * 3, synergies, { callbacks });
            }
          }
          for (const h of state.squad) {
            if (h.alive && dist(spot.x, spot.y, h.x, h.y) <= spot.radius) {
              damageHero(state, h, 8 + Math.floor(state.wave * 0.5), callbacks);
            }
          }
        }
      } else {
        spot.cooldown -= dt;
        if (spot.cooldown <= 0) {
          spot.cooldown = spot.maxCooldown;
          spot.activeTimer = 2.4; // 1.2s warning + 1.2s eruption
        }
      }
      continue;
    }

    if (spot.cooldown > 0) {
      spot.cooldown = Math.max(0, spot.cooldown - dt);
      continue;
    }

    if (head && dist(head.x, head.y, spot.x, spot.y) <= spot.radius + 18) {
      spot.cooldown = spot.maxCooldown;
      if (spot.kind === 'wind_gust') {
        state.hasteTimer = Math.max(state.hasteTimer, 2.6);
        spawnRingParticle(state, spot.x, spot.y, '#00D4C8', 46, 0.3);
        spawnFloatingText(state, spot.x, spot.y - 16, 'HIZ RÜZGARI!', '#00D4C8', 1.0);
      } else if (spot.kind === 'tide_spring') {
        const wounded = state.squad
          .filter((h) => h.alive && h.hp < h.maxHp)
          .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0] ?? head;
        const heal = Math.max(12, Math.round(wounded.maxHp * 0.14));
        wounded.hp = Math.min(wounded.maxHp, wounded.hp + heal);
        callbacks?.onHeal?.();
        spawnRingParticle(state, spot.x, spot.y, '#22C55E', 46, 0.3);
        spawnFloatingText(state, wounded.x, wounded.y - 18, `+${heal} Can`, '#22C55E', 1.0);
      } else if (spot.kind === 'astral_amp') {
        state.critBoostTimer = Math.max(state.critBoostTimer, 3.2);
        spawnRingParticle(state, spot.x, spot.y, '#FFD60A', 46, 0.3);
        spawnFloatingText(state, spot.x, spot.y - 16, 'KRİTİK GÜÇ!', '#FFD60A', 1.0);
      }
    }
  }
}

export function createBiomePillars(
  biome: BiomeId,
  wave: number,
  nextUid: () => number,
): ArenaPillar[] {
  // Keep Wave 1 completely open and beginner-friendly!
  if (wave <= 1) return [];
  const color =
    biome === 'meadow'
      ? '#52B788'
      : biome === 'cove'
        ? '#00B4D8'
        : biome === 'canyon'
          ? '#F97316'
          : '#A855F7';
  const hp = 85 + wave * 8;
  const cx = ARENA.x + ARENA.w / 2;
  const cy = ARENA.y + ARENA.h / 2;

  if (biome === 'meadow') {
    return [
      { uid: nextUid(), x: cx - 220, y: cy, radius: 24, hp, maxHp: hp, destructible: true, color },
      { uid: nextUid(), x: cx + 220, y: cy, radius: 24, hp, maxHp: hp, destructible: true, color },
    ];
  }
  if (biome === 'cove') {
    return [
      { uid: nextUid(), x: cx, y: cy - 130, radius: 24, hp, maxHp: hp, destructible: true, color },
      { uid: nextUid(), x: cx, y: cy + 130, radius: 24, hp, maxHp: hp, destructible: true, color },
    ];
  }
  if (biome === 'canyon') {
    return [
      { uid: nextUid(), x: cx - 210, y: cy - 115, radius: 22, hp, maxHp: hp, destructible: true, color },
      { uid: nextUid(), x: cx + 210, y: cy - 115, radius: 22, hp, maxHp: hp, destructible: true, color },
      { uid: nextUid(), x: cx - 210, y: cy + 115, radius: 22, hp, maxHp: hp, destructible: true, color },
      { uid: nextUid(), x: cx + 210, y: cy + 115, radius: 22, hp, maxHp: hp, destructible: true, color },
    ];
  }
  // Citadel: 2 indestructible astral obelisks + 2 destructible crystals
  return [
    { uid: nextUid(), x: cx - 240, y: cy, radius: 22, hp: 9999, maxHp: 9999, destructible: false, color },
    { uid: nextUid(), x: cx + 240, y: cy, radius: 22, hp: 9999, maxHp: 9999, destructible: false, color },
  ];
}

export function triggerSynergyUlt(
  state: RunState,
  callbacks?: CombatCallbacks,
): boolean {
  if (state.ultCharge < 100 || state.phase !== 'wave') return false;
  const head = state.squad.find((h) => h.alive);
  if (!head) return false;

  const synergies = computeSynergies(state.squad);
  const dom = getDominantSynergy(synergies);
  const synDef = SYNERGIES[dom];

  state.ultCharge = 0;
  state.ultFlashTimer = 0.45;
  state.cameraShake = Math.max(state.cameraShake, 11);
  state.hitstopTimer = Math.max(state.hitstopTimer, 0.045);
  state.invulnTimer = Math.max(state.invulnTimer, 0.7);
  callbacks?.onUlt?.();

  spawnRingParticle(state, head.x, head.y, synDef.color, 210, 0.45);
  spawnParticles(state, head.x, head.y, synDef.color, 26, 260, 6, 0.5);
  spawnFloatingText(state, head.x, head.y - 34, `ULTİ: ${synDef.name.toUpperCase()}!`, '#FFD60A', 1.45);

  const baseDmg = 52 + state.wave * 9;

  // Clear nearby enemy projectiles for a clutch defensive feel
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const p = state.projectiles[i];
    if (!p.fromPlayer && dist(p.x, p.y, head.x, head.y) <= 210) {
      spawnParticles(state, p.x, p.y, synDef.color, 3, 70, 3, 0.2);
      state.projectiles.splice(i, 1);
    }
  }

  switch (dom) {
    case 'blaze': {
      for (const e of state.enemies) {
        if (e.hp > 0 && e.spawnDelay <= 0) {
          damageEnemy(state, e, baseDmg * 1.15, synergies, {
            ownerHeroUid: head.uid,
            isCrit: true,
            applyBurn: true,
            callbacks,
          });
        }
      }
      for (let i = 0; i < 3; i++) {
        const ang = (i / 3) * Math.PI * 2;
        state.zones.push({
          uid: state.nextUid++,
          fromPlayer: true,
          ownerHeroUid: head.uid,
          kind: 'fire_pool',
          x: clamp(head.x + Math.cos(ang) * 95, ARENA.x + 50, ARENA.x + ARENA.w - 50),
          y: clamp(head.y + Math.sin(ang) * 95, ARENA.y + 50, ARENA.y + ARENA.h - 50),
          radius: 64,
          damage: baseDmg * 0.35,
          timer: 0,
          duration: 3.5,
          triggered: false,
          tickTimer: 0.1,
          color: '#FF7B54',
        });
      }
      break;
    }

    case 'frost': {
      for (const e of state.enemies) {
        if (e.hp > 0 && e.spawnDelay <= 0) {
          e.chillTimer = Math.max(e.chillTimer, 5.0);
          damageEnemy(state, e, baseDmg, synergies, {
            ownerHeroUid: head.uid,
            applyChill: true,
            callbacks,
          });
        }
      }
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        state.projectiles.push({
          uid: state.nextUid++,
          fromPlayer: true,
          ownerHeroUid: head.uid,
          kind: 'ice_shard',
          x: head.x,
          y: head.y,
          vx: Math.cos(ang) * 420,
          vy: Math.sin(ang) * 420,
          radius: 8,
          damage: baseDmg * 0.65,
          life: 1.0,
          maxLife: 1.0,
          pierce: 3,
          bouncesLeft: 1,
          color: '#67E8F9',
          hitIds: new Set(),
          applyChill: true,
        });
      }
      break;
    }

    case 'vanguard': {
      for (const h of state.squad) {
        if (!h.alive) continue;
        h.hasShield = true;
        const heal = Math.round(h.maxHp * 0.25);
        h.hp = Math.min(h.maxHp, h.hp + heal);
        spawnRingParticle(state, h.x, h.y, '#60A5FA', 38, 0.3);
      }
      for (const e of state.enemies) {
        if (e.hp > 0 && e.spawnDelay <= 0) {
          const ang = Math.atan2(e.y - head.y, e.x - head.x);
          damageEnemy(state, e, baseDmg * 0.9, synergies, {
            ownerHeroUid: head.uid,
            knockbackX: Math.cos(ang) * 90,
            knockbackY: Math.sin(ang) * 90,
            callbacks,
          });
        }
      }
      break;
    }

    case 'ranger': {
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        state.projectiles.push({
          uid: state.nextUid++,
          fromPlayer: true,
          ownerHeroUid: head.uid,
          kind: 'arrow',
          x: head.x,
          y: head.y,
          vx: Math.cos(ang) * 520,
          vy: Math.sin(ang) * 520,
          radius: 8,
          damage: baseDmg * 0.85,
          life: 1.1,
          maxLife: 1.1,
          pierce: 4,
          bouncesLeft: 1,
          color: '#22C55E',
          hitIds: new Set(),
        });
      }
      state.frenzyTimer = Math.max(state.frenzyTimer, 3.0);
      break;
    }

    case 'arcane': {
      const targets = state.enemies.filter((e) => e.hp > 0 && e.spawnDelay <= 0).slice(0, 4);
      for (let i = 0; i < Math.max(3, targets.length); i++) {
        const tx = targets[i]?.x ?? ARENA.x + ARENA.w * (0.25 + i * 0.25);
        const ty = targets[i]?.y ?? ARENA.y + ARENA.h * 0.5;
        state.zones.push({
          uid: state.nextUid++,
          fromPlayer: true,
          ownerHeroUid: head.uid,
          kind: 'solar_flare',
          x: clamp(tx, ARENA.x + 50, ARENA.x + ARENA.w - 50),
          y: clamp(ty, ARENA.y + 50, ARENA.y + ARENA.h - 50),
          radius: 105,
          damage: baseDmg * 1.35,
          timer: 0,
          duration: 0.35,
          triggered: false,
          color: '#A855F7',
        });
      }
      break;
    }

    case 'shadow': {
      state.critBoostTimer = Math.max(state.critBoostTimer, 4.0);
      const targets = state.enemies
        .filter((e) => e.hp > 0 && e.spawnDelay <= 0)
        .sort((a, b) => b.hp - a.hp)
        .slice(0, 8);
      for (const e of targets) {
        state.lightningArcs.push({
          points: [
            { x: head.x, y: head.y },
            { x: e.x, y: e.y },
          ],
          color: '#A855F7',
          life: 0.28,
          maxLife: 0.28,
          width: 4,
        });
        damageEnemy(state, e, baseDmg * 1.45, synergies, {
          ownerHeroUid: head.uid,
          isCrit: true,
          callbacks,
        });
      }
      break;
    }

    case 'summoner': {
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2;
        state.summons.push({
          uid: state.nextUid++,
          ownerHeroUid: head.uid,
          kind: 'puppet',
          x: clamp(head.x + Math.cos(ang) * 36, ARENA.x + 20, ARENA.x + ARENA.w - 20),
          y: clamp(head.y + Math.sin(ang) * 36, ARENA.y + 20, ARENA.y + ARENA.h - 20),
          vx: 0,
          vy: 0,
          radius: 13,
          damage: baseDmg * 0.8,
          life: 8.5,
          maxLife: 8.5,
          attackCooldown: 0.1,
          explodeOnDeath: true,
          color: '#14B8A6',
        });
        state.summons.push({
          uid: state.nextUid++,
          ownerHeroUid: head.uid,
          kind: 'bee',
          x: clamp(head.x + Math.cos(ang + 0.4) * 30, ARENA.x + 20, ARENA.x + ARENA.w - 20),
          y: clamp(head.y + Math.sin(ang + 0.4) * 30, ARENA.y + 20, ARENA.y + ARENA.h - 20),
          vx: 0,
          vy: 0,
          radius: 9,
          damage: baseDmg * 0.42,
          life: 8.0,
          maxLife: 8.0,
          attackCooldown: 0.1,
          explodeOnDeath: true,
          color: '#FFD60A',
        });
      }
      break;
    }

    default: {
      // Gale Hurricane Tempest
      state.hasteTimer = Math.max(state.hasteTimer, 3.8);
      state.frenzyTimer = Math.max(state.frenzyTimer, 3.0);
      for (const e of state.enemies) {
        if (e.hp > 0 && e.spawnDelay <= 0) {
          const ang = Math.atan2(e.y - head.y, e.x - head.x);
          damageEnemy(state, e, baseDmg, synergies, {
            ownerHeroUid: head.uid,
            knockbackX: Math.cos(ang) * 80,
            knockbackY: Math.sin(ang) * 80,
            callbacks,
          });
        }
      }
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        state.projectiles.push({
          uid: state.nextUid++,
          fromPlayer: true,
          ownerHeroUid: head.uid,
          kind: 'wind_blade',
          x: head.x,
          y: head.y,
          vx: Math.cos(ang) * 480,
          vy: Math.sin(ang) * 480,
          radius: 10,
          damage: baseDmg * 0.75,
          life: 0.9,
          maxLife: 0.9,
          pierce: 4,
          bouncesLeft: 1,
          color: '#34D399',
          hitIds: new Set(),
        });
      }
      break;
    }
  }
  state.ultCharge = 0;
  return true;
}

/**
 * Gölet Girdabı (Encircle / Lasso):
 * Detects when the player closes a loop around pond enemies with their water-wake,
 * pulling them inward, dealing heavy AoE damage, dropping gold, and charging Ult.
 */
export function updateEncircleWhirlpool(
  state: RunState,
  callbacks?: CombatCallbacks,
): number {
  if (state.lassoCooldown > 0) return 0;
  const loop = detectClosedTrailLoop(state.trail);
  if (!loop) return 0;

  const captured = state.enemies.filter(
    (e) => e.spawnDelay <= 0 && e.hp > 0 && pointInPolygon(e.x, e.y, loop.polygon),
  );
  if (captured.length === 0) return 0;

  state.lassoCooldown = 1.45;
  const sourceHero = state.squad.find((h) => h.alive) ?? state.squad[0];
  const synergies = computeSynergies(state.squad);
  const baseDmg = Math.round((42 + state.wave * 9) * (1 + (captured.length - 1) * 0.25));
  const isSuper = captured.length >= 3;

  for (const e of captured) {
    e.x = clamp(lerp(e.x, loop.cx, 0.4), ARENA.x + 24, ARENA.x + ARENA.w - 24);
    e.y = clamp(lerp(e.y, loop.cy, 0.4), ARENA.y + 24, ARENA.y + ARENA.h - 24);
    e.chillTimer = Math.max(e.chillTimer, 1.5);
    damageEnemy(state, e, baseDmg, synergies, {
      ownerHeroUid: sourceHero?.uid,
      isCrit: isSuper,
      applyChill: true,
      callbacks,
    });
  }

  if (captured.length >= 2) {
    state.pickups.push({
      uid: state.nextUid++,
      kind: 'gold',
      x: loop.cx,
      y: loop.cy,
      vx: randRange(-30, 30),
      vy: randRange(-30, 30),
      value: 1,
      life: 12,
      bobPhase: Math.random() * Math.PI * 2,
    });
  }

  if (isSuper) {
    state.pickups.push({
      uid: state.nextUid++,
      kind: 'gold',
      x: loop.cx,
      y: loop.cy,
      vx: 0,
      vy: -25,
      value: 1,
      life: 12,
      bobPhase: 0,
    });
  }

  state.ultCharge = Math.min(100, state.ultCharge + 14 + (captured.length - 1) * 5);
  state.whirlpools.push({
    x: loop.cx,
    y: loop.cy,
    radius: loop.radius,
    timer: 0.72,
    maxTimer: 0.72,
    count: captured.length,
    polygon: loop.polygon,
  });

  state.cameraShake = Math.max(state.cameraShake, 8.5);
  state.hitstopTimer = Math.max(state.hitstopTimer, 0.04);
  spawnRingParticle(state, loop.cx, loop.cy, '#38BDF8', loop.radius, 0.45);
  spawnParticles(state, loop.cx, loop.cy, '#38BDF8', 18, 175, 5, 0.45);
  spawnFloatingText(
    state,
    loop.cx,
    loop.cy - 18,
    isSuper ? `SÜPER GİRDAP x${captured.length}!` : `GİRDAP! x${captured.length}`,
    '#38BDF8',
    1.35,
  );
  callbacks?.onHit?.(true);
  return captured.length;
}
