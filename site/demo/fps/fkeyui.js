
import { DEFAULTS, GROUPS, K, changed, keyOf, labelOf, nameOfCode, rebind, setBinds } from './fkeys.js';
const make = (tag, cls = '', text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text });
export function relabel(root) {
  root.words ??= (() => {
    const list = [];
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const node = walk.currentNode;
      const kbd = node.parentElement.tagName === 'KBD';
      if (kbd && node.data === '8' && list.at(-1)?.data === '～') {
        list.pop();
        const first = list.pop();
        Object.assign(first, { data: '4～8', rest: [node.previousSibling, node.parentElement.previousSibling, node.parentElement] });
        list.push(first);
      } else list.push({ node, data: node.data, kbd });
    }
    return list;
  })();
  for (const { node, data, kbd, rest } of root.words) {
    const text = kbd && /^\d$/.test(data) ? K(`[${data}]`).slice(1, -1) : K(node.parentElement.dataset.key ? `{${node.parentElement.dataset.key}}` : data);
    if (rest) for (const q of rest) q && (q.nodeType === 3 ? (q.data = '') : (q.hidden = true));
    if (node.data !== text) node.data = text;
  }
}
export class KeyMenu {
  constructor(root, onChange) {
    Object.assign(this, { root, onChange, wait: null, btns: {} });
    for (const [title, list] of GROUPS) {
      const box = make('div', 'bind-box');
      box.append(make('h3', '', title));
      for (const [id, name] of list) {
        const row = make('div', 'bind');
        const b = make('button');
        b.type = 'button';
        b.addEventListener('click', () => this.ask(id));
        row.append(make('span', '', name), b);
        box.append(row);
        this.btns[id] = b;
      }
      root.append(box);
    }
    this.note = make('p');
    this.note.setAttribute('role', 'status');
    this.back = make('button', 'small', '全部改回原本的');
    this.back.type = 'button';
    this.back.addEventListener('click', () => {
      setBinds({});
      this.done('全部改回原本的按鍵了');
    });
    root.append(this.note, this.back);
    addEventListener('keydown', (e) => {
      if (!this.wait) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.repeat) return;
      if (e.code === 'Escape') this.stop('沒有改');
      else this.take(e.code);
    }, true);
    addEventListener('mousedown', (e) => {
      if (!this.wait) return;
      const on = this.btns[this.wait].contains(e.target);
      if (e.button === 0 && !on) return this.stop('沒有改');
      e.preventDefault();
      e.stopImmediatePropagation();
      this.ate = true;
      this.take(`Mouse${e.button}`);
    }, true);
    for (const k of ['mouseup', 'click', 'auxclick']) {
      addEventListener(k, (e) => {
        if (!this.ate) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (k === 'mouseup') setTimeout(() => (this.ate = false), 0);
      }, true);
    }
    this.draw();
  }
  ask(id) {
    this.wait = id;
    this.draw(`「${labelOf(id)}」要用哪個鍵？按鍵盤或滑鼠的鍵，Esc 不改。要用左鍵就點這個按鈕`);
  }
  stop(text = '') {
    this.wait = null;
    this.draw(text);
  }
  take(code) {
    const id = this.wait;
    const { bad, swap } = rebind(id, code);
    if (bad) return this.draw(bad);
    this.done(swap ? `「${labelOf(id)}」改成 ${keyOf(id)}。那個鍵本來是「${labelOf(swap)}」，兩個對調了，現在是 ${keyOf(swap)}` : `「${labelOf(id)}」現在是 ${keyOf(id)}`);
  }
  done(text) {
    this.stop(text);
    this.onChange();
  }
  draw(text = '') {
    const mine = changed();
    for (const [id, b] of Object.entries(this.btns)) {
      const on = this.wait === id;
      b.textContent = on ? '按一個鍵…' : keyOf(id);
      b.className = on ? 'wait' : mine[id] ? 'mine' : '';
      b.setAttribute('aria-label', `${labelOf(id)}：${on ? '按一個鍵' : keyOf(id)}`);
      b.title = mine[id] ? `原本是 ${nameOfCode(DEFAULTS[id])}` : '';
    }
    this.note.textContent = text;
    this.back.hidden = !Object.keys(mine).length;
  }
}
