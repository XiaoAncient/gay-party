
export const SLOTS = 3;
export const NAME = 12;
const NOW = 'fpsSlot';
export const KEEP = 5;
const WAIT = 10000;
const LAZY = 2000;
const good = (r) => (r && typeof r === 'object' && typeof r.data === 'string' && Number.isFinite(r.at) ? r : null);
function within(work, ms) {
  let t;
  return Promise.race([work, new Promise((_, no) => (t = setTimeout(() => no(new Error('等太久')), ms)))]).finally(() => clearTimeout(t));
}
export function newer(local, cloud) {
  if (!local || !cloud) return local ?? cloud;
  if (local.temp) return cloud;
  return local.at > cloud.at ? local : cloud;
}
export function fileUse(api) {
  const box = { dir: '' };
  const at = (id) => `/api/fps/save${id === 'save' ? '' : `/${id.slice(4)}`}`;
  const doc = (id) => ({
    async get() {
      const r = await api(at(id));
      box.dir = r.dir ?? '';
      return { exists: Boolean(r.save), data: () => r.save, metadata: {} };
    },
    set: (save) => api(at(id), { save }),
  });
  return Object.assign(async (what) => (what === 'user' ? { id: async () => 'me' } : { collection: () => ({ doc }) }), { box, backup: (id = 'save') => api(`${at(id)}/backup`, {}).catch(() => {}) });
}
export class Save {
  constructor({ storage = null, use = null, wait = WAIT, lazy = LAZY, now = () => Date.now(), slot = 1 } = {}) {
    Object.assign(this, { slot, key: `fpsSave${slot}`, id: slot === 1 ? 'save' : `save${slot}`, name: '', rec: null });
    Object.assign(this, { storage, use, wait, lazy, now, rev: 0, at: 0, doc: null, temp: false, dirty: null, busy: false, timer: null });
    this.where = '';
    this.onWhere = null;
    this.localOk = true;
    this.cloudState = use ? 'wait' : 'none';
  }
  read(key) {
    try {
      return JSON.parse(this.storage.getItem(key));
    } catch {
      return null;
    }
  }
  write(key, v) {
    try {
      this.storage.setItem(key, JSON.stringify(v));
      return true;
    } catch {
      return false;
    }
  }
  async open() {
    const local = good(this.read(this.key));
    const cloud = this.use ? await this.readCloud() : null;
    if (this.cloudState === 'unsure' && !local) {
      this.tell();
      return { data: null, unsure: true };
    }
    const r = newer(local, cloud);
    const other = r === local ? cloud : local;
    if (other && !other.gone && other.data !== r.data && (other.temp || other.rev >= r.rev)) this.keepCopy(other.data);
    this.rec = r;
    this.rev = r?.rev ?? 0;
    this.at = Math.max(this.at, r?.at ?? 0);
    this.name = typeof r?.name === 'string' ? r.name.slice(0, NAME) : '';
    this.temp = this.cloudState === 'unsure' && Boolean(local?.temp);
    this.tell();
    if (!r) return { data: null, unsure: false };
    try {
      return { data: JSON.parse(r.data), unsure: false };
    } catch {
      return { data: null, unsure: false };
    }
  }
  async readCloud() {
    this.doc = null;
    const work = (async () => {
      const [db, user] = await Promise.all([this.use('db'), this.use('user')]);
      if (!db || !user) return null;
      const doc = db.collection(`data/users/${await user.id()}`).doc(this.id);
      return { doc, snap: await doc.get() };
    })();
    try {
      const got = await within(work, this.wait);
      if (!got) {
        this.cloudState = 'none';
        return null;
      }
      if (got.snap.metadata?.fromCache) throw new Error('只讀到暫存的');
      this.doc = got.doc;
      this.cloudState = 'ok';
      return got.snap.exists ? good({ ...got.snap.data() }) : null;
    } catch {
      work.catch(() => {});
      this.cloudState = 'unsure';
      return null;
    }
  }
  playTemp() {
    this.temp = true;
    this.tell();
  }
  put(profile, now = false, more = {}) {
    this.at = Math.max(this.at + 1, this.now());
    const rec = { v: 1, at: this.at, rev: ++this.rev, data: JSON.stringify(profile), ...(this.name ? { name: this.name } : {}), ...(this.temp ? { temp: true } : {}), ...more };
    this.rec = rec;
    this.localOk = this.write(this.key, rec);
    if (this.cloudState === 'ok') {
      this.dirty = rec;
      if (now) this.flush();
      else this.timer ??= setTimeout(() => this.flush(), this.lazy);
    }
    this.tell();
  }
  async flush() {
    clearTimeout(this.timer);
    this.timer = null;
    if (this.busy || !this.dirty || this.cloudState !== 'ok') return;
    this.busy = true;
    while (this.dirty && this.cloudState === 'ok') {
      const rec = this.dirty;
      this.dirty = null;
      try {
        await this.doc.set(rec);
        this.failed = 0;
      } catch {
        this.dirty ??= rec;
        this.failed = (this.failed ?? 0) + 1;
        if (this.failed >= 3) this.cloudState = 'refused';
        else break;
      }
    }
    this.busy = false;
    if (this.dirty && this.cloudState === 'ok') this.timer ??= setTimeout(() => this.flush(), this.lazy);
    this.tell();
  }
  tell() {
    const c = this.cloudState;
    const box = this.use?.box;
    const here = this.localOk ? '這個瀏覽器' : '';
    if (box) {
      this.where = c === 'ok' ? `存檔在 ${box.dir}${here && '，'}${here && `${here}也有一份`}。`
        : `${c === 'refused' ? '存不進「文件」資料夾' : '讀不到「文件」資料夾裡的存檔'}${here ? '，現在只存在這個瀏覽器' : ''}。請確認黑色視窗還開著。`;
      this.onWhere?.(this.where);
      return;
    }
    this.where = c === 'ok' ? `存檔在你的 Claude 帳號${here && '和'}${here}。`
      : c === 'unsure' ? `讀不到你 Claude 帳號裡的存檔${here ? '，現在先存在這個瀏覽器' : ''}。`
        : here ? `存檔在${here}${this.use ? '（這裡不能存到 Claude 帳號）' : ''}。清掉瀏覽資料會不見，可以匯出留一份。`
          : '這個瀏覽器不給存檔，關掉就沒了。離開之前記得匯出。';
    this.onWhere?.(this.where);
  }
  backup(profile) {
    this.keepCopy(JSON.stringify(profile));
    if (this.cloudState === 'ok') this.use.backup?.(this.id);
  }
  keepCopy(data) {
    this.write(`${this.key}_backups`, [{ at: this.now(), data }, ...this.backups().filter((b) => b.data !== data)].slice(0, KEEP));
  }
  backups() {
    const list = this.read(`${this.key}_backups`);
    return Array.isArray(list) ? list.filter(good) : [];
  }
  info() {
    const base = { slot: this.slot, name: this.name || `存檔 ${this.slot}`, saved: this.backups().length };
    let p = null;
    try {
      p = this.rec && !this.rec.gone ? JSON.parse(this.rec.data) : null;
    } catch {
    }
    if (!p) return { ...base, state: this.cloudState === 'wait' ? 'wait' : this.cloudState === 'unsure' ? 'unsure' : 'empty' };
    const n = (v) => (Number.isFinite(v) ? v : 0);
    return { ...base, state: 'full', at: this.rec.play ?? this.rec.at, money: n(p.money), stash: Array.isArray(p.stash) ? p.stash.length : 0, raids: n(p.stats?.raids), extracts: n(p.stats?.extracts) };
  }
}
export class Slots {
  constructor(opts = {}) {
    this.list = Array.from({ length: SLOTS }, (_, i) => new Save({ ...opts, slot: i + 1 }));
    const n = this.list[0].read(NOW);
    this.n = Number.isInteger(n) && n >= 1 && n <= SLOTS ? n : 1;
  }
  get store() {
    return this.list[this.n - 1];
  }
  at(n) {
    return this.list[n - 1];
  }
  use(n) {
    this.n = n;
    this.store.write(NOW, n);
    return this.store;
  }
  rename(n, text) {
    const s = this.at(n);
    if (s.info().state !== 'full') return false;
    s.name = [...String(text).replace(/\s+/g, ' ').trim()].slice(0, NAME).join('');
    s.put(JSON.parse(s.rec.data), true, { play: s.rec.play ?? s.rec.at });
    return true;
  }
  copy(n) {
    const from = this.at(n);
    const to = this.list.find((s) => s.info().state === 'empty');
    if (!to || from.info().state !== 'full') return 0;
    to.name = [...`${from.info().name} 複本`].slice(-NAME).join('');
    to.put(JSON.parse(from.rec.data), true, { play: from.rec.play ?? from.rec.at });
    return to.slot;
  }
  erase(n) {
    const s = this.at(n);
    if (n === this.n || s.info().state !== 'full') return false;
    s.backup(JSON.parse(s.rec.data));
    s.name = '';
    s.put(null, true, { gone: true });
    return true;
  }
  flush() {
    return Promise.all(this.list.map((s) => s.flush()));
  }
}
