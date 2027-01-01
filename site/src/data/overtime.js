
export const OT = {
  chance: 0.02,
  from: 6,
  hpRound: 10,
  dur: 240,
  start: 18,
  bossDelay: 2.5,
  bossHp: 70,
  turn: 0.5,
  value: 87,
  pay: 3,
  leaveT: 1.8,
  zombieCap: 20,
  staff: { first: 1.2, gap: 2.5 },
  gap: [[5.5, 7.5], [3.5, 5]],
  stutter: 0.35,
  fast: 0.8,
  pie: { n: [3, 5], flight: 1.1, r: 1.4, dmg: 45, life: 20, spread: 2.5, near: 0.8 },
  train: { warn: 1.4, run: 0.8, len: 36, half: 1.0, dmg: 90, push: 2.5 },
  crash: { n: [10, 14], warn: 1.3, r: 1.1, dmg: 30, pts: 50, spread: 5 },
  harmony: { dur: 8 },
  meeting: { warn: 1.2, dur: 3, r: 5, pull: 2.2 },
  blame: 0.5,
  blameR: 6,
  rehire: 0.5,
  flee: 2.2,
  lamp: { first: [6, 10], every: [22, 30], grace: 10, rise: 20 },
  cheer: { every: [8, 12], r: 10, dur: 5 },
  shift: 3,
  fine: 4,
  talk: [6, 11],
  boxMul: 3,
};
export const OT_TRAIN = { boss: 6, staff: 0.25, skill: 0.5, count: 0.6, parts: 2, pay: 30, ammo: 30 };
export const OT_STAFF = ['ot_ccw', 'ot_cto', 'ot_maran', 'ot_sch', 'ot_zhu', 'ot_boss'];
export const STAFF_HP = { ot_ccw: 8, ot_cto: 8, ot_maran: 7, ot_sch: 8, ot_zhu: 6, ot_boss: 9 };
export const MARAN_HOP = { name: 'Maran 的嘟嘟嚕', min: 1.2, max: 3.5, windup: 0.18, speed: 10, damage: 14, reach: 0.8, cooldown: 0.25 };
export const LCD = { r: 1.4, dur: 7 };
export const OT_SKILLS = ['pie', 'train', 'crash', 'harmony', 'meeting', 'turn'];
export const OT_MARKS = ['pie', 'crash', 'train', 'meeting'];
export const OT_ENDS = ['pay', 'leave'];
export const STUTTER = { pie: 1, train: 2, crash: 2, harmony: 1, meeting: 0, turn: 3 };
export const OT_FACE = { aiwang: 'aiwang', ot_ccw: 'ccw', ot_cto: 'cto', ot_maran: 'maran', ot_sch: 'sch', ot_zhu: 'zhu', ot_boss: 'boss' };
export function otClock(t) {
  const m = Math.floor((Math.max(0, Math.min(OT.dur, t)) / OT.dur) * 360);
  const h = (OT.start + Math.floor(m / 60)) % 24;
  return `${String(h).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}
export function otValue(hp, max) {
  return Math.max(0, (OT.value * hp) / Math.max(1, max));
}
export function payslip(down, train = false) {
  const pay = train ? OT_TRAIN.pay : OT.pay;
  const rows = [
    ['本薪', pay + 19],
    ['加班費（責任制）', 0],
    ['勞健保', -6],
    ['福委會', -2],
    [down ? '全勤獎金（因為你有請假）' : '全勤獎金（下個月再說）', down ? -10 : 0],
  ];
  const sum = rows.reduce((s, [, n]) => s + n, 0);
  rows.push(['其他扣款（明細不公開）', pay - sum]);
  return { rows, note: '年終：明年營運轉正再發', total: pay, totalText: train ? `實領　零件 ${pay}` : `實領　${pay} 分`, gift: train ? `另外發：每人 ${OT_TRAIN.ammo} 發子彈` : '附贈：大餅一個（看起來很好吃，沒有任何效果）' };
}
