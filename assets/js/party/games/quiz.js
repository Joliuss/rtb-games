// เกมปริศนาแบบตอบเร็ว: ทุกคนเห็นโจทย์เดียวกัน ตอบถูกและไวได้แต้มมาก
import { FLAGS, flag, THINGS, thing, critter, CRIT, HUES, svg, INK, PAPER } from '../art.js';
import { skill } from '../core.js';
import { choices, pad, spread } from '../kit.js';

const range = n => Array.from({ length: n }, (_, i) => i);
/** บอทเลือกตอบ: ถูกตามฝีมือ เวลาตามความยาก */
const guess = (sec, options = 4) => (r, q, key, level) => { const s = skill(level, r); return { t: sec * 1000 * s.slow, a: s.ok ? key : (key + 1 + r.int(options - 1)) % options }; };
const same = (key, v) => ({ ok: v === key });

// ---------- ทายธง ----------
export const flags = {
  id: 'flags', name: 'ทายธง', cat: 'quiz', tone: 'navy', best: '2–15', text: 'เห็นธงแล้วบอกให้ได้ว่าประเทศอะไร', tip: 'ธงนี้ประเทศอะไร', rounds: [6, 10, 15], time: 12,
  modes: { name: { name: 'ดูธงทายชื่อ', text: 'เห็นธง เลือกชื่อประเทศ', points: ['4 ตัวเลือก'] }, find: { name: 'ดูชื่อหาธง', text: 'เห็นชื่อ เลือกธงให้ถูก', points: ['ยากขึ้นนิด'] } },
  make(r) {
    const a = r.int(FLAGS.length), twin = FLAGS.map((f, i) => i).filter(i => i !== a && FLAGS[i][2] === FLAGS[a][2]), far = range(FLAGS.length).filter(i => i !== a && !twin.includes(i));
    const list = r.shuffle([a, ...r.some(twin, 2), ...r.some(far, 3)].slice(0, 4));
    return { q: { a, list }, key: list.indexOf(a) };
  },
  judge: same, bot: guess(4),
  ui(x) {
    const { q, mode } = x, find = mode === 'find';
    x.box.innerHTML = find ? `<h2 class="pt-q">ธงของ${FLAGS[q.a][0]}</h2>` : `<div class="pt-flag">${flag(q.a)}</div>`;
    return choices(x, q.list.map(i => (find ? flag(i) : FLAGS[i][0])), { cls: find ? 'pics' : '' });
  },
  thumb: () => `<g transform="translate(12 12) scale(1.1)">${FLAGS[0][1]}</g><g transform="translate(72 44) scale(1.1)">${FLAGS[8][1]}</g>`,
  how: [['ดูธงบนจอ', 'ทุกคนเห็นธงเดียวกันพร้อมกัน มีธงกว่า 60 ประเทศ', () => flag(2)], ['แตะชื่อประเทศ', 'เลือกได้ครั้งเดียว ระวังธงที่หน้าตาคล้ายกัน', () => flag(18)]],
};

// ---------- คิดเลขเร็ว ----------
const near = (r, a) => { const s = new Set([a]), step = Math.abs(a) > 30 ? [1, 2, 10, -1, -2, -10] : [1, 2, 3, -1, -2, -3]; while (s.size < 4) { const x = a + r.pick(step) * (r.f() < 0.8 ? 1 : 2); if (x >= 0) s.add(x); } return r.shuffle([...s]); };
export const maths = {
  id: 'maths', name: 'คิดเลขเร็ว', cat: 'quiz', tone: 'teal', best: '2–15', text: 'โจทย์สั้นๆ ใครคิดออกก่อนได้แต้มก่อน', tip: 'คิดแล้วแตะคำตอบ', rounds: [6, 10, 15], time: (mode) => (mode === 'easy' ? 12 : 18),
  modes: { easy: { name: 'บวกลบ', text: 'เลขไม่ใหญ่ ใครก็เล่นได้', points: ['12 วิต่อข้อ'] }, hard: { name: 'บวกลบคูณหาร', text: 'หลายขั้น ค่อยๆ ยากขึ้น', points: ['18 วิต่อข้อ'] }, gap: { name: 'หาตัวที่หาย', text: 'เติมเลขในช่องว่างให้สมการถูก', points: ['18 วิต่อข้อ'] } },
  make(r, round, mode) {
    const big = Math.min(9, 2 + round), b = r.between, plus = () => { const x = b(6, 12 + big * 6), y = b(4, 9 + big * 5); return r.f() < 0.5 ? [x, '+', y, x + y] : [x + y, '−', y, x]; };
    let t, a;
    if (mode === 'easy') { const [x, op, y, z] = plus(); t = `${x} ${op} ${y}`; a = z; } else if (mode === 'hard') {
      const x = b(3, 5 + big), y = b(3, 9), z = b(2, 9 + big);
      [t, a] = r.pick([[`${x} × ${y} + ${z}`, x * y + z], [`${x} × ${y} − ${Math.min(z, x * y - 1)}`, x * y - Math.min(z, x * y - 1)], [`${x * y} ÷ ${y} + ${z}`, x + z], [`${z} + ${x} × ${y}`, z + x * y], [`(${x} + ${z}) × ${Math.min(y, 6)}`, (x + z) * Math.min(y, 6)]]);
    } else {
      const [x, op, y, z] = r.f() < 0.5 ? plus() : (() => { const m = b(3, 5 + big), n = b(3, 9); return [m, '×', n, m * n]; })();
      if (r.f() < 0.5) { t = `? ${op} ${y} = ${z}`; a = x; } else { t = `${x} ${op} ? = ${z}`; a = y; }
    }
    const opts = near(r, a);
    return { q: { t, opts }, key: opts.indexOf(a) };
  },
  judge: same, bot: guess(5),
  ui(x) { x.box.innerHTML = `<h2 class="pt-sum">${x.q.t.replace('?', '<i>?</i>')}</h2>`; return choices(x, x.q.opts, { cls: 'nums' }); },
  thumb: () => `<g font-family="Bowlby" font-size="34" text-anchor="middle"><text x="75" y="46" fill="${PAPER}">7×8</text><g stroke="${INK}" stroke-width="4"><rect x="20" y="58" width="32" height="32" rx="8" fill="#e8432f"/><rect x="59" y="58" width="32" height="32" rx="8" fill="#f2a916"/><rect x="98" y="58" width="32" height="32" rx="8" fill="#149c68"/></g><g font-size="16" fill="#fff"><text x="36" y="80">54</text><text x="75" y="80" fill="${INK}">56</text><text x="114" y="80">63</text></g></g>`,
  how: [['อ่านโจทย์', 'ทุกคนได้ข้อเดียวกัน ข้อหลังๆ เลขใหญ่ขึ้น คูณหารทำก่อนบวกลบ', () => svg(`<text x="50" y="62" text-anchor="middle" font-family="Bowlby" font-size="30" fill="${PAPER}">9+6</text>`)], ['แตะคำตอบ', 'มีสี่ตัวเลือก ตอบได้ครั้งเดียว บนคอมกดปุ่ม 1–4 ได้', () => svg(`<rect x="14" y="22" width="72" height="56" rx="14" fill="#f2a916"/><text x="50" y="62" text-anchor="middle" font-family="Bowlby" font-size="32" fill="${INK}">15</text>`)]],
};

// ---------- หาตัวที่ต่าง ----------
const vary = (r, c) => { const k = r.int(4), d = [...c]; d[k] = (d[k] + 1 + r.int(CRIT[k] - 1)) % CRIT[k]; return d; };
const anyCrit = r => CRIT.map(n => r.int(n));
export const odd = {
  id: 'odd', name: 'หาตัวที่ต่าง', cat: 'quiz', tone: 'plum', best: '2–20', text: 'ทุกตัวเหมือนกันหมด ยกเว้นตัวเดียว', tip: 'แตะตัวที่ไม่เหมือนเพื่อน', rounds: [6, 10, 15], time: 15, tries: 3,
  modes: { crit: { name: 'ตัวประหลาด', text: 'ต่างกันแค่ตา ปาก หมวก หรือสี', points: ['ผิดได้ 2 ครั้ง'] }, shade: { name: 'เฉดสี', text: 'สีเพี้ยนไปนิดเดียว ตาดีเท่านั้น', points: ['ยิ่งเล่นยิ่งใกล้กัน'] } },
  make(r, round, mode) {
    const n = Math.min(mode === 'shade' ? 7 : 6, 2 + Math.ceil(round / 2) + (mode === 'shade' ? 0 : 1)), key = r.int(n * n);
    if (mode === 'shade') { const hue = r.int(360), sat = r.between(45, 75), l = r.between(42, 60), d = Math.max(4, 15 - round) * (r.f() < 0.5 ? -1 : 1); return { q: { n, a: `hsl(${hue} ${sat}% ${l}%)`, b: `hsl(${hue} ${sat}% ${l + d}%)`, at: key }, key }; }
    const a = anyCrit(r);
    return { q: { n, a, b: vary(r, a), at: key }, key };
  },
  judge: same, bot: guess(5, 9),
  ui(x) {
    const { q, mode } = x;
    x.box.innerHTML = '';
    return choices(x, range(q.n * q.n).map(i => { const k = i === q.at ? q.b : q.a; return mode === 'shade' ? `<i style="background:${k}"></i>` : svg(critter(k)); }), { cls: 'grid ' + mode, cols: q.n, plain: true });
  },
  thumb: () => range(6).map(i => `<g transform="translate(${20 + (i % 3) * 38} ${6 + Math.floor(i / 3) * 46}) scale(.38)">${critter(i === 4 ? [2, 1, 2, 0] : [2, 1, 1, 0])}</g>`).join(''),
  how: [['ดูให้ทั่ว', 'ตัวประหลาดทุกตัวเหมือนกัน มีตัวเดียวที่ตา ปาก หมวก หรือสีไม่เหมือนเพื่อน', () => svg(critter([4, 1, 1, 0]))], ['แตะตัวที่ต่าง', 'แตะผิดได้สองครั้ง แต่แต้มจะลดลง ตารางใหญ่ขึ้นเรื่อยๆ', () => svg(critter([4, 3, 1, 0]))]],
};

// ---------- ภาพที่เหมือน ----------
export const match = {
  id: 'match', name: 'หาภาพที่เหมือน', cat: 'quiz', tone: 'brick', best: '2–12', text: 'สองวงนี้มีภาพเหมือนกันแค่ภาพเดียว', tip: 'แตะภาพที่มีอยู่ทั้งสองวง', rounds: [6, 10, 15], time: 15, tries: 2,
  modes: { six: { name: 'วงละ 6 ภาพ', text: 'กำลังสนุก', points: ['ผิดได้ 1 ครั้ง'] }, nine: { name: 'วงละ 9 ภาพ', text: 'ลายตากว่า', points: ['ผิดได้ 1 ครั้ง'] } },
  make(r, round, mode) {
    const n = mode === 'nine' ? 9 : 6, ids = r.some(range(THINGS.length), n * 2 - 1), key = ids[0];
    const side = l => { const spots = spread(r, n); return r.shuffle(l).map((id, i) => [id, ...spots[i], r.int(360)]); };
    return { q: { sides: [side(ids.slice(0, n)), side([key, ...ids.slice(n)])] }, key };
  },
  judge: same, bot: (r, q, key, level) => { const s = skill(level, r); return { t: 5500 * s.slow, a: s.ok ? key : q.sides[0][0][0] }; },
  ui(x) {
    x.box.innerHTML = `<div class="pt-two">${x.q.sides.map(l => `<div class="pt-disc">${l.map(([id, a, b, s, d]) => `<button data-c="${id}" aria-label="${THINGS[id][0]}" style="left:${a}%;top:${b}%;width:${s}%;--r:${d}deg">${thing(id)}</button>`).join('')}</div>`).join('')}</div>`;
    return choices(x, null);
  },
  thumb: () => `<g stroke="${INK}" stroke-width="4" fill="${PAPER}"><circle cx="46" cy="50" r="40"/><circle cx="106" cy="50" r="40"/></g>${[[0, 24, 26, 0], [12, 50, 18, 20], [18, 34, 54, -20], [0, 100, 58, 30], [6, 84, 24, 0], [22, 112, 24, 0]].map(([i, x, y, a]) => `<g transform="translate(${x} ${y}) scale(.27) rotate(${a} 50 50)">${THINGS[i][1]}</g>`).join('')}`,
  how: [['มองสองวง', 'แต่ละวงมีภาพปนกัน ขนาดและมุมไม่เท่ากัน มีภาพเดียวที่อยู่ทั้งสองวง', () => thing(7)], ['แตะภาพนั้น', 'แตะในวงไหนก็ได้ ผิดได้ครั้งเดียว', () => thing(22)]],
};

// ---------- นับเร็ว ----------
export const count = {
  id: 'count', name: 'นับเร็ว', cat: 'quiz', tone: 'forest', best: '2–15', text: 'มีกี่ตัวกันแน่ นับให้ทัน', tip: 'นับให้ถูกแล้วแตะตัวเลข', rounds: [6, 10, 15], time: 16,
  modes: { still: { name: 'นับสบาย', text: 'ภาพอยู่ให้ดูตลอด', points: ['ใครนับไวกว่ากัน'] }, flash: { name: 'เห็นแวบเดียว', text: 'ภาพโผล่ 3 วินาทีแล้วหาย', points: ['ใช้ตาจำ'] } },
  make(r, round, mode) {
    const flash = mode === 'flash', n = flash ? r.between(3, 5 + Math.min(4, round)) : r.between(5, 8 + round), more = flash ? r.between(2, 4) : r.between(6, 10 + round), [want, ...rest] = r.some(range(THINGS.length), 4);
    const total = n + more, spots = spread(r, total), kinds = r.shuffle([...Array(n).fill(want), ...range(more).map(() => r.pick(rest))]);
    const opts = [...new Set([n, ...r.shuffle([n - 2, n - 1, n + 1, n + 2, n + 3]).filter(k => k > 0)])].slice(0, 4).sort((a, b) => a - b);
    return { q: { want, items: kinds.map((k, i) => [k, ...spots[i], r.between(-40, 40)]), opts }, key: opts.indexOf(n) };
  },
  judge: same, bot: guess(7),
  ui(x) {
    const { q, mode } = x;
    x.box.innerHTML = `<h2 class="pt-q">มี ${THINGS[q.want][0]} กี่ชิ้น <i class="pt-ic">${thing(q.want)}</i></h2><div class="pt-field">${q.items.map(([id, a, b, s, d]) => `<i style="left:${a}%;top:${b}%;width:${s}%;--r:${d}deg" data-t="${id}">${thing(id)}</i>`).join('')}</div>`;
    const field = x.box.querySelector('.pt-field'), t = mode === 'flash' && setTimeout(() => field.classList.add('gone'), Math.max(0, 3000 - x.elapsed()));
    const c = choices(x, q.opts, { cls: 'nums four' });
    return { ...c, off() { clearTimeout(t); c.off(); }, show(v) { field.classList.remove('gone'); field.classList.add('told'); field.querySelectorAll('i').forEach(i => i.classList.toggle('hit', +i.dataset.t === q.want)); c.show(v); } };
  },
  thumb: () => [[8, 6, 8, .34], [8, 52, 2, .3], [22, 96, 8, .32], [8, 26, 46, .36], [8, 78, 44, .34], [22, 112, 54, .3]].map(([i, x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})">${THINGS[i][1]}</g>`).join(''),
  how: [['ดูว่าให้นับอะไร', 'โจทย์บอกไว้ด้านบน ของอย่างอื่นเอาไว้หลอกตา', () => thing(8)], ['แตะจำนวนที่นับได้', 'ตอบได้ครั้งเดียว โหมดแวบเดียวต้องจำภาพให้ทันก่อนหาย', () => svg(`<rect x="14" y="22" width="72" height="56" rx="14" fill="#f2a916"/><text x="50" y="62" text-anchor="middle" font-family="Bowlby" font-size="34" fill="${INK}">7</text>`)]],
};

// ---------- ซ่อนหา ----------
export const seek = {
  id: 'seek', name: 'ซ่อนหา', cat: 'quiz', tone: 'sand', best: '2–20', text: 'ตามหาตัวที่อยู่ในประกาศ ท่ามกลางฝูงชน', tip: 'แตะตัวที่เหมือนในประกาศ', rounds: [3, 5, 8], time: 40, tries: 99, free: true,
  modes: { park: { name: 'คนพอดีๆ', text: 'ฝูงชนราว 50 ตัว', points: ['40 วิต่อรอบ'] }, fest: { name: 'งานเทศกาล', text: 'แน่นเอี๊ยด 110 ตัว', points: ['40 วิต่อรอบ'] } },
  make(r, round, mode) {
    const n = (mode === 'fest' ? 96 : 40) + round * 3, want = anyCrit(r), cols = Math.ceil(Math.sqrt(n * 1.2)), rows = Math.ceil(n / cols), size = 100 / cols * 1.32, key = r.int(n), str = want.join();
    const all = range(n).map(i => {
      const c = Math.floor(i / cols), k = i % cols;
      let who = want;
      if (i !== key) do { who = r.f() < 0.45 ? vary(r, want) : anyCrit(r); } while (who.join() === str);
      return [who, +((k + 0.5 + (c % 2 ? 0.28 : -0.2) + (r.f() - 0.5) * 0.34) / cols * 90 + 5).toFixed(1), +((c + 0.55 + (r.f() - 0.5) * 0.3) / rows * 86 + 8).toFixed(1), r.between(-14, 14)];
    });
    return { q: { want, all, size: +size.toFixed(1), rows }, key };
  },
  judge: same, bot: (r, q, key, level) => { const s = skill(level, r); return { t: 14000 * s.slow, a: key }; },
  ui(x) {
    const { q } = x;
    x.box.innerHTML = `<div class="pt-want"><b>ตามหา</b>${svg(critter(q.want))}</div><div class="pt-crowd">${q.all.map(([c, a, b, d], i) => `<button data-c="${i}" tabindex="-1" style="left:${a}%;top:${b}%;width:${q.size}%;--r:${d}deg">${svg(critter(c))}</button>`).join('')}</div>`;
    return choices(x, null);
  },
  thumb: () => range(10).map(i => `<g transform="translate(${-4 + (i % 5) * 30} ${2 + Math.floor(i / 5) * 42}) scale(.4)">${critter(i === 7 ? [0, 1, 4, 1] : [[1, 2, 6, 5, 3][i % 5], (i * 3) % 4, (i * 2) % 6, i % 4])}</g>`).join('') + `<circle cx="76" cy="66" r="25" fill="none" stroke="#f2a916" stroke-width="6"/>`,
  how: [['จำหน้าในประกาศ', 'ดูสี ตา หมวก และปากให้ครบ มีตัวหน้าคล้ายปนอยู่เพียบ', () => svg(critter([0, 1, 4, 1]))], ['แตะให้เจอตัวจริง', 'แตะผิดเสียแต้มครั้งละนิด แต่หาต่อได้จนหมดเวลา', () => svg(critter([0, 1, 4, 0]))]],
};

// ---------- ผสมสี ----------
const PAINT = [['แดง', '#e23b2e'], ['เหลือง', '#ffd21f'], ['น้ำเงิน', '#1f5fd0'], ['ขาว', '#ffffff'], ['ดำ', '#1a1a1a']];
const CUBE = [[255, 255, 255], [226, 59, 46], [255, 210, 31], [244, 130, 32], [31, 95, 208], [122, 52, 140], [38, 150, 76], [70, 46, 36]]; // มุมลูกบาศก์สี แดง+เหลือง+น้ำเงิน
/** ผสมสีแบบสีโปสเตอร์: จำนวนหยดของแต่ละสี → [r,g,b] */
export function blend(d) {
  const sum = d.reduce((a, b) => a + b, 0);
  if (!sum) return [240, 232, 210];
  const col = d[0] + d[1] + d[2], top = Math.max(d[0], d[1], d[2]) || 1, t = [d[0] / top, d[1] / top, d[2] / top];
  const base = col ? [0, 1, 2].map(c => CUBE.reduce((n, k, i) => n + k[c] * (i & 1 ? t[0] : 1 - t[0]) * (i & 2 ? t[1] : 1 - t[1]) * (i & 4 ? t[2] : 1 - t[2]), 0)) : [128, 128, 128];
  const w = d[3] / sum, b = d[4] / sum * 1.25, k = col ? 1 - w - Math.min(b, 0.95) : 0, white = col ? w : d[3] / (d[3] + d[4]);
  return base.map(c => Math.round(Math.max(0, Math.min(255, c * Math.max(0, k) + 255 * white + (col ? 18 * b : 22 * (1 - white))))));
}
export const closeness = (a, b) => Math.max(0, Math.round(100 - Math.hypot((a[0] - b[0]) * 0.8, (a[1] - b[1]) * 1.1, (a[2] - b[2]) * 0.7) / 1.7));
const rgb = c => `rgb(${c.join()})`;
export const mix = {
  id: 'mix', name: 'ผสมสี', cat: 'quiz', tone: 'teal', best: '2–12', text: 'หยดสีลงถ้วยให้เหมือนสีตัวอย่างที่สุด', tip: 'ผสมให้เหมือนสีตัวอย่าง แล้วกดส่ง', rounds: [3, 5, 8], time: 35, showMore: 700, unit: 'เหมือน %',
  modes: { three: { name: 'สามสี', text: 'แดง เหลือง น้ำเงิน และขาว', points: ['เริ่มง่าย'] }, five: { name: 'ห้าสี', text: 'มีดำเพิ่มเข้ามา', points: ['เฉดยากขึ้น'] } },
  make(r, round, mode) {
    const d = [0, 0, 0, 0, 0], main = r.some([0, 1, 2], r.f() < 0.25 ? 3 : 2);
    for (const i of main) d[i] = r.between(1, 3);
    if (r.f() < 0.6) d[3] = r.between(1, 4);
    if (mode === 'five' && r.f() < 0.6) d[4] = 1;
    return { q: { want: blend(d) } };
  },
  points: (n, q, limit, mode, t, done) => (done ? Math.min(1000, ((Math.max(0, n - 50) / 50) ** 1.6) * 900 + (n >= 97 ? 100 * (1 - t / limit) : 0)) : 0), most: 100,
  bot: (r, q, key, level) => { const s = skill(level, r); return { t: 17000 * s.slow, a: s.ok ? r.between(88, 98) : r.between(65, 86) }; },
  ui(x) {
    const { q, mode } = x, cup = [0, 0, 0, 0, 0], order = [], list = PAINT.slice(0, mode === 'five' ? 5 : 4);
    x.box.innerHTML = `<div class="pt-mix"><div class="sw-a" style="background:${rgb(q.want)}"><span>ตัวอย่าง</span></div><div class="sw-b"><span>ของคุณ</span></div></div>
      <div class="pt-paint">${list.map(([n, c], i) => `<button data-p="${i}" style="--c:${c}" aria-label="หยดสี${n}"><i></i><b>0</b></button>`).join('')}</div>
      <div class="row"><button class="btn paper sm" data-p="undo">ย้อนหยด</button><button class="btn paper sm" data-p="clear">ล้างถ้วย</button><button class="btn gold" data-p="ok">ส่งสีนี้</button></div>`;
    const b = x.box.querySelector('.sw-b'), score = () => (order.length ? closeness(blend(cup), q.want) : 0);
    const paint = () => { b.style.background = rgb(blend(cup)); x.box.querySelectorAll('.pt-paint b').forEach((e, i) => { e.textContent = cup[i] || ''; }); };
    paint();
    x.on('click', e => {
      const k = e.target.closest('[data-p]')?.dataset.p;
      if (!k) return;
      if (k === 'ok') return order.length ? x.send(score()) : undefined;
      if (k === 'undo') { if (order.length) cup[order.pop()]--; } else if (k === 'clear') { cup.fill(0); order.length = 0; } else if (order.length < 16) { cup[k]++; order.push(+k); x.sfx('msg'); b.animate([{ transform: 'scale(1.05)' }, { transform: 'none' }], 160); }
      paint();
    });
    return { end: () => order.length && x.send(score()), show(v) { b.querySelector('span').textContent = order.length || v.me?.n ? `เหมือน ${v.me?.n || score()}%` : 'ไม่ได้ส่ง'; } };
  },
  thumb: () => `<g stroke="${INK}" stroke-width="4"><circle cx="54" cy="38" r="27" fill="#e23b2e"/><circle cx="96" cy="38" r="27" fill="#ffd21f"/><circle cx="75" cy="66" r="27" fill="#f48220"/></g>`,
  how: [['ดูสีตัวอย่าง', 'สีแดง เหลือง น้ำเงิน ผสมกันได้ทุกสี เติมขาวให้อ่อนลง', () => svg(`<rect x="12" y="20" width="76" height="60" rx="14" fill="#7a9b58" stroke="${INK}" stroke-width="5"/>`)], ['หยดสีแล้วกดส่ง', 'แตะสีเพื่อหยดทีละหยด ย้อนได้ ล้างได้ ยิ่งเหมือนยิ่งได้แต้ม', () => svg(`<circle cx="36" cy="42" r="24" fill="#1f5fd0" stroke="${INK}" stroke-width="5"/><circle cx="64" cy="58" r="24" fill="#ffd21f" stroke="${INK}" stroke-width="5"/>`)]],
};
export { HUES, pad };
