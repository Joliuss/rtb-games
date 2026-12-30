// เกมปริศนาแบบทำให้เสร็จ: ทุกคนได้กระดานหน้าตาเดียวกันของตัวเอง ใครเสร็จก่อนได้แต้มมากกว่า
import { THINGS, thing, SCENES, scene, svg, INK, PAPER, HUES } from '../art.js';
import { skill, progress } from '../core.js';

const range = n => Array.from({ length: n }, (_, i) => i);
/** บอทค่อยๆ ทำ: ช้าเกินเวลาก็ได้ไม่ครบ */
const grind = sec => (r, q, key, level, mode, limit) => { const t = (typeof sec === 'function' ? sec(mode, q) : sec) * 1000 * skill(level, r).slow; return t < limit - 500 ? { t, a: 100 } : { t: limit - 400, a: Math.floor(limit / t * 95) }; };
const solo = { points: progress, most: 100, live: true, unit: '%', rounds: [1, 3, 5] };
const best = '2–12';

// ---------- จับคู่ความจำ ----------
export const pairs = {
  id: 'pairs', name: 'จับคู่ความจำ', cat: 'quiz', tone: 'plum', best, text: 'เปิดไพ่ทีละสองใบ จำให้ได้ว่าใบไหนอยู่ไหน', tip: 'เปิดไพ่หาคู่ให้ครบ', ...solo, time: m => (m === 'big' ? 100 : 60),
  modes: { small: { name: '8 คู่', text: 'กระดาน 4×4', points: ['60 วิต่อรอบ'] }, big: { name: '12 คู่', text: 'กระดาน 4×6 จำกันหัวหมุน', points: ['100 วิต่อรอบ'] } },
  make(r, round, mode) { const l = r.some(range(THINGS.length), mode === 'big' ? 12 : 8); return { q: { cells: r.shuffle([...l, ...l]) } }; },
  bot: grind(m => (m === 'big' ? 62 : 36)),
  ui(x) {
    const { cells } = x.q, open = [], won = new Set();
    let lock = false;
    x.box.innerHTML = `<div class="pt-cards n${cells.length}">${cells.map((c, i) => `<button data-i="${i}" aria-label="ไพ่ใบที่ ${i + 1}"><i class="f"></i><i class="b">${thing(c)}</i></button>`).join('')}</div>`;
    const el = i => x.box.querySelector(`[data-i="${i}"]`);
    x.on('click', e => {
      const b = e.target.closest('[data-i]'), i = b && +b.dataset.i;
      if (!b || lock || won.has(i) || open.includes(i)) return;
      b.classList.add('up');
      b.setAttribute('aria-label', THINGS[cells[i]][0]);
      open.push(i);
      x.sfx('draw');
      if (open.length < 2) return;
      const [p, q] = open.splice(0);
      if (cells[p] === cells[q]) {
        won.add(p).add(q);
        for (const k of [p, q]) el(k).classList.add('won');
        x.note(won.size / 2);
        const n = Math.round(won.size / cells.length * 100);
        if (n === 100) x.send(100); else x.tick(n);
      } else {
        lock = true;
        setTimeout(() => { lock = false; for (const k of [p, q]) { el(k)?.classList.remove('up'); el(k)?.setAttribute('aria-label', `ไพ่ใบที่ ${k + 1}`); } }, 750);
      }
    });
    return { show() { x.box.querySelectorAll('[data-i]').forEach(b => b.classList.add('up')); } };
  },
  thumb: () => range(8).map(i => { const X = 18 + (i % 4) * 30, Y = 8 + Math.floor(i / 4) * 44, up = i === 1 || i === 6; return `<rect x="${X}" y="${Y}" width="26" height="38" rx="5" fill="${up ? PAPER : '#7b5bd6'}" stroke="${INK}" stroke-width="3"/>${up ? `<g transform="translate(${X + 3} ${Y + 9}) scale(.2)">${THINGS[1][1]}</g>` : `<circle cx="${X + 13}" cy="${Y + 19}" r="6" fill="#f2a916"/>`}`; }).join(''),
  how: [['เปิดทีละสองใบ', 'ถ้าเหมือนกันไพ่จะเปิดค้างไว้ ถ้าไม่เหมือนจะคว่ำกลับ', () => thing(1)], ['จำแล้วจับให้ครบ', 'ทุกคนได้กระดานเรียงเหมือนกัน แต่เปิดของใครของมัน', () => svg(`<rect x="24" y="12" width="52" height="76" rx="10" fill="#7b5bd6" stroke="${INK}" stroke-width="5"/><circle cx="50" cy="50" r="14" fill="#f2a916"/>`)]],
};

// ---------- แข่งไล่ตัวเลข ----------
export const numbers = {
  id: 'numbers', name: 'ไล่ตัวเลข', cat: 'quiz', tone: 'navy', best: '2–20', text: 'แตะ 1 2 3 ไปจนหมด ใครตาไวกว่ากัน', tip: 'แตะตัวเลขตามลำดับ', ...solo, time: m => (m === 'n16' ? 35 : 60),
  modes: { n16: { name: '1 ถึง 16', text: 'รอบสั้น จบไว', points: ['35 วิต่อรอบ'] }, n25: { name: '1 ถึง 25', text: 'ตารางใหญ่ กวาดตาให้ทั่ว', points: ['60 วิต่อรอบ'] }, back: { name: 'ถอยหลัง 25 ถึง 1', text: 'สมองสลับด้าน', points: ['60 วิต่อรอบ'] } },
  make(r, round, mode) { return { q: { cells: r.shuffle(range(mode === 'n16' ? 16 : 25).map(i => i + 1)) } }; },
  bot: grind(m => (m === 'n16' ? 17 : 33)),
  ui(x) {
    const { cells } = x.q, n = cells.length, back = x.mode === 'back';
    let got = 0;
    const want = () => (back ? n - got : got + 1);
    x.box.innerHTML = `<h2 class="pt-q">ต่อไป <i class="pt-next">${want()}</i></h2><div class="pt-opts grid num" style="--n:${Math.sqrt(n)}">${cells.map(c => `<button class="cell" data-i="${c}">${c}</button>`).join('')}</div>`;
    x.on('pointerdown', e => {
      const b = e.target.closest('[data-i]');
      if (!b || got === n || b.classList.contains('won')) return;
      if (+b.dataset.i !== want()) { x.bad(b); return; }
      got++;
      b.classList.add('won');
      x.note(got % 12);
      x.box.querySelector('.pt-next').textContent = got === n ? 'ครบแล้ว' : want();
      if (got === n) x.send(100); else x.tick(Math.round(got / n * 100));
    });
    return {};
  },
  thumb: () => [7, 2, 5, 4, 1, 8].map((n, i) => { const X = 24 + (i % 3) * 36, Y = 12 + Math.floor(i / 3) * 40; return `<rect x="${X}" y="${Y}" width="32" height="36" rx="7" fill="${n < 3 ? '#149c68' : PAPER}" stroke="${INK}" stroke-width="3.5"/><text x="${X + 16}" y="${Y + 26}" text-anchor="middle" font-family="Bowlby" font-size="20" fill="${n < 3 ? '#fff' : INK}">${n}</text>`; }).join(''),
  how: [['หาเลขถัดไป', 'ตัวเลขสลับที่อยู่ในตาราง เริ่มจาก 1 หรือจากตัวมากสุดในโหมดถอยหลัง', () => svg(`<text x="50" y="68" text-anchor="middle" font-family="Bowlby" font-size="50" fill="${PAPER}">1</text>`)], ['แตะให้ครบ', 'แตะผิดไม่เสียแต้ม แต่เสียเวลา ใครครบก่อนได้มากสุด', () => svg(`<rect x="16" y="16" width="68" height="68" rx="14" fill="#149c68" stroke="${INK}" stroke-width="5"/><text x="50" y="68" text-anchor="middle" font-family="Bowlby" font-size="46" fill="#fff">2</text>`)]],
};

// ---------- ภาพตัดเป็นช่อง (ใช้ในเลื่อนภาพและจิ๊กซอว์) ----------
const sheet = s => `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="pt-scene" viewBox="0 0 120 120">${SCENES[s][1]}</symbol></svg>`;
const piece = (i, n) => { const w = 120 / n; return `<svg viewBox="${i % n * w} ${Math.floor(i / n) * w} ${w} ${w}" preserveAspectRatio="none" aria-hidden="true"><use href="#pt-scene" width="120" height="120"/></svg>`; };
const home = l => l.filter((c, i) => c === i).length;

export const slide = {
  id: 'slide', name: 'เลื่อนภาพ', cat: 'quiz', tone: 'teal', best: '2–8', text: 'เลื่อนแผ่นทีละช่องจนได้ภาพเต็ม', tip: 'เลื่อนแผ่นเข้าช่องว่างให้เป็นภาพ', ...solo, time: m => (m === 's4' ? 240 : 120),
  modes: { s3: { name: '3×3', text: '8 แผ่น กำลังดี', points: ['2 นาทีต่อรอบ'] }, s4: { name: '4×4', text: '15 แผ่น สำหรับคนใจเย็น', points: ['4 นาทีต่อรอบ'] } },
  make(r, round, mode) {
    const n = mode === 's4' ? 4 : 3, l = range(n * n), gap = n * n - 1;
    let at = gap, was = -1;
    for (let k = 0; k < n * n * 14 || home(l) > n; k++) {
      const next = [at - n, at + n, at % n ? at - 1 : -1, at % n < n - 1 ? at + 1 : -1].filter(p => p >= 0 && p < n * n && p !== was);
      const to = r.pick(next);
      [l[at], l[to]] = [l[to], l[at]];
      was = at; at = to;
    }
    return { q: { n, l, s: r.int(SCENES.length) } };
  },
  bot: grind(m => (m === 's4' ? 230 : 95)),
  ui(x) {
    const { n, l: from, s } = x.q, l = [...from], gap = n * n - 1;
    x.box.innerHTML = `${sheet(s)}<div class="pt-side"><div class="pt-slide" style="--n:${n}">${range(gap).map(i => `<button data-i="${i}" aria-label="แผ่น ${i + 1}">${piece(i, n)}<b>${i + 1}</b></button>`).join('')}</div><div class="pt-goal">${scene(s)}<span>ภาพเต็ม</span></div></div>`;
    const place = () => l.forEach((c, i) => { const e = x.box.querySelector(`[data-i="${c}"]`); if (e) e.style.transform = `translate(${i % n * 100}%,${Math.floor(i / n) * 100}%)`; });
    const move = i => { // แตะแผ่นไหนก็ได้ในแถวเดียวกับช่องว่าง เลื่อนไปทั้งแถว
      const g = l.indexOf(gap), row = Math.floor(i / n) === Math.floor(g / n), col = i % n === g % n;
      if (i === g || (!row && !col)) return false;
      const step = (row ? 1 : n) * Math.sign(i - g);
      for (let k = g; k !== i; k += step) l[k] = l[k + step];
      l[i] = gap;
      place();
      x.sfx('tap');
      const done = l.every((c, k) => c === k);
      if (done) { x.box.querySelector('.pt-slide').classList.add('full'); x.send(100); } else x.tick(Math.min(95, Math.round((home(l) - (l[gap] === gap)) / gap * 100)));
      return true;
    };
    place();
    x.on('pointerdown', e => { const b = e.target.closest('[data-i]'); if (b && !move(l.indexOf(+b.dataset.i))) x.bad(b); });
    x.key(e => { const g = l.indexOf(gap), to = { ArrowLeft: g % n < n - 1 && g + 1, ArrowRight: g % n && g - 1, ArrowUp: g + n < n * n && g + n, ArrowDown: g - n >= 0 && g - n }[e.key]; if (typeof to === 'number') { e.preventDefault(); if (to !== g) move(to); } });
    return {};
  },
  thumb: () => `<g transform="translate(29 4)"><rect width="92" height="92" rx="7" fill="${INK}"/>${range(8).map(i => { const k = [0, 1, 2, 3, 7, 4, 6, 5][i], p = [0, 1, 2, 3, 4, 5, 6, 8][i], w = 40; return `<svg x="${4 + p % 3 * 28.4}" y="${4 + Math.floor(p / 3) * 28.4}" width="27" height="27" viewBox="${k % 3 * w} ${Math.floor(k / 3) * w} ${w} ${w}">${SCENES[0][1]}</svg>`; }).join('')}</g>`,
  how: [['ดูภาพเต็ม', 'ภาพตัวอย่างอยู่ข้างกระดาน แต่ละแผ่นมีเลขกำกับช่วยเรียง', () => scene(0)], ['แตะแผ่นข้างช่องว่าง', 'แผ่นจะเลื่อนเข้าไปแทน แตะไกลๆ ในแถวเดียวกันก็เลื่อนทั้งแถว บนคอมใช้ลูกศรได้', () => svg(`<rect x="6" y="28" width="42" height="42" rx="8" fill="#f2a916" stroke="${INK}" stroke-width="5"/><rect x="54" y="28" width="42" height="42" rx="8" fill="none" stroke="${PAPER}" stroke-width="4" stroke-dasharray="8 7"/><path d="M34 49h40m-11-11l11 11-11 11" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`)]],
};

export const jigsaw = {
  id: 'jigsaw', name: 'จิ๊กซอว์สลับช่อง', cat: 'quiz', tone: 'forest', best, text: 'ภาพถูกสลับชิ้นจนมั่ว จับสลับคืนให้ครบ', tip: 'แตะสองชิ้นเพื่อสลับที่กัน', ...solo, time: m => (m === 'j5' ? 150 : 80),
  modes: { j4: { name: '16 ชิ้น', text: 'พอดีๆ', points: ['80 วิต่อรอบ'] }, j5: { name: '25 ชิ้น', text: 'ชิ้นเล็กลง ดูยากขึ้น', points: ['150 วิต่อรอบ'] } },
  make(r, round, mode) { const n = mode === 'j5' ? 5 : 4; let l; do l = r.shuffle(range(n * n)); while (home(l) > 1); return { q: { n, l, s: r.int(SCENES.length) } }; },
  bot: grind(m => (m === 'j5' ? 105 : 52)),
  ui(x) {
    const { n, l: from, s } = x.q, l = [...from], all = n * n;
    let hold = null;
    x.box.innerHTML = `${sheet(s)}<div class="pt-side"><div class="pt-slide jig" style="--n:${n}">${range(all).map(i => `<button data-i="${i}" aria-label="ชิ้น ${i + 1}">${piece(i, n)}</button>`).join('')}</div><div class="pt-goal">${scene(s)}<span>ภาพเต็ม</span></div></div>`;
    const el = c => x.box.querySelector(`[data-i="${c}"]`), place = () => l.forEach((c, i) => { const e = el(c); e.style.transform = `translate(${i % n * 100}%,${Math.floor(i / n) * 100}%)`; e.classList.toggle('ok', c === i); });
    place();
    x.on('pointerdown', e => {
      const b = e.target.closest('[data-i]');
      if (!b) return;
      const c = +b.dataset.i;
      if (b.classList.contains('ok')) return;
      if (hold === null) { hold = c; b.classList.add('held'); x.sfx('peek'); return; }
      el(hold).classList.remove('held');
      if (hold !== c) {
        const p = l.indexOf(hold), q = l.indexOf(c), was = home(l);
        [l[p], l[q]] = [l[q], l[p]];
        place();
        const now = home(l);
        if (now > was) x.note(now % 12); else x.sfx('tap');
        if (now === all) { x.box.querySelector('.pt-slide').classList.add('full'); x.send(100); } else x.tick(Math.round(now / all * 100));
      }
      hold = null;
    });
    return {};
  },
  thumb: () => `<g transform="translate(29 4)"><rect width="92" height="92" rx="7" fill="${INK}"/>${[0, 5, 2, 3, 4, 1, 6, 8, 7].map((k, p) => `<svg x="${4 + p % 3 * 28.4}" y="${4 + Math.floor(p / 3) * 28.4}" width="27" height="27" viewBox="${k % 3 * 40} ${Math.floor(k / 3) * 40} 40 40">${SCENES[5][1]}</svg>`).join('')}</g>`,
  how: [['แตะชิ้นแรก', 'ชิ้นที่เลือกจะยกขึ้น ดูภาพเต็มข้างกระดานได้ตลอด', () => scene(5, '0 0 60 60')], ['แตะชิ้นที่จะสลับ', 'สองชิ้นสลับที่กันทันที ชิ้นที่ถูกที่แล้วจะล็อกให้', () => scene(5)]],
};

// ---------- เรียงสีในหลอด ----------
const MARKS = ['<circle cx="50" cy="50" r="13"/>', '<path d="M50 34l16 28H34z"/>', '<path d="M37 37h26v26H37z"/>', '<path d="M50 32l17 18-17 18-17-18z"/>', '<path d="M43 33h14v10h10v14H57v10H43V57H33V43h10z"/>', '<path d="M34 42h32v7H34zM34 54h32v7H34z"/>', '<path d="M50 66C32 54 34 38 43 38q6 0 7 6 1-6 7-6c9 0 11 16-7 28z"/>'];
const ball = c => svg(`<circle cx="50" cy="50" r="44" fill="${HUES[c]}" stroke="${INK}" stroke-width="6"/><g fill="#fff" fill-opacity=".9">${MARKS[c]}</g><path d="M22 40a30 30 0 0 1 14-16" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="6" stroke-linecap="round"/>`);
const DEEP = 4;
export const pourable = (t, a, b) => a !== b && t[a].length > 0 && t[b].length < DEEP && (!t[b].length || t[b].at(-1) === t[a].at(-1));
export function pour(t, a, b) { const c = t[a].at(-1); let n = 0; while (t[a].length && t[a].at(-1) === c && t[b].length < DEEP) { t[b].push(t[a].pop()); n++; } return n; }
const single = t => t.length === DEEP && t.every(c => c === t[0]);
export const sorted = t => t.every(k => !k.length || single(k));
/** หาว่าเรียงจนจบได้ไหม (ค้นลึก จำกัดจำนวนครั้ง) */
export function sortable(start, cap = 6000) {
  const seen = new Set(), stack = [start.map(k => [...k])];
  while (stack.length && cap-- > 0) {
    const t = stack.pop(), id = t.map(k => k.join('')).sort().join('|');
    if (seen.has(id)) continue;
    seen.add(id);
    if (sorted(t)) return true;
    for (let a = 0; a < t.length; a++) for (let b = 0; b < t.length; b++) {
      if (!pourable(t, a, b) || single(t[a]) || (!t[b].length && t[a].every(c => c === t[a][0]))) continue;
      const u = t.map(k => [...k]);
      pour(u, a, b);
      stack.push(u);
    }
  }
  return false;
}
export const tubes = {
  id: 'tubes', name: 'เรียงสี', cat: 'quiz', tone: 'brick', best: '2–10', text: 'ย้ายลูกบอลจนแต่ละหลอดมีสีเดียว', tip: 'แตะหลอดต้นทาง แล้วแตะหลอดปลายทาง', ...solo, time: m => (m === 't7' ? 180 : 100),
  modes: { t5: { name: '5 สี', text: 'อุ่นเครื่อง', points: ['100 วิต่อรอบ'] }, t7: { name: '7 สี', text: 'ต้องวางแผน', points: ['3 นาทีต่อรอบ'] } },
  make(r, round, mode) {
    const n = mode === 't7' ? 7 : 5;
    for (;;) {
      const l = r.shuffle(range(n * DEEP).map(i => i % n)), t = [...range(n).map(i => l.slice(i * DEEP, i * DEEP + DEEP)), [], []];
      if (!t.some(single) && sortable(t)) return { q: { t } };
    }
  },
  bot: grind(m => (m === 't7' ? 135 : 66)),
  ui(x) {
    let t = x.q.t.map(k => [...k]), hold = null;
    const log = [], n = t.length - 2;
    x.box.innerHTML = `<div class="pt-tubes" style="--n:${Math.ceil(t.length / 2)}"></div><div class="row"><button class="btn paper sm" data-act="undo">ย้อน</button><button class="btn paper sm" data-act="reset">เริ่มใหม่</button></div>`;
    const wrap = x.box.querySelector('.pt-tubes');
    const paint = fresh => { wrap.innerHTML = t.map((k, i) => `<button class="tube ${hold === i ? 'held' : ''} ${single(k) ? 'full' : ''}" data-i="${i}" aria-label="หลอด ${i + 1} มี ${k.length} ลูก">${k.map((c, j) => `<i class="${fresh && fresh[0] === i && j >= k.length - fresh[1] ? 'in' : ''}">${ball(c)}</i>`).join('')}</button>`).join(''); };
    paint();
    x.on('pointerdown', e => {
      const b = e.target.closest('[data-i]'), i = b && +b.dataset.i;
      if (!b) return;
      if (hold === null) { if (!t[i].length || single(t[i])) return; hold = i; x.sfx('peek'); paint(); return; }
      const from = hold;
      hold = null;
      if (from === i) return paint();
      if (!pourable(t, from, i)) { if (t[i].length) hold = i; x.bad(); return paint(); }
      log.push(t.map(k => [...k]));
      const m = pour(t, from, i);
      paint([i, m]);
      if (single(t[i])) x.note(4 + t.filter(single).length); else x.sfx('chip');
      if (sorted(t)) x.send(100); else x.tick(Math.round(t.filter(single).length / n * 100));
    });
    x.on('click', e => { const a = e.target.closest('[data-act]')?.dataset.act; if (!a) return; if (a === 'undo' && log.length) t = log.pop(); else if (a === 'reset') { t = x.q.t.map(k => [...k]); log.length = 0; } hold = null; paint(); });
    return {};
  },
  thumb: () => [[0, 1, 0], [3, 3, 3], [2, 0, 1, 2], [1, 2]].map((l, i) => `<rect x="${22 + i * 28}" y="8" width="23" height="86" rx="11" fill="#fff2" stroke="${PAPER}" stroke-width="3"/>${l.map((c, j) => `<circle cx="${33.5 + i * 28}" cy="${83 - j * 19.5}" r="8.6" fill="${HUES[c]}" stroke="${INK}" stroke-width="2.4"/>`).join('')}`).join(''),
  how: [['แตะหลอดที่จะย้าย', 'ลูกบนสุดจะลอยขึ้น สีเดียวกันที่ติดกันย้ายไปพร้อมกัน', () => ball(0)], ['แตะหลอดปลายทาง', 'ลงได้เฉพาะหลอดว่าง หรือหลอดที่ลูกบนสุดสีเดียวกัน ตันเมื่อไรกดย้อนหรือเริ่มใหม่', () => ball(3)]],
};

// ---------- เติมตัวเลข ----------
const boxOf = (i, n) => { const r = Math.floor(i / n), c = i % n, w = n === 4 ? 2 : 3; return Math.floor(r / 2) * 10 + Math.floor(c / w); };
const peers = (i, n) => range(n * n).filter(j => j !== i && (Math.floor(j / n) === Math.floor(i / n) || j % n === i % n || boxOf(j, n) === boxOf(i, n)));
const PEERS = { 4: range(16).map(i => peers(i, 4)), 6: range(36).map(i => peers(i, 6)) };
/** นับคำตอบที่เป็นไปได้ หยุดเมื่อเจอสองแบบ */
export function solutions(g, n) {
  let at = -1, few = null;
  for (let i = 0; i < g.length; i++) if (!g[i]) { const can = range(n).map(k => k + 1).filter(k => !PEERS[n][i].some(j => g[j] === k)); if (!few || can.length < few.length) { few = can; at = i; if (can.length < 2) break; } }
  if (at < 0) return 1;
  let sum = 0;
  for (const k of few) { g[at] = k; sum += solutions(g, n); if (sum > 1) break; }
  g[at] = 0;
  return sum;
}
export const sudoku = {
  id: 'sudoku', name: 'เติมตัวเลข', cat: 'quiz', tone: 'sand', best: '2–8', text: 'เลขห้ามซ้ำในแถว หลัก และกรอบ', tip: 'เติมเลขให้ครบโดยไม่ซ้ำ', ...solo, time: m => (m === 'k6' ? 240 : 90),
  modes: { k4: { name: '4×4', text: 'เลข 1–4 มือใหม่เล่นได้', points: ['90 วิต่อรอบ'] }, k6: { name: '6×6', text: 'เลข 1–6 ต้องคิดหน่อย', points: ['4 นาทีต่อรอบ'] } },
  make(r, round, mode) {
    const n = mode === 'k6' ? 6 : 4, g = Array(n * n).fill(0), fill = i => { if (i === g.length) return true; for (const k of r.shuffle(range(n).map(v => v + 1))) if (!PEERS[n][i].some(j => g[j] === k)) { g[i] = k; if (fill(i + 1)) return true; } g[i] = 0; return false; };
    fill(0);
    const goal = n === 6 ? 14 : 5;
    let left = g.length;
    for (const i of r.shuffle(range(g.length))) { if (left <= goal) break; const was = g[i]; g[i] = 0; if (solutions([...g], n) !== 1) g[i] = was; else left--; }
    return { q: { n, g } };
  },
  bot: grind(m => (m === 'k6' ? 170 : 50)),
  ui(x) {
    const { n, g: given } = x.q, g = [...given], blanks = given.filter(k => !k).length;
    let at = g.indexOf(0);
    x.box.innerHTML = `<div class="pt-sud n${n}" style="--n:${n}">${g.map((k, i) => { const c = i % n, r = Math.floor(i / n), w = n === 4 ? 2 : 3; return `<button data-i="${i}" class="${k ? 'fix' : ''} ${c % w === w - 1 && c < n - 1 ? 'r' : ''} ${r % 2 && r < n - 1 ? 'd' : ''}"></button>`; }).join('')}</div>
      <div class="pt-keys">${range(n).map(k => `<button class="btn paper" data-k="${k + 1}">${k + 1}</button>`).join('')}<button class="btn paper" data-k="0" aria-label="ลบ">ลบ</button></div>`;
    const clash = i => g[i] && PEERS[n][i].some(j => g[j] === g[i]);
    const paint = () => x.box.querySelectorAll('[data-i]').forEach((b, i) => { b.textContent = g[i] || ''; b.classList.toggle('at', i === at); b.classList.toggle('same', !!g[at] && g[i] === g[at] && i !== at); b.classList.toggle('bad', !!clash(i)); b.setAttribute('aria-label', `แถว ${Math.floor(i / n) + 1} หลัก ${i % n + 1} ${g[i] || 'ว่าง'}`); });
    const put = k => {
      if (given[at]) return;
      g[at] = g[at] === k ? 0 : k;
      const ok = g.filter((v, i) => v && !given[i] && !clash(i)).length;
      if (g[at] && clash(at)) x.sfx('skip'); else x.sfx('tap');
      paint();
      if (ok === blanks) x.send(100); else x.tick(Math.round(ok / blanks * 100));
    };
    paint();
    x.on('pointerdown', e => { const b = e.target.closest('[data-i]'); if (b) { at = +b.dataset.i; paint(); } });
    x.on('click', e => { const b = e.target.closest('[data-k]'); if (b) put(+b.dataset.k); });
    x.key(e => {
      const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -n, ArrowDown: n }[e.key];
      if (d) { e.preventDefault(); if (at + d >= 0 && at + d < g.length) { at += d; paint(); } } else if (+e.key >= 1 && +e.key <= n) put(+e.key); else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') put(0);
    });
    return {};
  },
  thumb: () => `<g transform="translate(33 8)"><rect width="84" height="84" rx="8" fill="${PAPER}" stroke="${INK}" stroke-width="5"/><path d="M21 0v84M63 0v84M0 21h84M0 63h84" stroke="#c9b17c" stroke-width="2"/><path d="M42 0v84M0 42h84" stroke="${INK}" stroke-width="4"/><g font-family="Bowlby" font-size="15" fill="${INK}" text-anchor="middle"><text x="11" y="17">1</text><text x="53" y="17">4</text><text x="32" y="38" fill="#e8432f">3</text><text x="74" y="59">2</text><text x="11" y="80">4</text><text x="53" y="80" fill="#e8432f">1</text></g></g>`,
  how: [['ดูช่องว่าง', 'แต่ละแถว แต่ละหลัก และแต่ละกรอบหนา ต้องมีเลขครบทุกตัวโดยไม่ซ้ำ', () => svg(`<rect x="8" y="8" width="84" height="84" rx="8" fill="${PAPER}"/><path d="M50 8v84M8 50h84" stroke="${INK}" stroke-width="5"/><g font-family="Bowlby" font-size="26" text-anchor="middle" fill="${INK}"><text x="29" y="39">1</text><text x="71" y="39">3</text><text x="29" y="81">4</text></g>`)], ['แตะช่อง แล้วแตะเลข', 'เลขที่ซ้ำกันจะขึ้นสีแดง แตะเลขเดิมอีกทีเพื่อลบ บนคอมพิมพ์เลขได้เลย', () => svg(`<rect x="16" y="16" width="68" height="68" rx="14" fill="#f2a916"/><text x="50" y="68" text-anchor="middle" font-family="Bowlby" font-size="46" fill="${INK}">2</text>`)]],
};

// ---------- รหัสสี ----------
export function grade(key, v) {
  const hit = key.filter((c, i) => c === v[i]).length, both = range(6).reduce((n, c) => n + Math.min(key.filter(k => k === c).length, v.filter(k => k === c).length), 0);
  return [hit, both - hit];
}
const TURNS = 8;
export const code = {
  id: 'code', name: 'ไขรหัสสี', cat: 'quiz', tone: 'navy', best: '2–10', text: 'เดารหัสลับ 4 สีจากคำใบ้ถูกที่ ผิดที่', tip: 'ไขรหัสลับ 4 สีให้ได้ใน 8 ครั้ง', rounds: [1, 3, 5], time: 120, tries: TURNS, free: true, showMore: 900,
  modes: { uniq: { name: 'สีไม่ซ้ำ', text: 'รหัสมี 4 สีต่างกันหมด', points: ['2 นาทีต่อรอบ'] }, dup: { name: 'สีซ้ำได้', text: 'เจอสีเดิมซ้ำก็ได้ ยากขึ้น', points: ['2 นาทีต่อรอบ'] } },
  make(r, round, mode) { return { q: { n: 4 }, key: mode === 'dup' ? range(4).map(() => r.int(6)) : r.some(range(6), 4) }; },
  judge(key, v) {
    const g = Array.isArray(v) ? v.slice(0, 4).map(k => Math.max(0, Math.min(5, k | 0))) : [];
    if (g.length < 4) return { ok: false };
    const [a, b] = grade(key, g);
    return { ok: a === 4, note: [g, a, b] };
  },
  bot: (r, q, key, level) => { const s = skill(level, r); return { t: 72000 * s.slow, a: s.ok ? key : [0, 0, 0, 0] }; },
  ui(x) {
    let now = [], wait = false, seen = x.v().me?.notes.length || 0;
    x.box.innerHTML = '<div class="pt-code"><div class="rows"></div><div class="pal"></div><div class="row"><button class="btn paper sm" data-act="del">ลบ</button><button class="btn gold" data-act="ok">ตรวจรหัส</button></div></div>';
    const rows = x.box.querySelector('.rows'), peg = c => `<i class="peg">${c === undefined ? '' : ball(c)}</i>`;
    const tell = (a, b) => `<span class="tell" aria-label="ถูกที่ ${a} ผิดที่ ${b}">${'<i class="hit"></i>'.repeat(a)}${'<i class="near"></i>'.repeat(b)}${'<i></i>'.repeat(4 - a - b)}</span>`;
    const paint = v => {
      const notes = v.me?.notes || [], left = v.me?.done || !v.me ? [] : [now];
      rows.innerHTML = [...notes.map(([g, a, b]) => `<div class="cr">${g.map(peg).join('')}${tell(a, b)}</div>`), ...left.map(l => `<div class="cr now">${range(4).map(i => `<button data-at="${i}" aria-label="ช่อง ${i + 1}">${peg(l[i])}</button>`).join('')}<span class="nth">ครั้งที่ ${notes.length + 1}/${TURNS}</span></div>`)].join('');
      rows.scrollTop = 1e4;
      x.box.querySelector('[data-act=ok]').disabled = now.filter(k => k !== undefined).length < 4 || wait;
    };
    x.box.querySelector('.pal').innerHTML = range(6).map(c => `<button data-col="${c}" aria-label="สีที่ ${c + 1}">${ball(c)}</button>`).join('');
    paint(x.v());
    x.on('click', e => {
      const b = e.target.closest('button');
      if (!b || wait) return;
      const d = b.dataset;
      if (d.col) { const i = range(4).find(k => now[k] === undefined); if (i === undefined) return; now[i] = +d.col; x.sfx('chip'); } else if (d.at) delete now[d.at]; else if (d.act === 'del') { const i = range(4).findLast(k => now[k] !== undefined); if (i !== undefined) delete now[i]; } else if (d.act === 'ok') { wait = true; x.send([...now]); }
      paint(x.v());
    });
    return {
      got(v) { if (wait && (v.me?.notes.length || 0) > seen) { seen = v.me.notes.length; wait = false; now = []; paint(v); if (!v.me.done) x.sfx('draw'); } },
      show(v) { paint(v); rows.insertAdjacentHTML('beforeend', `<div class="cr key"><b>รหัสลับ</b>${v.key.map(peg).join('')}</div>`); rows.scrollTop = 1e4; },
    };
  },
  thumb: () => [[0, 1, 3, 2], [0, 2, 4, 1]].map((l, j) => l.map((c, i) => `<circle cx="${28 + i * 25}" cy="${30 + j * 38}" r="11" fill="${HUES[c]}" stroke="${INK}" stroke-width="3.5"/>`).join('') + range(4).map(i => `<circle cx="${122 + i % 2 * 12}" cy="${24 + j * 38 + Math.floor(i / 2) * 12}" r="4.6" fill="${[['#149c68', PAPER, PAPER, '#0006'], ['#149c68', '#149c68', PAPER, PAPER]][j][i]}" stroke="${INK}" stroke-width="2"/>`).join('')).join(''),
  how: [['เลือก 4 สี แล้วตรวจ', 'ทุกคนไขรหัสเดียวกัน แต่เห็นเฉพาะคำใบ้ของตัวเอง เดาได้ 8 ครั้ง', () => ball(1)], ['อ่านคำใบ้', 'จุดเขียวคือสีถูกและอยู่ถูกช่อง จุดขาวคือสีถูกแต่ผิดช่อง คำใบ้ไม่ได้บอกว่าช่องไหน', () => svg(`<g stroke="${INK}" stroke-width="5"><circle cx="30" cy="30" r="16" fill="#149c68"/><circle cx="70" cy="30" r="16" fill="#149c68"/><circle cx="30" cy="70" r="16" fill="${PAPER}"/><circle cx="70" cy="70" r="16" fill="#0005"/></g>`)]],
};

// ---------- จำลำดับ ----------
export const echo = {
  id: 'echo', name: 'จำลำดับไฟ', cat: 'quiz', tone: 'plum', best: '2–15', text: 'ไฟกะพริบทีละดวง แตะตามให้ถูกลำดับ', tip: 'ดูให้จบก่อน แล้วแตะตาม', rounds: [5, 8, 12], time: (m, q) => q.seq.length * 1.75 + 5, most: 30,
  modes: { p4: { name: '4 ดวง', text: 'สี่สี สี่เสียง', points: ['ยาวขึ้นทุกรอบ'] }, p9: { name: '9 ดวง', text: 'จำตำแหน่งล้วนๆ', points: ['ยาวขึ้นทุกรอบ'] } },
  make(r, round, mode) { const n = mode === 'p9' ? 9 : 4, seq = []; while (seq.length < 2 + round) { const k = r.int(n); if (n === 4 || k !== seq.at(-1)) seq.push(k); } return { q: { n, seq } }; },
  points: (n, q, limit, mode, t, done) => (n >= q.seq.length ? 600 + 400 * (1 - Math.min(1, t / limit)) : n / q.seq.length * 400),
  bot: (r, q, key, level, mode, limit) => { const s = skill(level, r), n = q.seq.length; return { t: Math.min(limit * 0.9, (n * 1.1 + 1.5) * 1000 * Math.max(0.95, s.slow)), a: r.f() < (s.ok ? 0.98 : 0.8) - n * 0.03 ? n : r.int(n) }; },
  say: (n, q) => `${n}/${q.seq.length}`,
  ui(x) {
    const { n, seq } = x.q;
    let got = 0, open = false;
    const timers = [];
    x.box.innerHTML = `<h2 class="pt-q">ดูให้ดี</h2><div class="pt-pads n${n}">${range(n).map(i => `<button data-i="${i}" style="--c:${HUES[n === 4 ? i : 1]}" aria-label="ดวงที่ ${i + 1}"></button>`).join('')}</div>`;
    const head = x.box.querySelector('h2'), el = i => x.box.querySelector(`[data-i="${i}"]`), lit = (i, ms) => { const e = el(i); e.classList.add('lit'); x.note(i + 1); timers.push(setTimeout(() => e.classList.remove('lit'), ms)); };
    const start = Math.max(0, 450 - x.elapsed());
    seq.forEach((k, i) => timers.push(setTimeout(() => lit(k, 380), start + i * 600)));
    timers.push(setTimeout(() => { open = true; head.textContent = `ตาคุณ แตะตาม ${seq.length} ดวง`; x.box.querySelector('.pt-pads').classList.add('open'); }, start + seq.length * 600));
    x.on('pointerdown', e => {
      const b = e.target.closest('[data-i]');
      if (!b || !open) return;
      const i = +b.dataset.i;
      if (i !== seq[got]) { open = false; b.classList.add('wrong'); x.bad(b); x.send(got); return; }
      lit(i, 160);
      got++;
      head.textContent = got === seq.length ? 'ครบทุกดวง' : `ถูกแล้ว ${got}/${seq.length}`;
      if (got === seq.length) { open = false; x.send(got); }
    });
    return { off() { timers.forEach(clearTimeout); }, end() { if (got && got < seq.length) x.send(got); }, show() { x.box.querySelectorAll('[data-i]').forEach((e, i) => { e.classList.remove('lit'); if (n > 4) e.textContent = i + 1; }); head.innerHTML = `ลำดับที่ถูก ${n === 4 ? seq.map(k => `<i class="pip" style="background:${HUES[k]}"></i>`).join('') : seq.map(k => k + 1).join(' ')}`; } };
  },
  thumb: () => range(4).map(i => `<rect x="${31 + i % 2 * 46}" y="${6 + Math.floor(i / 2) * 46}" width="42" height="42" rx="10" fill="${HUES[i]}" stroke="${i === 1 ? '#fff' : INK}" stroke-width="${i === 1 ? 6 : 4}" opacity="${i === 1 ? 1 : 0.7}"/>`).join(''),
  how: [['ดูไฟกะพริบ', 'ไฟติดทีละดวงพร้อมเสียง จำลำดับไว้', () => svg(`<rect x="14" y="14" width="72" height="72" rx="16" fill="#f2a916" stroke="#fff" stroke-width="7"/>`)], ['แตะตามลำดับ', 'ผิดแล้วจบรอบทันที ได้แต้มตามจำนวนที่ถูก รอบต่อไปยาวขึ้นหนึ่งดวง', () => svg(`<rect x="14" y="14" width="72" height="72" rx="16" fill="#2a68dc" stroke="${INK}" stroke-width="7"/><text x="50" y="66" text-anchor="middle" font-family="Bowlby" font-size="40" fill="#fff">2</text>`)]],
};
