// ไพ่ลับ: คว่ำไว้เสมอ กดค้างหรือลากเพื่อแง้มมุมดู ปล่อยแล้วคว่ำกลับ (กันคนข้างๆ มองจอ)
// มุมที่พับคุมด้วยตัวแปร CSS --k: 0 คว่ำสนิท, 1 เห็นมุมไพ่, 3.2 เปิดหมดใบ (ดู .pk ใน base.css)
import { BACK } from './clash/cards.js';
import { local } from './store.js';
import { sfx } from './sound.js';

export const cover = (back = BACK) => `<i class="pk-c">${back}</i><i class="pk-f"></i>`;
/** สวิตช์ข้างไพ่: เปิดค้างไว้ตลอด จำค่าไว้ใช้ทุกเกมทุกรอบ (app.js เป็นคนรับคลิกและวาดสถานะ) */
export const showSwitch = () => `<button class="show-all" role="switch" data-do="hide" data-nopeek aria-checked="${!isHidden()}"><i></i>โชว์ตลอด</button>`;
export const isHidden = () => document.body.dataset.hide === '1';

const paint = on => { if (on) document.body.dataset.hide = '1'; else delete document.body.dataset.hide; };
paint(local.get('rtb.hide') !== '0');
if (local.get('rtb.peeked') === '1') document.body.dataset.peeked = '1';
export function toggleHide() { const on = !isHidden(); paint(on); local.set('rtb.hide', on ? '1' : '0'); return on; }

const open = new Set();
const closeAll = () => { for (const end of [...open]) end(); };
addEventListener('blur', closeAll);
document.addEventListener('visibilitychange', closeAll);

/** ทำให้ไพ่ทุกใบใน box แง้มพร้อมกันเมื่อกดค้าง; hold คือความกว้างที่เปิดเมื่อกดค้างเฉยๆ */
export function peekable(box, { hold = 1, max = 3.2, on: tell } = {}) {
  let from = null, timer = 0, on = false, eat = false, ac = null;
  const lift = k => {
    if (!on) {
      on = true;
      box.classList.add('peeking');
      sfx('peek');
      if (!document.body.dataset.peeked) { document.body.dataset.peeked = '1'; local.set('rtb.peeked', '1'); }
      tell?.(true);
    }
    box.style.setProperty('--k', k);
  };
  const end = () => {
    clearTimeout(timer);
    ac?.abort();
    from = null;
    open.delete(end);
    if (!on) return;
    on = false;
    eat = true; // ปล่อยนิ้วหลังแง้ม ไม่นับเป็นการแตะไพ่
    setTimeout(() => { eat = false; }, 80);
    box.classList.remove('peeking');
    box.style.removeProperty('--k');
    tell?.(false);
  };
  box.addEventListener('pointerdown', e => {
    if (!isHidden() || e.button || e.target.closest('[data-nopeek]')) return;
    eat = false;
    from = { x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch' };
    open.add(end);
    clearTimeout(timer);
    timer = setTimeout(() => lift(hold), 130);
    listen();
  });
  const move = e => {
    if (!from) return;
    const d = Math.hypot(e.clientX - from.x, e.clientY - from.y);
    if (d > (on ? 4 : 12)) lift(Math.min(max, Math.max(on ? hold : 0.5, hold * 0.5 + d / 70)));
  };
  // ฟังทั้งหน้าต่างเฉพาะช่วงที่กดอยู่; นิ้วที่เลื่อนมือไพ่จะโดน pointercancel แต่ยังแตะอยู่ จึงรอ touchend
  const listen = () => {
    ac?.abort();
    const o = { signal: (ac = new AbortController()).signal };
    addEventListener('pointermove', move, o);
    addEventListener('pointerup', end, o);
    addEventListener('pointercancel', () => { if (from && !from.touch) end(); }, o);
    addEventListener('touchend', end, o);
    addEventListener('touchcancel', end, o);
  };
  box.addEventListener('contextmenu', e => { if (isHidden()) e.preventDefault(); });
  box.addEventListener('click', e => { if (eat) { eat = false; e.stopPropagation(); e.preventDefault(); } }, true);
}
