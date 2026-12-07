import { BIOMES } from '../constants';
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
  computeBaseInterest,
  getHeroSellValue,
  getMaxSquadSize,
  getShopLevelUpCost,
  moveHeroOrder,
  pickRelicDraft,
  rerollShop,
  sellHero,
  upgradeShopLevel,
  wouldMergeOnBuy,
} from '../simulation/shop';
import { getEffectiveDashCooldown } from '../simulation/snake';
import { relicIcon, svgIcon, traitIcon } from './icons';

export interface HudCallbacks {
  onPlayClick?: () => void;
  onBuy?: () => void;
  onMerge?: (tier: 2 | 3) => void;
  onToggleAudio?: () => void;
}

const DIFF_LABELS = ['Normal', 'Zor', 'Fırtına III', 'Fırtına IV', 'Fırtına V'];

const SYN_SHORT_HINT: Record<string, string> = {
  vanguard: '+Can & Kalkan',
  ranger: '+Hız & Delme',
  arcane: '+Alan & Yankı',
  blaze: 'Yakma & Patlama',
  frost: 'Yavaşlatma & Buz',
  gale: '+Hız & Rüzgar',
  shadow: '+Kritik & Zırh Kır',
  summoner: '+Minyon & Taret',
};

const HERO_SHORT_ROLE: Record<string, string> = {
  bramble: 'Yakın • 360° Dönüş',
  pip: 'Okçu • Çift Ok',
  ember: 'Büyücü • Alev Havuzu',
  pebble: 'Tank • Buz Halkası',
  clover: 'Şifacı • Can Yeniler',
  sizzle: 'Okçu • Alev Yelpazesi',
  glint: 'Nişancı • Buz Mızrağı',
  tumble: 'Tank • Köz Mayını',
  nimbus: 'Büyücü • Fırtına Bulutu',
  kestrel: 'Okçu • Dev Frizbi',
  solara: 'Büyücü • Güneş Patlaması',
  zephyra: 'Tank • Zincir Şimşek',
  phantom: 'Hızlı • Kritik Hançer',
  wraith: 'Hayalet • Can Çalar',
  nightblade: 'Nişancı • Seken Oklar',
  puppeteer: 'Çağırıcı • Oyuncak Ördek',
  beekeeper: 'Çağırıcı • Arı Sürüsü',
  engineer: 'Çağırıcı • Su Tareti',
};

export class GameHud {
  private root: HTMLElement;
  private engine: GameEngine;
  private cb: HudCallbacks;
  private lastKey = '';
  private codexOpen = false;
  private setupOpen = false;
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
    const key =
      s.phase === 'title' && !this.codexOpen
        ? [
            'title',
            this.setupOpen,
            this.engine.selectedStarterId,
            this.engine.selectedDifficulty,
            this.engine.persistent.bestWave,
            this.engine.persistent.bestScore,
            this.engine.persistent.achievements.length,
          ].join('|')
        : [
            s.phase,
            s.paused,
            this.codexOpen,
            this.codexTab,
            s.wave,
            s.difficulty,
            s.shopLevel,
            s.shopLocked,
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
      const cd = getEffectiveDashCooldown(s);
      const pct = s.dashCooldown <= 0 ? 100 : Math.max(0, 100 - (s.dashCooldown / cd) * 100);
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
    const cssW = Number(canvas.getAttribute('width')) || 48;
    const cssH = Number(canvas.getAttribute('height')) || 48;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== cssW * dpr || canvas.height !== cssH * dpr) {
      canvas.width = cssW * dpr;
      canvas.height = cssH * dpr;
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);
    drawHero(ctx, defId, {
      x: cssW / 2,
      y: cssH * 0.58,
      angle: 0,
      radius: cssW * 0.3,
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

  private getDefaultInspectorHtml(): string {
    const s = this.engine.state;
    const nextWave = getWaveDef(s.wave + 1);
    const synergies = computeSynergies(s.squad);

    for (const slot of s.shopSlots) {
      if (!slot.sold && slot.heroId && wouldMergeOnBuy(s.squad, slot.heroId)) {
        const def = getHeroDef(slot.heroId);
        return `<span><strong>BİRLEŞME FIRSATI:</strong> <strong>${def.name}</strong> kartına tıkla — 3 kopya otomatik <strong>2★</strong> olur!</span><span style="color:#5c5470;">Sıradaki: <strong>${nextWave.previewTitle}</strong></span>`;
      }
    }

    for (const slot of s.shopSlots) {
      if (!slot.sold && slot.heroId && !s.squad.some((h) => h.defId === slot.heroId)) {
        const def = getHeroDef(slot.heroId);
        for (const t of def.traits) {
          const cur = synergies.find((x) => x.id === t)?.count ?? 0;
          if (cur === 1 || cur === 3) {
            return `<span><strong>SİNERJİ FIRSATI:</strong> <strong>${def.name}</strong> alırsan <strong>${SYNERGIES[t].name} (${cur + 1})</strong> açılır.</span><span style="color:#5c5470;">Sıradaki: <strong>${nextWave.previewTitle}</strong></span>`;
          }
        }
      }
    }

    return `<span>Detay görmek için herhangi bir kartın, sinerjinin veya eşyanın üzerine gel • <strong>BAŞ</strong> -%20 hasar alır, <strong>KUYRUK</strong> +%20 hızlı vurur.</span><span style="color:#5c5470;">Sıradaki: <strong>${nextWave.previewTitle}</strong></span>`;
  }

  private renderTitle(): void {
    const p = this.engine.persistent;
    const maxDiff = p.maxUnlockedDifficulty || 3;
    const savedRun = this.engine.getSavedRunSummary();
    const activeSquad = STARTER_SQUADS.find((s) => s.id === this.engine.selectedStarterId) ?? STARTER_SQUADS[0];
    const activeDiffLabel = DIFF_LABELS[this.engine.selectedDifficulty - 1] ?? 'Normal';

    this.root.innerHTML = `
      <div class="title-overlay">
        <div class="title-hero-card">
          <div class="title-header">
            <h1 class="title-logo">DUCKSTORM</h1>
          </div>

          <button type="button" class="title-setup-chip" id="btn-toggle-setup">
            <span>Takım: <strong>${activeSquad.name}</strong> • ${activeDiffLabel}</span>
            <span style="color:#b45309;">${this.setupOpen ? '▲ Kapat' : '▾ Değiştir'}</span>
          </button>

          <div class="title-actions">
            ${
              savedRun
                ? `<button class="btn btn-jade" id="btn-resume-run" style="font-size:15px; padding:11px 22px;">
                    ${svgIcon('play', 16)} DEVAM ET (Dalga ${savedRun.wave})
                  </button>`
                : ''
            }
            <button class="btn btn-go" id="btn-play" style="font-size:19px; padding:12px 38px;">
              ${svgIcon('play', 18)} ${savedRun ? 'YENİ OYUN' : 'OYNA'}
            </button>
            <button class="btn" id="btn-codex">
              ${svgIcon('book', 15)} Ördek Yavruları (${p.achievements.length}/${ACHIEVEMENTS.length})
            </button>
          </div>

          <div class="hud-group" style="justify-content:center;">
            <span class="pill">${svgIcon('trophy', 14)} En İyi Dalga: ${p.bestWave}</span>
            <span class="pill pill-gold">${svgIcon('star', 14)} En İyi Skor: ${p.bestScore}</span>
          </div>
        </div>

        ${
          this.setupOpen
            ? `<div class="title-drawer">
                <div style="display:flex; justify-content:space-between; align-items:center; width:100%;">
                  <span class="snkrx-label">Başlangıç Takımı &amp; Zorluk</span>
                  <button type="button" class="btn btn-xs" id="btn-close-setup">Tamam</button>
                </div>
                <div class="starter-grid">
                  ${STARTER_SQUADS.map((sq, i) => {
                    const locked = sq.unlockAchievement && !p.achievements.includes(sq.unlockAchievement);
                    const ach = sq.unlockAchievement ? ACHIEVEMENTS.find((a) => a.id === sq.unlockAchievement) : null;
                    return `
                    <div class="starter-card ${this.engine.selectedStarterId === sq.id ? 'selected' : ''} ${locked ? 'locked' : ''}" data-starter="${sq.id}" data-locked="${locked ? '1' : '0'}" title="${locked && ach ? `Kilitli: ${ach.description}` : sq.tagline}">
                      ${i === 0 ? `<div class="starter-rec-badge">ÖNERİLEN</div>` : ''}
                      <div class="starter-portraits">
                        <canvas width="40" height="40" data-hero="${sq.heroIds[0]}"></canvas>
                        <canvas width="40" height="40" data-hero="${sq.heroIds[1]}"></canvas>
                      </div>
                      <div>
                        <div class="starter-name">${locked ? svgIcon('lock', 12) : ''} ${sq.name}</div>
                        <div class="starter-tagline">${locked && ach ? `Kilit: ${ach.title}` : sq.tagline}</div>
                      </div>
                    </div>
                  `;
                  }).join('')}
                </div>
                <div class="difficulty-bar" role="group" aria-label="Zorluk Seçimi">
                  ${[1, 2, 3, 4, 5]
                    .map((d) => {
                      const unlocked = d <= maxDiff;
                      const active = this.engine.selectedDifficulty === d;
                      return `<button class="diff-pill ${active ? 'active' : ''}" data-diff="${d}" ${unlocked ? '' : 'disabled'}>
                        ${unlocked ? svgIcon('bolt', 12) : svgIcon('lock', 12)} ${DIFF_LABELS[d - 1]}
                      </button>`;
                    })
                    .join('')}
                </div>
              </div>`
            : ''
        }
      </div>
    `;
    this.hydratePortraits();

    const toggleSetupBtn = this.root.querySelector<HTMLButtonElement>('#btn-toggle-setup');
    if (toggleSetupBtn) {
      toggleSetupBtn.onclick = () => {
        this.setupOpen = !this.setupOpen;
        this.render(true);
      };
    }
    const closeSetupBtn = this.root.querySelector<HTMLButtonElement>('#btn-close-setup');
    if (closeSetupBtn) {
      closeSetupBtn.onclick = () => {
        this.setupOpen = false;
        this.render(true);
      };
    }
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
    const resumeBtn = this.root.querySelector<HTMLButtonElement>('#btn-resume-run');
    if (resumeBtn) {
      resumeBtn.onclick = () => {
        this.cb.onPlayClick?.();
        this.engine.resumeSavedRun();
      };
    }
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
    const synergies = computeSynergies(s.squad);
    const activeSyns = synergies.filter((syn) => syn.tier > 0);
    const boss = s.enemies.find((e) => e.isBoss && e.hp > 0);
    const biomeName = BIOMES[s.biome].name;
    const cd = getEffectiveDashCooldown(s);
    const dashPct = s.dashCooldown <= 0 ? 100 : Math.max(0, 100 - (s.dashCooldown / cd) * 100);
    const aliveIds = s.squad.filter((h) => h.alive).map((h) => h.uid);
    const headUid = aliveIds[0];
    const tailUid = aliveIds.length >= 2 ? aliveIds[aliveIds.length - 1] : -1;

    this.root.innerHTML = `
      <div class="hud-top">
        <div class="hud-group">
          <div class="pill">Dalga ${s.wave}${s.endless ? ' ∞' : '/20'}<span class="hide-mobile"> • ${biomeName}</span></div>
          <div class="pill pill-gold">${svgIcon('coin', 14)} ${s.gold}</div>
          <div class="pill hide-mobile">${svgIcon('star', 14)} ${s.score}</div>
          ${s.combo >= 3 ? `<div class="pill pill-crimson">${svgIcon('flame', 14)} x${s.combo}</div>` : ''}
        </div>
        ${
          boss
            ? `<div class="boss-bar-wrap">
                <div class="boss-bar-title">${svgIcon('crown', 14)} ${boss.name} — ${Math.max(0, Math.ceil(boss.hp))} Can</div>
                <div class="boss-bar-track"><div class="boss-bar-fill" style="width:${Math.max(0, (boss.hp / boss.maxHp) * 100)}%"></div></div>
               </div>`
            : ''
        }
        <div class="hud-group">
          ${activeSyns
            .map((syn) => {
              const def = SYNERGIES[syn.id];
              return `<div class="pill pill-jade hide-mobile">${traitIcon(syn.id, 13)} ${def.name} ${syn.tier}</div>`;
            })
            .join('')}
          <button class="btn btn-sm hide-mobile" id="btn-mode">${s.controlMode === 'keys' ? `${svgIcon('keyboard', 13)} Klavye` : `${svgIcon('mouse', 13)} Fare`}</button>
          <button class="btn btn-sm btn-icon" id="btn-sfx" aria-label="Ses">${svgIcon(p.sfxEnabled ? 'soundOn' : 'soundOff', 14)}</button>
          <button class="btn btn-sm btn-icon" id="btn-music" aria-label="Müzik">${svgIcon(p.musicEnabled ? 'musicOn' : 'musicOff', 14)}</button>
          <button class="btn btn-sm btn-icon" id="btn-pause" aria-label="Duraklat">${svgIcon('pause', 14)}</button>
        </div>
      </div>

      <div class="hud-bottom">
        <div class="squad-strip">
          ${s.squad
            .map((h) => {
              const pct = h.alive ? Math.max(0, (h.hp / h.maxHp) * 100) : 0;
              const isHead = h.uid === headUid;
              const isTail = h.uid === tailUid;
              return `<div class="mini-hero-chip ${h.alive ? '' : 'ko'} ${isHead ? 'is-head' : ''} ${isTail ? 'is-tail' : ''}">
                ${isHead ? '<span class="mini-role-dot head">BAŞ</span>' : isTail ? '<span class="mini-role-dot tail">KUY</span>' : ''}
                <canvas width="34" height="34" data-hero="${h.defId}" data-tier="${h.tier}"></canvas>
                <div class="mini-hp-bar"><div class="mini-hp-fill" style="width:${pct}%"></div></div>
              </div>`;
            })
            .join('')}
        </div>
        <div class="action-meters">
          <div class="meter-box" title="Atılma: Boşluk veya Shift">
            <span>${svgIcon('bolt', 12)} ATIL [Boşluk]</span>
            <div class="meter-track"><div class="dash-fill" style="width:${dashPct}%"></div></div>
          </div>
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

  /**
   * SNKRX-inspired 3-Zone Shop Layout:
   * [Left: Buyable Units + Relics] | [Center: Visual Synergy Pips] | [Right: Vertical Party + GO!]
   * + Bottom 1-line Live Hover Inspector / Beginner Guide Strip
   */
  private renderShop(): void {
    const s = this.engine.state;
    const synergies = computeSynergies(s.squad);
    const sortedSynergies = [...synergies].sort((a, b) => b.tier - a.tier || b.count - a.count);
    const maxCap = getMaxSquadSize(s);
    const baseInterest = computeBaseInterest(s.gold);
    const lvlCost = getShopLevelUpCost(s.shopLevel);
    const emptySlots = Math.max(0, maxCap - s.squad.length);
    const showMergeToast = s.mergeToast && Date.now() - s.mergeToast.ts < 2200;
    const showAchToast = s.achievementToast && Date.now() - s.achievementToast.ts < 2800;

    this.root.innerHTML = `
      <div class="snkrx-shop">
        ${showMergeToast ? `<div class="merge-toast">${svgIcon('star', 16)} ${s.mergeToast!.text}</div>` : ''}
        ${showAchToast ? `<div class="ach-toast">${svgIcon('medal', 16)} <span><strong>${s.achievementToast!.title}</strong> — ${s.achievementToast!.subtitle}</span></div>` : ''}

        <div class="snkrx-grid">
          <!-- ZONE 1 (LEFT): SHOP + RELICS -->
          <div class="snkrx-col">
            <div class="snkrx-col-head">
              <div class="hud-group">
                <span class="snkrx-label">${svgIcon('camp', 16)} DÜKKAN</span>
                <span class="pill pill-gold" data-inspect="<strong>Altın & Faiz:</strong> Biriktirdiğin her 10 Altın için dalga sonunda +1 faiz kazanırsın (20g→+2 ... 50g→+5 maks).">${svgIcon('coin', 13)} ${s.gold}${baseInterest > 0 ? ` (+${baseInterest} Faiz)` : ''}</span>
              </div>
              <div class="hud-group">
                <button class="btn btn-sm ${s.shopLocked ? 'btn-locked' : ''}" id="btn-lock-shop" data-inspect="<strong>Pazarı Kilitle:</strong> Kilitliyken tüm dükkan ve eşya pazarı sonraki dalga sonrasında da aynen korunur.">
                  ${svgIcon(s.shopLocked ? 'lock' : 'unlock', 13)} ${s.shopLocked ? 'KİLİTLİ' : 'Kilitle'}
                </button>
                <button class="btn btn-sm btn-jade" id="btn-reroll" ${s.freeRerolls > 0 || s.gold >= s.rerollCost ? '' : 'disabled'} data-inspect="<strong>Yenile:</strong> Kilitli olmayan dükkan kartlarını değiştirir.">
                  ${svgIcon('dice', 13)} ${s.freeRerolls > 0 ? 'ÜCRETSİZ' : `${s.rerollCost}g`}
                </button>
                <button class="btn btn-sm" id="btn-lvl-up" ${s.shopLevel < 5 && s.gold >= lvlCost ? '' : 'disabled'} data-inspect="<strong>Dükkan Seviyesi (Sv.${s.shopLevel}):</strong> Yükselttikçe 4g ve 5g efsanevi ruhların çıkma şansı artar.">
                  ${svgIcon('levelUp', 12)} Sv.${s.shopLevel}${s.shopLevel < 5 ? ` (${lvlCost}g)` : ''}
                </button>
              </div>
            </div>

            <div class="snkrx-cards-grid ${s.shopLocked ? 'shop-locked' : ''}">
              ${s.shopSlots
                .map((slot, idx) => {
                  if (!slot.heroId || slot.sold) {
                    return `<div class="snkrx-buy-card sold"><span style="font-size:11px; font-weight:700;">ALINDI</span></div>`;
                  }
                  const def = getHeroDef(slot.heroId);
                  const affordable = canBuyHero(s, idx);
                  const willMerge = wouldMergeOnBuy(s.squad, slot.heroId);
                  const ownedT1 = s.squad.filter((h) => h.defId === slot.heroId && h.tier === 1).length;
                  const alreadyInSquad = s.squad.some((h) => h.defId === slot.heroId);
                  const shortRole = HERO_SHORT_ROLE[def.id] ?? def.title;
                  const inspectHtml = `<strong>${def.name} (${def.cost}g)</strong> — ${def.traits.map((t) => SYNERGIES[t].name).join(' / ')} • ${def.abilitySummary} <span style="color:#0f766e;">[2★: ${def.t2Bonus}]</span>`;

                  return `<div class="snkrx-buy-card ${willMerge ? 'will-merge' : ''} ${affordable ? '' : 'disabled'}"
                    data-buy-card="${idx}"
                    data-traits="${def.traits.join(',')}"
                    data-inspect="${inspectHtml.replace(/"/g, '&quot;')}">
                    ${willMerge ? `<div class="snkrx-merge-pill">★ 2★ BİRLEŞTİR!</div>` : ''}
                    <div class="snkrx-card-top">
                      <span class="cost-chip c${def.cost}">${def.cost}g</span>
                      <button type="button" class="lock-mini ${slot.locked ? 'locked' : ''}" data-lock-hero="${idx}" title="Sonraki tura sakla">
                        ${svgIcon(slot.locked ? 'lock' : 'unlock', 12)}
                      </button>
                    </div>
                    <canvas width="64" height="64" data-hero="${def.id}"></canvas>
                    <div class="snkrx-hero-name">${def.name}</div>
                    <div class="snkrx-hero-role">${shortRole}</div>
                    <div class="snkrx-card-traits">
                      ${def.traits
                        .map((t) => {
                          const c = synergies.find((x) => x.id === t)?.count ?? 0;
                          const hot = !alreadyInSquad && (c === 1 || c === 3);
                          return `<span class="trait-label-pill ${hot ? 'hot' : ''}">${traitIcon(t, 11)} ${SYNERGIES[t].name}</span>`;
                        })
                        .join('')}
                    </div>
                    <div class="merge-pips">
                      <span class="mpip ${ownedT1 >= 1 ? 'on' : ''}"></span>
                      <span class="mpip ${ownedT1 >= 2 ? 'on' : ''}"></span>
                      <span class="mpip ${willMerge ? 'merge' : ''}"></span>
                    </div>
                  </div>`;
                })
                .join('')}
            </div>

            <div class="snkrx-relics-section">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <span class="snkrx-label" style="font-size:12.5px;">${svgIcon('treasure', 14)} EŞYA PAZARI</span>
                <span class="snkrx-sublabel">ÇANTAN (${s.relics.length})</span>
              </div>
              <div class="item-market-grid ${s.shopLocked ? 'shop-locked' : ''}">
                ${s.relicShopSlots
                  .map((slot, idx) => {
                    if (!slot.relicId || slot.sold) {
                      return `<div class="item-market-card sold">ALINDI</div>`;
                    }
                    const r = getRelicDef(slot.relicId);
                    const canAfford = s.gold >= r.cost;
                    return `<div class="item-market-card ${canAfford ? '' : 'disabled'}"
                      data-buy-relic="${idx}"
                      data-inspect="<strong>Eşya — ${r.name} (${r.cost}g):</strong> ${r.description}">
                      <div class="item-market-art">${relicIcon(r.id, 46)}</div>
                      <div class="item-market-body">
                        <div class="item-market-name">${r.name}</div>
                        <div class="item-market-desc">${r.description}</div>
                      </div>
                      <div class="item-buy-pill">${svgIcon('coin', 12)} AL • ${r.cost}g</div>
                    </div>`;
                  })
                  .join('')}
              </div>
              <div class="snkrx-owned-relics">
                ${
                  s.relics.length === 0
                    ? `<span style="font-size:11px; color:#5c5470;">Eşya ve sinerji kombinasyonlarıyla taktiğini kur!</span>`
                    : s.relics
                        .map((rid) => {
                          const rd = getRelicDef(rid);
                          return `<div class="owned-relic-tile" data-inspect="<strong>Sahip Olduğun Eşya — ${rd.name}:</strong> ${rd.description}">${relicIcon(rid, 28)}</div>`;
                        })
                        .join('')
                }
              </div>
            </div>
          </div>

          <!-- ZONE 2 (CENTER): SNKRX VISUAL SYNERGY COLUMN -->
          <div class="snkrx-col">
            <div class="snkrx-col-head">
              <span class="snkrx-label">${svgIcon('spark', 15)} SİNERJİLER</span>
              <span class="snkrx-sublabel">2 / 4</span>
            </div>
            <div class="snkrx-synergy-list">
              ${sortedSynergies
                .map((syn) => {
                  const def = SYNERGIES[syn.id];
                  const cls = syn.tier > 0 ? 'active' : syn.count > 0 ? 'near' : '';
                  const inspectHtml = `<strong>${def.name} Sinerjisi (${syn.count}):</strong> <strong>2'li:</strong> ${def.bonus2} &nbsp;•&nbsp; <strong>4'lü:</strong> ${def.bonus4}`;
                  return `<div class="snkrx-syn-row ${cls}" data-syn-id="${syn.id}" data-inspect="${inspectHtml.replace(/"/g, '&quot;')}">
                    <div class="snkrx-syn-left">
                      ${traitIcon(syn.id, 18)}
                      <div class="snkrx-syn-text">
                        <span>${def.name}</span>
                        <span class="snkrx-syn-hint">${SYN_SHORT_HINT[syn.id] ?? ''}</span>
                      </div>
                    </div>
                    <div class="syn-pips">
                      ${[1, 2, 3, 4]
                        .map((n) => `<span class="spip ${syn.count >= n ? 'filled' : ''} ${n === 2 || n === 4 ? 'break' : ''}"></span>`)
                        .join('')}
                    </div>
                  </div>`;
                })
                .join('')}
            </div>
          </div>

          <!-- ZONE 3 (RIGHT): VERTICAL DRAGON PARTY + GO! -->
          <div class="snkrx-col">
            <div class="snkrx-col-head">
              <span class="snkrx-label">${svgIcon('crown', 15)} TAKIMIN (${s.squad.length}/${maxCap})</span>
              <span class="snkrx-sublabel">TAM CAN</span>
            </div>
            <div class="snkrx-party-list">
              ${s.squad
                .map((h, idx) => {
                  const def = getHeroDef(h.defId);
                  const refund = getHeroSellValue(h);
                  const isHead = idx === 0;
                  const isTail = idx === s.squad.length - 1 && s.squad.length >= 2;
                  const roleCls = isHead ? 'role-head' : isTail ? 'role-tail' : '';
                  const roleInspect = isHead
                    ? 'BAŞ pozisyonu: %20 daha az hasar alır.'
                    : isTail
                      ? 'KUYRUK pozisyonu: +%20 saldırı hızı & +%15 kritik.'
                      : 'ORTA pozisyonu: +%12 hasar aurası.';
                  const inspectHtml = `<strong>${def.name} ${h.tier}★</strong> (${h.maxHp} Can) — ${roleInspect} • ${def.abilitySummary}`;

                  return `<div class="snkrx-party-row ${roleCls}" data-inspect="${inspectHtml.replace(/"/g, '&quot;')}">
                    <div class="party-avatar"><canvas width="46" height="46" data-hero="${h.defId}" data-tier="${h.tier}"></canvas></div>
                    <div class="snkrx-party-info">
                      <div class="snkrx-party-name">
                        <span>${def.name}</span>
                        <span style="color:#b45309; font-size:11px;">${'★'.repeat(h.tier)}</span>
                        ${isHead ? '<span class="role-mini head">BAŞ</span>' : isTail ? '<span class="role-mini tail">KUY</span>' : ''}
                      </div>
                      <div class="snkrx-party-traits">${def.traits.map((t) => SYNERGIES[t].name).join(' • ')}</div>
                    </div>
                    <div style="display:flex; gap:3px; align-items:center;">
                      <button class="btn btn-xs btn-icon" data-move-left="${idx}" ${idx === 0 ? 'disabled' : ''} title="Yukarı (Öne)">▲</button>
                      <button class="btn btn-xs btn-icon" data-move-right="${idx}" ${idx === s.squad.length - 1 ? 'disabled' : ''} title="Aşağı (Arkaya)">▼</button>
                      <button class="btn btn-xs btn-coral" data-sell="${idx}" ${s.squad.length <= 1 ? 'disabled' : ''} title="Sat (+${refund}g)">+${refund}g</button>
                    </div>
                  </div>`;
                })
                .join('')}
              ${Array.from({ length: emptySlots }, () => `<div class="snkrx-party-empty">+ Boş Yavru Yuvası</div>`).join('')}
            </div>

            <div class="snkrx-go-wrap">
              <button class="btn btn-go" id="btn-next-wave" style="width:100%; font-size:16px; padding:12px 18px;">
                DALGA ${s.wave + 1} BAŞLA ${svgIcon('arrowRight', 16)}
              </button>
            </div>
          </div>
        </div>

        <!-- BOTTOM LIVE INSPECTOR / BEGINNER GUIDE STRIP -->
        <div class="snkrx-inspector" id="shop-inspector">
          ${this.getDefaultInspectorHtml()}
        </div>
      </div>
    `;
    this.hydratePortraits();

    // Live Hover Inspector & Synergy Highlighting (ZERO re-render!)
    const inspector = this.root.querySelector<HTMLElement>('#shop-inspector')!;
    const defaultInspectorHtml = inspector.innerHTML;

    const clearSynGlow = () => {
      this.root.querySelectorAll('.snkrx-syn-row.preview-glow').forEach((el) => el.classList.remove('preview-glow'));
    };

    this.root.querySelectorAll<HTMLElement>('[data-inspect]').forEach((el) => {
      const showInspect = () => {
        inspector.innerHTML = el.dataset.inspect ?? defaultInspectorHtml;
        clearSynGlow();
        const traits = el.dataset.traits;
        if (traits) {
          for (const t of traits.split(',')) {
            this.root.querySelector(`.snkrx-syn-row[data-syn-id="${t}"]`)?.classList.add('preview-glow');
          }
        }
      };
      el.addEventListener('mouseenter', showInspect);
      el.addEventListener('pointerdown', showInspect);
      el.addEventListener('mouseleave', () => {
        inspector.innerHTML = defaultInspectorHtml;
        clearSynGlow();
      });
    });

    // Click entire buy card to buy hero (except lock button)
    this.root.querySelectorAll<HTMLElement>('[data-buy-card]').forEach((card) => {
      card.onclick = (e) => {
        if ((e.target as HTMLElement).closest('[data-lock-hero]')) return;
        const idx = Number(card.dataset.buyCard);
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
      b.onclick = (e) => {
        e.stopPropagation();
        const idx = Number(b.dataset.lockHero);
        if (s.shopSlots[idx]) {
          s.shopSlots[idx].locked = !s.shopSlots[idx].locked;
          this.engine.saveActiveRun();
          this.render(true);
        }
      };
    });

    this.root.querySelectorAll<HTMLElement>('[data-buy-relic]').forEach((el) => {
      el.onclick = () => {
        const idx = Number(el.dataset.buyRelic);
        if (buyRelic(s, idx)) {
          this.cb.onBuy?.();
          this.render(true);
        }
      };
    });

    this.root.querySelector<HTMLButtonElement>('#btn-lvl-up')!.onclick = () => {
      if (upgradeShopLevel(s)) {
        this.cb.onBuy?.();
        this.render(true);
      }
    };

    this.root.querySelectorAll<HTMLButtonElement>('[data-move-left]').forEach((b) => {
      b.onclick = () => {
        moveHeroOrder(s, Number(b.dataset.moveLeft), -1);
        this.engine.saveActiveRun();
        this.render(true);
      };
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-move-right]').forEach((b) => {
      b.onclick = () => {
        moveHeroOrder(s, Number(b.dataset.moveRight), 1);
        this.engine.saveActiveRun();
        this.render(true);
      };
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-sell]').forEach((b) => {
      b.onclick = () => {
        sellHero(s, Number(b.dataset.sell));
        this.engine.saveActiveRun();
        this.render(true);
      };
    });

    this.root.querySelector<HTMLButtonElement>('#btn-lock-shop')!.onclick = () => {
      s.shopLocked = !s.shopLocked;
      this.engine.saveActiveRun();
      this.render(true);
    };

    this.root.querySelector<HTMLButtonElement>('#btn-reroll')!.onclick = () => {
      if (rerollShop(s)) {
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
      elite_rush: svgIcon('sword', 28),
      heal_spring: svgIcon('heart', 28),
      smuggler: svgIcon('treasure', 28),
    };
    this.root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card">
          <h2 style="font-family:'Fredoka','Archivo Black',sans-serif; margin:0; font-size:24px; display:flex; align-items:center; gap:8px; color:#b45309;">
            ${svgIcon('crossroads', 24)} Gölet Kavşağı — Yolunu Seç
          </h2>
          <p style="margin:0; color:#5c5470; font-size:13px;">Sonraki dalga öncesinde ördek kafilen için bir lütuf seç.</p>
          <div class="draft-grid">
            ${s.crossroadsOptions
              .map(
                (opt) => `<div class="draft-card" data-crossroads="${opt.id}" style="border-top:4px solid ${opt.accent};">
                  <div>${iconMap[opt.id]}</div>
                  <div style="font-weight:700; font-size:16px;">${opt.title}</div>
                  <div style="font-size:12px; color:#5c5470; line-height:1.35;">${opt.subtitle}</div>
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
          <h2 style="font-family:'Fredoka','Archivo Black',sans-serif; margin:0; font-size:24px; display:flex; align-items:center; gap:8px; color:#b45309;">
            ${svgIcon('treasure', 24)} Gölet Eşyası — 1 Tane Seç
          </h2>
          <p style="margin:0; color:#5c5470; font-size:13px;">Seçtiğin eşya koşu boyunca kalıcı olarak aktif kalır.</p>
          <div class="draft-grid">
            ${s.relicDraftOptions
              .map((id) => {
                const r = getRelicDef(id);
                return `<div class="draft-card" data-draft="${id}">
                  <div class="relic-ico-box" style="width:48px; height:48px;">${relicIcon(r.id, 28)}</div>
                  <div style="font-weight:700; font-size:16px;">${r.name}</div>
                  <div style="font-size:12px; color:#5c5470; line-height:1.35;">${r.description}</div>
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
        <div class="modal-card" style="max-width:400px;">
          <h2 style="font-family:'Archivo Black',sans-serif; margin:0; font-size:24px; display:flex; align-items:center; gap:8px;">
            ${svgIcon('pause', 22)} Duraklatıldı
          </h2>
          <div style="font-size:12px; color:#5c5470;">
            Yön: A/D veya Fare • Atılma: Boşluk
          </div>
          <div style="display:flex; flex-direction:column; gap:10px; width:100%;">
            <button class="btn btn-primary" id="btn-resume">${svgIcon('play', 15)} Devam Et</button>
            <button class="btn" id="btn-toggle-ctrl">
              Kontrol: ${s.controlMode === 'keys' ? `${svgIcon('keyboard', 14)} Klavye (A/D)` : `${svgIcon('mouse', 14)} Fare Takibi`}
            </button>
            <button class="btn btn-coral" id="btn-quit">${svgIcon('home', 14)} Kaydet & Ana Menüye Dön</button>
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
      this.engine.saveActiveRun();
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
          <h2 style="font-family:'Fredoka','Archivo Black',sans-serif; margin:0; font-size:28px; color:${victory ? '#b45309' : '#be123c'}; display:flex; align-items:center; gap:8px;">
            ${victory ? svgIcon('crown', 26) : svgIcon('skull', 26)}
            ${victory ? 'ZAFER! Gölet Kurtarıldı!' : `${s.wave}. Dalgada Yoruldun`}
          </h2>
          <div class="pill pill-gold">${DIFF_LABELS[s.difficulty - 1]}</div>
          <div class="stats-grid">
            <div class="stat-box"><div class="stat-val">${s.wave}</div><div class="stat-lbl">DALGA</div></div>
            <div class="stat-box"><div class="stat-val">${s.score}</div><div class="stat-lbl">SKOR</div></div>
            <div class="stat-box"><div class="stat-val">${s.stats.enemiesDefeated}</div><div class="stat-lbl">YENİLEN</div></div>
            <div class="stat-box"><div class="stat-val">${s.stats.mergesCompleted}</div><div class="stat-lbl">BİRLEŞME</div></div>
          </div>
          <div class="dmg-breakdown">
            <div style="font-weight:700; font-size:11.5px; color:#5c5470; text-align:left; margin-bottom:2px;">KAFİLE HASAR DAĞILIMI</div>
            ${sorted
              .slice(0, 5)
              .map((h) => {
                const def = getHeroDef(h.defId);
                const pct = Math.round((h.totalDamage / maxDmg) * 100);
                return `<div class="dmg-row">
                  <canvas width="28" height="28" data-hero="${def.id}" data-tier="${h.tier}"></canvas>
                  <span style="min-width:115px; text-align:left; font-weight:700; font-size:12px;">${def.name} ${h.tier}★</span>
                  <div class="dmg-bar-track"><i style="width:${pct}%; background:${def.primaryColor};"></i></div>
                  <span style="min-width:55px; text-align:right; font-weight:700; font-size:12px;">${h.totalDamage}</span>
                </div>`;
              })
              .join('')}
          </div>
          <div style="display:flex; gap:10px; flex-wrap:wrap; justify-content:center;">
            ${victory ? '<button class="btn btn-jade" id="btn-endless">∞ Sonsuz Geçit</button>' : ''}
            <button class="btn btn-go" id="btn-restart">${svgIcon('refresh', 14)} Tekrar Dene</button>
            <button class="btn" id="btn-title">${svgIcon('home', 14)} Ana Menü</button>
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
            <canvas width="56" height="56" data-hero="${def.id}"></canvas>
            <div style="font-weight:700; font-size:13.5px;">${def.name} <span style="color:#b45309;">(${def.cost}g)</span></div>
            <div class="trait-pills">${def.traits.map((t) => `<span class="trait-pill">${traitIcon(t, 11)} ${SYNERGIES[t].name}</span>`).join('')}</div>
            <div style="font-size:11px; color:#5c5470; line-height:1.3;">${def.abilitySummary}</div>
            <div style="font-size:10.5px; color:#0f766e; font-weight:700;">3★: ${def.t3Bonus}</div>
          </div>`;
        }).join('')}
      </div>`;
    } else if (tab === 'relics') {
      bodyHtml = `<div class="codex-grid">
        ${RELICS.map((r) => {
          const seen = p.discoveredRelics.includes(r.id);
          return `<div class="codex-card ${seen ? '' : 'unseen'}">
            <div class="relic-ico-box">${relicIcon(r.id, 20)}</div>
            <div style="font-weight:700; font-size:13.5px;">${r.name} <span style="color:#b45309;">(${r.cost}g)</span></div>
            <div style="font-size:11px; color:#5c5470; line-height:1.3;">${r.description}</div>
          </div>`;
        }).join('')}
      </div>`;
    } else {
      bodyHtml = `<div class="codex-grid">
        ${ACHIEVEMENTS.map((a) => {
          const done = p.achievements.includes(a.id);
          return `<div class="ach-card ${done ? 'done' : ''}">
            <div>${done ? svgIcon('medal', 24) : svgIcon('lock', 20)}</div>
            <div style="font-weight:700; font-size:13.5px;">${a.title}</div>
            <div style="font-size:11px; color:#5c5470; line-height:1.3;">${a.description}</div>
            ${a.rewardText ? `<div class="pill pill-gold" style="font-size:10px;">${a.rewardText}</div>` : ''}
          </div>`;
        }).join('')}
      </div>`;
    }

    this.root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card codex-modal">
          <div style="display:flex; justify-content:space-between; align-items:center; width:100%;">
            <h2 style="font-family:'Archivo Black',sans-serif; margin:0; font-size:20px; display:flex; align-items:center; gap:8px;">
              ${svgIcon('book', 20)} Ördek Yavruları &amp; Başarımlar
            </h2>
            <button class="btn btn-sm btn-coral" id="btn-codex-close">KAPAT</button>
          </div>
          <div class="codex-tabs">
            <button class="btn btn-sm ${tab === 'heroes' ? 'btn-primary' : ''}" data-ctab="heroes">Yavrular (${HEROES.length})</button>
            <button class="btn btn-sm ${tab === 'relics' ? 'btn-primary' : ''}" data-ctab="relics">Eşyalar (${RELICS.length})</button>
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
