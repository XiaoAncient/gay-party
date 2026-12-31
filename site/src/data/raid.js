
export const SPAWNS = [
  { id: 'S1', name: '西北林地', x: 12, y: 14 },
  { id: 'S2', name: '北方林地', x: 178, y: 10 },
  { id: 'S3', name: '東北林地', x: 246, y: 84 },
  { id: 'S4', name: '東側林地', x: 246, y: 128 },
  { id: 'S5', name: '東南林地', x: 240, y: 245 },
  { id: 'S6', name: '南方林地', x: 70, y: 246 },
  { id: 'S7', name: '西南林地', x: 10, y: 246 },
  { id: 'S8', name: '西側林地', x: 8, y: 128 },
];
export const EXTRACTS = [
  { id: 'E1', name: '登山口巴士站', x: 152, y: 251, radius: 3, type: 'always', desc: '常駐。在地圖最南邊。' },
  { id: 'E2', name: '東南檢查哨', x: 251, y: 204, radius: 3, type: 'random', chance: 0.5, desc: '每局 50% 機率開放，開局才知道。' },
  {
    id: 'E3', name: '林業小火車', x: 128, y: 197, radius: 3, type: 'train', windows: [[600, 660], [1200, 1260]],
    desc: '第 10 分鐘和第 20 分鐘火車進站，停 60 秒。進站的汽笛聲全圖都聽得到。',
  },
  {
    id: 'E4', name: '北方流籠', x: 96, y: 13, radius: 2.5, type: 'generator', generator: { x: 97, y: 8 },
    desc: '先在流籠站啟動發電機（按 E），暖機 30 秒後流籠才能用。發電機很吵。',
  },
  { id: 'E5', name: '西邊涵洞', x: 3, y: 182, radius: 2, type: 'always', desc: '常駐，但要穿過黑沼。' },
];
export const RAID_TIME = 25 * 60;
export const EXTRACT_HOLD = 8;
export const GENERATOR_WARMUP = 30;
