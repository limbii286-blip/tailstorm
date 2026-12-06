import type { AchievementDef, PersistentData, RunState } from '../types';
import { computeSynergies } from './synergies';

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_blood',
    title: 'İlk Dalga',
    description: 'Herhangi bir koşuda 1. Dalga savaşını kazan.',
  },
  {
    id: 'merge_master',
    title: 'Üçlü Birleşme',
    description: 'Aynı kahramandan 3 tane toplayarak 2★ seviyesine çıkar.',
  },
  {
    id: 'boss_slayer_1',
    title: 'Kurbağa Avcısı',
    description: '5. Dalga Bossu Kral Boğa Kurbağa’yı alt et.',
    rewardText: 'Kilit Açar: Oyuncakçı & Arıcı',
  },
  {
    id: 'shadow_dancer',
    title: 'Kombo Fırtınası',
    description: 'Tek dalgada en az x15 Kombo serisine ulaş.',
    rewardText: 'Kilit Açar: Gölge Takımı',
  },
  {
    id: 'golden_legend',
    title: 'Altın Efsane',
    description: 'Bir kahramanı 3★ (Altın) seviyesine yükselt.',
  },
  {
    id: 'synergy_max',
    title: 'Tam Uyum',
    description: 'Herhangi bir sinerjiyi 4’lü (Maksimum) seviyeye çıkar.',
  },
  {
    id: 'rich_tail',
    title: 'Hazine Yılanı',
    description: 'Aynı anda 25 Altın biriktir.',
  },
  {
    id: 'shop_tycoon',
    title: 'Dükkan Patronu',
    description: 'Kamp Dükkanı seviyesini 5’e çıkar.',
  },
  {
    id: 'cove_conqueror',
    title: 'Bahçe Fatihi',
    description: '10. Dalga Bossu Dev Kerevit Paşa’yı alt et.',
  },
  {
    id: 'canyon_tamer',
    title: 'Piknik Terbiyecisi',
    description: '15. Dalga Bossu Dev Yılanbalığı’nı alt et.',
  },
  {
    id: 'citadel_victor',
    title: 'Mutfak Şampiyonu',
    description: '20. Dalga Final Bossu Büyük Balıkçıl Kraliçe’yi yenip oyunu bitir!',
  },
  {
    id: 'storm_veteran',
    title: 'Fırtına Ustası',
    description: 'Fırtına III veya daha yüksek zorlukta zafer kazan.',
  },
];

export function checkAndUnlockAchievements(
  state: RunState,
  persistent: PersistentData,
): AchievementDef[] {
  const unlocked: AchievementDef[] = [];
  const grant = (id: AchievementDef['id']) => {
    if (!persistent.achievements.includes(id)) {
      persistent.achievements.push(id);
      const def = ACHIEVEMENTS.find((a) => a.id === id);
      if (def) unlocked.push(def);
    }
  };

  if (state.wave >= 1 && (state.phase === 'shop' || state.phase === 'crossroads' || state.phase === 'relic_draft' || state.phase === 'victory')) {
    grant('first_blood');
  }
  if (state.stats.mergesCompleted >= 1) grant('merge_master');
  if (state.squad.some((h) => h.tier >= 3)) grant('golden_legend');
  if (state.combo >= 15) grant('shadow_dancer');
  if (state.gold >= 25) grant('rich_tail');
  if (state.shopLevel >= 5) grant('shop_tycoon');

  const syns = computeSynergies(state.squad);
  if (syns.some((s) => s.tier >= 4)) grant('synergy_max');

  if (state.wave >= 5 && (state.phase === 'relic_draft' || state.phase === 'shop')) {
    grant('boss_slayer_1');
  }
  if (state.wave >= 10 && (state.phase === 'relic_draft' || state.phase === 'shop')) {
    grant('cove_conqueror');
  }
  if (state.wave >= 15 && (state.phase === 'relic_draft' || state.phase === 'shop')) {
    grant('canyon_tamer');
  }
  if (state.phase === 'victory') {
    grant('citadel_victor');
    if (state.difficulty >= 3) grant('storm_veteran');
  }

  return unlocked;
}
