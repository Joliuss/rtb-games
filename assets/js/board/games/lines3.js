// เกมเรียงแถว: โอเอ็กซ์ · ซูเปอร์โอเอ็กซ์ · โอเอ็กซ์ถ้วยซ้อน · เรียงสี่ · โกโมกุ
import { grid, lines, disc, stone, cross, ring, svg, range, INK, PAPER, TEAM, DARK } from '../geo.js';
import { pick } from '../core.js';

const W3 = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const line3 = b => W3.find(l => b[l[0]] && b[l[0]] === b[l[1]] && b[l[1]] === b[l[2]]);
const near3 = (b, me) => { let n = 0; for (const l of W3) { let a = 0, z = 0; for (const i of l) if (b[i] === me + 1) a++; else if (b[i]) z++; if (!z) n += a * a; if (!a) n -= z * z; } return n; };
const xo = p => (p ? ring(1) : cross(0));

export const ttt = {
  id: 'ttt', name: 'โอเอ็กซ์', min: 2, max: 2, tone: 'teal', tap: 'แตะช่องว่างเพื่อวาง',
  text: 'เรียง 3 ช่องติดกันก่อนชนะ',
  modes: {
    spin: { name: 'หมุนวน', text: 'มีได้คนละ 3 ตัว ตัวเก่าสุดหายไป จึงไม่มีเสมอ', points: ['ไม่มีวันเสมอ'] },
    classic: { name: 'ต้นตำรับ', text: 'กระดาน 3×3 แบบที่คุ้นเคย', points: ['จบใน 1 นาที'] },
  },
  init: (n, mode) => ({ turn: 0, spin: mode === 'spin', b: Array(9).fill(0), q: [[], []], end: null }),
  moves: s => range(9).filter(i => !s.b[i]).map(t => ({ t })),
  play(s, m) {
    const p = s.turn, ev = [{ t: 'place', at: m.t }];
    if (s.spin && s.q[p].length === 3) { const x = s.q[p].shift(); s.b[x] = 0; ev.push({ t: 'take', at: [x] }); }
    s.b[m.t] = p + 1;
    s.q[p].push(m.t);
    const l = line3(s.b);
    if (l) s.end = { w: p, line: l }; else if (!s.b.includes(0)) s.end = { w: -1, why: 'เต็มกระดาน' };
    s.turn = 1 - p;
    return ev;
  },
  eval: (s, me) => near3(s.b, me),
  board: () => grid(3, 3),
  pieces: s => range(9).filter(i => s.b[i]).map(at => ({ at, look: 'p' + s.b[at], svg: xo(s.b[at] - 1), size: 0.8, cls: s.spin && !s.end && s.q[s.turn].length === 3 && s.q[s.turn][0] === at ? 'fade' : '' })),
  demo: { b: [1, 2, 0, 0, 1, 2, 2, 0, 1], q: [[], []], end: { w: 0, line: [0, 4, 8] } },
  how: [
    ['ผลัดกันวาง', 'แตะช่องว่างเพื่อวางสัญลักษณ์ของคุณ ทีละหนึ่งช่อง', { b: [0, 0, 0, 0, 1, 0, 2, 0, 0] }],
    ['เรียงสามชนะ', 'แนวนอน แนวตั้ง หรือทแยงก็ได้', { b: [1, 2, 0, 0, 1, 2, 2, 0, 1], end: { line: [0, 4, 8] } }],
    ['โหมดหมุนวน', 'วางตัวที่ 4 เมื่อไร ตัวแรกของคุณหายทันที ตัวที่จะหายจะจางลงให้เห็นก่อน', { b: [1, 2, 0, 0, 2, 1, 1, 2, 0], spin: true, q: [[0, 5, 6], []], turn: 0 }],
  ],
};

export const superttt = {
  id: 'superttt', name: 'ซูเปอร์โอเอ็กซ์', min: 2, max: 2, tone: 'plum', tap: 'แตะช่องในกระดานที่สว่าง',
  text: 'โอเอ็กซ์ 9 กระดานในกระดานเดียว ช่องที่วางบังคับกระดานถัดไป',
  modes: { classic: { name: 'ต้นตำรับ', text: 'กระดานเล็ก 9 กระดาน', points: ['คิดซ้อนสองชั้น'] } },
  init: () => ({ turn: 0, b: Array(81).fill(0), big: Array(9).fill(0), go: -1, end: null }), // big: 0 ว่าง 1/2 ชนะ 3 เสมอ
  at: (g, i) => (Math.floor(g / 3) * 3 + Math.floor(i / 3)) * 9 + (g % 3) * 3 + (i % 3),
  moves(s) {
    const out = [];
    for (let g = 0; g < 9; g++) if (!s.big[g] && (s.go < 0 || s.go === g)) for (let i = 0; i < 9; i++) { const t = superttt.at(g, i); if (!s.b[t]) out.push({ t }); }
    return out;
  },
  small: (s, g) => range(9).map(i => s.b[superttt.at(g, i)]),
  play(s, { t }) {
    const r = Math.floor(t / 9), c = t % 9, g = Math.floor(r / 3) * 3 + Math.floor(c / 3), i = (r % 3) * 3 + (c % 3), p = s.turn, ev = [{ t: 'place', at: t }];
    s.b[t] = p + 1;
    const box = superttt.small(s, g);
    if (line3(box)) { s.big[g] = p + 1; ev.push({ t: 'say', text: 'ได้กระดานเล็ก!', tone: 'gold' }); } else if (!box.includes(0)) s.big[g] = 3;
    const l = line3(s.big.map(x => (x === 3 ? 0 : x)));
    if (l) s.end = { w: p, why: 'ได้กระดานเล็กเรียงสาม' };
    else if (!s.big.includes(0)) { const n = [1, 2].map(k => s.big.filter(x => x === k).length); s.end = { w: n[0] === n[1] ? -1 : n[0] > n[1] ? 0 : 1, why: `ได้กระดานเล็ก ${Math.max(...n)} ต่อ ${Math.min(...n)}` }; }
    s.go = s.big[i] ? -1 : i;
    s.turn = 1 - p;
    return ev;
  },
  eval: (s, me) => near3(s.big.map(x => (x === 3 ? 0 : x)), me) * 20 + range(9).reduce((n, g) => n + (s.big[g] ? 0 : near3(superttt.small(s, g), me)), 0) + (s.go < 0 ? (s.turn === me ? 6 : -6) : 0),
  board() {
    const b = grid(9, 9, { line: '#dcc894' });
    b.svg += range(4).slice(1, 3).map(i => `<path d="M${0.18 + i * 3} .18v9M.18 ${0.18 + i * 3}h9" stroke="${INK}" stroke-width=".13"/>`).join('');
    return b;
  },
  zones: s => range(9).filter(g => !s.end && !s.big[g] && (s.go < 0 || s.go === g)).map(g => ({ x: (g % 3) * 3 + 0.18, y: Math.floor(g / 3) * 3 + 0.18, w: 3, h: 3 })),
  pieces: s => [...range(81).filter(i => s.b[i]).map(at => ({ at, look: 'p' + s.b[at], svg: xo(s.b[at] - 1), size: 0.74, cls: s.big[Math.floor(at / 27) * 3 + Math.floor((at % 9) / 3)] ? 'dim' : '' })),
    ...range(9).filter(g => s.big[g] && s.big[g] < 3).map(g => ({ id: 'big' + g, at: superttt.at(g, 4), look: 'b' + s.big[g], svg: xo(s.big[g] - 1), size: 2.7 }))],
  get demo() { const s = superttt.init(); for (const t of [40, 31, 13, 49, 58, 4, 22, 66]) if (superttt.moves(s).some(m => m.t === t)) superttt.play(s, { t }); s.big[0] = 1; s.big[8] = 2; return s; },
  how: [
    ['ชนะกระดานเล็ก', 'เรียงสามในกระดานเล็กเพื่อยึดกระดานนั้น', null],
    ['ช่องที่วางบังคับคู่แข่ง', 'วางช่องมุมขวาบนของกระดานเล็ก คู่แข่งต้องเล่นในกระดานมุมขวาบน กระดานที่เล่นได้จะสว่าง', null],
    ['ยึดสามกระดานเรียงกัน', 'ยึดกระดานเล็กเรียงสามก่อนชนะ ถ้าถูกส่งไปกระดานที่จบแล้ว เลือกที่ไหนก็ได้', null],
  ],
};

const cup = (p, k) => svg(`<g transform="translate(50 50) scale(${[0.52, 0.76, 1][k]}) translate(-50 -50)"><circle cx="50" cy="55" r="44" fill="${DARK[p]}"/><circle cx="50" cy="49" r="44" fill="${TEAM[p]}"/><circle cx="50" cy="49" r="33" fill="${DARK[p]}" fill-opacity=".55"/><circle cx="50" cy="49" r="24" fill="${TEAM[p]}"/>${p ? '<circle cx="50" cy="49" r="9" fill="#fff" fill-opacity=".9"/>' : '<path d="M50 38l11 11-11 11-11-11z" fill="#fff" fill-opacity=".9"/>'}</g>`);
export const cupttt = {
  id: 'cupttt', name: 'โอเอ็กซ์ถ้วยซ้อน', min: 2, max: 2, tone: 'brick', tap: 'เลือกถ้วยจากมือหรือบนกระดาน แล้วแตะช่อง',
  text: 'ถ้วยใหญ่ครอบถ้วยเล็กได้ จำให้ดีว่าข้างใต้มีอะไร',
  modes: { classic: { name: 'ต้นตำรับ', text: 'ถ้วย 3 ขนาด ขนาดละ 2 ใบ', points: ['ย้ายถ้วยได้'] } },
  init: () => ({ turn: 0, b: range(9).map(() => []), hand: [[2, 2, 2], [2, 2, 2]], n: 0, end: null }), // ถ้วย = คน*3 + ขนาด
  top: (s, i) => s.b[i].at(-1),
  moves(s) {
    const p = s.turn, out = [], fits = (k, t) => { const x = cupttt.top(s, t); return x === undefined || x % 3 < k; };
    for (let k = 2; k >= 0; k--) if (s.hand[p][k]) for (let t = 0; t < 9; t++) if (fits(k, t)) out.push({ f: 'h' + k, t });
    for (let f = 0; f < 9; f++) { const x = cupttt.top(s, f); if (x !== undefined && Math.floor(x / 3) === p) for (let t = 0; t < 9; t++) if (t !== f && fits(x % 3, t)) out.push({ f, t }); }
    return out;
  },
  play(s, { f, t }) {
    const p = s.turn, ev = [];
    let x;
    if (typeof f === 'string') { const k = +f[1]; s.hand[p][k]--; x = p * 3 + k; ev.push({ t: 'place', at: t }); } else { x = s.b[f].pop(); ev.push({ t: 'move', f, to: t }); }
    s.b[t].push(x);
    s.n++;
    const won = [0, 1].map(q => line3(range(9).map(i => { const c = cupttt.top(s, i); return c !== undefined && Math.floor(c / 3) === q ? 1 : 0; })));
    if (won[1 - p]) s.end = { w: 1 - p, line: won[1 - p], why: 'ยกถ้วยแล้วเจอแถวของคู่แข่ง' }; else if (won[p]) s.end = { w: p, line: won[p] }; else if (s.n >= 60) s.end = { w: -1, why: 'เดินครบ 60 ครั้ง' };
    s.turn = 1 - p;
    return ev;
  },
  eval: (s, me) => near3(range(9).map(i => { const c = cupttt.top(s, i); return c === undefined ? 0 : Math.floor(c / 3) + 1; }), me) * 4 + range(9).reduce((n, i) => { const c = cupttt.top(s, i); return c === undefined ? n : n + (Math.floor(c / 3) === me ? 1 : -1) * (c % 3); }, 0),
  board: () => grid(3, 3),
  pieces: s => range(9).filter(i => s.b[i].length).map(at => { const x = cupttt.top(s, at); return { at, look: 'c' + x, svg: cup(Math.floor(x / 3), x % 3), size: 0.94, cls: s.b[at].length > 1 ? 'stacked' : '' }; }),
  hand: (s, i) => [2, 1, 0].map(k => ({ f: 'h' + k, svg: cup(i, k), n: s.hand[i][k] })),
  demo: { b: [[], [2], [3], [1, 5], [0], [], [], [4], []], hand: [[1, 1, 1], [1, 1, 1]], end: null },
  how: [
    ['เลือกถ้วย แล้ววาง', 'มีถ้วยเล็ก กลาง ใหญ่ อย่างละ 2 ใบ เลือกจากมือแล้วแตะช่อง', { b: [[], [], [], [], [2], [], [], [3], []] }],
    ['ใหญ่ครอบเล็กได้', 'ครอบได้ทั้งของคู่แข่งและของตัวเอง', { b: [[], [], [], [], [0, 5], [], [], [], []] }],
    ['ย้ายถ้วยบนกระดานได้', 'แต่ระวัง ถ้ายกแล้วข้างใต้เป็นแถวของคู่แข่ง คุณแพ้ทันที', null],
  ],
};

const D4 = [[1, 0], [0, 1], [1, 1], [1, -1]];
/** แถวยาว n ที่ผ่านช่อง t */
export function runAt(b, cols, rows, t, n) {
  const p = b[t], r = Math.floor(t / cols), c = t % cols;
  for (const [dc, dr] of D4) {
    const l = [t];
    for (const k of [1, -1]) for (let i = 1; ; i++) { const x = c + dc * i * k, y = r + dr * i * k; if (x < 0 || y < 0 || x >= cols || y >= rows || b[y * cols + x] !== p) break; l.push(y * cols + x); }
    if (l.length >= n) return l;
  }
  return null;
}
const F4 = (() => { const out = []; for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) for (const [dc, dr] of D4) { const l = range(4).map(i => [c + dc * i, r + dr * i]); if (l.every(([x, y]) => x >= 0 && x < 7 && y >= 0 && y < 6)) out.push(l.map(([x, y]) => y * 7 + x)); } return out; })();
export const four = {
  id: 'four', name: 'เรียงสี่', min: 2, max: 2, tone: 'navy', tap: 'แตะคอลัมน์เพื่อหย่อนเหรียญ',
  text: 'หย่อนเหรียญลงคอลัมน์ เรียง 4 เหรียญก่อนชนะ',
  modes: { classic: { name: 'ต้นตำรับ', text: 'กระดาน 7×6', points: ['เล่นง่าย คิดลึก'] } },
  init: () => ({ turn: 0, b: Array(42).fill(0), end: null }),
  moves: s => [3, 2, 4, 1, 5, 0, 6].filter(c => !s.b[c]).map(c => ({ t: 'c' + c })),
  play(s, m) {
    const c = +m.t[1], p = s.turn;
    let r = 5;
    while (s.b[r * 7 + c]) r--;
    const at = r * 7 + c;
    s.b[at] = p + 1;
    const l = runAt(s.b, 7, 6, at, 4);
    if (l) s.end = { w: p, line: l }; else if (!s.b.includes(0)) s.end = { w: -1, why: 'เต็มกระดาน' };
    s.turn = 1 - p;
    return [{ t: 'place', at, drop: r + 1 }];
  },
  eval(s, me) {
    let n = 0;
    for (const l of F4) { let a = 0, z = 0; for (const i of l) { if (s.b[i] === me + 1) a++; else if (s.b[i]) z++; } if (!z) n += [0, 1, 4, 16, 0][a]; if (!a) n -= [0, 1, 4, 16, 0][z]; }
    return n;
  },
  board() {
    const spots = {};
    let holes = '', back = '';
    for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) { spots[r * 7 + c] = [c + 0.7, r + 0.7]; holes += `M${c + 0.7 - 0.4} ${r + 0.7}a.4 .4 0 1 0 .8 0a.4 .4 0 1 0-.8 0z`; }
    for (let c = 0; c < 7; c++) spots['c' + c] = [c + 0.7, 3.2, 1, 6];
    back = `<rect width="7.4" height="6.4" rx=".4" fill="#0c1a38"/>`;
    return { w: 7.4, h: 6.4, svg: back, over: `<path fill-rule="evenodd" fill="#2a68dc" d="M.4 0h6.6a.4.4 0 0 1 .4.4v5.6a.4.4 0 0 1-.4.4H.4a.4.4 0 0 1-.4-.4V.4A.4.4 0 0 1 .4 0z${holes}"/><path d="${holes}" fill="none" stroke="#17439c" stroke-width=".08"/>`, spots };
  },
  pieces: s => range(42).filter(i => s.b[i]).map(at => ({ at, look: 'p' + s.b[at], svg: disc(s.b[at] === 1 ? 0 : 2), size: 0.88 })),
  colors: [0, 2],
  demo: { b: [...Array(23).fill(0), 1, 0, 0, 0, 0, 0, 2, 1, 1, 0, 0, 0, 2, 1, 2, 2, 2, 1, 0], end: null },
  how: [
    ['หย่อนเหรียญ', 'แตะคอลัมน์ไหนก็ได้ เหรียญจะตกลงไปช่องล่างสุดที่ว่าง', { b: [...Array(38).fill(0), 1, 0, 0, 0] }],
    ['เรียงสี่ชนะ', 'แนวนอน แนวตั้ง หรือทแยง', { b: [...Array(17).fill(0), 1, 0, 0, 0, 0, 0, 1, 2, 0, 0, 0, 0, 1, 2, 2, 0, 0, 0, 1, 2, 1, 2, 2, 0, 0], end: { line: [17, 23, 29, 35] } }],
    ['กันก่อนโดน', 'เห็นคู่แข่งเรียงสามแล้วช่องต่อไปว่าง รีบหย่อนขวาง', null],
  ],
};

const score5 = (b, n, t, p) => { // คะแนนของการวางหมากสี p ที่ t: นับแถวที่จะเกิดในสี่ทิศ
  const r = Math.floor(t / n), c = t % n;
  let sum = 0;
  for (const [dc, dr] of D4) {
    let len = 1, open = 0;
    for (const k of [1, -1]) for (let i = 1; i < 5; i++) { const x = c + dc * i * k, y = r + dr * i * k; if (x < 0 || y < 0 || x >= n || y >= n) break; const v = b[y * n + x]; if (v === p) len++; else { if (!v) open++; break; } }
    sum += len >= 5 ? 1e5 : open ? [0, 1, 12, 130, 4000][len] * (open === 2 ? 3 : 1) : 0;
  }
  return sum;
};
export const gomoku = {
  id: 'gomoku', name: 'โกโมกุ', min: 2, max: 2, tone: 'forest', tap: 'แตะจุดตัดเพื่อวางหมาก',
  text: 'วางหมากบนจุดตัด เรียง 5 เม็ดก่อนชนะ',
  modes: { classic: { name: '15×15', text: 'กระดานเต็ม', points: ['เรียงห้าชนะ'] }, mini: { name: 'มินิ 9×9', text: 'จุดใหญ่ แตะง่ายบนมือถือ', points: ['จบไว'] } },
  init: (_, mode) => { const n = mode === 'mini' ? 9 : 15; return { turn: 0, n, b: Array(n * n).fill(0), end: null }; },
  moves: s => range(s.n * s.n).filter(i => !s.b[i]).map(t => ({ t })),
  play(s, { t }) {
    const p = s.turn;
    s.b[t] = p + 1;
    const l = runAt(s.b, s.n, s.n, t, 5);
    if (l) s.end = { w: p, line: l }; else if (!s.b.includes(0)) s.end = { w: -1, why: 'เต็มกระดาน' };
    s.turn = 1 - p;
    return [{ t: 'place', at: t }];
  },
  bot(s, level) {
    const me = s.turn + 1, mid = (s.n * s.n - 1) / 2;
    if (!s.b.some(Boolean)) return { t: mid };
    let best = -1, list = [];
    for (let t = 0; t < s.b.length; t++) {
      if (s.b[t]) continue;
      const x = score5(s.b, s.n, t, me) * 1.15 + score5(s.b, s.n, t, 3 - me) * (level === 'easy' ? 0.3 : 1) - (Math.abs(t % s.n - (s.n >> 1)) + Math.abs(Math.floor(t / s.n) - (s.n >> 1))) * 0.1 + Math.random() * (level === 'hard' ? 0.2 : 8);
      if (x > best) { best = x; list = [t]; } else if (x === best) list.push(t);
    }
    return { t: pick(list) };
  },
  board: (mode) => (mode === 'mini' ? lines(9, [[4, 4]]) : lines(15, [[3, 3], [3, 11], [7, 7], [11, 3], [11, 11]])),
  pieces: s => range(s.b.length).filter(i => s.b[i]).map(at => ({ at, look: 'p' + s.b[at], svg: stone(s.b[at] - 1), size: 0.92 })),
  colors: ['#1b2338', '#fffaf0'],
  thumbMode: 'mini',
  demo: { n: 9, b: (() => { const b = Array(81).fill(0); for (const t of [22, 31, 40, 49, 32]) b[t] = 1; for (const t of [30, 39, 41, 50, 13]) b[t] = 2; return b; })(), end: null },
  how: [
    ['วางบนจุดตัด', 'ผลัดกันวางคนละเม็ด วางแล้วไม่ย้าย', null],
    ['เรียงห้าชนะ', 'แนวไหนก็ได้ เรียงเกินห้าก็นับ', { n: 9, b: (() => { const b = Array(81).fill(0); for (const t of [20, 30, 40, 50, 60]) b[t] = 1; for (const t of [31, 39, 49, 41]) b[t] = 2; return b; })(), end: { line: [20, 30, 40, 50, 60] } }],
    ['เรียงสามเปิดหัวท้าย ต้องรีบกัน', 'ปล่อยเป็นสี่เมื่อไร กันไม่ทันแล้ว', null],
  ],
};
