import { SPAWNS, EXTRACTS, RAID_TIME } from './raid.js';
import { MINE_SPAWNS, MINE_EXTRACTS } from './raid_mine.js';
import { CITY_SPAWNS, CITY_EXTRACTS } from './raid_city.js';
import { ASYLUM_W, ASYLUM_H, ASYLUM_SPAWNS } from './asylum.js';
import { HEIST_LAYOUTS } from './heist.js';
import { TRAIN_MAP_W, TRAIN_MAP_H } from './train.js';
export const MAPS = {
  forest: {
    id: 'forest', name: '霧嵐林場', w: 256, h: 256, spawns: SPAWNS, extracts: EXTRACTS, raidTime: RAID_TIME,
    desc: '山上的林場：溪流把地圖切成兩半，霧神祠的祠主、黑沼的霧中人。',
    notes: ['溪流只有淺灘、吊橋、鐵道橋過得去'],
    scavKeys: ['key_radar', 'key_bunker', 'key_sanatorium'],
    gearMax: 2,
  },
  mine: {
    id: 'mine', name: '黑石礦場', w: 200, h: 200, spawns: MINE_SPAWNS, extracts: MINE_EXTRACTS, raidTime: RAID_TIME,
    desc: '廢棄的礦場山谷：選礦廠的工頭、山上的巨熊、滿是霧屍的坑道。',
    notes: ['東西兩邊是山壁，只有山谷裡走得通', '坑道很窄、很暗，裡面都是霧屍'],
    scavKeys: ['key_magazine', 'key_tunnel'],
  },
  city: {
    id: 'city', name: '市區', w: 220, h: 220, spawns: CITY_SPAWNS, extracts: CITY_EXTRACTS, raidTime: RAID_TIME,
    desc: '被封鎖的城市：最難、好東西最多。棋盤式的大街，到處是廢車和路障；南邊是河。',
    notes: ['大樓（公司大樓、百貨公司、醫院、精神病院、警察局、大學教學大樓）：大門按 E 進去，樓梯按 E 上下樓', '公司大樓屋頂的直升機最後 5 分鐘才來', '南邊的河只有大橋過得去；碼頭的船定時來', '城市下水道：街上的人孔蓋要「下水道鑰匙」（傭兵指揮官一定有）；裡面很暗（要有燈或夜視儀）、好東西很多；排水口要先到抽水站拉電閘才能撤離', '這一局第一次有人進下水道，大家的時間一起重新計算（再 25 分鐘，船、直升機也照新的時間）；一局只算一次'],
    scavKeys: ['key_armory', 'key_pharmacy', 'key_subway'],
    mercGear: { armor: { armor_military: 50, armor_heavy: 35, armor_assault: 15 }, helmet: { helmet_police: 25, helmet_military: 55, helmet_visor: 20 } },
  },
};
MAPS.asylum = {
  id: 'asylum', name: '療養院', w: ASYLUM_W, h: ASYLUM_H, spawns: ASYLUM_SPAWNS, extracts: [], raidTime: Infinity, zombies: true,
  desc: '殭屍模式：山上廢棄的療養院。從大廳開始，殭屍從四面八方的窗戶爬進來。',
  notes: ['窗戶的木板被拆光殭屍就會爬進來：站在窗邊按住 E 釘回去', '牆上的槍、神秘箱、堵住的門都是花分數'],
};
MAPS.heist_jewelry = {
  id: 'heist_jewelry', name: '搶劫：銀樓', w: HEIST_LAYOUTS.heist_jewelry.w, h: HEIST_LAYOUTS.heist_jewelry.h, spawns: [], extracts: [], raidTime: Infinity, heist: true, scavKeys: [],
  desc: '搶劫模式：街角的銀樓。打破珠寶櫃一袋一袋拿，後面房間的保險櫃要鑽開。小地圖、警察來得快，適合 2 個人。',
  notes: ['珠寶櫃按住 E 打破，拿走一袋珠寶', '後面的保險櫃：裝鑽頭鑽開（卡住了要按住 E 修）', '搬 3 袋上車就可以走，搬越多賺越多'],
};
MAPS.heist_bank = {
  id: 'heist_bank', name: '搶劫：銀行', w: HEIST_LAYOUTS.heist_bank.w, h: HEIST_LAYOUTS.heist_bank.h, spawns: [], extracts: [], raidTime: Infinity, heist: true, scavKeys: [],
  desc: '搶劫模式：市區的銀行。經理辦公室拿門禁卡、打開金庫走廊，金庫門要鑽 2 分鐘；裡面是錢袋和很重的金條。',
  notes: ['門禁卡在其中一間經理辦公室（每一局不一樣）', '金庫門：裝鑽頭鑽 2 分鐘，會卡住好幾次（潛入：綁起經理問出金庫密碼，不用鑽）', '金條很重：背著走得慢、不能跑，丟不遠', '搬 4 袋上車就可以走'],
};
MAPS.heist_mall = {
  id: 'heist_mall', name: '搶劫：百貨公司', w: HEIST_LAYOUTS.heist_mall.w, h: HEIST_LAYOUTS.heist_mall.h, spawns: [], extracts: [], raidTime: Infinity, heist: true, scavKeys: [],
  desc: '搶劫模式（0.66）：打烊前的百貨公司。名牌精品的架子一架一袋名牌包、珠寶櫃、後場現金室的保險櫃；保全室的電腦可以讓監視器重播畫面。',
  notes: ['架子按住 E 拿一袋名牌包；珠寶櫃按住 E 打破', '現金室的保險櫃：裝鑽頭鑽 1 分鐘', '搬 5 袋上車就可以走'],
};
MAPS.heist_tower = {
  id: 'heist_tower', name: '搶劫：公司大樓', w: HEIST_LAYOUTS.heist_tower.w, h: HEIST_LAYOUTS.heist_tower.h, spawns: [], extracts: [], raidTime: Infinity, heist: true, scavKeys: [],
  desc: '搶劫模式（0.67）：科技公司的總部。拿門禁卡進機房，伺服器裝駭客程式打開資料室，搬走硬碟；CEO 辦公室還有保險櫃。後面有員工入口。',
  notes: ['門禁卡在保全室、CEO 辦公室或秘書桌（每一局不一樣）', '伺服器：裝駭客程式駭 90 秒（很安靜，會斷線好幾次，按住 E 重新連線）；潛入：綁起 CEO 問出伺服器密碼就不用駭', 'CEO 辦公室的保險櫃：鑽 45 秒', '搬 4 袋上車就可以走'],
};
MAPS.heist_truck = {
  id: 'heist_truck', name: '搶劫：運鈔車', w: HEIST_LAYOUTS.heist_truck.w, h: HEIST_LAYOUTS.heist_truck.h, spawns: [], extracts: [], raidTime: Infinity, heist: true, scavKeys: [],
  desc: '搶劫模式（0.68）：十字路口停了 2～3 台運鈔車，每台旁邊站 2 個保全。鑽開後門，裡面是錢袋，有的還有金條。在街上：路人很多、警察來得快。',
  notes: ['運鈔車幾台、停哪裡、裝什麼每一局不一樣', '後門：裝鑽頭鑽 40 秒（會卡住）；幾台可以一起鑽', '運鈔車旁邊沒戴面具走過去也會被保全懷疑', '搬 4 袋上車就可以走'],
};
MAPS.heist_police = {
  id: 'heist_police', name: '搶劫：警察局', w: HEIST_LAYOUTS.heist_police.w, h: HEIST_LAYOUTS.heist_police.h, spawns: [], extracts: [], raidTime: Infinity, heist: true, scavKeys: [],
  desc: '搶劫模式（0.68）：市區的警察局。門禁卡開證物室，證物櫃一櫃一櫃打開，其中一櫃是值 2 萬的關鍵證物（檔案室的電腦查得到是哪一櫃）；槍械室的武器箱、局長辦公室的保險櫃。值班的是警察：警報響了 12 秒警察就到。',
  notes: ['門禁卡在局長辦公室、更衣室或值班台（每一局不一樣）', '證物櫃按住 E 打開：證物、關鍵證物或空的', '檔案室的電腦按住 E 4 秒：標出關鍵證物在哪一櫃', '武器箱很重：背著走得慢、不能跑', '搬 4 袋上車就可以走'],
};
MAPS.train_station = {
  id: 'train_station', name: '火車：林場站', w: TRAIN_MAP_W, h: TRAIN_MAP_H, spawns: [], extracts: [], raidTime: Infinity, zombies: true, train: true, scavKeys: [],
  desc: '火車模式：火車停在林場站，屍群從月台和田裡圍過來。守住生活車廂和平車，撐過三波。',
  notes: ['窗戶的木板被拆光殭屍就會爬進來：站在窗邊按住 E 釘回去（一片用一塊木板，全隊共用）', '子彈打完就沒了：近戰要用起來', '倒地的隊友按住 E 扶起來（只剩兩成生命）'],
};
export const MAP_IDS = Object.keys(MAPS).filter((id) => !MAPS[id].zombies && !MAPS[id].heist);
export const ZOMBIE_MAP = 'asylum';
export const TRAIN_MAP = 'train_station';
export function mapDef(id) {
  return typeof id === 'string' && Object.hasOwn(MAPS, id) ? MAPS[id] : MAPS.forest;
}
export function cleanMapId(id) {
  return mapDef(id).id;
}
