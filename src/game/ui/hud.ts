import { BIOMES, DASH_COOLDOWN } from '../constants';
import { ACHIEVEMENTS } from '../data/achievements';
import { getHeroDef, HEROES } from '../data/heroes';
import { getRelicDef, RELICS, STARTER_SQUADS } from '../data/relics';
import { computeSynergies, SYNERGIES } from '../data/synergies';
import { getWaveDef } from '../data/waves';
import { drawHero } from '../render/characters';
import { GameEngine } from '../simulation/engine';
import {
  buyHero,
  buyRelic,
  canBuyHero,
  canHealSquadInShop,
  computeBaseInterest,
  getHeroSellValue,
  getMaxSquadSize,
  getRarityOddsForShopLevel,
  getShopLevelUpCost,
  healSquadInShop,
  moveHeroOrder,
  pickRelicDraft,
  rerollShop,
  sellHero,
  upgradeShopLevel,
  wouldMergeOnBuy,
} from '../simulation/shop';
import { relicIcon, svgIcon, traitIcon } from './icons';

export interface HudCallbacks {
  onPlayClick?: () => void;
  onBuy?: () => void;
  onMerge?: (tier: 2 | 3) => void;
  onToggleAudio?: () => void;
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V'];

export class GameHud {
  private root: HTMLElement;
  private engine: GameEngine;
  private cb: HudCallbacks;
  private lastKey = '';
  private codexOpen = false;
  private codexTab: 'heroes' | 'relics' | 'achievements' = 'heroes';

  constructor(root: HTMLElement, engine: GameEngine, cb: HudCallbacks = {}) {
    this.root = root;
    this.engine = engine;
    this.cb = cb;
  }

  public render(force = false): void {
    const s = this.engine.state;
    const toastActive = s.mergeToast && Date.now() - s.mergeToast.ts < 2200 ? s.mergeToast.ts : 0;
    const achActive = s.achievementToast && Date.now() - s.achievementToast.ts < 2800 ? s.achievementToast.ts : 0;
    const key = [
      s.phase,
      s.paused,
      this.codexOpen,
      this.codexTab,
      s.wave,
      s.difficulty,
      s.shopLevel,
      s.gold,
      s.combo >= 3 ? s.combo : 0,
      s.healedThisShop,
      s.controlMode,
      toastActive,
      achActive,
      this.engine.selectedStarterId,
      this.engine.selectedDifficulty,
      this.engine.persistent.sfxEnabled,
      this.engine.persistent.musicEnabled,
      s.squad.map((h) => `${h.uid}:${h.tier}:${h.alive ? 1 : 0}:${Math.round(h.hp)}`).join(','),
      s.shopSlots.map((sl) => `${sl.heroId}:${sl.locked ? 1 : 0}:${sl.sold ? 1 : 0}`).join(','),
      s.relicShopSlots.map((sl) => `${sl.relicId}:${sl.sold ? 1 : 0}`).join(','),
      s.relicDraftOptions.join(','),
      s.crossroadsOptions.map((o) => o.id).join(','),
      s.relics.join(','),
    ].join('|');

    if (!force && key === this.lastKey) {
      this.updateLiveMeters();
      return;
    }
    this.lastKey = key;

    if (this.codexOpen) {
      this.renderCodexModal();
      return;
    }

    if (s.phase === 'title') {
      this.renderTitle();
    } else if (s.phase === 'wave' || s.phase === 'wave_clear') {
      if (s.paused) {
        this.renderPause();
      } else {
        this.renderWaveHud();
      }
    } else if (s.phase === 'crossroads') {
      this.renderCrossroads();
    } else if (s.phase === 'relic_draft') {
      this.renderRelicDraft();
    } else if (s.phase === 'shop') {
      this.renderShop();
    } else if (s.phase === 'victory') {
      this.renderEndModal(true);
    } else if (s.phase === 'gameover') {
      this.renderEndModal(false);
    }
  }

  private updateLiveMeters(): void {
    const s = this.engine.state;
    if (s.phase !== 'wave' || s.paused) return;

    const dashEl = this.root.querySelector<HTMLElement>('.dash-fill');
    if (dashEl) {
      const pct = s.dashCooldown <= 0 ? 100 : Math.max(0, 100 - (s.dashCooldown / DASH_COOLDOWN) * 100);
      dashEl.style.width = `${pct}%`;
    }

    const bossFill = this.root.querySelector<HTMLElement>('.boss-bar-fill');
    const boss = s.enemies.find((e) => e.isBoss && e.hp > 0);
    if (bossFill && boss) {
      bossFill.style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
    }
  }

  private renderHeroPortrait(canvas: HTMLCanvasElement, defId: string, tier: 1 | 2 | 3 = 1): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawHero(ctx, defId, {
      x: canvas.width / 2,
      y: canvas.height / 2 + 5,
      angle: 0,
      radius: canvas.width * 0.24,
      tier,
      showShadow: false,
    });
  }

  private hydratePortraits(): void {
    this.root.querySelectorAll<HTMLCanvasElement>('canvas[data-hero]').forEach((c) => {
      const defId = c.dataset.hero ?? 'bramble';
      const tier = Number(c.dataset.tier ?? '1') as 1 | 2 | 3;
      this.renderHeroPortrait(c, defId, tier);
    });
  }

  private renderTitle(): void {
    const p = this.engine.persistent;
    const maxDiff = p.maxUnlockedDifficulty || 3;
    this.root.innerHTML = `
      <div class="title-overlay">
        <div class="zine-issue-tag">SAYI #01 • RISOGRAPH ARCADE ROGUELIKE</div>
        <h1 class="title-logo">TAILSTORM</h1>
        <p class="title-sub">Yılan-takımını yönlendir, kahramanları birleştir ve sinerjiler patlat!</p>
        <div class="pill">
          ${svgIcon('trophy', 15)} En İyi Dalga: ${p.bestWave}
          &nbsp;•&nbsp;
          ${svgIcon('star', 15)} En İyi Skor: ${p.bestScore}
        </div>
        <div class="difficulty-bar">
          ${[1, 2, 3, 4, 5]
            .map((d) => {
              const unlocked = d <= maxDiff;
              const active = this.engine.selectedDifficulty === d;
              return `<button class="btn btn-sm ${active ? 'btn-primary' : ''}" data-diff="${d}" ${unlocked ? '' : 'disabled'} title="${unlocked ? `Fırtına ${ROMAN[d - 1]}: +%${(d - 1) * 22} Düşman Canı` : 'Önceki seviyeyi kazanarak aç'}">
                ${unlocked ? svgIcon('bolt', 13) : svgIcon('lock', 13)} Fırtına ${ROMAN[d - 1]}
              </button>`;
            })
            .join('')}
        </div>
        <div class="starter-grid">
          ${STARTER_SQUADS.map((sq) => {
            const locked = sq.unlockAchievement && !p.achievements.includes(sq.unlockAchievement);
            const ach = sq.unlockAchievement ? ACHIEVEMENTS.find((a) => a.id === sq.unlockAchievement) : null;
            return `
            <div class="starter-card ${this.engine.selectedStarterId === sq.id ? 'selected' : ''} ${locked ? 'locked' : ''}" data-starter="${sq.id}" data-locked="${locked ? '1' : '0'}" title="${locked && ach ? `Kilitli: ${ach.description}` : sq.tagline}">
              <div class="starter-portraits">
                <canvas width="44" height="44" data-hero="${sq.heroIds[0]}"></canvas>
                <canvas width="44" height="44" data-hero="${sq.heroIds[1]}"></canvas>
              </div>
              <div class="starter-name">${locked ? svgIcon('lock', 13) : ''} ${sq.name}</div>
              <div class="starter-tagline">${locked && ach ? `Kilit: ${ach.title}` : sq.tagline}</div>
            </div>
          `;
          }).join('')}
        </div>
        <div style="display:flex; gap:10px; flex-wrap:wrap; justify-content:center;">
          <button class="btn btn-primary" id="btn-play" style="font-size:20px; padding:11px 34px;">
            ${svgIcon('play', 18)} OYNA
          </button>
          <button class="btn btn-sky" id="btn-codex">
            ${svgIcon('book', 16)} Ansiklopedi &amp; Başarımlar (${p.achievements.length}/${ACHIEVEMENTS.length})
          </button>
        </div>
        <div class="pill" style="font-size:12px;">
          Dokun &amp; Sürükle / ${svgIcon('arrowLeft', 12)}${svgIcon('arrowRight', 12)} • ${svgIcon('bolt', 13)} Atıl • Klavye: A/D + Boşluk
        </div>
      </div>
    `;
    this.hydratePortraits();

    this.root.querySelectorAll<HTMLButtonElement>('[data-diff]').forEach((b) => {
      b.onclick = () => {
        this.engine.selectedDifficulty = Number(b.dataset.diff ?? '1');
        this.render(true);
      };
    });
    this.root.querySelectorAll<HTMLElement>('[data-starter]').forEach((el) => {
      el.onclick = () => {
        if (el.dataset.locked === '1') return;
        this.engine.selectedStarterId = el.dataset.starter ?? STARTER_SQUADS[0].id;
        this.render(true);
      };
    });
    this.root.querySelector<HTMLButtonElement>('#btn-codex')!.onclick = () => {
      this.codexOpen = true;
      this.render(true);
    };
    const playBtn = this.root.querySelector<HTMLButtonElement>('#btn-play');
    if (playBtn) {
      playBtn.onclick = () => {
        this.cb.onPlayClick?.();
        this.engine.startRun(this.engine.selectedStarterId, this.engine.selectedDifficulty);
      };
    }
  }

  private renderWaveHud(): void {
    const s = this.engine.state;
    const p = this.engine.persistent;
    const synergies = computeSynergies(s.squad).filter((syn) => syn.tier > 0);
    const boss = s.enemies.find((e) => e.isBoss && e.hp > 0);
    const biomeName = BIOMES[s.biome].name;

    this.root.innerHTML = `
      <div class="hud-top">
        <div class="hud-group">
          <div class="pill">Dalga ${s.wave}${s.endless ? ' ∞' : '/20'} • ${biomeName}</div>
          <div class="pill" style="background:#FFF3B0;">${svgIcon('coin', 14)} ${s.gold} Altın</div>
          <div class="pill">${svgIcon('star', 14)} ${s.score}</div>
          ${s.combo >= 3 ? `<div class="pill" style="background:#FFD60A;">${svgIcon('flame', 14)} x${s.combo}</div>` : ''}
        </div>
        ${
          boss
            ? `<div class="boss-bar-wrap">
                <div class="boss-bar-title">${svgIcon('crown', 14)} ${boss.name} (${Math.max(0, Math.ceil(boss.hp))} Can)</div>
                <div class="boss-bar-track"><div class="boss-bar-fill" style="width:${Math.max(0, (boss.hp / boss.maxHp) * 100)}%"></div></div>
               </div>`
            : ''
        }
        <div class="hud-group">
          ${synergies
            .map((syn) => {
              const def = SYNERGIES[syn.id];
              return `<div class="pill" style="background:${def.bgColor};">${traitIcon(syn.id, 14)} ${def.name} (${syn.tier})</div>`;
            })
            .join('')}
          <button class="btn btn-sm" id="btn-mode">${s.controlMode === 'keys' ? `${svgIcon('keyboard', 14)} Klavye` : `${svgIcon('mouse', 14)} Fare`}</button>
          <button class="btn btn-sm" id="btn-sfx" aria-label="Ses">${svgIcon(p.sfxEnabled ? 'soundOn' : 'soundOff', 15)}</button>
          <button class="btn btn-sm" id="btn-music" aria-label="Müzik">${svgIcon(p.musicEnabled ? 'musicOn' : 'musicOff', 15)}</button>
          <button class="btn btn-sm" id="btn-pause" aria-label="Duraklat">${svgIcon('pause', 14)}</button>
        </div>
      </div>
      <div class="hud-bottom">
        <div class="squad-strip">
          ${s.squad
            .map((h) => {
              const pct = h.alive ? Math.max(0, (h.hp / h.maxHp) * 100) : 0;
              return `<div class="mini-hero-chip ${h.alive ? '' : 'ko'}">
                <canvas width="34" height="34" data-hero="${h.defId}" data-tier="${h.tier}"></canvas>
                <div class="mini-hp-bar"><div class="mini-hp-fill" style="width:${pct}%"></div></div>
              </div>`;
            })
            .join('')}
        </div>
        <div class="dash-meter">
          <span>${svgIcon('bolt', 13)} ATILMA [Boşluk]</span>
          <div class="dash-track"><div class="dash-fill" style="width:${s.dashCooldown <= 0 ? 100 : 0}%"></div></div>
        </div>
      </div>
    `;
    this.hydratePortraits();

    this.root.querySelector<HTMLButtonElement>('#btn-mode')!.onclick = () => {
      this.engine.setControlMode(s.controlMode === 'keys' ? 'mouse' : 'keys');
    };
    this.root.querySelector<HTMLButtonElement>('#btn-sfx')!.onclick = () => {
      p.sfxEnabled = !p.sfxEnabled;
      this.cb.onToggleAudio?.();
      this.render(true);
    };
    this.root.querySelector<HTMLButtonElement>('#btn-music')!.onclick = () => {
      p.musicEnabled = !p.musicEnabled;
      this.cb.onToggleAudio?.();
      this.render(true);
    };
    this.root.querySelector<HTMLButtonElement>('#btn-pause')!.onclick = () => {
      s.paused = true;
      this.render(true);
    };
  }

  private renderShop(): void {
    const s = this.engine.state;
    const synergies = computeSynergies(s.squad);
    const maxCap = getMaxSquadSize(s);
    const nextWave = getWaveDef(s.wave + 1);
    const baseInterest = computeBaseInterest(s.gold);
    const piggyInterest = s.relics.includes('golden_piggy') ? Math.min(5, Math.floor(s.gold / 5)) : 0;
    const totalInterest = baseInterest + piggyInterest;
    const canHeal = canHealSquadInShop(s);
    const lvlCost = getShopLevelUpCost(s.shopLevel);
    const odds = getRarityOddsForShopLevel(s.shopLevel);
    const emptySlots = Math.max(0, maxCap - s.squad.length);
    const activeSynergyCount = synergies.filter((syn) => syn.tier > 0).length;
    const totalSquadHp = s.squad.reduce((sum, h) => sum + (h.alive ? h.hp : 0), 0);
    const totalSquadMaxHp = s.squad.reduce((sum, h) => sum + h.maxHp, 0);
    const showMergeToast = s.mergeToast && Date.now() - s.mergeToast.ts < 2200;
    const showAchToast = s.achievementToast && Date.now() - s.achievementToast.ts < 2800;

    this.root.innerHTML = `
      <div class="shop-overlay">
        ${showMergeToast ? `<div class="merge-toast">${svgIcon('star', 18)} ${s.mergeToast!.text}</div>` : ''}
        ${showAchToast ? `<div class="ach-toast">${svgIcon('medal', 18)} <span><strong>${s.achievementToast!.title}</strong> — ${s.achievementToast!.subtitle}</span></div>` : ''}
        <div class="shop-header">
          <div class="hud-group">
            <h2 class="shop-title">${svgIcon('camp', 22)} Kamp Dükkanı — ${s.wave}. Dalga</h2>
            <span class="pill" style="background:#FFF3B0;">Fırtına ${ROMAN[s.difficulty - 1]}</span>
          </div>
          <div class="hud-group">
            <div class="shop-level-bar">
              <span class="shop-lvl-tag">Dükkan Sv.${s.shopLevel}</span>
              <span class="odds-chips">
                <span class="odd-c">%${odds[3]}</span>
                <span class="odd-u">%${odds[4]}</span>
                <span class="odd-r">%${odds[5]}</span>
              </span>
              <button class="btn btn-sm btn-sky" id="btn-lvl-up" ${s.shopLevel < 5 && s.gold >= lvlCost ? '' : 'disabled'} title="Nadir kahraman şansını artır">
                ${svgIcon('levelUp', 13)} ${s.shopLevel >= 5 ? 'MAKS' : `${lvlCost} Altın`}
              </button>
            </div>
            <div class="pill" style="background:#FFF3B0; font-size:14px;">
              ${svgIcon('coin', 15)} ${s.gold} Altın ${totalInterest > 0 ? `<span style="color:#b45309;">(+${totalInterest} Faiz)</span>` : ''}
            </div>
            <div class="pill">Takım: ${s.squad.length}/${maxCap}</div>
          </div>
        </div>

        <div class="shop-squad-bar">
          ${s.squad
            .map((h, idx) => {
              const def = getHeroDef(h.defId);
              const refund = getHeroSellValue(h);
              const hpPct = Math.max(0, Math.min(100, (h.hp / h.maxHp) * 100));
              return `<div class="squad-slot-card">
                <canvas width="40" height="40" data-hero="${h.defId}" data-tier="${h.tier}"></canvas>
                <div style="font-weight:700; font-size:11.5px; display:flex; align-items:center; gap:3px;">
                  ${idx === 0 ? svgIcon('crown', 12) : ''}${def.name}
                </div>
                <div class="tier-stars">${Array.from({ length: h.tier }, () => svgIcon('star', 10)).join('')}</div>
                <div class="squad-hp-track"><div class="squad-hp-fill" style="width:${hpPct}%"></div></div>
                <div style="font-size:10.5px; color:#15803d; font-weight:700;">${h.hp}/${h.maxHp} Can</div>
                <div class="squad-slot-actions">
                  <button class="btn btn-sm" data-move-left="${idx}" ${idx === 0 ? 'disabled' : ''}>${svgIcon('arrowLeft', 11)}</button>
                  <button class="btn btn-sm" data-move-right="${idx}" ${idx === s.squad.length - 1 ? 'disabled' : ''}>${svgIcon('arrowRight', 11)}</button>
                  <button class="btn btn-sm btn-coral" data-sell="${idx}" ${s.squad.length <= 1 ? 'disabled' : ''} title="Sat (+${refund} Altın)">+${refund}${svgIcon('coin', 11)}</button>
                </div>
              </div>`;
            })
            .join('')}
          ${Array.from({ length: emptySlots }, () => `<div class="squad-empty-slot">BOŞ YUVA</div>`).join('')}
        </div>

        <div class="shop-main">
          <div class="synergy-panel">
            <div style="font-family:'Archivo Black',sans-serif; font-size:14px; font-weight:700;">Sinerjiler (Farklı)</div>
            ${synergies
              .map((syn) => {
                const def = SYNERGIES[syn.id];
                return `<div class="synergy-row ${syn.tier > 0 ? 'active' : ''}">
                  <div style="display:flex; justify-content:space-between; font-weight:700; align-items:center;">
                    <span style="display:inline-flex; align-items:center; gap:5px;">${traitIcon(syn.id, 14)} ${def.name}</span>
                    <span>${syn.count} / 2 / 4</span>
                  </div>
                  <div style="font-size:10.5px; color:#4b5563; margin-top:2px;">
                    ${syn.tier >= 4 ? `★ ${def.bonus4}` : syn.tier >= 2 ? `• ${def.bonus2}` : `2: ${def.bonus2}`}
                  </div>
                </div>`;
              })
              .join('')}
          </div>

          <div class="shop-right">
            <div class="hero-shop-grid">
              ${s.shopSlots
                .map((slot, idx) => {
                  if (!slot.heroId || slot.sold) {
                    return `<div class="shop-card sold"><div style="margin:auto; font-weight:700;">SATILDI</div></div>`;
                  }
                  const def = getHeroDef(slot.heroId);
                  const affordable = canBuyHero(s, idx);
                  const willMerge = wouldMergeOnBuy(s.squad, slot.heroId);
                  const ownedT1 = s.squad.filter((h) => h.defId === slot.heroId && h.tier === 1).length;
                  const rarityCls = def.cost === 3 ? 'rarity-common' : def.cost === 4 ? 'rarity-uncommon' : 'rarity-rare';
                  const rarityLbl = def.cost === 3 ? 'SIRADAN' : def.cost === 4 ? 'NADİR' : 'EFSANEVİ';
                  const hpPct = Math.min(100, Math.round((def.baseHp / 170) * 100));
                  const dmgPct = Math.min(100, Math.round((def.baseDamage / 42) * 100));
                  const spdPct = Math.min(100, Math.round(((2.0 - def.attackInterval) / 1.3) * 100));
                  return `<div class="shop-card ${rarityCls}">
                    <div class="rarity-strip">
                      <span>${rarityLbl}</span>
                      <span class="merge-pips">
                        <span class="mpip ${ownedT1 >= 1 ? 'on' : ''}"></span>
                        <span class="mpip ${ownedT1 >= 2 ? 'on' : ''}"></span>
                        <span class="mpip ${willMerge ? 'merge' : ''}"></span>
                      </span>
                    </div>
                    ${willMerge ? `<div class="merge-badge">${svgIcon('star', 11)} BİRLEŞTİR!</div>` : ''}
                    <canvas width="52" height="52" data-hero="${def.id}"></canvas>
                    <div style="font-family:'Archivo Black',sans-serif; font-size:14px; font-weight:700;">${def.name}</div>
                    <div class="trait-pills">
                      ${def.traits
                        .map((t) => `<span class="trait-pill" style="background:${SYNERGIES[t].bgColor};">${traitIcon(t, 12)} ${SYNERGIES[t].name}</span>`)
                        .join('')}
                    </div>
                    <div class="stat-bars">
                      <div class="sbar"><span>CAN</span><div><i style="width:${hpPct}%; background:#22c55e;"></i></div></div>
                      <div class="sbar"><span>GÜÇ</span><div><i style="width:${dmgPct}%; background:#FF3B6B;"></i></div></div>
                      <div class="sbar"><span>HIZ</span><div><i style="width:${spdPct}%; background:#00D4C8;"></i></div></div>
                    </div>
                    <div style="font-size:11px; color:#374151; font-weight:700; line-height:1.2; flex:1;">${def.abilitySummary}</div>
                    <div style="display:flex; gap:6px; width:100%;">
                      <button class="btn btn-sm btn-primary" style="flex:1;" data-buy-hero="${idx}" ${affordable ? '' : 'disabled'}>${svgIcon('coin', 13)} ${def.cost} Altın</button>
                      <button class="btn btn-sm" data-lock-hero="${idx}" aria-label="Kilitle">${svgIcon(slot.locked ? 'lock' : 'unlock', 13)}</button>
                    </div>
                  </div>`;
                })
                .join('')}
            </div>

            <div class="relic-shelf">
              ${s.relicShopSlots
                .map((slot, idx) => {
                  if (!slot.relicId || slot.sold) {
                    return `<div class="relic-card" style="opacity:0.4;"><span>Yadigar Alındı</span></div>`;
                  }
                  const r = getRelicDef(slot.relicId);
                  return `<div class="relic-card">
                    <div style="display:flex; align-items:center; gap:9px;">
                      <div class="relic-ico-box">${relicIcon(r.id, 22)}</div>
                      <div>
                        <div style="font-weight:700; font-size:13.5px;">${r.name}</div>
                        <div style="font-size:11px; color:#4b5563; font-weight:700;">${r.description}</div>
                      </div>
                    </div>
                    <button class="btn btn-sm btn-primary" data-buy-relic="${idx}" ${s.gold >= r.cost ? '' : 'disabled'}>${svgIcon('coin', 13)} ${r.cost} Altın</button>
                  </div>`;
                })
                .join('')}
            </div>

            <div class="relic-bag-panel">
              <div class="bag-summary">
                <span>${svgIcon('heart', 14)} Takım Canı: <strong>${totalSquadHp}/${totalSquadMaxHp}</strong></span>
                <span>${svgIcon('spark', 14)} Aktif Sinerji: <strong>${activeSynergyCount}</strong></span>
                <span>${svgIcon('treasure', 14)} Yadigar Çantası (${s.relics.length})</span>
              </div>
              <div class="bag-icons">
                ${
                  s.relics.length === 0
                    ? `<span style="font-size:11.5px; color:#6b7280; font-weight:700;">Henüz yadigar yok — bosslardan veya dükkandan topla!</span>`
                    : s.relics
                        .map((rid) => {
                          const rd = getRelicDef(rid);
                          return `<span class="bag-chip" title="${rd.name}: ${rd.description}">${relicIcon(rid, 16)} ${rd.name}</span>`;
                        })
                        .join('')
                }
              </div>
            </div>
          </div>
        </div>

        <div class="shop-footer">
          <div class="hud-group">
            <button class="btn btn-sky" id="btn-reroll" ${s.freeRerolls > 0 || s.gold >= s.rerollCost ? '' : 'disabled'}>
              ${svgIcon('dice', 15)} Yenile (${s.freeRerolls > 0 ? 'ÜCRETSİZ!' : `${s.rerollCost} Altın`})
            </button>
            <button class="btn btn-coral" id="btn-heal" ${canHeal ? '' : 'disabled'}>
              ${svgIcon('heart', 15)} İyileştir (${s.healCost} Altın)
            </button>
          </div>
          <div class="next-wave-preview">
            Sıradaki: <strong style="color:#FFD60A;">${nextWave.previewTitle}</strong> — ${nextWave.previewHint}
          </div>
          <button class="btn btn-green" id="btn-next-wave" style="font-size:17px; padding:10px 24px;">
            SONRAKİ DALGA ${svgIcon('arrowRight', 15)}
          </button>
        </div>
      </div>
    `;
    this.hydratePortraits();

    this.root.querySelector<HTMLButtonElement>('#btn-lvl-up')!.onclick = () => {
      if (upgradeShopLevel(s)) {
        this.cb.onBuy?.();
        this.render(true);
      }
    };

    this.root.querySelectorAll<HTMLButtonElement>('[data-buy-hero]').forEach((b) => {
      b.onclick = () => {
        const idx = Number(b.dataset.buyHero);
        const res = buyHero(s, idx);
        if (res.ok) {
          this.cb.onBuy?.();
          if (res.merges.length > 0) {
            const top = res.merges[res.merges.length - 1];
            const mDef = getHeroDef(top.defId);
            s.mergeToast = {
              text: `${mDef.name} ${top.newTier}★ OLDU!`,
              tier: top.newTier,
              ts: Date.now(),
            };
            this.cb.onMerge?.(top.newTier);
          }
          this.render(true);
        }
      };
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-lock-hero]').forEach((b) => {
      b.onclick = () => {
        const idx = Number(b.dataset.lockHero);
        if (s.shopSlots[idx]) {
          s.shopSlots[idx].locked = !s.shopSlots[idx].locked;
          this.render(true);
        }
      };
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-buy-relic]').forEach((b) => {
      b.onclick = () => {
        const idx = Number(b.dataset.buyRelic);
        if (buyRelic(s, idx)) {
          this.cb.onBuy?.();
          this.render(true);
        }
      };
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-move-left]').forEach((b) => {
      b.onclick = () => {
        moveHeroOrder(s, Number(b.dataset.moveLeft), -1);
        this.render(true);
      };
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-move-right]').forEach((b) => {
      b.onclick = () => {
        moveHeroOrder(s, Number(b.dataset.moveRight), 1);
        this.render(true);
      };
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-sell]').forEach((b) => {
      b.onclick = () => {
        sellHero(s, Number(b.dataset.sell));
        this.render(true);
      };
    });

    this.root.querySelector<HTMLButtonElement>('#btn-reroll')!.onclick = () => {
      if (rerollShop(s)) {
        this.cb.onBuy?.();
        this.render(true);
      }
    };

    this.root.querySelector<HTMLButtonElement>('#btn-heal')!.onclick = () => {
      if (healSquadInShop(s)) {
        this.cb.onBuy?.();
        this.render(true);
      }
    };

    this.root.querySelector<HTMLButtonElement>('#btn-next-wave')!.onclick = () => {
      this.engine.startWave(s.wave + 1);
    };
  }

  private renderCrossroads(): void {
    const s = this.engine.state;
    const iconMap = {
      elite_rush: svgIcon('sword', 30),
      heal_spring: svgIcon('heart', 30),
      smuggler: svgIcon('treasure', 30),
    };
    this.root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card">
          <h2 style="font-family:'Archivo Black',sans-serif; margin:0; font-size:26px; display:flex; align-items:center; gap:8px;">
            ${svgIcon('crossroads', 26)} Yol Ayrımı — Hamleni Seç!
          </h2>
          <div class="draft-grid">
            ${s.crossroadsOptions
              .map(
                (opt) => `<div class="draft-card" data-crossroads="${opt.id}" style="border-top:6px solid ${opt.accent};">
                  <div>${iconMap[opt.id]}</div>
                  <div style="font-family:'Archivo Black',sans-serif; font-size:17px;">${opt.title}</div>
                  <div style="font-size:12.5px; color:#4b5563; font-weight:700;">${opt.subtitle}</div>
                </div>`,
              )
              .join('')}
          </div>
        </div>
      </div>
    `;
    this.root.querySelectorAll<HTMLElement>('[data-crossroads]').forEach((el) => {
      el.onclick = () => {
        const id = el.dataset.crossroads as 'elite_rush' | 'heal_spring' | 'smuggler';
        this.cb.onBuy?.();
        this.engine.chooseCrossroads(id);
      };
    });
  }

  private renderRelicDraft(): void {
    const s = this.engine.state;
    this.root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card">
          <h2 style="font-family:'Archivo Black',sans-serif; margin:0; font-size:26px; display:flex; align-items:center; gap:8px;">
            ${svgIcon('treasure', 26)} Boss Hazinesi — 1 Yadigar Seç!
          </h2>
          <div class="draft-grid">
            ${s.relicDraftOptions
              .map((id) => {
                const r = getRelicDef(id);
                return `<div class="draft-card" data-draft="${id}">
                  <div>${relicIcon(r.id, 34)}</div>
                  <div style="font-family:'Archivo Black',sans-serif; font-size:17px;">${r.name}</div>
                  <div style="font-size:12.5px; color:#4b5563; font-weight:700;">${r.description}</div>
                </div>`;
              })
              .join('')}
          </div>
        </div>
      </div>
    `;
    this.root.querySelectorAll<HTMLElement>('[data-draft]').forEach((el) => {
      el.onclick = () => {
        if (pickRelicDraft(s, el.dataset.draft ?? '')) {
          this.cb.onMerge?.(2);
          this.engine.openShop();
        }
      };
    });
  }

  private renderPause(): void {
    const s = this.engine.state;
    this.root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card" style="max-width:420px;">
          <h2 style="font-family:'Archivo Black',sans-serif; margin:0; font-size:28px; display:flex; align-items:center; gap:8px;">
            ${svgIcon('pause', 24)} Duraklatıldı
          </h2>
          <div style="display:flex; flex-direction:column; gap:10px; width:100%;">
            <button class="btn btn-primary" id="btn-resume">${svgIcon('play', 15)} Devam Et</button>
            <button class="btn" id="btn-toggle-ctrl">
              Kontrol: ${s.controlMode === 'keys' ? `${svgIcon('keyboard', 15)} Klavye (A/D)` : `${svgIcon('mouse', 15)} Fare Takibi`}
            </button>
            <button class="btn btn-coral" id="btn-quit">${svgIcon('home', 15)} Ana Menü</button>
          </div>
        </div>
      </div>
    `;
    this.root.querySelector<HTMLButtonElement>('#btn-resume')!.onclick = () => {
      s.paused = false;
      this.render(true);
    };
    this.root.querySelector<HTMLButtonElement>('#btn-toggle-ctrl')!.onclick = () => {
      this.engine.setControlMode(s.controlMode === 'keys' ? 'mouse' : 'keys');
    };
    this.root.querySelector<HTMLButtonElement>('#btn-quit')!.onclick = () => {
      s.paused = false;
      s.phase = 'title';
      this.render(true);
    };
  }

  private renderEndModal(victory: boolean): void {
    const s = this.engine.state;
    const sorted = [...s.squad].sort((a, b) => b.totalDamage - a.totalDamage);
    const maxDmg = Math.max(1, sorted[0]?.totalDamage ?? 1);

    this.root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card">
          <h2 style="font-family:'Archivo Black',sans-serif; margin:0; font-size:30px; color:${victory ? '#00a89e' : '#ff3b6b'}; display:flex; align-items:center; gap:8px;">
            ${victory ? svgIcon('crown', 28) : svgIcon('skull', 28)}
            ${victory ? 'ZAFER! Hisar Kurtarıldı!' : `${s.wave}. Dalgada Yenildin`}
          </h2>
          <div class="pill" style="background:#FFF3B0;">Fırtına ${ROMAN[s.difficulty - 1]}</div>
          <div class="stats-grid">
            <div class="stat-box"><div class="stat-val">${s.wave}</div><div class="stat-lbl">DALGA</div></div>
            <div class="stat-box"><div class="stat-val">${s.score}</div><div class="stat-lbl">SKOR</div></div>
            <div class="stat-box"><div class="stat-val">${s.stats.enemiesDefeated}</div><div class="stat-lbl">YENİLEN</div></div>
            <div class="stat-box"><div class="stat-val">${s.stats.mergesCompleted}</div><div class="stat-lbl">BİRLEŞME</div></div>
          </div>
          <div class="dmg-breakdown">
            <div style="font-weight:700; font-size:12px; text-align:left; margin-bottom:4px;">TAKIM HASAR DAĞILIMI</div>
            ${sorted
              .slice(0, 5)
              .map((h) => {
                const def = getHeroDef(h.defId);
                const pct = Math.round((h.totalDamage / maxDmg) * 100);
                return `<div class="dmg-row">
                  <canvas width="28" height="28" data-hero="${def.id}" data-tier="${h.tier}"></canvas>
                  <span style="min-width:110px; text-align:left; font-weight:700; font-size:12px;">${def.name} ${h.tier}★</span>
                  <div class="dmg-bar-track"><i style="width:${pct}%; background:${def.primaryColor};"></i></div>
                  <span style="min-width:55px; text-align:right; font-weight:700; font-size:12px;">${h.totalDamage}</span>
                </div>`;
              })
              .join('')}
          </div>
          <div style="display:flex; gap:12px; flex-wrap:wrap; justify-content:center;">
            ${victory ? '<button class="btn btn-sky" id="btn-endless">∞ Sonsuz Moda Devam</button>' : ''}
            <button class="btn btn-primary" id="btn-restart">${svgIcon('refresh', 15)} Tekrar Oyna</button>
            <button class="btn" id="btn-title">${svgIcon('home', 15)} Ana Menü</button>
          </div>
        </div>
      </div>
    `;
    this.hydratePortraits();

    const endlessBtn = this.root.querySelector<HTMLButtonElement>('#btn-endless');
    if (endlessBtn) {
      endlessBtn.onclick = () => this.engine.continueEndless();
    }
    this.root.querySelector<HTMLButtonElement>('#btn-restart')!.onclick = () => {
      this.engine.startRun(this.engine.selectedStarterId, s.difficulty);
    };
    this.root.querySelector<HTMLButtonElement>('#btn-title')!.onclick = () => {
      s.phase = 'title';
      this.render(true);
    };
  }

  private renderCodexModal(): void {
    const p = this.engine.persistent;
    const tab = this.codexTab;

    let bodyHtml = '';
    if (tab === 'heroes') {
      bodyHtml = `<div class="codex-grid">
        ${HEROES.map((def) => {
          const seen = p.discoveredHeroes.includes(def.id);
          return `<div class="codex-card ${seen ? '' : 'unseen'}">
            <canvas width="44" height="44" data-hero="${def.id}"></canvas>
            <div style="font-family:'Archivo Black',sans-serif; font-size:13px;">${def.name} (${def.cost}g)</div>
            <div class="trait-pills">${def.traits.map((t) => `<span class="trait-pill" style="background:${SYNERGIES[t].bgColor};">${traitIcon(t, 11)} ${SYNERGIES[t].name}</span>`).join('')}</div>
            <div style="font-size:11px; color:#374151; font-weight:700;">${def.abilitySummary}</div>
            <div style="font-size:10px; color:#6b7280; font-weight:700;">3★: ${def.t3Bonus}</div>
          </div>`;
        }).join('')}
      </div>`;
    } else if (tab === 'relics') {
      bodyHtml = `<div class="codex-grid">
        ${RELICS.map((r) => {
          const seen = p.discoveredRelics.includes(r.id);
          return `<div class="codex-card ${seen ? '' : 'unseen'}">
            <div class="relic-ico-box">${relicIcon(r.id, 22)}</div>
            <div style="font-family:'Archivo Black',sans-serif; font-size:13px;">${r.name} (${r.cost}g)</div>
            <div style="font-size:11px; color:#374151; font-weight:700;">${r.description}</div>
          </div>`;
        }).join('')}
      </div>`;
    } else {
      bodyHtml = `<div class="codex-grid">
        ${ACHIEVEMENTS.map((a) => {
          const done = p.achievements.includes(a.id);
          return `<div class="ach-card ${done ? 'done' : ''}">
            <div>${done ? svgIcon('medal', 26) : svgIcon('lock', 22)}</div>
            <div style="font-family:'Archivo Black',sans-serif; font-size:13px;">${a.title}</div>
            <div style="font-size:11px; color:#374151; font-weight:700;">${a.description}</div>
            ${a.rewardText ? `<div class="pill" style="font-size:10px; background:#FFF3B0;">${a.rewardText}</div>` : ''}
          </div>`;
        }).join('')}
      </div>`;
    }

    this.root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card codex-modal">
          <div style="display:flex; justify-content:space-between; align-items:center; width:100%;">
            <h2 style="font-family:'Archivo Black',sans-serif; margin:0; font-size:22px; display:flex; align-items:center; gap:8px;">
              ${svgIcon('book', 22)} Ansiklopedi &amp; Başarımlar
            </h2>
            <button class="btn btn-sm btn-coral" id="btn-codex-close">KAPAT</button>
          </div>
          <div class="codex-tabs">
            <button class="btn btn-sm ${tab === 'heroes' ? 'btn-primary' : ''}" data-ctab="heroes">Kahramanlar (${HEROES.length})</button>
            <button class="btn btn-sm ${tab === 'relics' ? 'btn-primary' : ''}" data-ctab="relics">Yadigarlar (${RELICS.length})</button>
            <button class="btn btn-sm ${tab === 'achievements' ? 'btn-primary' : ''}" data-ctab="achievements">Başarımlar (${p.achievements.length}/${ACHIEVEMENTS.length})</button>
          </div>
          <div class="codex-scroll">${bodyHtml}</div>
        </div>
      </div>
    `;
    this.hydratePortraits();

    this.root.querySelector<HTMLButtonElement>('#btn-codex-close')!.onclick = () => {
      this.codexOpen = false;
      this.render(true);
    };
    this.root.querySelectorAll<HTMLButtonElement>('[data-ctab]').forEach((b) => {
      b.onclick = () => {
        this.codexTab = (b.dataset.ctab as 'heroes' | 'relics' | 'achievements') ?? 'heroes';
        this.render(true);
      };
    });
  }
}
