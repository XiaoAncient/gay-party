
import { NAME } from './fsave.js';
const when = (t) => new Date(t).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
export const FACE = { wait: '讀取中…', unsure: '讀不到這一格，先不要動它', empty: '空的', fresh: '新的存檔，按「開始」才會存起來' };
export function linesOf(i, mine = false) {
  if (mine && i.state === 'empty') return [FACE.fresh];
  if (i.state !== 'full') return [FACE[i.state]];
  return [`${i.money.toLocaleString()} 元　倉庫 ${i.stash} 件`, `出發 ${i.raids} 次、撤離 ${i.extracts} 次`, `最後玩：${when(i.at)}`];
}
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};
export class SlotCards {
  constructor(box, slots, on) {
    Object.assign(this, { box, slots, on, naming: 0, armed: 0, locked: false });
  }
  draw(locked = this.locked) {
    this.locked = locked;
    const from = document.activeElement?.closest?.('.slot') && document.activeElement.dataset.do;
    const at = Number(document.activeElement?.closest?.('.slot')?.dataset.n);
    this.box.replaceChildren(...this.slots.list.map((s) => this.card(s.info(), s.slot === this.slots.n)));
    if (from) this.box.querySelector(`[data-n="${at}"] [data-do="${from}"]:not(:disabled)`)?.focus();
  }
  card(i, mine) {
    const c = el('div', { className: `slot${mine ? ' on' : ''}${i.state === 'full' ? '' : ' none'}` });
    c.dataset.n = i.slot;
    if (this.naming === i.slot) c.append(this.form(i));
    else c.append(el('h3', { textContent: i.name }));
    c.append(el('small', { textContent: mine ? '現在用這一格' : `第 ${i.slot} 格` }));
    for (const t of linesOf(i, mine)) c.append(el('p', { textContent: t }));
    const row = el('div', { className: 'acts' });
    const add = (what, text, run, off = false) => {
      const b = el('button', { type: 'button', className: 'small', textContent: text, disabled: this.locked || off });
      b.dataset.do = what;
      b.addEventListener('click', run);
      row.append(b);
    };
    if (!mine && (i.state === 'full' || i.state === 'empty')) add('pick', i.state === 'full' ? '玩這一格' : '開新的', () => this.on.pick(i.slot));
    if (i.state === 'full' && this.naming !== i.slot) {
      add('name', '改名字', () => {
        this.naming = i.slot;
        this.armed = 0;
        this.draw();
        const box = this.box.querySelector('input');
        box.focus();
        box.select();
      });
      add('copy', '複製', () => this.on.copy(i.slot));
      if (!mine) {
        add('erase', this.armed === i.slot ? '再按一次刪除' : '刪除', () => {
          if (this.armed !== i.slot) {
            this.armed = i.slot;
            return this.draw();
          }
          this.armed = 0;
          this.on.erase(i.slot);
        });
      }
    }
    c.append(row);
    return c;
  }
  form(i) {
    const box = el('input', { type: 'text', value: i.name, maxLength: NAME, ariaLabel: `第 ${i.slot} 格的名字` });
    box.dataset.do = 'text';
    const done = (save) => {
      if (this.naming !== i.slot) return;
      this.naming = 0;
      if (save && box.value.trim() !== i.name) this.on.rename(i.slot, box.value);
      this.draw();
    };
    box.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.isComposing) return;
      if (e.key === 'Enter') done(true);
      if (e.key === 'Escape') done(false);
    });
    box.addEventListener('blur', () => done(true));
    return box;
  }
}
