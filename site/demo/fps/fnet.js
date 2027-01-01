
import { NetClient, applyMapChanges, cleanRooms, createMirror, queryServer, resetRoom } from '../../src/net/client.js';
import { JOIN_MIN_LEFT, cleanCode, cleanName, ipLabel } from '../../src/net/protocol.js';
import { GAME_VERSION } from '../../src/config.js';
import { MAPS, ZOMBIE_MAP } from '../../src/data/maps.js';
import { NET, PLACES } from './fdata.js';
import { Mirror } from './fmirror.js';
import { Pals } from './fpals.js';
import { stackCity } from './fstack.js';
import { Caller, cleanRoomCode } from './frtc.js';
import { INNER, Room, makeInvite } from './froom.js';
export { chaseCam } from './fpals.js';
const KEY = 'fpsNet1';
const HOST = /^[A-Za-z0-9.-]{1,253}$/;
const MAX_SERVERS = 20;
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export class FpsClient extends NetClient {
  constructor({ tune, port = NET.port, room = PLACES[0], link = null, probe = null, ...opt }) {
    super({ ...opt, port, room });
    this.link = link;
    this.probe = probe;
    this.tune = tune;
    this.mirror = null;
  }
  connect() {
    if (this.link) this.wire(this.link());
    else super.connect();
    const { ws } = this;
    if (!ws) return;
    ws.onopen = () => ws.send(JSON.stringify({
      t: 'hello', v: GAME_VERSION, fv: NET.ver, code: this.code, name: this.name, loadout: this.loadout, upgrades: this.upgrades, room: this.room,
      ...(this.squad ? { squad: true } : {}), ...(this.hostKey ? { hostKey: this.hostKey } : {}), ...(this.rejoin ? { rejoin: this.rejoin } : {}),
    }));
  }
  wire(ws) {
    this.ws = ws;
    this.ping = setInterval(() => {
      if (ws.readyState === 1 && (this.world || this.lobby)) ws.send(JSON.stringify({ t: 'p', a: this.sn }));
    }, 1000);
    ws.onmessage = (m) => {
      let msg = null;
      try {
        msg = JSON.parse(m.data);
        if (msg && typeof msg === 'object') this.handle(msg);
      } catch (err) {
        console.error('連線資料有問題，已忽略', err);
      }
    };
    ws.onclose = async () => {
      if (!this.world || this.ended) return this.finish('failed');
      this.onDrop?.();
      const why = await this.probe?.();
      this.finish(why === 'gone' ? 'host' : 'lost');
    };
  }
  handle(msg) {
    if (msg.t === 'w') {
      if (this.world || !Number.isInteger(msg.id) || !Number.isInteger(msg.seed)) return;
      const w = stackCity(createMirror(msg.seed, msg.id, this.room));
      w.time = Number.isFinite(msg.time) ? msg.time : 0;
      w.tick = Number.isInteger(msg.tick) ? msg.tick : 0;
      w.coop = true;
      w.raidNo = Number.isInteger(msg.raid) ? msg.raid : 0;
      w.rejoinKey = typeof msg.rj === 'string' && /^[0-9a-f]{32}$/.test(msg.rj) ? msg.rj : null;
      if (Array.isArray(msg.map)) applyMapChanges(w, msg.map, 1 << 16);
      w.since = w.time;
      this.world = w;
      this.mirror = new Mirror(w, msg.seed, this.tune, (c) => this.sendInput(c));
      this.onWelcome?.(w);
    } else if (msg.t === 's') {
      if (!this.mirror) return;
      this.mirror.receive(msg);
      this.gotSnapshot(msg);
    } else super.handle(msg);
  }
}
export function cleanNet(v) {
  const o = v && typeof v === 'object' ? v : {};
  const servers = [];
  for (const s of Array.isArray(o.servers) ? o.servers : []) {
    if (!s || typeof s.host !== 'string' || !HOST.test(s.host) || !cleanCode(s.code)) continue;
    if (!servers.some((q) => q.host === s.host && q.code === cleanCode(s.code))) servers.push({ host: s.host, code: cleanCode(s.code) });
  }
  return { name: typeof o.name === 'string' && o.name.trim() ? cleanName(o.name) : '', servers: servers.slice(0, MAX_SERVERS) };
}
export function statusOf(st, now = Date.now(), room = PLACES[0]) {
  if (!st) return { text: '查詢中…', open: false };
  if (st.error) return { text: st.error, open: false };
  const r = st.rooms?.find((q) => q.id === room);
  if (!r) return { text: `這台沒有第一人稱的${MAPS[room].name}`, open: false };
  const left = Math.max(0, r.left - (now - (st.at ?? now)) / 1000);
  const full = r.players + r.lobby >= r.max;
  const who = `${r.players}／${r.max} 人${r.lobby ? `　組隊房間 ${r.lobby} 人` : ''}`;
  if (full) return { text: `滿了　${who}`, open: false, left };
  if (left < JOIN_MIN_LEFT) return { text: `這一局快結束了，${Math.ceil(left) + 5} 秒後開新的一局　${who}`, open: false, squad: true, left };
  return { text: `這一局還剩 ${clock(left)}　${who}`, open: true, squad: true, left };
}
export function hordeStatus(st) {
  const r = st?.rooms?.find((q) => q.id === ZOMBIE_MAP);
  if (!r) return { text: '', open: false };
  const who = `${r.players}／${r.max} 人`;
  if (r.players >= r.max) return { text: `殭屍模式：滿了　${who}`, open: false };
  if (r.phase === 'lobby') return { text: r.players ? `殭屍模式：房間裡有 ${who}，還沒開始` : `殭屍模式：沒有人在玩（最多 ${r.max} 人）`, open: true };
  return { text: `殭屍模式：正在玩${r.zr > 0 ? `第 ${r.zr} 回合` : ''}　${who}（可以直接加入）`, open: true };
}
async function api(path, body) {
  const res = await fetch(path, body === undefined ? undefined : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const o = await res.json();
  if (!res.ok) throw new Error(o.error || '沒有回應');
  return o;
}
const el = (tag, cls = '', text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text });
const button = (text, fn, cls = '') => {
  const b = el('button', cls, text);
  b.type = 'button';
  b.addEventListener('click', fn);
  return b;
};
export class Online {
  constructor(box, game) {
    this.box = box;
    this.game = game;
    let old = null;
    try {
      old = JSON.parse(game.storage?.getItem(KEY));
    } catch {
    }
    this.set = cleanNet(old);
    this.c = null;
    this.hosting = null;
    this.status = new Map();
    this.ticket = null;
    this.lobby = null;
    this.asked = 0;
    this.pals = new Pals(document.getElementById('hud'));
    this.build();
  }
  save() {
    try {
      this.game.storage?.setItem(KEY, JSON.stringify(this.set));
    } catch {
    }
  }
  build() {
    const field = (id, name, more) => {
      const label = el('label', '', name);
      const input = Object.assign(el('input'), { id, autocomplete: 'off', spellcheck: false, ...more });
      label.append(input);
      return [label, input];
    };
    const [nameRow, name] = field('netname', '你的名字', { maxLength: 12, placeholder: '玩家', value: this.set.name });
    name.addEventListener('change', () => {
      this.set.name = name.value.trim() ? cleanName(name.value) : '';
      name.value = this.set.name;
      this.save();
    });
    this.name = name;
    this.list = el('div', 'servers');
    const addRow = el('form', 'add');
    addRow.append(...this.form(field));
    addRow.addEventListener('submit', (e) => {
      e.preventDefault();
      this.add();
    });
    this.msg = el('p', 'netmsg');
    this.msg.setAttribute('role', 'status');
    this.room = el('div', 'squad');
    this.room.hidden = true;
    this.mine = el('div', 'mine');
    this.rest = el('div');
    this.rest.append(nameRow, this.list, addRow, this.mine);
    this.box.append(
      el('h3', '', '和朋友一起玩'),
      el('p', '', this.intro()),
      this.rest, this.room, this.msg,
    );
    this.box.hidden = false;
    this.box.addEventListener('pointerdown', () => (this.held = true));
    for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => this.held && setTimeout(() => {
      this.held = false;
      this.render();
    }));
  }
  intro() {
    return '最多 5 個人，大家都是隊友，只打電腦敵人，打不到自己人。連線中遊戲不會暫停。\n殭屍模式最多 4 個人：死了下一回合會回來，全部倒下才結束。';
  }
  form(field) {
    const [ipRow, ip] = field('netip', '朋友的 IP', { maxLength: 253, placeholder: '192.168.1.23' });
    const [codeRow, code] = field('netcode', '房號', { maxLength: 10, placeholder: '6 位數字', inputMode: 'numeric' });
    this.ip = ip;
    this.code = code;
    return [ipRow, codeRow, Object.assign(button('加入清單', () => {}, 'small'), { type: 'submit' })];
  }
  title(s, st) {
    return s.own ? '這台電腦的伺服器' : `${st?.name ? `${st.name}　` : ''}${ipLabel(s.host)}　房號 ${s.code}`;
  }
  forget(s) {
    this.set.servers = this.set.servers.filter((q) => q.host !== s.host || q.code !== s.code);
    this.save();
  }
  query(s) {
    return queryServer(s.host, NET.port, s.code);
  }
  reset(s, room) {
    return resetRoom(s.host, NET.port, s.code, room);
  }
  wiring(s) {
    return { host: s.host, code: s.code, hostKey: s.own ? this.hosting?.hostKey : undefined };
  }
  failText() {
    return '連不上：請確認 IP、房號、對方有沒有開伺服器，以及防火牆';
  }
  hostNote(s) {
    return s.own && this.hosting ? `房號 ${this.hosting.code}　IP ${this.hosting.ips.join(' 或 ')}` : '';
  }
  mineKey() {
    return this.hosting;
  }
  say(text, bad = false) {
    this.msg.textContent = text;
    this.msg.classList.toggle('bad', bad);
  }
  servers() {
    const own = this.hosting ? [{ host: '127.0.0.1', code: this.hosting.code, own: true }] : [];
    return [...own, ...this.set.servers];
  }
  add() {
    const host = this.ip.value.trim();
    const code = cleanCode(this.code.value);
    if (!HOST.test(host)) return this.say('請輸入伺服器的 IP（例如 192.168.1.23）', true);
    if (!code) return this.say('房號是 6 位數字', true);
    if (!this.set.servers.some((s) => s.host === host && s.code === code)) this.set.servers = [...this.set.servers, { host, code }].slice(-MAX_SERVERS);
    this.save();
    this.ip.value = this.code.value = '';
    this.say('');
    this.refresh();
  }
  async open() {
    this.say('');
    this.render();
    clearInterval(this.timer);
    this.timer = setInterval(() => (this.asked = (this.asked + 1) % 10) ? this.render() : this.refresh(), 1000);
    await this.check();
    this.refresh();
  }
  async check() {
    try {
      const info = await api('/api/fps/host');
      this.hosting = info.running ? info : null;
    } catch {
      this.hosting = null;
    }
  }
  close() {
    clearInterval(this.timer);
    clearTimeout(this.again);
    if (this.c && !this.c.world) this.leave();
  }
  refresh() {
    this.asked = 0;
    this.render();
    for (const s of this.servers()) {
      const k = `${s.host}|${s.code}`;
      this.query(s).then((r) => {
        this.status.set(k, { ...r, at: Date.now() });
        this.render();
      });
    }
  }
  render() {
    if (this.held) return;
    const busy = Boolean(this.c);
    const place = this.game.place();
    const say = [place, this.lobby ? JSON.stringify(this.lobby) : '', busy, JSON.stringify(this.mineKey()), this.ticket?.key, ...this.servers().map((s) => `${s.host}|${s.code}|${JSON.stringify([statusOf(this.status.get(`${s.host}|${s.code}`)), hordeStatus(this.status.get(`${s.host}|${s.code}`))])}`)].join('\n');
    if (say === this.shown) return;
    this.shown = say;
    this.rest.hidden = Boolean(this.lobby);
    this.room.hidden = !this.lobby;
    if (this.lobby) return this.renderLobby(this.lobby);
    const on = (b, ok) => Object.assign(b, { disabled: !ok || busy });
    this.list.replaceChildren(...this.servers().map((s) => {
      const st = this.status.get(`${s.host}|${s.code}`);
      const now = statusOf(st, Date.now(), place);
      const raid = st?.rooms?.find((r) => r.id === place)?.raid;
      const row = el('div', 'server');
      const horde = hordeStatus(st);
      const head = el('div', 'head', this.title(s, st));
      const btns = el('div', 'btns');
      if (this.ticket && this.ticket.host === s.host && this.ticket.code === s.code && this.ticket.room === place && this.ticket.raid === raid && now.left >= JOIN_MIN_LEFT) btns.append(on(button('回到隊伍', () => this.join(s, { back: true }), 'go'), true));
      btns.append(
        on(button('直接進去', () => this.join(s), 'go'), now.open),
        on(button('組隊一起進去', () => this.join(s, { squad: true })), now.squad),
        on(button('重置時間', async () => {
          this.say('重置中…');
          const r = await this.reset(s, place);
          this.say(r.text || (r.ok ? '重新開始了' : '沒有成功'), !r.ok);
          this.refresh();
        }, 'small'), now.squad),
        on(button('殭屍模式', () => this.join(s, { room: ZOMBIE_MAP })), horde.open),
      );
      if (!s.own) btns.append(on(button('刪除', () => {
        this.forget(s);
        this.render();
      }, 'small'), true));
      row.append(head, el('div', 'state', [now.text, horde.text].filter(Boolean).join('\n')), btns);
      return row;
    }));
    this.mine.replaceChildren(...this.mineParts(on));
  }
  mineParts(on) {
    const h = this.hosting;
    return h ? [
      el('p', '', `伺服器開著。叫朋友輸入　房號 ${h.code}　IP ${h.ips.map(ipLabel).join(' 或 ') || '（找不到這台電腦的區網 IP）'}${h.locked ? '\n有人一直猜房號，已經不讓新的人加入：請停止再重開' : ''}`),
      button('複製給朋友', async (e) => {
        const text = `霧嵐林場第一人稱　IP ${h.ips.join(' 或 ')}　房號 ${h.code}`;
        await navigator.clipboard.writeText(text).then(() => (e.target.textContent = '複製好了'), () => this.say(text));
      }, 'small'),
      on(button('停止伺服器', () => this.host(false), 'small'), true),
    ] : [on(button('在這台電腦開伺服器', () => this.host(true), 'small'), true)];
  }
  async host(on) {
    this.say(on ? '開伺服器…' : '停止中…');
    try {
      const info = await api(on ? '/api/fps/host' : '/api/fps/host/stop', {});
      this.hosting = info.running ? info : null;
      this.say(on ? 'Windows 問要不要允許 Node.js 連線的時候，請選「私人網路」允許。關掉黑色視窗，伺服器就會停。' : '');
    } catch (err) {
      this.say(`伺服器開不起來：${err.message}`, true);
    }
    this.refresh();
  }
  join(s, { squad = false, back = false, room = this.game.place() } = {}) {
    if (this.c) return;
    const key = back && this.ticket?.host === s.host && this.ticket.code === s.code ? this.ticket.key : null;
    if (back && !key) return this.say('回不了隊伍：這一局的隊伍已經不在了', true);
    const horde = room === ZOMBIE_MAP;
    const { loadout, upgrades } = horde ? {} : this.game.gear();
    this.at = { s, room };
    const c = new FpsClient({ tune: this.game.tune, room, name: this.set.name || '玩家', loadout, upgrades, ...this.wiring(s), squad, rejoin: key });
    this.c = c;
    this.say('連線中…');
    this.render();
    c.onReject = (text) => {
      if (key && text.startsWith('回不了隊伍')) this.ticket = null;
    };
    c.onDrop = () => this.game.dropped?.();
    c.onLobby = (l) => {
      if (this.c !== c) return;
      if (!this.lobby) this.say('');
      this.lobby = l;
      this.render();
    };
    c.onWelcome = (w) => {
      if (this.c !== c) return c.leave();
      this.lobby = null;
      this.say('');
      clearInterval(this.timer);
      if (w.rejoinKey && !horde) this.ticket = { host: s.host, code: s.code, room, raid: w.raidNo, key: w.rejoinKey };
      w.hostNote = this.hostNote(s);
      this.game.enter(c, { back: Boolean(key) });
    };
    c.onEnd = ({ reason, rejected, insBack }) => {
      if (this.c !== c) return;
      this.c = null;
      this.lobby = null;
      if (!c.world && horde && /這一場結束了/.test(rejected ?? '')) {
        this.say('上一場剛結束，等一下就好…');
        this.again = setTimeout(() => this.join(s, { room }), 1500);
        return this.render();
      }
      if (c.world) return this.game.ended(c, { reason, insBack, res: c.endRes ?? null });
      this.say(rejected || (reason === 'failed' ? this.failText(s) : '連線中斷'), true);
      this.refresh();
    };
    c.connect();
  }
  leave() {
    const { c } = this;
    this.c = null;
    this.lobby = null;
    clearInterval(c?.ping);
    c?.leave();
    this.say('');
    this.render();
  }
  renderLobby(l) {
    const me = l.players.find((q) => q.you);
    const list = el('ul');
    for (const q of l.players) list.append(el('li', q.ready || (l.lead && q.host) ? 'ready' : '', `${q.name}${q.you ? '（你）' : ''}　${l.lead && q.host ? '隊長' : q.ready ? '準備好了' : '還沒準備'}`));
    const btns = el('div', 'btns');
    if (l.lead && l.isHost) btns.append(Object.assign(button('大家一起進去', () => this.c?.start(), 'go'), { disabled: !l.canStart }));
    else btns.append(button(me?.ready ? '取消準備' : '準備好了', () => this.c?.setReady(!me?.ready), 'go'));
    btns.append(button('離開房間', () => {
      this.leave();
      this.refresh();
    }));
    const wait = l.countdown ? `${l.countdown} 秒後開始` : l.late ? '這一局快結束了，等下一局才能進去' : l.isHost ? (l.canStart ? '大家都準備好了' : '等大家按「準備好了」') : '等隊長按開始';
    const title = this.c?.room === ZOMBIE_MAP ? '殭屍模式的房間　死了下一回合會回來，全部倒下就結束' : `組隊房間　${MAPS[this.c?.room]?.name ?? ''}　這一局還剩 ${clock(l.left)}`;
    this.room.replaceChildren(el('h4', '', title), list, el('p', '', `${wait}。關掉這個畫面就會離開房間。`), btns);
  }
}
function ask(link, msg, timeout = 25000) {
  return new Promise((resolve) => {
    const finish = (v) => {
      clearTimeout(timer);
      resolve(v);
      link.close();
    };
    const timer = setTimeout(() => finish(null), timeout);
    link.onopen = () => link.send(JSON.stringify({ v: GAME_VERSION, code: INNER, ...msg }));
    link.onclose = () => finish(null);
    link.onmessage = (m) => {
      try {
        finish(JSON.parse(m.data));
      } catch {
        finish(null);
      }
    };
  });
}
const WHY = {
  none: '找不到這個房間：請確認房號，還有房主的網頁有沒有開著',
  far: '找到房主了，但是兩邊的網路連不起來。換一個網路（例如手機分享的）再試試',
  down: '連不到配對服務：請確認網路，或過一下再試',
};
export class RoomOnline extends Online {
  constructor(box, game, opt = {}) {
    super(box, game);
    this.opt = opt;
    this.callers = new Map();
    this.invite = cleanRoomCode(new URLSearchParams(location.hash.slice(1)).get('room') ?? '');
    if (this.invite) this.addRoom(this.invite);
    addEventListener('hashchange', () => {
      const code = cleanRoomCode(new URLSearchParams(location.hash.slice(1)).get('room') ?? '');
      if (code) this.addRoom(code);
      this.refresh();
    });
    addEventListener('pagehide', () => this.own?.stop(true));
    addEventListener('beforeunload', (e) => this.own?.friends && e.preventDefault());
  }
  build() {
    this.rooms = [];
    super.build();
    this.list.before(this.mine);
  }
  intro() {
    return '最多 5 個人，大家都是隊友，只打電腦敵人，打不到自己人。連線中遊戲不會暫停。\n一個人開房間，把房號或邀請連結傳給朋友。\n殭屍模式最多 4 個人：死了下一回合會回來，全部倒下才結束。';
  }
  form(field) {
    const [codeRow, code] = field('netcode', '朋友的房號', { maxLength: 12, placeholder: '6 個字，例如 K7M2QP' });
    this.code = code;
    return [codeRow, Object.assign(button('加入清單', () => {}, 'small'), { type: 'submit' })];
  }
  add() {
    const code = cleanRoomCode(this.code.value);
    if (!code) return this.say('房號是 6 個英文字母和數字', true);
    this.code.value = '';
    this.say('');
    this.addRoom(code);
    this.refresh();
  }
  addRoom(code) {
    if (code !== this.own?.code && !this.rooms.includes(code)) this.rooms = [...this.rooms, code].slice(-MAX_SERVERS);
  }
  get own() {
    return this.hosting;
  }
  servers() {
    const { own } = this;
    return [...(own ? [{ host: 'room', code: own.code, own: true }] : []), ...this.rooms.filter((c) => c !== own?.code).map((code) => ({ host: 'room', code }))];
  }
  title(s, st) {
    return s.own ? '你開的房間' : `${st?.name ? `${st.name}　` : ''}房號 ${s.code}`;
  }
  forget(s) {
    this.rooms = this.rooms.filter((c) => c !== s.code);
    this.callers.get(s.code)?.stop();
    this.callers.delete(s.code);
  }
  caller(code) {
    return this.callers.get(code) ?? this.callers.set(code, new Caller(code, this.opt)).get(code);
  }
  link(s) {
    return s.own ? this.own.open() : this.caller(s.code).open();
  }
  async query(s) {
    const r = await ask(this.link(s), { t: 'info' });
    if (r?.t === 'i' && Array.isArray(r.rooms)) return { name: cleanName(r.name), rooms: cleanRooms(r.rooms) };
    if (r?.t === 'x') return { error: String(r.text).slice(0, 60) };
    return { error: WHY[this.callers.get(s.code)?.why] ?? '房間沒有回應' };
  }
  async reset(s, room) {
    const r = await ask(this.link(s), { t: 'reset', room });
    return { ok: r?.ok === true, text: typeof r?.text === 'string' ? r.text.slice(0, 60) : '房間沒有回應' };
  }
  wiring(s) {
    return { host: 'room', code: INNER, link: () => this.link(s), probe: s.own ? async () => 'gone' : () => this.caller(s.code).probe() };
  }
  failText(s) {
    return WHY[this.callers.get(s.code)?.why] ?? '連線中斷';
  }
  async check() {}
  hostNote() {
    return this.own ? `你是房主，房號 ${this.own.code}。關掉這個網頁，大家的這一局就結束了。` : '';
  }
  mineParts(on) {
    const { own } = this;
    if (!own) return [on(button(this.opening ? '開房間中…' : '開房間', () => this.host(true)), !this.opening)];
    return [
      el('p', '', `房間開著，房號 ${own.code}${own.friends ? `　有 ${own.friends} 個朋友連著` : ''}\n這個網頁要一直開著：關掉或重新整理，房間就沒了，大家算撤離成功。${own.online ? '' : '\n和配對服務斷線了，正在重連：已經進來的沒關係，新的朋友要等一下。'}`),
      button('複製邀請連結', async (e) => {
        const text = makeInvite(own.code);
        await navigator.clipboard.writeText(text).then(() => (e.target.textContent = '複製好了'), () => this.say(text));
      }),
      button('關掉房間', () => this.host(false), 'small'),
    ];
  }
  mineKey() {
    const { own } = this;
    return own ? [own.code, own.friends, own.online] : Boolean(this.opening);
  }
  async host(on) {
    if (!on) {
      this.own?.stop();
      this.hosting = null;
      this.say('房間關掉了');
      return this.refresh();
    }
    if (this.own || this.opening) return;
    this.opening = true;
    this.say('');
    this.render();
    const room = new Room({ name: `${this.set.name || '朋友'}的房間`.slice(0, 12), ...this.opt });
    try {
      await room.start();
      this.hosting = room;
      room.onChange = () => this.box.offsetParent && this.render();
      room.onStop = () => {
        this.hosting = null;
        this.say('房間出了問題，已經關掉。請再開一次', true);
        this.refresh();
      };
    } catch (why) {
      this.say(why === 'down' ? WHY.down : '房間開不起來：請用最新版的 Chrome 或 Edge', true);
    }
    this.opening = false;
    this.refresh();
  }
}
export function setup(box, game) {
  document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('./net.css', import.meta.url).href }));
  return game.rooms ? new RoomOnline(box, game, game.rooms) : new Online(box, game);
}
