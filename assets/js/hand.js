// โต๊ะที่มีมือไพ่พัดอยู่ด้านล่าง: ใช้ร่วมกันระหว่าง RTB Clash กับแมวบึ้ม
import { $ } from './ui.js';
import { Table } from './table.js';
import { cover } from './peek.js';
import { center } from './fx.js';

export class HandTable extends Table {
  cards = new Map();
  picked = null;
  follows = true;

  // แต่ละเกมบอกหน้าตาไพ่ของตัวเอง
  face() { return ''; }
  back() { return cover(); }
  label() { return ''; }
  order(a, b) { return a.id - b.id; }
  /** สถานะใบในมือ: ok ลงได้, no ลงไม่ได้ตอนนี้, drawn เพิ่งจั่ว */
  state() { return {}; }
  isUp(id) { return this.picked === id; }

  reset() {
    super.reset();
    this.picked = null;
    this.cards.clear();
    this.handOrder = [];
  }
  snapshot() {
    const r = { deck: $('#deck').getBoundingClientRect(), cards: new Map(), seats: new Map() };
    for (const [id, el] of this.cards) r.cards.set(id, el.getBoundingClientRect());
    for (const [id, el] of this.seats) r.seats.set(id, el.querySelector('.av').getBoundingClientRect());
    return r;
  }
  myRect() { return $('#hand').getBoundingClientRect(); }

  renderHand(first) {
    const { v, eyed } = this, box = $('#hand'), turned = !!eyed && this.handOf !== eyed.id; // คนดูเพิ่งเปลี่ยนไปดูมือคนอื่น
    this.handOf = eyed?.id;
    const hand = [...(eyed?.hand || v.hand)].sort((a, b) => this.order(a, b) || a.id - b.id);
    const ids = new Set(hand.map(c => c.id)), fresh = [];
    for (const [id, el] of this.cards) if (!ids.has(id)) { el.remove(); this.cards.delete(id); }
    this.handOrder = hand.map(c => c.id);
    hand.forEach((c, i) => {
      let el = this.cards.get(c.id);
      if (!el) {
        el = document.createElement('button');
        el.className = 'card';
        el.dataset.id = c.id;
        el.innerHTML = `<span class="pk">${this.face(c)}${this.back()}</span>`;
        this.cards.set(c.id, el);
        fresh.push(el);
      }
      if (box.children[i] !== el) box.insertBefore(el, box.children[i] || null);
      const s = this.state(c);
      for (const k of ['ok', 'no', 'drawn']) el.classList.toggle(k, !!s[k]);
      el.setAttribute('aria-label', this.label(c) + (s.ok ? ' ลงได้' : ''));
    });
    this.layoutHand();
    // การ์ดใหม่บินจากกองจั่ว (หรือจากคนที่ให้มา)
    if (fresh.length && !document.hidden && !turned) {
      const from = this.dealFrom || $('#deck').getBoundingClientRect();
      fresh.forEach((el, i) => {
        const inner = el.firstChild, to = el.getBoundingClientRect();
        const dx = center(from).x - center(to).x, dy = center(from).y - center(to).y;
        inner.animate([
          { transform: `translate(${dx}px,${dy}px) rotateY(180deg) scale(.8)`, opacity: 0 },
          { transform: `translate(${dx * 0.5}px,${dy * 0.5 - 40}px) rotateY(90deg)`, opacity: 1, offset: 0.5 },
          { transform: 'none', opacity: 1 },
        ], { duration: 420, delay: Math.min(i * (first ? 70 : 55), 700), easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' });
      });
    }
    this.dealFrom = null;
  }
  layoutHand() {
    const box = $('#hand'), n = this.handOrder?.length || 0;
    if (!n) { box.innerHTML = ''; return; }
    const W = box.clientWidth, cw = parseFloat(getComputedStyle(box).getPropertyValue('--cw')) || 80;
    const min = this.finePointer.matches ? 24 : 34; // ช่องที่แตะได้ต่อใบ
    const pad = 10;
    const gap = n > 1 ? Math.max(min, Math.min(cw * 0.86, (W - cw - pad * 2) / (n - 1))) : 0;
    const total = cw + gap * (n - 1);
    const scroll = total > W - pad;
    box.classList.toggle('scroll', scroll);
    const x0 = scroll ? pad : (W - total) / 2;
    this.handOrder.forEach((id, i) => {
      const el = this.cards.get(id), k = n > 1 ? i / (n - 1) * 2 - 1 : 0;
      const fan = scroll ? 0 : Math.min(1, n / 7);
      el.classList.toggle('picked', this.isUp(id));
      el.style.zIndex = i;
      el.style.transform = `translate(${x0 + gap * i}px,${k * k * 14 * fan}px) rotate(${k * 6 * fan}deg)`;
    });
    let spacer = box.querySelector('.spacer');
    if (!spacer) { spacer = document.createElement('i'); spacer.className = 'spacer'; box.append(spacer); }
    spacer.style.transform = `translateX(${scroll ? total + pad * 2 - 1 : 0}px)`;
  }
}
