
export const CONTAINERS = {
  crate: {
    name: '木箱',
    count: [1, 3],
    empty: 0.15,
    cats: { valuable: 32, material: 23, ammo: 22, med: 14, armor: 3, helmet: 2, backpack: 4, melee: 3, repair: 4, throw: 2 },
    rarity: { common: 62, uncommon: 27, rare: 9, epic: 2, legendary: 0 },
  },
  cabinet: {
    name: '櫃子',
    count: [1, 3],
    empty: 0.2,
    cats: { valuable: 55, material: 15, med: 20, ammo: 10, melee: 2, repair: 3 },
    rarity: { common: 60, uncommon: 30, rare: 9, epic: 1, legendary: 0 },
  },
  medbox: {
    name: '醫療櫃',
    count: [1, 3],
    empty: 0.05,
    cats: { med: 90, valuable: 10 },
    rarity: { common: 45, uncommon: 38, rare: 13, epic: 4, legendary: 0 },
  },
  coalpile: { name: '煤堆', count: [2, 4], empty: 0, cats: { material: 100 }, rarity: { common: 100, uncommon: 0, rare: 0, epic: 0, legendary: 0 } },
  toolbox: { name: '工具箱', count: [1, 3], empty: 0.1, cats: { material: 100 }, rarity: { common: 100, uncommon: 0, rare: 0, epic: 0, legendary: 0 } },
  gunbox: {
    name: '武器箱',
    count: [1, 3],
    empty: 0,
    first: 'weapon',
    cats: { weapon: 35, ammo: 40, armor: 15, helmet: 10, melee: 8, repair: 7, throw: 10 },
    rarity: { common: 28, uncommon: 38, rare: 25, epic: 8, legendary: 1 },
  },
  safe: {
    name: '保險箱',
    count: [1, 2],
    empty: 0,
    cats: { valuable: 85, weapon: 15, melee: 4 },
    rarity: { common: 0, uncommon: 0, rare: 55, epic: 37, legendary: 8 },
  },
};
CONTAINERS.stash = {
  name: '藏匿點',
  count: [1, 2],
  empty: 0.1,
  cats: { valuable: 30, material: 22, ammo: 20, med: 16, repair: 6, melee: 3 },
  rarity: { common: 58, uncommon: 30, rare: 10, epic: 2, legendary: 0 },
};
export const GUNBOX_RARITY = {
  forest: { common: 42, uncommon: 38, rare: 15, epic: 4.5, legendary: 0.5 },
  mine: { common: 28, uncommon: 38, rare: 25, epic: 8, legendary: 1 },
  city: { common: 16, uncommon: 34, rare: 32, epic: 14, legendary: 4 },
};
export const FIND_WEAPON_MUL = { forest: 0.6, mine: 1, city: 1.4 };
export const EXTRA_LOOT = {
  crate: [{ id: 'loot_powder', chance: 0.16, n: [1, 2] }],
  stash: [{ id: 'loot_powder', chance: 0.13, n: [1, 2] }],
  gunbox: [{ id: 'loot_powder', chance: 0.52, n: [2, 4] }, { id: 'loot_core', chance: 0.04, n: [1, 1] }, { id: 'pistol_silenced', chance: 0.008, n: [1, 1] }],
  safe: [{ id: 'pistol_silenced', chance: 0.008, n: [1, 1] }],
};
export const SITE_LOOT = {
  bunker: {
    crate: [{ id: 'loot_powder', chance: 1, n: [2, 4] }],
    cabinet: [{ id: 'loot_powder', chance: 1, n: [2, 4] }],
    gunbox: [{ id: 'loot_powder', chance: 1, n: [2, 4] }, { id: 'loot_core', chance: 0.33, n: [1, 1] }],
  },
  magazine: {
    crate: [{ id: 'loot_powder', chance: 1, n: [2, 4] }],
    cabinet: [{ id: 'loot_powder', chance: 1, n: [2, 4] }],
    gunbox: [{ id: 'loot_powder', chance: 1, n: [2, 4] }, { id: 'loot_core', chance: 0.33, n: [1, 1] }],
  },
};
const BANDAGE2 = { id: 'med_bandage', chance: 1, n: [1, 2] };
export const EXTRA_DROPS = {
  scav: [{ id: 'loot_powder', chance: 0.2, n: [1, 1] }, BANDAGE2],
  merc: [{ id: 'loot_powder', chance: 0.65, n: [1, 2] }, { id: 'loot_core', chance: 0.13, n: [1, 1] }, { id: 'pistol_silenced', chance: 0.03, n: [1, 1] }, BANDAGE2],
  boss: [{ id: 'loot_core', chance: 1, n: [1, 1] }, BANDAGE2],
  foreman: [{ id: 'loot_core', chance: 1, n: [1, 1] }, BANDAGE2],
  sniper: [{ id: 'loot_powder', chance: 0.65, n: [1, 2] }, { id: 'loot_core', chance: 0.13, n: [1, 1] }, BANDAGE2],
  sniperboss: [{ id: 'loot_core', chance: 1, n: [1, 1] }, BANDAGE2],
  zombie: [{ id: 'med_bandage', chance: 0.5, n: [1, 1] }],
};
export const AMMO_ROLL = { '308': [4, 12], '12g': [5, 15], bolt: [3, 8], '40mm': [1, 3], default: [10, 30] };
export const NPC_CARRY = {
  count: [0, 2],
  cats: { valuable: 45, material: 25, med: 25, ammo: 5, melee: 3, repair: 2 },
  rarity: { common: 65, uncommon: 28, rare: 6, epic: 1, legendary: 0 },
};
export const CARRY = {
  scav: NPC_CARRY,
  merc: {
    count: [1, 3],
    cats: { valuable: 40, med: 28, ammo: 12, repair: 12, material: 8, throw: 10 },
    rarity: { common: 25, uncommon: 42, rare: 24, epic: 8, legendary: 1 },
  },
  zombie: {
    count: [0, 1],
    cats: { valuable: 65, material: 25, med: 10 },
    rarity: { common: 70, uncommon: 25, rare: 5, epic: 0, legendary: 0 },
  },
};
export const ATT_LOOSE = { gunbox: 0.45, safe: 0.2, cabinet: 0.05 };
export const ATT_FOUND_GUN = 0.2;
export const ATT_NPC = { scav: { chance: 0.05, max: 1 }, merc: { chance: 0.45, max: 2 }, boss: { chance: 0.75, max: 2 }, foreman: { chance: 0.75, max: 2 } };
export const ATT_RARITY = { common: 40, uncommon: 30, rare: 20, epic: 7, legendary: 0 };
export const EXTRA_GEAR = {
  medbox: [{ id: 'med_splint', chance: 0.6, n: [1, 2] }],
  cabinet: [{ id: 'med_splint', chance: 0.18, n: [1, 1] }],
  crate: [{ id: 'med_splint', chance: 0.06, n: [1, 1] }, { id: 'throw_flash', chance: 0.015, n: [1, 1] }, { id: 'throw_molotov', chance: 0.02, n: [1, 1] }],
  stash: [{ id: 'med_splint', chance: 0.12, n: [1, 1] }, { id: 'throw_molotov', chance: 0.03, n: [1, 1] }],
  gunbox: [{ id: 'throw_flash', chance: 0.2, n: [1, 1] }, { id: 'throw_molotov', chance: 0.15, n: [1, 1] }],
};
export const NPC_THROW_MIX = { throw_frag: 0.5, throw_flash: 0.25, throw_molotov: 0.25 };
const one = (id, chance) => ({ id, chance, n: [1, 1] });
export const FIND_LOOT = {
  crate: [one('loot_phone', 0.015)],
  stash: [one('loot_phone', 0.04)],
  cabinet: [one('pistol_45', 0.01), one('loot_phone', 0.06), one('loot_laptop', 0.025), one('loot_jewelry', 0.01), one('loot_luxwatch', 0.005)],
  gunbox: [one('pistol_45', 0.05), one('shotgun_police', 0.04), one('smg_rapid', 0.025), one('rifle_marksman', 0.03), one('launcher_40', 0.015), { id: 'ammo_40mm', chance: 0.08, n: [1, 3] }],
  safe: [
    one('shotgun_police', 0.02), one('smg_rapid', 0.02), one('rifle_marksman', 0.03), one('rifle_mil', 0.015), one('launcher_40', 0.02), { id: 'ammo_40mm', chance: 0.05, n: [1, 3] },
    one('loot_laptop', 0.1), one('loot_jewelry', 0.1), one('loot_luxwatch', 0.1), one('loot_art', 0.03),
  ],
};
const LAUNCHER_SITE = { gunbox: [one('launcher_40', 0.2), { id: 'ammo_40mm', chance: 0.5, n: [2, 4] }] };
export const FIND_SITE = {
  bunker: LAUNCHER_SITE,
  magazine: LAUNCHER_SITE,
  radar: { cabinet: [one('loot_laptop', 0.35)] },
  sanatorium: { cabinet: [one('loot_laptop', 0.2)], safe: [one('loot_art', 0.25)] },
  shrine: { safe: [one('loot_jewelry', 0.2), one('loot_art', 0.15)] },
  visitor: { cabinet: [one('loot_phone', 0.2), one('loot_laptop', 0.15)] },
  school: { cabinet: [one('loot_laptop', 0.2)] },
  house: { cabinet: [one('loot_jewelry', 0.08)] },
  cabin: { cabinet: [one('loot_jewelry', 0.08)] },
  plant: { cabinet: [one('loot_laptop', 0.3)], safe: [one('loot_art', 0.25)] },
  dorm: { cabinet: [one('loot_phone', 0.1)] },
  railoffice: { cabinet: [one('loot_laptop', 0.3)] },
  damhouse: { cabinet: [one('loot_laptop', 0.3)] },
  gunshop: { gunbox: [one('pistol_45', 0.12), one('shotgun_police', 0.06), one('rifle_marksman', 0.04), one('smg_rapid', 0.03), { id: 'ammo_40mm', chance: 0.06, n: [1, 3] }] },
  jewelry: { safe: [one('loot_jewelry', 0.25), one('loot_luxwatch', 0.15), one('loot_art', 0.02)], cabinet: [one('loot_luxwatch', 0.05), one('loot_jewelry', 0.05)] },
  bank: { safe: [one('loot_luxwatch', 0.1), one('loot_jewelry', 0.1), one('loot_art', 0.02)], cabinet: [one('loot_laptop', 0.1)] },
  office: { cabinet: [one('loot_laptop', 0.15), one('loot_phone', 0.1)], safe: [one('loot_laptop', 0.15)] },
  store: { cabinet: [one('loot_phone', 0.08)] },
  apartment: { cabinet: [one('loot_phone', 0.05), one('loot_jewelry', 0.02)] },
  library: { cabinet: [one('loot_laptop', 0.06)] },
  police: { safe: [one('rifle_marksman', 0.05)] },
  tower: { cabinet: [one('loot_laptop', 0.12), one('loot_phone', 0.08)], gunbox: [one('smg_rapid', 0.06), one('rifle_mil', 0.02)] },
  hospital: { medbox: [one('med_splint', 0.2)] },
  mall: { cabinet: [one('loot_phone', 0.1), one('loot_jewelry', 0.03), one('loot_luxwatch', 0.02)], safe: [one('loot_jewelry', 0.15)] },
  teaching: { cabinet: [one('loot_laptop', 0.08)] },
  psych: { medbox: [one('med_splint', 0.15)], cabinet: [one('loot_phone', 0.05)] },
};
export const SITE_REPLACE = {
  police: {
    gunbox: {
      pick: [one('shotgun_police', 0.15), one('pistol_45', 0.15)],
      plain: [one('pistol_service', 1), one('shotgun_pump', 1), one('smg_worn', 1), one('pistol_old', 1)],
      extra: [{ id: 'ammo_9mm', n: [10, 20] }, { id: 'ammo_12g', n: [5, 10] }, { id: 'med_bandage', n: [1, 2] }],
    },
  },
  tower: {
    safe: {
      pick: [one('loot_laptop', 0.15), one('loot_luxwatch', 0.12), one('loot_art', 0.03), one('rifle_mil', 0.03)],
      plain: [{ id: 'loot_coins', n: [2, 6] }, { id: 'loot_cigs', n: [1, 3] }, { id: 'loot_lighter', n: [1, 2] }, { id: 'loot_can', n: [1, 2] }],
      extra: [{ id: 'loot_tape', n: [1, 1] }, { id: 'loot_coins', n: [1, 3] }, { id: 'loot_cigs', n: [1, 2] }],
    },
  },
};
export const MED_LOOT = {
  medbox: [{ id: 'loot_cloth', chance: 0.5, n: [1, 3] }, { id: 'loot_alcohol', chance: 0.4, n: [1, 2] }, one('loot_chem', 0.2)],
  cabinet: [{ id: 'loot_cloth', chance: 0.25, n: [1, 2] }, one('loot_alcohol', 0.12), one('loot_herb', 0.06)],
  crate: [{ id: 'loot_cloth', chance: 0.2, n: [1, 3] }, { id: 'loot_herb', chance: 0.12, n: [1, 2] }],
  stash: [{ id: 'loot_cloth', chance: 0.2, n: [1, 2] }, { id: 'loot_herb', chance: 0.35, n: [1, 3] }],
};
export const MED_SITE = {
  hospital: { medbox: [one('loot_chem', 0.4)], cabinet: [{ id: 'loot_alcohol', chance: 0.3, n: [1, 2] }, one('loot_chem', 0.1)] },
  psych: { medbox: [one('loot_chem', 0.3)] },
  sanatorium: { medbox: [one('loot_chem', 0.3)], cabinet: [one('loot_alcohol', 0.2)] },
};
export const MED_DROPS = {
  scav: [{ id: 'loot_cloth', chance: 0.15, n: [1, 2] }, one('loot_herb', 0.06)],
  merc: [one('loot_alcohol', 0.1), one('loot_chem', 0.12)],
  sniper: [one('loot_alcohol', 0.1), one('loot_chem', 0.12)],
  zombie: [one('loot_cloth', 0.1)],
};
export const FIND_DROPS = {
  scav: [one('loot_phone', 0.03)],
  zombie: [one('loot_phone', 0.06)],
  merc: [one('loot_phone', 0.08), one('loot_laptop', 0.03), one('loot_luxwatch', 0.04)],
  boss: [one('rifle_mil', 0.1), one('loot_luxwatch', 0.25)],
  foreman: [one('rifle_mil', 0.1), one('loot_luxwatch', 0.25)],
  sniper: [one('loot_phone', 0.08), one('loot_laptop', 0.03)],
};
export const SEWER_LOOT = {
  rarity: { common: 8, uncommon: 27, rare: 38, epic: 21, legendary: 6 },
  safe: { common: 0, uncommon: 0, rare: 40, epic: 45, legendary: 15 },
  extra: 1,
  emptyMul: 0.3,
};
export const SEWER_FINDS = {
  gunbox: [{ id: 'bow_steel', chance: 0.06, n: [1, 1] }, { id: 'shotgun_drum', chance: 0.1, n: [1, 1] }, { id: 'smg_sup556', chance: 0.06, n: [1, 1] }, { id: 'sniper_amr', chance: 0.04, n: [1, 1] }, { id: 'ammo_bolt_ap', chance: 0.3, n: [4, 8] }],
  safe: [{ id: 'loot_chip', chance: 0.25, n: [1, 1] }, { id: 'smg_sup556', chance: 0.05, n: [1, 1] }, { id: 'bow_steel', chance: 0.05, n: [1, 1] }],
  crate: [{ id: 'loot_mycel', chance: 0.25, n: [1, 3] }, { id: 'melee_wrench', chance: 0.03, n: [1, 1] }],
  cabinet: [{ id: 'loot_mycel', chance: 0.2, n: [1, 2] }, { id: 'melee_wrench', chance: 0.03, n: [1, 1] }],
  medbox: [{ id: 'loot_mycel', chance: 0.3, n: [1, 2] }],
  warehouse: [{ id: 'loot_chip', chance: 0.2, n: [1, 1] }],
};
export const GOLD_AMMO = ['ammo_9mm_lg', 'ammo_45_lg', 'ammo_12g_lg', 'ammo_556_lg', 'ammo_762_lg', 'ammo_bolt_lg', 'ammo_308_hap'];
export const GOLD_AMMO_N = { ammo_9mm_lg: [10, 20], ammo_45_lg: [8, 16], ammo_12g_lg: [4, 8], ammo_556_lg: [8, 15], ammo_762_lg: [8, 15], ammo_bolt_lg: [3, 6], ammo_308_hap: [4, 8] };
export const GOLD_FINDS = {
  loot: {
    gunbox: [{ id: 'gold_ammo', chance: 0.03 }, { id: 'att_headlamp', chance: 0.03, n: [1, 1] }],
    safe: [{ id: 'gold_ammo', chance: 0.06 }, { id: 'bag_gold', chance: 0.02, n: [1, 1] }],
    cabinet: [{ id: 'att_headlamp', chance: 0.03, n: [1, 1] }],
  },
  sewer: {
    gunbox: [{ id: 'gold_ammo', chance: 0.12 }],
    safe: [{ id: 'gold_ammo', chance: 0.15 }, { id: 'bag_gold', chance: 0.06, n: [1, 1] }],
  },
  boss: [{ id: 'gold_ammo', chance: 0.4 }, { id: 'bag_gold', chance: 0.15, n: [1, 1] }],
  elite: [{ id: 'att_nvg', chance: 0.15, n: [1, 1] }],
};
export const MAP_FINDS = {
  city: { safe: [{ id: 'key_sewer', chance: 0.03, n: [1, 1] }] },
};
export const NEEDLE_MIX = {
  scav: { med_regen: 1 },
  common: { med_regen: 50, med_morphine: 35, med_adrenaline: 15 },
  good: { med_regen: 25, med_morphine: 20, med_adrenaline: 18, med_guard: 17, med_focus: 15, med_undying: 5 },
  boss: { med_regen: 15, med_morphine: 15, med_adrenaline: 15, med_guard: 20, med_focus: 15, med_undying: 20 },
};
const BOSS_NEEDLES = { chance: 1, n: [1, 2], mix: 'boss' };
export const NEEDLE_DROPS = {
  scav: { chance: 0.05, n: [1, 1], mix: 'scav' },
  merc: { chance: 0.6, n: [1, 1], mix: 'common' },
  elite: { chance: 0.85, n: [1, 2], mix: 'good' },
  sniper: { chance: 0.6, n: [1, 1], mix: 'common' },
  boss: BOSS_NEEDLES, foreman: BOSS_NEEDLES, commander: BOSS_NEEDLES, director: BOSS_NEEDLES, mutant: BOSS_NEEDLES, bear: BOSS_NEEDLES, mistman: BOSS_NEEDLES, sniperboss: BOSS_NEEDLES, sewerboss: BOSS_NEEDLES,
};
export const NEEDLE_LOOT = {
  medbox: { chance: 0.25, n: [1, 1], mix: 'common' },
  cabinet: { chance: 0.03, n: [1, 1], mix: 'common' },
  safe: { chance: 0.15, n: [1, 1], mix: 'good' },
};
export const NEEDLE_SITE = {
  hospital: { medbox: { chance: 0.3, n: [1, 1], mix: 'common' } },
  sanatorium: { medbox: { chance: 0.2, n: [1, 1], mix: 'common' } },
};
