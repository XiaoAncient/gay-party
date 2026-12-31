// 網頁版用的（tools/webdemo.mjs 做的）
export const TMELEE_FX = {"burn":{"t":3,"dps":0.1,"min":3,"boss":0.5},"slow":{"t":3,"mul":0.6,"boss":0.85},"knockStun":0.3,"weightStun":0.5,"bossKnock":0,"window":1};
export const BOLT_BACK = 0.7;
export const TM_MELEE = {"tap":0.18,"heavyCost":2.2,"heavyWindup":0.6,"heavyRecover":1.35,"chargeMove":0.5,"queue":0.3,"tired":{"slow":1.5,"dmg":0.75,"flinch":0.5},"shove":{"cost":1,"cd":0.55,"windup":0.07,"strike":0.05,"recover":0.28,"arc":150,"reach":1,"push":1.3,"stagger":0.7,"bigPush":0.5,"bigStagger":0.3},"hitstopKill":0.02,"lungeTime":0.1,"killFly":2.2,"getUp":0.45};
export const TMAT_WEIGHT = [["nail",18],["tape",16],["pipe",14],["chain",8],["blade",8],["battery",10],["oil",12],["spike",14]];
export function tmFeelText() {
  throw new Error('網頁版沒有 tmFeelText');
}
export const TMAT_KEYS = ["nail","tape","pipe","chain","blade","battery","oil","spike"];
export const TM_KINDS = ["sweep","thrust","chop","slam","spin","burst"];
export const TM_CLASS_KEYS = ["light","medium","heavy","massive"];
export const TM_SOUNDS = ["blade","stab","chop","wood","blunt","metal","zap","fire"];
