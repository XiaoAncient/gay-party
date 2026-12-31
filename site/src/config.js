
export const VIEW_W = 640;
export const VIEW_H = 360;
export const TILE = 16;
export const SIM_HZ = 60;
export const SIM_DT = 1 / SIM_HZ;
export const DEFAULT_SEED = 7331;
export const MAX_THROWABLES = 40;
export const GAME_VERSION = '1.49.0';
export const PLAYER = {
  hp: 100,
  radius: 0.34,
  speedWalk: 3.2,
  speedSprint: 5.4,
  speedCrouch: 1.6,
  aimSpeedMul: 0.6,
  accel: 14,
  staminaMax: 6,
  staminaRegen: 1.5,
  staminaRegenDelay: 0.8,
  staminaMinToSprint: 1.5,
  interactRange: 1.6,
  meleeSpeedMul: 1.08,
};
export const VISION = {
  coneDeg: 100,
  range: 17,
  aimConeDeg: 55,
  aimRange: 22,
  nearRadius: 1.6,
};
export const NOISE = {
  crouch: 2,
  walk: 8,
  sprint: 20,
  jog: 14,
  bushRustle: 3,
  door: 10,
  reload: 5,
  impact: 6,
  shout: 14,
  meleeHit: 6,
  stride: 1.6,
};
export const NPC = {
  hp: 80,
  radius: 0.34,
  speedWalk: 2.4,
  speedJog: 4.0,
  turnRate: 4.5,
  visionRange: 17,
  coneDeg: 100,
  nearRadius: 1.6,
  reaction: [0.45, 0.8],
  homeRadius: 7,
  hearing: 0.5,
  hearingMax: 28,
};
export const NPC_SKILL = {
  weak: { name: '弱', aimError: 8, opening: 5, react: 1.3, track: 2.5 },
  normal: { name: '普通', aimError: 4.5, opening: 3.5, react: 1, track: 5 },
  strong: { name: '強', aimError: 2.5, opening: 3, react: 0.85, track: 8 },
  elite: { name: '菁英', aimError: 1.2, opening: 2, react: 0.7, track: 14 },
  boss: { name: 'Boss', aimError: 0.6, opening: 1.5, react: 0.6, track: 20 },
  sniper: { name: '狙擊手', aimError: 0.35, opening: 0, react: 0.8, track: 12 },
  ace: { name: '王牌', aimError: 0.15, opening: 0, react: 0.6, track: 24 },
};
export const CAMERA = {
  lookAhead: 0.45,
  maxOffset: 7,
  aimLookAhead: 0.8,
  aimMaxOffset: 11,
  smooth: 9,
};
export const LIGHT = {
  outside: 'rgba(6, 8, 12, 0.74)',
  edgeKeep: 0.55,
  wallLit: 0.72,
  heistOutside: 'rgba(8, 10, 14, 0.5)',
  heistEdge: 0.8,
};
