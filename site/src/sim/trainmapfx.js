// 網頁版用的（tools/webdemo.mjs 做的）
export function carAlarmHit() {
  throw new Error('網頁版沒有 carAlarmHit');
}
export function mapFxTick() {
  throw new Error('網頁版沒有 mapFxTick');
}
export function carAlarmBlast() {
  throw new Error('網頁版沒有 carAlarmBlast');
}
export function climbTarget() {
  throw new Error('網頁版沒有 climbTarget');
}
export function craneTarget() {
  throw new Error('網頁版沒有 craneTarget');
}
export function startClimb() {
  throw new Error('網頁版沒有 startClimb');
}
export function craneStart() {
  throw new Error('網頁版沒有 craneStart');
}
export function climbTick() {
  throw new Error('網頁版沒有 climbTick');
}
export function cancelClimb() {
  throw new Error('網頁版沒有 cancelClimb');
}
export function setupMapFx() {
  throw new Error('網頁版沒有 setupMapFx');
}
export function setTide() {
  throw new Error('網頁版沒有 setTide');
}
export const MAPFX = {"alarm":{"armed":0.4,"dur":8,"every":0.8,"noise":40},"climb":{"t":0.7},"crane":{"warn":2,"dmg":500,"hurt":60,"w":3,"h":2},"tide":{"low":60,"rise":9,"high":40,"fall":9,"rows":3}};
