// เกมแตะไวและจับจังหวะ: ทุกคนเจอจังหวะเดียวกันจากเมล็ดสุ่มเดียวกัน วัดเวลาบนเครื่องของแต่ละคน
import { thing, critter, svg, star, INK, PAPER, HUES } from '../art.js';
import { skill } from '../core.js';

const range = n => Array.from({ length: n }, (_, i) => i);
const key = (x, go) => x.key(e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); go(); } });
const clock = ms => (ms / 1000).toFixed(2);

// ---------- หยุดเป๊ะ ----------
export const stop = {
  id: 'stop', name: 'หยุดเป๊ะ', cat: 'tap', noBar: true, tone: 'navy', best: '2–30', text: 'กดหยุดให้ตรงเวลาที่สุด นาฬิกาจะหายไปกลางทาง', tip: 'กดหยุดให้ตรงเป้าที่สุด', rounds: [3, 5, 8], time: (m, q) => (m === 'bar' ? 12 : q.goal / 1000 + 3), most: 60000,
  modes: { clock: { name: 'นับในใจ', text: 'นาฬิกาซ่อนหลัง 1.5 วินาที', points: ['นับให้แม่น'] }, bar: { name: 'เข็มวิ่ง', text: 'หยุดเข็มให้ตรงกลางเป้า', points: ['ใช้ตากับมือ'] } },
  make(r, round, mode) { return { q: mode === 'bar' ? { at: r.between(18, 82) / 100, ms: Math.max(620, 1250 - round * 80), from: r.f() } : { goal: r.between(6, 16) * 500 } }; },
  points: (n, q, limit, mode, t, done) => { if (!done) return 0; const d = mode === 'bar' ? n / 380 : Math.abs(n - q.goal) / 1500; return d < 0.014 ? 1000 : 1000 * Math.max(0, 1 - d) ** 2; },
  bot: (r, q, k, level, mode) => { const e = { easy: 1, mid: 0.6, hard: 0.3 }[level] * (r.f() + r.f()) / 2; return mode === 'bar' ? { t: r.between(2000, 7000), a: Math.round(e * 260) } : { t: q.goal + e * 800, a: Math.round(q.goal + (r.f() < 0.5 ? -1 : 1) * e * 1000) }; },
  say: (n, q, mode) => (mode === 'bar' ? `ห่าง ${(n / 10).toFixed(1)}` : `${clock(n)} วิ`),
  ui(x) {
    const { q, mode } = x, bar = mode === 'bar';
    let over = false, raf = 0;
    x.box.innerHTML = `${bar ? `<div class="pt-bar"><i class="goal" style="left:${q.at * 100}%"></i><i class="pin"></i></div>` : `<h2 class="pt-q">หยุดที่ ${clock(q.goal)} วินาที</h2><div class="pt-clock">0.00</div>`}<button class="pt-hit" data-hit>หยุด!</button>`;
    const face = x.box.querySelector('.pt-clock'), pin = x.box.querySelector('.pin');
    const where = () => { const t = (x.elapsed() / q.ms + q.from * 2) % 2; return t < 1 ? t : 2 - t; };
    const draw = () => {
      if (over) return;
      if (bar) pin.style.left = where() * 100 + '%'; else { const t = x.elapsed(); face.textContent = t < 1500 ? clock(t) : '?.??'; face.classList.toggle('hid', t >= 1500); }
      raf = requestAnimationFrame(draw);
    };
    draw();
    const go = () => {
      if (over || x.elapsed() < 250) return;
      const t = x.elapsed(), n = bar ? Math.round(Math.abs(where() - q.at) * 1000) : Math.round(t);
      over = true;
      x.sfx('play');
      if (face) face.textContent = 'หยุดแล้ว';
      x.send(n);
    };
    x.on('pointerdown', e => { if (e.target.closest('[data-hit]')) go(); });
    key(x, go);
    return { off() { over = true; cancelAnimationFrame(raf); }, show(v) { if (face) { face.classList.remove('hid'); face.textContent = v.me?.done ? clock(v.me.n) : 'ไม่ได้กด'; } } };
  },
  thumb: () => `<circle cx="75" cy="55" r="36" fill="${PAPER}" stroke="${INK}" stroke-width="6"/><path d="M68 10h14M75 10v9M103 24l6 6" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M75 55V32M75 55l15 9" stroke="#e8432f" stroke-width="6" stroke-linecap="round"/><circle cx="75" cy="55" r="5" fill="${INK}"/>`,
  how: [['ดูเวลาเป้าหมาย', 'เช่น 5.00 วินาที นาฬิกาเดินให้เห็นแค่ช่วงแรก แล้วหายไป', () => svg(`<circle cx="50" cy="54" r="36" fill="${PAPER}" stroke="${INK}" stroke-width="6"/><path d="M50 54V30" stroke="#e8432f" stroke-width="7" stroke-linecap="round"/>`)], ['กดหยุดให้ตรง', 'กดได้ครั้งเดียว บนคอมกดเว้นวรรคได้ ยิ่งใกล้เป้ายิ่งได้แต้ม', () => svg(`<circle cx="50" cy="50" r="40" fill="#c93220" stroke="${INK}" stroke-width="6"/><rect x="34" y="34" width="32" height="32" rx="5" fill="${PAPER}"/>`)]],
};

// ---------- ดวลปฏิกิริยา ----------
const LIGHT = { wait: ['#8a1f16', 'รอไฟเขียว…'], fake: ['#b87400', 'ยังไม่ใช่'], blue: ['#1f4fae', 'ยังไม่ใช่'], go: ['#0f8a58', 'แตะเลย!'] };
export const react = {
  id: 'react', name: 'ดวลปฏิกิริยา', cat: 'tap', noBar: true, tone: 'brick', best: '2–30', text: 'ไฟเขียวเมื่อไร แตะให้ไวที่สุด', tip: 'รอไฟเขียวแล้วแตะ อย่าใจร้อน', rounds: [5, 8, 12], time: (m, q) => q.at / 1000 + 2.5, most: 9999,
  modes: { light: { name: 'ไฟเขียวไฟแดง', text: 'แดงแล้วเขียว ตรงไปตรงมา', points: ['แตะก่อนได้ศูนย์'] }, trick: { name: 'มีไฟหลอก', text: 'ไฟเหลืองกับน้ำเงินมาหลอกก่อน', points: ['ห้ามเผลอ'] } },
  make(r, round, mode) {
    const at = r.between(1400, 4600), fakes = [];
    if (mode === 'trick') for (let t = r.between(700, 1300); t < at - 500; t += r.between(700, 1300)) fakes.push([t, r.pick(['fake', 'blue'])]);
    return { q: { at, fakes } };
  },
  points: (n, q, limit, mode, t, done) => (!done || n >= 9999 ? 0 : Math.max(50, 1000 - Math.max(0, n - 190) * 1.2)),
  bot: (r, q, k, level) => { const s = skill(level, r), ms = Math.round(300 * s.slow + r.between(-30, 60)), slip = r.f() > 0.94; return slip ? { t: q.at * 0.7, a: 9999 } : { t: q.at + ms, a: ms }; },
  say: n => (n >= 9999 ? 'แตะก่อนไฟ' : `${n} มิลลิวิ`),
  ui(x) {
    const { at, fakes } = x.q;
    let over = false, green = 0, raf = 0;
    x.box.innerHTML = '<button class="pt-light" data-hit><b></b><span></span></button>';
    const b = x.box.querySelector('.pt-light'), set = k => { if (b.dataset.k === k) return; b.dataset.k = k; b.style.background = LIGHT[k][0]; b.firstChild.textContent = LIGHT[k][1]; if (k === 'go') x.sfx('turn'); else if (k !== 'wait') x.sfx('msg'); };
    const draw = () => {
      if (over) return;
      const t = x.elapsed();
      if (t >= at) { set('go'); if (!green) green = performance.now(); return; }
      const f = fakes.findLast(k => t >= k[0] && t < k[0] + 420);
      set(f ? f[1] : 'wait');
      raf = requestAnimationFrame(draw);
    };
    draw();
    const go = () => {
      if (over) return;
      over = true;
      const n = green ? Math.min(9000, Math.round(performance.now() - green)) : 9999;
      b.firstChild.textContent = green ? `${n}` : 'ใจร้อนไป!';
      b.lastChild.textContent = green ? 'มิลลิวินาที' : 'แตะก่อนไฟเขียว';
      if (!green) { b.dataset.k = 'foul'; b.style.background = '#3a3f55'; x.bad(b); } else x.sfx('play');
      x.send(n);
    };
    x.on('pointerdown', e => { if (e.target.closest('[data-hit]')) go(); });
    key(x, go);
    return { off() { over = true; cancelAnimationFrame(raf); } };
  },
  thumb: () => `<rect x="54" y="4" width="42" height="92" rx="14" fill="${INK}"/><circle cx="75" cy="22" r="12" fill="#5c1a14"/><circle cx="75" cy="50" r="12" fill="#5e430c"/><circle cx="75" cy="78" r="12" fill="#35d58d"/><path d="M106 66l10-6M108 78h12M106 90l10 6M44 66l-10-6M42 78H30M44 90l-10 6" stroke="#35d58d" stroke-width="5" stroke-linecap="round"/>`,
  how: [['รอไฟเขียว', 'จอเป็นสีแดงอยู่ อย่าเพิ่งแตะ แตะก่อนได้ศูนย์แต้มทั้งรอบ', () => svg(`<circle cx="50" cy="50" r="38" fill="#e8432f" stroke="${INK}" stroke-width="6"/>`)], ['เขียวแล้วแตะทันที', 'แตะตรงไหนของแผ่นก็ได้ วัดเวลาบนเครื่องของคุณเอง เน็ตช้าไม่เสียเปรียบ', () => svg(`<circle cx="50" cy="50" r="38" fill="#35d58d" stroke="${INK}" stroke-width="6"/>`)]],
};

// ---------- ทุบตุ่น ----------
const mole = k => svg(k === 2
  ? `<path d="M60 26q8-16 22-10" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="60" r="34" fill="#2b334d" stroke="${INK}" stroke-width="5"/>${star(84, 15, 11, '#ffd36b')}<path d="M34 50q4-12 14-14" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="6" stroke-linecap="round"/>`
  : `<path d="M14 100V56a36 36 0 0 1 72 0v44z" fill="${k ? '#f2a916' : '#8a5a2b'}" stroke="${INK}" stroke-width="5"/><circle cx="36" cy="46" r="6" fill="${INK}"/><circle cx="64" cy="46" r="6" fill="${INK}"/><ellipse cx="50" cy="66" rx="19" ry="13" fill="${k ? '#ffe08a' : '#d9a066'}"/><ellipse cx="50" cy="59" rx="8" ry="6" fill="#d65a9b" stroke="${INK}" stroke-width="3"/><path d="M45 72h10v9H45z" fill="#fff" stroke="${INK}" stroke-width="3"/>${k ? `<path d="M34 20l2-16 14 8 14-8 2 16z" fill="#ffd36b" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>` : ''}`);
const WORTH = [1, 3, -2];
export const moles = {
  id: 'moles', name: 'ทุบตุ่น', cat: 'tap', tone: 'forest', best: '2–20', text: 'ตุ่นโผล่ตรงไหน ทุบตรงนั้น แต่อย่าทุบระเบิด', tip: 'ทุบตุ่นให้มากที่สุด เว้นระเบิด', rounds: [1, 3, 5], time: 22, most: 200, live: true, unit: 'แต้ม',
  modes: { calm: { name: 'ตุ่นใจดี', text: 'โผล่นานหน่อย', points: ['ตุ่นทองได้ 3 แต้ม'] }, wild: { name: 'ตุ่นคลั่ง', text: 'ไวและมาพร้อมกันหลายตัว', points: ['ระเบิดเสีย 2 แต้ม'] } },
  make(r, round, mode) {
    const wild = mode === 'wild', seq = [], free = Array(9).fill(0);
    for (let t = 500; t < 20400;) {
      const k = t / 20400, stay = Math.round((wild ? 1050 : 1350) - k * (wild ? 350 : 400)), open = range(9).filter(i => free[i] <= t);
      if (open.length) { const h = r.pick(open), p = r.f(); seq.push([Math.round(t), h, p < 0.1 ? 1 : p < (wild ? 0.3 : 0.22) ? 2 : 0, stay]); free[h] = t + stay + 250; }
      t += (wild ? 520 : 760) * (1 - k * 0.4) * (0.7 + r.f() * 0.6);
    }
    return { q: { seq } };
  },
  points: (n, q) => 1000 * Math.min(1, n / Math.max(1, q.seq.reduce((a, s) => a + Math.max(0, WORTH[s[2]]), 0) * 0.92)),
  bot: (r, q, k, level, mode, limit) => { const all = q.seq.reduce((a, s) => a + Math.max(0, WORTH[s[2]]), 0); return { t: limit, a: Math.round(all * ({ easy: 0.42, mid: 0.62, hard: 0.82 }[level] + r.f() * 0.1)) }; },
  say: n => `${n} แต้ม`,
  ui(x) {
    let n = 0;
    const timers = [], up = Array(9).fill(null);
    x.box.innerHTML = `<h2 class="pt-q">ได้ <i class="pt-next">0</i> แต้ม</h2><div class="pt-holes">${range(9).map(i => `<button data-i="${i}" aria-label="หลุม ${i + 1}"><i></i></button>`).join('')}</div>`;
    const el = i => x.box.querySelector(`[data-i="${i}"]`), num = x.box.querySelector('.pt-next');
    for (const [t, h, k, stay] of x.q.seq) {
      const wait = t - x.elapsed();
      if (wait < 0) continue;
      timers.push(setTimeout(() => { up[h] = k; el(h).firstChild.innerHTML = mole(k); el(h).className = 'up'; }, wait), setTimeout(() => { if (up[h] === k && el(h).className === 'up') { up[h] = null; el(h).className = ''; } }, wait + stay));
    }
    const whack = i => {
      const k = up[i], b = el(i);
      if (k === null) return;
      up[i] = null;
      b.className = 'bonk';
      n = Math.max(0, n + WORTH[k]);
      num.textContent = n;
      x.pop(b, k === 2 ? '−2' : '+' + WORTH[k], k === 2 ? 'red' : '');
      if (k === 2) x.bad(b, 'hit'); else x.sfx(k ? 'chip' : 'play');
      x.tick(n);
    };
    x.on('pointerdown', e => { const b = e.target.closest('[data-i]'); if (b) whack(+b.dataset.i); });
    x.key(e => { if (/^[1-9]$/.test(e.key)) whack([6, 7, 8, 3, 4, 5, 0, 1, 2][e.key - 1]); });
    return { off() { timers.forEach(clearTimeout); }, end() { x.send(n); } };
  },
  thumb: () => `<ellipse cx="75" cy="84" rx="52" ry="13" fill="#0006"/><svg x="38" y="10" width="74" height="74" viewBox="0 0 100 100">${mole(0).replace(/<\/?svg[^>]*>/g, '')}</svg><g transform="rotate(28 118 26)"><rect x="98" y="12" width="40" height="24" rx="6" fill="#e8432f" stroke="${INK}" stroke-width="4"/><rect x="114" y="36" width="8" height="34" rx="3" fill="#c98b4a" stroke="${INK}" stroke-width="3"/></g>`,
  how: [['ทุบตุ่นที่โผล่', 'ตุ่นธรรมดา 1 แต้ม ตุ่นทอง 3 แต้ม ยิ่งนานยิ่งไว บนคอมใช้แป้นตัวเลขได้', () => mole(1)], ['อย่าทุบระเบิด', 'ทุบระเบิดเสีย 2 แต้ม ปล่อยผ่านไปเฉยๆ', () => mole(2)]],
};

// ---------- ต่อหอคอย ----------
export const tower = {
  id: 'tower', name: 'ต่อหอคอย', cat: 'tap', tone: 'teal', best: '2–20', text: 'ปล่อยบล็อกให้ซ้อนตรงกัน ส่วนที่เกินจะขาดหาย', tip: 'แตะเพื่อปล่อยบล็อก', rounds: [1, 3, 5], time: 45, most: 60, live: true, unit: 'ชั้น',
  modes: { slow: { name: 'ค่อยๆ ต่อ', text: 'เริ่มช้า เร็วขึ้นทีละนิด', points: ['สูงสุดชนะ'] }, fast: { name: 'ลมแรง', text: 'เร็วตั้งแต่ชั้นแรก ฐานแคบ', points: ['ใจต้องนิ่ง'] } },
  make: () => ({ q: {} }),
  points: n => Math.min(1000, n * 50),
  bot: (r, q, k, level) => { const n = { easy: 5, mid: 9, hard: 14 }[level] + r.int(6); return { t: n * 1500 + 1500, a: n }; },
  say: n => `${n} ชั้น`,
  ui(x) {
    const fast = x.mode === 'fast', H = 9;
    let n = 0, w = fast ? 30 : 40, left = 50 - w / 2, over = false, raf = 0, born = performance.now(), pos = 0, side = 1;
    x.box.innerHTML = '<button class="pt-tower" data-hit aria-label="แตะเพื่อปล่อยบล็อก"><div class="tw"></div><b class="tn">0</b></button>';
    const box = x.box.querySelector('.tw'), tone = i => `hsl(${(i * 17 + 8) % 360} 72% 56%)`;
    const add = (cls, l, wd, i, y = i) => { const e = document.createElement('i'); e.className = cls; e.style.cssText = `left:${l}%;width:${wd}%;bottom:${y * H}%;height:${H}%;--c:${i ? tone(i) : '#c9b17c'}`; box.append(e); return e; };
    add('bk', left, w, 0);
    let now = add('bk go', 0, w, 1);
    const speed = () => (fast ? 1050 : 1500) * Math.max(0.5, 1 - n * 0.028);
    const draw = () => {
      if (over) return;
      const t = ((performance.now() - born) / speed()) % 2, k = t < 1 ? t : 2 - t, s = side > 0 ? k : 1 - k;
      pos = s * (100 - w);
      now.style.left = pos + '%';
      raf = requestAnimationFrame(draw);
    };
    draw();
    const drop = () => {
      if (over || performance.now() - born < 160) return;
      let off = pos - left;
      const good = Math.abs(off) < 1.6;
      if (good) { off = 0; pos = left; now.style.left = left + '%'; }
      const keep = w - Math.abs(off);
      now.classList.remove('go');
      if (keep <= 0) { over = true; now.classList.add('fall'); x.sfx('lose'); x.send(n); return; }
      if (off) {
        const l = Math.max(pos, left), cut = add('bk cut', off > 0 ? left + w : pos, Math.abs(off), n + 1);
        now.style.left = l + '%'; now.style.width = keep + '%';
        setTimeout(() => cut.remove(), 700);
        left = l; w = keep;
      }
      n++;
      if (good) { now.classList.add('perfect'); w = Math.min(fast ? 30 : 40, w + 1.2); x.note(Math.min(11, n % 12)); } else x.sfx('play');
      x.box.querySelector('.tn').textContent = n;
      box.style.transform = `translateY(${Math.max(0, n - 5) * H}%)`;
      if (n > 14) box.children[0]?.remove();
      x.tick(n);
      if (n >= 60) { over = true; x.send(n); return; }
      side *= -1;
      born = performance.now();
      now = add('bk go', 0, w, n + 1);
    };
    x.on('pointerdown', e => { if (e.target.closest('[data-hit]')) drop(); });
    key(x, drop);
    return { off() { over = true; cancelAnimationFrame(raf); }, end() { if (!over) x.send(n); } };
  },
  thumb: () => [[36, 78, 60], [42, 62, 54], [42, 46, 50], [46, 30, 44], [70, 10, 44]].map(([X, y, wd], i) => `<rect x="${X}" y="${y}" width="${wd}" height="16" rx="3" fill="${HUES[(i + 3) % 7]}" stroke="${INK}" stroke-width="3.5"/>`).join('') + `<path d="M122 18h12M56 18H44" stroke="${PAPER}" stroke-width="4" stroke-linecap="round"/>`,
  how: [['รอจังหวะแล้วแตะ', 'บล็อกแกว่งซ้ายขวา แตะเพื่อปล่อยให้ซ้อนบนชั้นล่าง', () => svg(`<rect x="22" y="62" width="56" height="22" rx="4" fill="#2a68dc" stroke="${INK}" stroke-width="5"/><rect x="34" y="20" width="56" height="22" rx="4" fill="#f2a916" stroke="${INK}" stroke-width="5"/>`)], ['ส่วนเกินขาดทิ้ง', 'ยิ่งวางเบี้ยวบล็อกยิ่งแคบ วางตรงเป๊ะได้ความกว้างคืนนิดหน่อย พลาดทั้งบล็อกคือจบ', () => svg(`<rect x="22" y="58" width="56" height="22" rx="4" fill="#2a68dc" stroke="${INK}" stroke-width="5"/><rect x="34" y="34" width="44" height="22" rx="4" fill="#f2a916" stroke="${INK}" stroke-width="5"/><rect x="84" y="50" width="12" height="20" rx="3" fill="#f2a916" stroke="${INK}" stroke-width="4" transform="rotate(24 90 60)"/>`)]],
};

// ---------- ชักเย่อ ----------
const SIDES = [['ทีมแดง', HUES[0]], ['ทีมน้ำเงิน', HUES[3]]];
const pull = (players, t) => { const l = players.filter(p => p.team === t); return l.length ? l.reduce((n, p) => n + p.n, 0) / l.length : 0; };
export const tug = {
  id: 'tug', name: 'ชักเย่อ', cat: 'tap', tone: 'sand', best: '4–30', text: 'แบ่งสองทีม รัวนิ้วดึงเชือกไปฝั่งตัวเอง', tip: 'รัวปุ่มช่วยทีมดึงเชือก', rounds: [3, 5, 7], time: 11, most: 260, live: true, teams: true, unit: 'ที',
  modes: { mash: { name: 'รัวไม่ยั้ง', text: 'กดปุ่มเดียวให้ไวที่สุด', points: ['ทีมชนะได้โบนัส'] }, swap: { name: 'ซ้ายขวาสลับ', text: 'ต้องกดซ้ายขวาสลับกันถึงนับ', points: ['ใช้สองนิ้ว'] } },
  make: () => ({ q: { win: -1 } }),
  points: n => Math.min(600, n * 7),
  settle(g) { const a = pull(g.players, 0), b = pull(g.players, 1); g.q = { win: Math.abs(a - b) < 0.01 ? -1 : a > b ? 0 : 1 }; for (const p of g.players) { p.ok = p.team === g.q.win; if (p.ok && p.n) p.gain += 400; } },
  bot: (r, q, k, level, mode, limit) => ({ t: limit, a: Math.round((limit / 1000) * ({ easy: 3.6, mid: 5, hard: 6.6 }[level] + r.f() * 1.2) * (mode === 'swap' ? 0.9 : 1)) }),
  say: n => `${n} ที`,
  ui(x) {
    let n = 0, last = -1;
    const me = x.v().me?.team ?? 0, swap = x.mode === 'swap';
    x.box.innerHTML = `<h2 class="pt-q">คุณอยู่ <b style="color:${['#ff8b7a', '#8fb8ff'][me]}">${SIDES[me][0]}</b></h2><div class="pt-rope"><div class="line"><i class="knot"></i><span class="a">${svg(critter([0, 1, 1, 1]))}${svg(critter([0, 3, 0, 1]))}</span><span class="b">${svg(critter([3, 0, 5, 1]))}${svg(critter([3, 1, 0, 1]))}</span></div><u></u></div>
      <div class="pt-mash">${swap ? `<button class="pt-hit" data-s="0" style="--b:${SIDES[me][1]}">ซ้าย</button><button class="pt-hit" data-s="1" style="--b:${SIDES[me][1]}">ขวา</button>` : `<button class="pt-hit" data-s="0" style="--b:${SIDES[me][1]}">ดึง!</button>`}</div>`;
    const line = x.box.querySelector('.line'), move = v => { const d = Math.max(-1, Math.min(1, (pull(v.players, 1) - pull(v.players, 0)) / 14)); line.style.transform = `translateX(${d * 26}%)`; };
    move(x.v());
    const go = s => {
      if (swap && s === last) return;
      last = s;
      n++;
      x.box.querySelectorAll('.pt-hit')[s].animate([{ transform: 'scale(.93)' }, { transform: 'none' }], 110);
      if (n % 4 === 0) x.sfx('tap');
      x.tick(n);
    };
    x.on('pointerdown', e => { const b = e.target.closest('[data-s]'); if (b) go(+b.dataset.s); });
    x.key(e => { if (e.repeat) return; if (e.key === ' ' && !swap) { e.preventDefault(); go(0); } else if (swap && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) go(e.key === 'ArrowLeft' ? 0 : 1); });
    return { got: move, end() { x.send(n); }, show(v) { move(v); x.box.querySelector('h2').innerHTML = v.q.win < 0 ? 'เสมอกัน' : `<b style="color:${['#ff8b7a', '#8fb8ff'][v.q.win]}">${SIDES[v.q.win][0]}</b> ชนะ!`; } };
  },
  thumb: () => `<path d="M30 62h90" stroke="#d9a066" stroke-width="7" stroke-linecap="round"/><path d="M70 54h10v16H70z" fill="#e8432f" stroke="${INK}" stroke-width="3"/><g transform="translate(4 26) scale(.46)">${critter([0, 1, 1, 1])}</g><g transform="translate(100 26) scale(.46)">${critter([3, 0, 5, 1])}</g>`,
  how: [['แบ่งทีมให้อัตโนมัติ', 'ทุกรอบสลับทีมใหม่ จำนวนคนไม่เท่ากันก็แฟร์ เพราะคิดเป็นค่าเฉลี่ยต่อคน', () => svg(critter([0, 1, 1, 1]))], ['รัวปุ่มให้ไว', 'ทีมที่ชนะได้โบนัสทุกคน ใครกดเยอะได้แต้มเพิ่ม บนคอมกดเว้นวรรคได้', () => svg(critter([3, 0, 5, 1]))]],
};

// ---------- ยกธง ----------
const FLAGC = [['แดง', '#e8432f'], ['ขาว', '#fffaf0'], ['น้ำเงิน', '#2a68dc']], ORDER = [['ยก', 'ขึ้น!'], ['เอา', 'ลง!'], ['อย่ายก', '!'], ['อย่าเอา', 'ลง!']];
const waving = (c, up) => svg(`<path d="M20 94V8" stroke="#c98b4a" stroke-width="8" stroke-linecap="round"/><path d="M22 ${up ? 12 : 52}q18-8 32 0t32 0v36q-18 8-32 0t-32 0z" fill="${FLAGC[c][1]}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`);
export const raise = {
  id: 'raise', name: 'ยกธง', cat: 'tap', tone: 'plum', best: '2–20', text: 'ฟังคำสั่งให้ดี ยก ไม่ยก เอาลง อย่าเอาลง', tip: 'ทำตามคำสั่งให้ทัน ระวังคำว่าอย่า', rounds: [1, 3, 5], time: (m, q) => q.end / 1000 + 0.6, most: 40, live: true, unit: 'ข้อ',
  modes: { two: { name: 'สองสี', text: 'แดงกับขาว 14 คำสั่ง', points: ['ค่อยๆ เร็วขึ้น'] }, three: { name: 'สามสี', text: 'เพิ่มน้ำเงิน 18 คำสั่ง', points: ['มือพันกันแน่'] } },
  make(r, round, mode) {
    const k = mode === 'three' ? 3 : 2, len = k === 3 ? 18 : 14, up = Array(k).fill(0), cmds = [];
    let t = 700;
    for (let i = 0; i < len; i++) {
      const c = r.int(k), not = r.f() < 0.3, o = (up[c] ? 1 : 0) + (not ? 2 : 0), ms = Math.round(Math.max(820, 1750 - i * 62 - round * 40));
      if (!not) up[c] = 1 - up[c];
      cmds.push([Math.round(t), c, o, ms, [...up]]);
      t += ms;
    }
    return { q: { k, cmds, end: Math.round(t) } };
  },
  points: (n, q) => 1000 * Math.min(1, n / q.cmds.length) ** 1.3,
  bot: (r, q, k, level, mode, limit) => ({ t: limit, a: Math.min(q.cmds.length, Math.round(q.cmds.length * ({ easy: 0.55, mid: 0.75, hard: 0.92 }[level] + r.f() * 0.12))) }),
  say: (n, q) => `${n}/${q.cmds.length} ข้อ`,
  ui(x) {
    const { k, cmds } = x.q, up = Array(k).fill(0), timers = [];
    let n = 0;
    x.box.innerHTML = `<h2 class="pt-order" aria-live="assertive">เตรียมตัว</h2><div class="pt-flags">${range(k).map(c => `<button data-i="${c}" aria-label="ธงสี${FLAGC[c][0]}">${waving(c, 0)}<b>${FLAGC[c][0]}</b></button>`).join('')}</div>`;
    const head = x.box.querySelector('h2'), paint = () => x.box.querySelectorAll('[data-i]').forEach((b, c) => b.classList.toggle('up', !!up[c]));
    for (const [t, c, o, ms, want] of cmds) {
      const wait = t - x.elapsed();
      if (wait < 0) continue;
      timers.push(setTimeout(() => { head.className = 'pt-order say'; head.innerHTML = `${ORDER[o][0]}<b style="color:${c === 0 ? '#ff8b7a' : c === 2 ? '#8fb8ff' : '#fff'}">${FLAGC[c][0]}</b>${ORDER[o][1]}`; x.sfx('msg'); }, wait));
      timers.push(setTimeout(() => {
        const ok = want.every((w, i) => w === up[i]);
        head.className = 'pt-order ' + (ok ? 'ok' : 'no');
        if (ok) { n++; x.tick(n); x.note(n % 12); } else { x.bad(); want.forEach((w, i) => { up[i] = w; }); paint(); }
      }, wait + ms - 90));
    }
    x.on('pointerdown', e => { const b = e.target.closest('[data-i]'); if (!b) return; const c = +b.dataset.i; up[c] = 1 - up[c]; paint(); x.sfx('peek'); });
    x.key(e => { const c = { 1: 0, 2: 1, 3: 2, ArrowLeft: 0, ArrowRight: k - 1 }[e.key]; if (c !== undefined && c < k && !e.repeat) { up[c] = 1 - up[c]; paint(); } });
    return { off() { timers.forEach(clearTimeout); }, end() { x.send(n); }, show() { head.className = 'pt-order'; head.textContent = `ถูก ${n} จาก ${cmds.length} ข้อ`; } };
  },
  thumb: () => `<svg x="8" y="4" width="66" height="92" viewBox="0 0 100 100">${waving(0, 1).replace(/<\/?svg[^>]*>/g, '')}</svg><svg x="76" y="4" width="66" height="92" viewBox="0 0 100 100">${waving(1, 1).replace(/<\/?svg[^>]*>/g, '')}</svg>`,
  how: [['อ่านคำสั่ง', 'เช่น ยกแดงขึ้น หรือ อย่าเอาขาวลง ถ้ามีคำว่าอย่า ให้อยู่เฉยๆ', () => waving(0, 1)], ['แตะธงให้ทัน', 'แตะที่ธงเพื่อยกขึ้นหรือเอาลง ก่อนคำสั่งถัดไปมา ผิดแล้วเล่นต่อได้', () => waving(1, 1)]],
};

// ---------- ดวลพิมพ์ไว ----------
const WORDS = ['มะม่วง', 'ก๋วยเตี๋ยว', 'รถไฟฟ้า', 'นักสืบ', 'ชานมไข่มุก', 'พระอาทิตย์', 'แม่เหล็ก', 'จักรยาน', 'หมูกระทะ', 'กระต่าย', 'ผ้าขนหนู', 'เครื่องบิน', 'ทะเลหมอก', 'ปลาหมึก', 'ร่มกันแดด', 'ตู้เย็น', 'แตงโม', 'หุ่นยนต์', 'กาแฟเย็น', 'ดอกทานตะวัน', 'ไข่เจียว', 'พัดลม', 'น้ำแข็งไส', 'สนามบิน', 'ลูกชิ้นปิ้ง', 'กล่องดนตรี', 'หมอนข้าง', 'เข็มทิศ', 'ส้มตำ', 'หนังสือพิมพ์', 'ช้างน้อย', 'รองเท้าแตะ', 'ตลาดนัด', 'กระเป๋าเป้', 'ข้าวเหนียว', 'ปิงปอง', 'ภูเขาไฟ', 'บันไดเลื่อน', 'โทรศัพท์', 'ขนมปังปิ้ง', 'สายรุ้ง', 'นาฬิกา', 'เต่าทะเล', 'ไมโครโฟน', 'ผีเสื้อ', 'ห้องสมุด', 'ถุงเท้า', 'แปรงสีฟัน'];
const LINES = ['วันนี้กินอะไรดี', 'ขอห้านาทีเดี๋ยวตื่น', 'ใครกินขนมในตู้เย็น', 'ประชุมนี้สรุปสั้นๆ ได้ไหม', 'แมวนอนทับคีย์บอร์ดอีกแล้ว', 'พรุ่งนี้จะเริ่มออกกำลังกาย', 'ฝนตกทุกครั้งที่ซักผ้า', 'กาแฟแก้วที่สามของวัน', 'ลืมว่าเดินมาหยิบอะไร', 'ขอโทษครับไมค์ปิดอยู่', 'ปลาเผาอร่อยกว่าปลาทอด', 'รถติดเพราะรถเยอะ', 'ยักษ์ใหญ่ไล่ยักษ์เล็ก', 'เช้าฟาดผัดฟักเย็นฟาดฟักผัด', 'ทหารถือปืนแบกปูนไปโบกตึก', 'ระนองระยองยะลา', 'หมูหมึกกุ้งอุ๋งอุ๋ง', 'ใครขโมยถุงเท้าข้างซ้าย', 'เงินเดือนออกแล้วก็หมดแล้ว', 'อีกตาเดียวแล้วจะนอน', 'ช้อนส้อมหายไปไหนหมด', 'แบตเหลือหนึ่งเปอร์เซ็นต์', 'ห้ามให้อาหารเจ้าของห้อง', 'เดี๋ยวโทรกลับนะ'];
const plain = s => String(s ?? '').normalize('NFC').replace(/ํา/g, 'ำ').replace(/[\s\u200b-\u200d]+/g, '');
export const typing = {
  id: 'typing', name: 'ดวลพิมพ์ไว', cat: 'tap', tone: 'teal', best: '2–20', text: 'เห็นคำแล้วพิมพ์ตาม ใครนิ้วไวกว่ากัน', tip: 'พิมพ์ตามให้ถูกทุกตัว', rounds: [5, 8, 12], time: m => (m === 'line' ? 30 : 16), tries: 99, free: true, live: true, most: 100, unit: '%',
  modes: { word: { name: 'คำสั้น', text: 'พิมพ์ทีละคำ', points: ['16 วิต่อคำ'] }, line: { name: 'ทั้งประโยค', text: 'ประโยคฮาๆ ยาวขึ้นหน่อย', points: ['30 วิต่อประโยค'] } },
  make(r, round, mode) { const l = mode === 'line' ? LINES : WORDS; return { q: { text: l[(r.int(l.length))] } }; },
  judge: (key, v, q) => ({ ok: plain(v).toLowerCase() === plain(q.text) }),
  bot: (r, q, key, level) => { const s = skill(level, r); return { t: (1300 + [...q.text].length * 330) * s.slow, a: q.text, n: 96 }; },
  dock: '<form id="pt-type"><input id="pt-in" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" placeholder="พิมพ์ตรงนี้" aria-label="พิมพ์ตามคำบนจอ"></form>',
  ui(x) {
    const want = plain(x.q.text), input = document.getElementById('pt-in');
    let sent = false;
    x.box.innerHTML = `<h2 class="pt-word">${x.q.text}</h2><div class="pt-prog"><i></i></div>`;
    const bar = x.box.querySelector('.pt-prog i');
    input.value = '';
    input.className = '';
    input.focus({ preventScroll: true });
    const look = () => {
      if (sent) return;
      const s = plain(input.value), good = want.startsWith(s), n = good ? Math.round(s.length / want.length * 100) : 0;
      input.className = s && !good ? 'bad' : '';
      if (good) { bar.style.transform = `scaleX(${n / 100})`; if (n < 100) x.tick(n); }
      if (s === want) { sent = true; input.className = 'ok'; x.sfx('chip'); x.send(input.value); }
    };
    input.oninput = look;
    input.form.onsubmit = e => { e.preventDefault(); if (!sent && plain(input.value) !== want) x.bad(input); };
    return { off() { input.oninput = null; input.value = ''; input.className = ''; } };
  },
  thumb: () => `<rect x="14" y="22" width="122" height="58" rx="11" fill="${PAPER}" stroke="${INK}" stroke-width="5"/>${range(3).map(j => range(j === 2 ? 1 : 7 - j).map(i => `<rect x="${j === 2 ? 48 : 24 + i * 15 + j * 7}" y="${32 + j * 14}" width="${j === 2 ? 54 : 11}" height="10" rx="2.5" fill="${(i + j) % 5 === 2 ? '#e8432f' : INK}"/>`).join('')).join('')}`,
  how: [['อ่านคำบนจอ', 'ทุกคนได้คำเดียวกันพร้อมกัน', () => thing(20)], ['พิมพ์ให้ตรง', 'พิมพ์ครบถูกทุกตัวส่งให้เอง ช่องจะแดงถ้าพิมพ์ผิด เว้นวรรคไม่นับ', () => svg(`<rect x="10" y="30" width="80" height="40" rx="10" fill="${PAPER}" stroke="${INK}" stroke-width="5"/><path d="M24 40v20" stroke="#e8432f" stroke-width="5" stroke-linecap="round"/><path d="M34 50h34" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`)]],
};
