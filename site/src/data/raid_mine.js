
export const MINE_SPAWNS = [
  { id: 'S1', name: '西北山林', x: 14, y: 40 },
  { id: 'S2', name: '東北山林', x: 188, y: 70 },
  { id: 'S3', name: '東側鐵道邊', x: 192, y: 156 },
  { id: 'S4', name: '東南林地', x: 140, y: 192 },
  { id: 'S5', name: '西南林地', x: 16, y: 186 },
  { id: 'S6', name: '西側山林', x: 14, y: 142 },
];
export const MINE_EXTRACTS = [
  { id: 'E1', name: '礦場南門', x: 100, y: 196, radius: 3, type: 'always', desc: '常駐。在地圖最南邊，大門前面很空曠。' },
  { id: 'E2', name: '水壩頂', x: 150, y: 29, radius: 2, type: 'random', chance: 0.5, desc: '每局 50% 機率開放，開局才知道。在水壩頂的走道上。' },
  {
    id: 'E3', name: '運礦列車', x: 170, y: 120, radius: 3, type: 'train', windows: [[480, 540], [1080, 1140]],
    desc: '第 8 分鐘和第 18 分鐘列車進站，停 60 秒。汽笛聲全圖都聽得到。',
  },
  { id: 'E4', name: '坑道閘門', x: 7.5, y: 103.5, radius: 2, type: 'key', key: 'key_tunnel', desc: '要帶著「坑道閘門鑰匙」才打得開。要先穿過坑道。' },
  { id: 'E5', name: '北方山徑', x: 30, y: 4, radius: 2.5, type: 'always', desc: '常駐，在地圖最北邊，要繞過水庫。' },
];
