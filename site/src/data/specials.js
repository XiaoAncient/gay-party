
export const SPECIALS = {
  dogs: { name: '野狗回合', hint: '野狗直接出現在屋子裡', from: 5 },
  jumper: { name: '跳屍回合', hint: '跳屍從天花板掉下來：看到牠蹲低就往旁邊閃', from: 7, type: 'jumper', inside: true, count: 1.4 },
  crawler: { name: '毒氣回合', hint: '一大群爬屍：死掉會留下一團毒氣，不要站在裡面', from: 7, type: 'crawler', count: 1.2, gas: { r: 1.3, dur: 6, dps: 8 } },
  bloater: { name: '爆屍回合', hint: '全部是爆屍，走得比較快：在遠處打，會連環爆炸', from: 8, type: 'bloater', count: 0.45, speed: 1.35, maxSpeed: 3.2 },
  fog: { name: '濃霧回合', hint: '起霧了：看得到的範圍剩一半，霧裡全是隱形屍', from: 9, type: 'shade', count: 0.8, view: 0.5 },
  silent: { name: '靜音回合', hint: '殭屍看不見，只聽聲音：開槍、跑步會被聽到，蹲著走、用刀比較安全', from: 9 },
  horde: { name: '屍潮回合', hint: '殭屍一直衝進來：撐過 60 秒就好', from: 10, dur: 60, gap: 0.35, hp: 0.8 },
  blackout: { name: '停電回合', hint: '停電了！連 3 回合都沒有電、發電機修不好：能力飲料機、強化台、陷阱都不能用', from: 10, power: true, view: 0.65, rounds: 3 },
};
export const SPECIAL_KINDS = Object.keys(SPECIALS);
export const SILENT = { touch: 2.2, hear: 1, chase: 1.5, near: 9, memory: 8, wander: [3, 6], slow: 0.45 };
