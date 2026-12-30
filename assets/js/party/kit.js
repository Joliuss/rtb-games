// ชิ้นส่วนหน้าจอที่เกมปริศนาหลายเกมใช้ร่วมกัน
/** กระจายของ n ชิ้นไม่ให้ทับกัน: [ซ้าย%, บน%, กว้าง%] วัดจากจุดกลาง */
export function spread(r, n) {
  const out = [], base = Math.min(27, 84 / Math.sqrt(n)), inside = n <= 9;
  for (let i = 0; i < n; i++) {
    let best = null;
    for (let k = 0; k < 60; k++) {
      const s = base * (0.8 + r.f() * 0.36), x = 50 + (r.f() - 0.5) * (96 - s), y = 50 + (r.f() - 0.5) * (96 - s);
      if (inside && Math.hypot(x - 50, y - 50) > 46 - s * 0.52) continue;
      const gap = Math.min(...out.map(o => Math.hypot(o[0] - x, o[1] - y) - (o[2] + s) * 0.52), 6);
      if (!best || gap > best[3]) best = [x, y, s, gap];
      if (gap >= 0.5) break;
    }
    out.push(best || [50, 50, base * 0.7, 0]);
  }
  return out.map(([x, y, s]) => [+x.toFixed(1), +y.toFixed(1), +s.toFixed(1)]);
}
/** ปุ่มคำตอบ: แตะแล้วส่ง ถูกผิดขึ้นสีตอนเฉลย; items = null เมื่อเกมวาดปุ่ม data-c เอง */
export function choices(x, items, { cls = '', cols, plain } = {}) {
  if (items) x.box.insertAdjacentHTML('beforeend', `<div class="pt-opts ${cls}" ${cols ? `style="--n:${cols}"` : ''}>${items.map((t, i) => `<button class="${plain ? 'cell' : 'btn paper'}" data-c="${i}" ${plain ? `aria-label="ช่อง ${i + 1}"` : ''}>${t}</button>`).join('')}</div>`);
  const btn = i => x.box.querySelectorAll(`[data-c="${i}"]`);
  let sent = null;
  const go = i => {
    const b = btn(i)[0];
    if (sent !== null || !b || b.classList.contains('no')) return;
    sent = i;
    btn(i).forEach(e => e.classList.add('sel'));
    x.sfx('tap');
    x.send(i);
  };
  x.on('click', e => { const b = e.target.closest('[data-c]'); if (b) go(+b.dataset.c); });
  if (items && !plain) x.key(e => { if (/^[1-9]$/.test(e.key) && +e.key <= items.length) go(e.key - 1); });
  return {
    off() {},
    /** ยังตอบใหม่ได้: ตัดตัวที่ผิดออก */
    got(v) { if (sent !== null && !v.me.done && v.me.miss > (this.miss || 0)) { this.miss = v.me.miss; btn(sent).forEach(e => { e.classList.remove('sel'); e.classList.add('no'); }); sent = null; x.bad(); } },
    show(v) { btn(v.key).forEach(e => e.classList.add('right')); if (v.me?.a !== null && v.me?.a !== v.key) btn(v.me?.a).forEach(e => e.classList.add('wrong')); },
  };
}
export const pad = n => String(n).padStart(2, '0');
