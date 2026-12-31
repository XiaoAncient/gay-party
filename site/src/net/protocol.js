
export const NET_PORT = 8788;
export const THROW_CODES = ['smoke', 'frag', 'flash', 'molotov', 'shell', 'ray', 'decoy'];
export const MAX_PLAYERS = 5;
export const VIEW_RANGE = 42;
export const EVENT_RANGE = 60;
export const HELLO_TIMEOUT = 5;
export const MAX_MSGS_PER_SEC = 150;
export const MSG_BURST = 600;
export const FLOOD_KICK = 2000;
export const JOIN_MIN_LEFT = 60;
export const NEXT_RAID_DELAY = 5;
export const LOBBY_AUTO_START = 5;
export const SILENT_KICK = 15;
export const INPUT_IDLE = 0.25;
export const SNAP_EVERY = 2;
export const MAX_INFLIGHT = 24;
export const EVQ_MAX = 256;
export const HIDDEN_CHARS = /[\p{C}\p{Zl}\p{Zp}]/gu;
export function cleanName(v) {
  if (typeof v !== 'string') return '玩家';
  const s = [...v.replace(HIDDEN_CHARS, '').trim()].slice(0, 12).join('');
  return s || '玩家';
}
export function cleanText(v, max = 64) {
  return typeof v === 'string' ? [...v.replace(HIDDEN_CHARS, '')].slice(0, max).join('') : '';
}
export function cleanCode(v) {
  const s = typeof v === 'string' || typeof v === 'number' ? String(v).replace(/\D/g, '') : '';
  return s.length === 6 ? s : '';
}
const PRESS = ['crouchPressed', 'interactPressed', 'firePressed', 'reloadPressed', 'ammoPressed', 'healPressed', 'placePressed'];
export function mergeInputs(a, b) {
  const out = { ...b };
  for (const k of PRESS) out[k] = a[k] || b[k];
  out.slot = b.slot >= 0 ? b.slot : a.slot;
  out.throw = b.throw ?? a.throw ?? null;
  out.ping = b.ping ?? a.ping ?? null;
  out.actions = [...a.actions, ...b.actions].slice(0, 16);
  return out;
}
export function holdInput(last) {
  const out = { ...last, actions: [], slot: -1, throw: null, ping: null };
  for (const k of PRESS) out[k] = false;
  return out;
}
export function ipLabel(ip) {
  const [a, b] = String(ip).split('.').map(Number);
  if (a === 25) return `${ip}（Hamachi）`;
  if (a === 26) return `${ip}（Radmin VPN）`;
  if (a === 100 && b >= 64 && b <= 127) return `${ip}（Tailscale）`;
  return String(ip);
}
export function r3(v) {
  return Math.round(v * 1000) / 1000;
}
