
export const SEWER_ORIGIN = { x: 330, y: 10 };
export const CITY_SPAWNS = [
  { id: 'S1', name: '西北角', x: 8, y: 8 },
  { id: 'S2', name: '北邊空地', x: 60, y: 8 },
  { id: 'S3', name: '東北角', x: 212, y: 10 },
  { id: 'S4', name: '東側倉庫區', x: 212, y: 100 },
  { id: 'S5', name: '東南貨場', x: 213, y: 160 },
  { id: 'S6', name: '南邊河岸', x: 130, y: 197 },
  { id: 'S7', name: '西南角', x: 8, y: 194 },
  { id: 'S8', name: '西側巷子', x: 8, y: 60 },
];
export const CITY_EXTRACTS = [
  { id: 'E1', name: '南邊大橋檢查哨', x: 79.5, y: 215.5, radius: 3, type: 'always', desc: '常駐。在地圖最南邊，要走過大橋。' },
  { id: 'E2', name: '西邊地下道', x: 2.5, y: 129.5, radius: 2, type: 'random', chance: 0.5, desc: '每局 50% 機率開放，開局才知道。在西邊圍牆的缺口。' },
  {
    id: 'E3', name: '河邊的船', x: 196.5, y: 208.5, radius: 2.5, type: 'train', windows: [[540, 600], [1140, 1200]], typeText: '船靠岸時', arrive: '靠岸',
    desc: '第 9 分鐘和第 19 分鐘有船靠岸，停 60 秒。汽笛聲全圖都聽得到。在東南邊的碼頭。',
  },
  { id: 'E4', name: '北邊高架匝道', x: 129.5, y: 2.5, radius: 2.5, type: 'always', desc: '常駐，在地圖最北邊的圍牆缺口。' },
  { id: 'E6', name: '捷運隧道', x: 308.5, y: 141.5, radius: 2.5, type: 'key', key: 'key_subway', desc: '要帶著「捷運隧道鑰匙」才打得開。從捷運站大廳的樓梯下到月台，穿過整條隧道（隧道變異體、霧屍）。' },
  { id: 'E5', name: '公司大樓屋頂', x: 241.5, y: 100.5, radius: 3, type: 'timed', desc: '最後 5 分鐘直升機會來（有人第一次進下水道、時間重新計算的話，照新的時間）。要從公司大樓的大門進去，一路爬樓梯到屋頂（越上面傭兵越多，屋頂有兩個）。' },
  { id: 'E7', name: '下水道排水口', x: SEWER_ORIGIN.x + 116.5, y: SEWER_ORIGIN.y + 32.5, radius: 2.5, type: 'power', via: 'sewer', desc: '要先到抽水站拉電閘（0.60：下水道有電，閘門才會開；抽水站每一局位置不一樣），而且只有城市下水道裡到得了：街上的人孔蓋要「下水道鑰匙」才打得開（傭兵指揮官一定有，保險箱偶爾有）。排水口在下水道的最東邊，旁邊是走私者的倉庫，有菁英傭兵守著。' },
];
