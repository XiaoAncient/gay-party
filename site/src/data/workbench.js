
export const AMMO_RECIPES = {
  ammo_9mm: { n: 20, money: 70, mats: { loot_powder: 1 } },
  ammo_45: { n: 20, money: 110, mats: { loot_powder: 1 } },
  ammo_12g: { n: 20, money: 160, mats: { loot_powder: 1 } },
  ammo_556: { n: 20, money: 200, mats: { loot_powder: 1 } },
  ammo_762: { n: 20, money: 260, mats: { loot_powder: 1 } },
  ammo_308: { n: 10, money: 370, mats: { loot_powder: 1 } },
  ammo_bolt: { n: 10, money: 230, mats: { loot_powder: 1 } },
  ammo_9mm_ap: { n: 10, money: 100, mats: { loot_powder: 2 } },
  ammo_45_ap: { n: 10, money: 160, mats: { loot_powder: 2 } },
  ammo_12g_ap: { n: 10, money: 300, mats: { loot_powder: 2 } },
  ammo_556_ap: { n: 10, money: 370, mats: { loot_powder: 2 } },
  ammo_762_ap: { n: 10, money: 450, mats: { loot_powder: 2 } },
  ammo_308_ap: { n: 5, money: 670, mats: { loot_powder: 2 } },
  ammo_bolt_ap: { n: 5, money: 420, mats: { loot_powder: 2 } },
  ammo_9mm_hap: { n: 10, money: 370, mats: { loot_powder: 3, loot_core: 1 } },
  ammo_45_hap: { n: 10, money: 500, mats: { loot_powder: 3, loot_core: 1 } },
  ammo_12g_hap: { n: 5, money: 630, mats: { loot_powder: 3, loot_core: 1 } },
  ammo_556_hap: { n: 5, money: 760, mats: { loot_powder: 3, loot_core: 1 } },
  ammo_762_hap: { n: 5, money: 880, mats: { loot_powder: 3, loot_core: 1 } },
};
export const BENCH_COST_PER_POINT = { 1: 4, 2: 8, 3: 15, 4: 25, 5: 40, 6: 60 };
export const BENCH_MATERIALS = [
  { maxCls: 2, items: { loot_tape: 1 } },
  { maxCls: 4, items: { loot_tape: 1, loot_screws: 2 } },
  { maxCls: 6, items: { loot_tape: 1, loot_screws: 2, loot_radio: 1 } },
];
export const BENCH_POINTS_PER_SET = 20;
export function benchRepairCost(gear, discount = 0) {
  const points = Math.max(0, Math.ceil(gear.max - gear.dur));
  const sets = Math.ceil(points / BENCH_POINTS_PER_SET);
  const table = BENCH_MATERIALS.find((m) => gear.cls <= m.maxCls) ?? BENCH_MATERIALS[BENCH_MATERIALS.length - 1];
  const materials = {};
  for (const [id, n] of Object.entries(table.items)) if (sets > 0) materials[id] = n * sets;
  return { points, money: Math.round(points * (BENCH_COST_PER_POINT[gear.cls] ?? 60) * (1 - discount)), materials };
}
export const ATT_RECIPES = {
  att_grip: { lv: 2, money: 300, mats: { loot_screws: 3, loot_tape: 1 } },
  att_light: { lv: 2, money: 380, mats: { loot_battery: 2, loot_screws: 2 } },
  att_headlamp: { lv: 2, money: 450, mats: { loot_battery: 2, loot_screws: 2, loot_tape: 1 } },
  att_reddot: { lv: 2, money: 600, mats: { loot_radio: 1, loot_battery: 1 } },
  att_brake: { lv: 2, money: 700, mats: { loot_screws: 5, loot_tape: 1 } },
  att_laser: { lv: 3, money: 1100, mats: { loot_radio: 2, loot_battery: 2 } },
  att_magext: { lv: 3, money: 1000, mats: { loot_screws: 6, loot_tape: 3 } },
  att_scope: { lv: 3, money: 1600, mats: { loot_radio: 2, loot_core: 1 } },
};
export const MED_RECIPES = {
  med_bandage: { lv: 1, n: 2, money: 100, mats: { loot_cloth: 2 } },
  med_splint: { lv: 1, n: 1, money: 60, mats: { loot_cloth: 1, loot_tape: 1 } },
  med_regen: { lv: 2, n: 1, money: 320, mats: { loot_herb: 2, loot_alcohol: 1 } },
  med_morphine: { lv: 2, n: 1, money: 300, mats: { loot_herb: 3 } },
  med_energy: { lv: 2, n: 1, money: 140, mats: { loot_herb: 3 } },
  med_firstaid: { lv: 2, n: 1, money: 360, mats: { med_bandage: 2, loot_alcohol: 1 } },
  med_military: { lv: 3, n: 1, money: 1860, mats: { med_firstaid: 1, loot_chem: 1, loot_alcohol: 1 } },
  med_adrenaline: { lv: 3, n: 1, money: 1280, mats: { loot_chem: 2 } },
  med_guard: { lv: 3, n: 1, money: 950, mats: { loot_chem: 2, loot_alcohol: 1 } },
  med_focus: { lv: 3, n: 1, money: 850, mats: { loot_chem: 1, loot_herb: 3 } },
  med_surgery: { lv: 3, n: 1, money: 2600, mats: { med_military: 1, loot_chem: 2, loot_alcohol: 2 } },
};
export const DISMANTLE_RATE = [0.5, 0.65, 0.8];
export const REPAIR_DISCOUNT = [0, 0.15, 0.3];
export const DISMANTLE = {
  weapon: [['loot_radio', 0.35], ['loot_powder', 0.15], ['loot_tape', 0.2], ['loot_screws', 0.3]],
  melee: [['loot_tape', 0.4], ['loot_screws', 0.6]],
  armor: [['loot_radio', 0.3], ['loot_tape', 0.4], ['loot_screws', 0.3]],
  helmet: [['loot_radio', 0.3], ['loot_tape', 0.35], ['loot_screws', 0.35]],
  backpack: [['loot_hide', 0.5], ['loot_tape', 0.5]],
  ammo: [['loot_powder', 1]],
  attachment: [['loot_radio', 0.4], ['loot_tape', 0.2], ['loot_screws', 0.4]],
};
export const DISMANTLE_ITEMS = {
  loot_camera: [['loot_radio', 0.7], ['loot_battery', 0.3]],
  loot_drive: [['loot_radio', 1]],
  loot_lamp: [['loot_battery', 1]],
  loot_pocketwatch: [['loot_screws', 1]],
  loot_phone: [['loot_radio', 0.6], ['loot_battery', 0.4]],
  loot_laptop: [['loot_radio', 0.7], ['loot_battery', 0.3]],
};
export function benchRepair(gear) {
  gear.dur = gear.max;
}
