// 網頁版用的（tools/webdemo.mjs 做的）
export const TURRET_FIX = 1000;
export const FLAME_FIX = 1500;
export const FLAME_FUEL = 500;
export const TURRET_MAX_LV = 5;
export const ASYLUM_W = 96;
export const ASYLUM_H = 76;
export const ASYLUM_SPAWNS = [{"id":"S1","x":33,"y":48},{"id":"S2","x":37,"y":48},{"id":"S3","x":33,"y":51},{"id":"S4","x":37,"y":51}];
export const PERKS = {"jug":{"name":"生命上限","price":2500,"color":"#c8402e","short":"命","desc":"生命上限 100 → 250"},"speed":{"name":"換彈快","price":3000,"color":"#3aa860","short":"彈","desc":"換彈時間減半"},"tap":{"name":"射速快","price":2000,"color":"#d89a30","short":"速","desc":"射速快三分之一"},"revive":{"name":"自救","price":500,"coopPrice":1500,"color":"#4a8fd6","short":"救","desc":"單人：倒下時自己站起來（一場最多買 3 次）；合作：扶隊友快一倍。不用電"},"stamina":{"name":"耐力","price":2500,"color":"#d8c84a","short":"耐","desc":"體力 2.5 倍、體力回復快一倍、停下來很快就開始回復、跑得快一點"},"mule":{"name":"多帶一把槍","price":4000,"color":"#4ab89a","short":"三","desc":"可以帶三把槍（第三把背在背上，按 4 和手上那把交換）；倒地第三把槍就不見了"},"phd":{"name":"不怕爆炸","price":2000,"color":"#b05ad8","short":"爆","desc":"自己的手榴彈、榴彈、誘餌娃娃炸不到自己；別的爆炸（爆屍）只扣一半"}};
export const DROP_KINDS = ["ammo","insta","double","nuke","carpenter"];
export const PAP_PRICES = [5000,10000];
export const BOX_SPOTS = [{"area":0,"x":47,"y":39},{"area":1,"x":48,"y":34},{"area":2,"x":51,"y":54},{"area":3,"x":70,"y":35}];
export const BUY_DOORS = [{"id":"A","price":750,"cells":[{"x":34,"y":37},{"x":35,"y":37}],"areas":[0,1]},{"id":"B","price":1000,"cells":[{"x":49,"y":46},{"x":49,"y":47}],"areas":[0,2]},{"id":"C","price":1250,"cells":[{"x":49,"y":27},{"x":49,"y":28}],"areas":[1,3]},{"id":"D","price":1250,"cells":[{"x":60,"y":37},{"x":61,"y":37}],"areas":[2,3]}];
export const PERK_MAX = 4;
export const TRAPS = [{"door":"A","kind":"shock","x":33,"y":37},{"door":"B","kind":"fire","x":49,"y":45},{"door":"C","kind":"shock","x":49,"y":29},{"door":"D","kind":"fire","x":62,"y":37}];
