
export const GROUPS = [
  ['移動', [
    ['fwd', '往前', 'KeyW'], ['back', '往後', 'KeyS'], ['left', '往左', 'KeyA'], ['right', '往右', 'KeyD'],
    ['sprint', '跑', 'ShiftLeft'], ['crouch', '蹲', 'KeyC'], ['prone', '趴', 'KeyZ'], ['jump', '跳、翻過去', 'Space'],
    ['leanL', '往左探頭', 'KeyQ'], ['leanR', '往右探頭', 'KeyE'],
  ]],
  ['戰鬥', [
    ['fire', '開槍、揮刀', 'Mouse0'], ['aim', '瞄準、收回投擲物', 'Mouse2'], ['reload', '換彈', 'KeyR'], ['ammo', '換子彈種類', 'KeyT'],
    ['slot1', '主武器', 'Digit1'], ['slot2', '副武器', 'Digit2'], ['slot3', '近戰武器', 'Digit3'], ['look', '檢視手上的武器', 'KeyY'],
    ['frag', '手榴彈', 'KeyG'], ['flash', '閃光彈（殭屍模式：誘餌娃娃）', 'KeyV'], ['molotov', '汽油彈', 'KeyX'], ['smoke', '煙霧彈（殭屍模式：放塔、收塔）', 'KeyB'],
  ]],
  ['其他', [
    ['use', '開門、搜東西、互動', 'KeyF'], ['bag', '背包', 'Tab'], ['lamp', '開關燈', 'KeyL'], ['heal', '快速治療', 'KeyH'], ['ping', '標記', 'Mouse1'],
    ['quick4', '快捷欄 1（殭屍模式：第三把槍）', 'Digit4'], ['quick5', '快捷欄 2', 'Digit5'], ['quick6', '快捷欄 3', 'Digit6'], ['quick7', '快捷欄 4', 'Digit7'], ['quick8', '快捷欄 5', 'Digit8'],
    ['guide', '收起新手指引', 'KeyO'], ['panel', '測試房間的面板', 'KeyP'],
  ]],
];
const ACTIONS = GROUPS.flatMap(([, list]) => list);
export const DEFAULTS = Object.fromEntries(ACTIONS.map(([id, , code]) => [id, code]));
export const labelOf = (id) => ACTIONS.find(([k]) => k === id)?.[1] ?? '';
const HOME_OF = Object.fromEntries(ACTIONS.map(([id, , code]) => [code, id]));
let binds = { ...DEFAULTS };
let ver = 0;
export const keysVer = () => ver;
export const same = (code) => (code === 'ShiftRight' ? 'ShiftLeft' : code);
const KEY = /^(Key[A-Z]|Digit\d|Numpad\w{1,10}|Arrow(Up|Down|Left|Right)|ShiftLeft|Space|Tab|Enter|Backspace|CapsLock|Backquote|Minus|Equal|BracketLeft|BracketRight|Backslash|Semicolon|Quote|Comma|Period|Slash|Insert|Delete|Home|End|PageUp|PageDown|IntlBackslash|Mouse[0-4])$/;
export function noGood(code) {
  if (KEY.test(same(code))) return null;
  if (/^(Control|Alt|Meta|OS)/.test(code)) return 'Ctrl、Alt、Windows 鍵不能用：和別的鍵一起按會關掉網頁（例如 Ctrl＋W）';
  if (/^F\d+$/.test(code)) return 'F1～F12 不能用：瀏覽器自己要用（例如 F5 重新整理）';
  return '這個鍵不能用，換一個';
}
const NAMES = {
  Space: '空白鍵', ShiftLeft: 'Shift', CapsLock: 'Caps', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '左中括號', BracketRight: '右中括號', Backslash: '\\', IntlBackslash: '\\', Semicolon: ';', Quote: "'",
  Comma: ',', Period: '.', Slash: '/', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', PageUp: 'PgUp', PageDown: 'PgDn',
  Mouse0: '左鍵', Mouse1: '中鍵', Mouse2: '右鍵', Mouse3: '側鍵 1', Mouse4: '側鍵 2',
  NumpadAdd: '數字鍵 +', NumpadSubtract: '數字鍵 -', NumpadMultiply: '數字鍵 *', NumpadDivide: '數字鍵 /', NumpadDecimal: '數字鍵 .', NumpadEnter: '數字鍵 Enter',
};
export const nameOfCode = (code) => NAMES[code] ?? code.replace(/^(Key|Digit)/, '').replace(/^Numpad/, '數字鍵 ');
export const codeOf = (id) => binds[id];
export const keyOf = (id) => nameOfCode(binds[id]);
export const actionOf = (code) => ACTIONS.find(([id]) => binds[id] === same(code))?.[0];
export const changed = () => Object.fromEntries(Object.entries(binds).filter(([id, code]) => code !== DEFAULTS[id]));
export function setBinds(saved) {
  const next = { ...DEFAULTS };
  for (const id of Object.keys(DEFAULTS)) if (typeof saved?.[id] === 'string' && same(saved[id]) === saved[id] && !noGood(saved[id])) next[id] = saved[id];
  binds = new Set(Object.values(next)).size === ACTIONS.length ? next : { ...DEFAULTS };
  ver++;
}
export function rebind(id, raw) {
  const code = same(raw);
  const bad = noGood(code);
  if (bad) return { bad };
  const other = actionOf(code);
  if (other === id) return {};
  if (other) binds[other] = binds[id];
  binds[id] = code;
  ver++;
  return { swap: other };
}
const WORD = /\{(\w+)\}|4～8|空白鍵|Shift(?!＋[左右點拖])|(?<![A-Za-z])Tab(?![A-Za-z])|\[[1-8]\]|(?<=按 )[1-8](?= )|(?<![A-Za-z0-9])[A-Z](?![A-Za-z0-9胖])/g;
const QUICK = ['quick4', 'quick5', 'quick6', 'quick7', 'quick8'];
export const quickKeys = () => (QUICK.every((id) => binds[id] === DEFAULTS[id]) ? '4～8' : QUICK.map(keyOf).join('、'));
function swapWord(m, id) {
  if (id) return DEFAULTS[id] ? keyOf(id) : m;
  if (m === '4～8') return quickKeys();
  const d = /^\[?([1-8])\]?$/.exec(m)?.[1];
  const act = d ? HOME_OF[`Digit${d}`] : HOME_OF[{ 空白鍵: 'Space', Shift: 'ShiftLeft', Tab: 'Tab' }[m] ?? `Key${m}`];
  return act ? (m[0] === '[' ? `[${keyOf(act)}]` : keyOf(act)) : m;
}
export function K(s, ...vals) {
  if (typeof s === 'string') return s.replace(WORD, swapWord);
  return s.reduce((out, part, i) => out + (i ? String(vals[i - 1]) : '') + part.replace(WORD, swapWord), '');
}
export const pressed = (s) => s.replace(/按 (?:[A-Z]|Tab)(?![A-Za-z])|快捷欄 4～8/g, (m) => K(m));
export const capped = (s) => s.replace(/\[[^\]]+\]/g, (m) => K(m));
