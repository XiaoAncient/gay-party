// 網頁版用的（tools/webdemo.mjs 做的）
export const START_EVENT = 99;
export const START_BONUS = {"title":"出發之前","text":"水加滿了，煤也鏟好了。司爐問大家：這一趟要多帶什麼上路？只能選一樣。","pick":3,"pickMax":4,"pool":[{"label":"平車上的砲塔","desc":"Lv1 機槍塔，裝好一箱子彈","fx":[["turret",1]]},{"label":"多帶燃料","desc":"燃料 +4","fx":[["fuel",4]]},{"label":"一箱零件","desc":"零件 +25（蓋砲塔、升級、詞條都要用）","fx":[["parts",25]]},{"label":"霰彈槍","desc":"每人一把泵動霰彈槍、12 發鹿彈","fx":[["item","shotgun_pump",1],["item","ammo_12g",12]]},{"label":"急救包","desc":"每人一個急救包","fx":[["item","med_firstaid",1]]},{"label":"鐵路技師","desc":"車上多一個乘客（坐 3 站）：每到一站木板補滿、殭屍拆木板慢一半；燃料多燒兩成","fx":[["passenger","tech",3]]}]};
export const TRAIN_EVENTS = [];
export const QUARREL_EVENT = 98;
