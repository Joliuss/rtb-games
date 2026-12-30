// เกมหาทางและไล่ต้อน: แข่งกำแพง · เฮกซ์ · กระต่ายกับสุนัข · โชงิสวนสัตว์
import { grid, disc, pawn, svg, range, INK, PAPER, PAPER2, TEAM, DARK } from '../geo.js';
import { pick, copy } from '../core.js';

const D4 = [[0, -1], [0, 1], [-1, 0], [1, 0]]; // [หลัก, แถว]

// ---------- แข่งกำแพง ----------
/** กำแพงกั้นระหว่างช่อง a กับช่องถัดไปทางทิศ (dc,dr) ไหม */
const shut = (s, c, r, dc, dr) => {
  const { n, H, V } = s, w = n - 1;
  if (dr) { const y = dr > 0 ? r : r - 1; return (c < w && H.includes(y * w + c)) || (c > 0 && H.includes(y * w + c - 1)); }
  const x = dc > 0 ? c : c - 1;
  return (r < w && V.includes(r * w + x)) || (r > 0 && V.includes((r - 1) * w + x));
};
const goalRow = (s, p) => (p ? s.n - 1 : 0);
const far = (s, p) => { // ระยะสั้นสุดถึงเส้นชัย (-1 ถ้าถูกปิดตาย)
  const { n } = s, seen = new Uint8Array(n * n), goal = goalRow(s, p);
  let ring = [s.at[p]], d = 0;
  seen[s.at[p]] = 1;
  while (ring.length) {
    const next = [];
    for (const i of ring) {
      const r = Math.floor(i / n), c = i % n;
      if (r === goal) return d;
      for (const [dc, dr] of D4) { const x = c + dc, y = r + dr; if (x < 0 || y < 0 || x >= n || y >= n || seen[y * n + x] || shut(s, c, r, dc, dr)) continue; seen[y * n + x] = 1; next.push(y * n + x); }
    }
    ring = next; d++;
  }
  return -1;
};
const steps = s => {
  const { n } = s, p = s.turn, i = s.at[p], o = s.at[1 - p], out = [], c = i % n, r = Math.floor(i / n), ok = (x, y) => x >= 0 && y >= 0 && x < n && y < n;
  for (const [dc, dr] of D4) {
    const x = c + dc, y = r + dr;
    if (!ok(x, y) || shut(s, c, r, dc, dr)) continue;
    if (y * n + x !== o) { out.push(y * n + x); continue; }
    if (ok(x + dc, y + dr) && !shut(s, x, y, dc, dr)) out.push((y + dr) * n + x + dc);
    else for (const [ec, er] of dc ? [[0, -1], [0, 1]] : [[-1, 0], [1, 0]]) if (ok(x + ec, y + er) && !shut(s, x, y, ec, er)) out.push((y + er) * n + x + ec);
  }
  return out;
};
const canWall = (s, k, i) => {
  const w = s.n - 1, c = i % w;
  if (s.H.includes(i) || s.V.includes(i)) return false;
  if (k === 'H' ? (c > 0 && s.H.includes(i - 1)) || (c < w - 1 && s.H.includes(i + 1)) : s.V.includes(i - w) || s.V.includes(i + w)) return false;
  s[k].push(i);
  const ok = far(s, 0) >= 0 && far(s, 1) >= 0;
  s[k].pop();
  return ok;
};
const plank = k => svg(`<rect width="100" height="100" fill="#f2a916"/><rect width="${k === 'H' ? 100 : 36}" height="${k === 'H' ? 36 : 100}" fill="#ffd36b"/>`);
export const walls = {
  id: 'walls', name: 'แข่งกำแพง', min: 2, max: 2, tone: 'plum', tap: 'แตะช่องเพื่อเดิน หรือเลือกกำแพงแล้ววาง', flip: true,
  text: 'เดินถึงฝั่งตรงข้ามก่อนชนะ วางกำแพงให้คู่แข่งอ้อม',
  modes: { classic: { name: '9×9', text: 'กำแพงคนละ 10 แผ่น', points: ['กระดานเต็ม'] }, mini: { name: 'มินิ 7×7', text: 'กำแพงคนละ 6 แผ่น', points: ['ช่องใหญ่ แตะง่าย'] } },
  init(_, mode) { const n = mode === 'mini' ? 7 : 9, m = n >> 1; return { turn: 0, n, at: [(n - 1) * n + m, m], left: mode === 'mini' ? [6, 6] : [10, 10], H: [], V: [], end: null }; },
  moves(s) {
    const out = steps(s).map(t => ({ t }));
    if (s.left[s.turn]) for (const k of ['H', 'V']) for (let i = 0; i < (s.n - 1) ** 2; i++) if (canWall(s, k, i)) out.push({ f: k, t: 'w' + i });
    return out;
  },
  play(s, { f, t }) {
    const p = s.turn;
    let ev;
    if (f) { s[f].push(+t.slice(1)); s.left[p]--; ev = [{ t: 'place', at: t, id: f + t.slice(1) }]; } else { ev = [{ t: 'move', f: s.at[p], to: t }]; s.at[p] = t; if (Math.floor(t / s.n) === goalRow(s, p)) s.end = { w: p, why: 'ถึงฝั่งก่อน' }; }
    s.turn = 1 - p;
    return ev;
  },
  bot(s, level, moves) {
    const p = s.turn, a = far(s, p), z = far(s, 1 - p), go = moves.filter(m => !m.f).map(m => { const o = s.at[p]; s.at[p] = m.t; const d = far(s, p); s.at[p] = o; return { m, d }; }).sort((x, y) => x.d - y.d);
    const walk = pick(go.filter(x => x.d === go[0].d)).m;
    if (!s.left[p] || a < z || (level === 'easy' && Math.random() < 0.7) || (level === 'mid' && Math.random() < 0.3)) return walk;
    let best = 0.9, put = null;
    for (const m of moves) if (m.f) { s[m.f].push(+m.t.slice(1)); const x = (far(s, 1 - p) - z) - (far(s, p) - a) * 1.2 + Math.random() * 0.2; s[m.f].pop(); if (x > best) { best = x; put = m; } }
    return put && (best > 1.4 || z <= 3 || level === 'hard') ? put : walk;
  },
  board(mode) {
    const n = mode === 'mini' ? 7 : 9, p = 0.2, spots = {};
    let g = `<rect width="${n + p * 2}" height="${n + p * 2}" rx=".34" fill="${INK}"/>`;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { spots[r * n + c] = [p + c + 0.5, p + r + 0.5]; g += `<rect x="${p + c + 0.08}" y="${p + r + 0.08}" width=".84" height=".84" rx=".12" fill="${r === 0 ? '#ffd3cb' : r === n - 1 ? '#cfdefa' : PAPER}"/>`; }
    for (let r = 0; r < n - 1; r++) for (let c = 0; c < n - 1; c++) spots['w' + (r * (n - 1) + c)] = [p + c + 1, p + r + 1, 0.98, 0.98];
    return { w: n + p * 2, h: n + p * 2, svg: g, spots };
  },
  confirm: (s, m) => m.f && 'วางตรงนี้',
  pieces: s => [...['H', 'V'].flatMap(k => s[k].map(i => ({ id: k + i, at: 'w' + i, look: k, svg: plank(k), size: k === 'H' ? [1.84, 0.16] : [0.16, 1.84] }))), ...[0, 1].map(p => ({ id: 'p' + p, at: s.at[p], look: 'p' + p, svg: pawn(p), size: 0.8, own: p, home: true }))],
  hand: (s, i) => [{ f: 'H', svg: svg(`<rect x="6" y="38" width="88" height="24" rx="6" fill="#f2a916"/><rect x="6" y="38" width="88" height="9" rx="4" fill="#ffd36b"/>`), n: s.left[i], label: 'กำแพงนอน' }, { f: 'V', svg: svg(`<rect x="38" y="6" width="24" height="88" rx="6" fill="#f2a916"/><rect x="38" y="6" width="9" height="88" rx="4" fill="#ffd36b"/>`), n: s.left[i], label: 'กำแพงตั้ง' }],
  score: (s, i) => s.left[i],
  scoreName: 'กำแพง',
  thumbMode: 'mini',
  demo: { n: 7, at: [31, 10], left: [4, 4], H: [9, 11, 21], V: [15, 26] },
  how: [
    ['เดินหรือวางกำแพง', 'แต่ละตาเลือกอย่างเดียว เดินได้ทีละช่อง ถ้าคู่แข่งขวางอยู่กระโดดข้ามได้', { n: 7, at: [38, 10], left: [6, 6], H: [], V: [] }],
    ['กำแพงยาวสองช่อง', 'เลือกกำแพงนอนหรือตั้งจากมือ แล้วแตะจุดบนกระดาน', { n: 7, at: [38, 10], left: [5, 5], H: [13, 15], V: [] }],
    ['ห้ามปิดทางตาย', 'ต้องเหลือทางไปถึงเส้นชัยเสมอ สีแดงต้องไปถึงแถบสีแดงด้านบน', null],
  ],
};

// ---------- เฮกซ์ ----------
const N6 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
const hexDist = (s, p) => { // จำนวนช่องที่ยังต้องวางเพื่อเชื่อมสองฝั่ง และจำนวนช่องที่ช่วยได้
  const { n, b } = s, dist = new Int16Array(n * n).fill(999), q = [[], []], op = 2 - p;
  const cost = i => (b[i] === p + 1 ? 0 : 1);
  for (let k = 0; k < n; k++) { const i = p ? k * n : k; if (b[i] !== op) { const d = cost(i); if (d < dist[i]) { dist[i] = d; (q[d] ||= []).push(i); } } }
  for (let d = 0; d < q.length; d++) for (let j = 0; j < (q[d] ||= []).length; j++) {
    const i = q[d][j];
    if (dist[i] !== d) continue;
    const r = Math.floor(i / n), c = i % n;
    if (p ? c === n - 1 : r === n - 1) return d;
    for (const [dc, dr] of N6) { const x = c + dc, y = r + dr, t = y * n + x; if (x < 0 || y < 0 || x >= n || y >= n || b[t] === op) continue; const e = d + cost(t); if (e < dist[t]) { dist[t] = e; (q[e] ||= []).push(t); } }
  }
  return 999;
};
const hexTile = (x, y, fill, k = 0.96) => { const h = 0.577 * k, w = 0.5 * k; return `<path d="M${(x).toFixed(3)} ${(y - h).toFixed(3)}l${w} ${h / 2}v${h}l${-w} ${h / 2}l${-w} ${-h / 2}v${-h}z" fill="${fill}"/>`; };
export const hex = {
  id: 'hex', name: 'เฮกซ์', min: 2, max: 2, tone: 'navy', tap: 'แตะช่องหกเหลี่ยมเพื่อวาง',
  text: 'วางหมากเชื่อมสองฝั่งของสีตัวเองให้ถึงกันก่อน',
  modes: { classic: { name: '9×9', text: 'ขนาดกำลังดี', points: ['ไม่มีเสมอ'] }, mini: { name: 'มินิ 6×6', text: 'ช่องใหญ่ จบไว', points: ['เหมาะกับมือถือ'] } },
  init: (_, mode) => { const n = mode === 'mini' ? 6 : 9; return { turn: 0, n, b: Array(n * n).fill(0), end: null }; },
  moves: s => range(s.n * s.n).filter(i => !s.b[i]).map(t => ({ t })),
  play(s, { t }) { const p = s.turn; s.b[t] = p + 1; if (!hexDist(s, p)) s.end = { w: p, why: 'เชื่อมสองฝั่งได้ก่อน' }; s.turn = 1 - p; return [{ t: 'place', at: t }]; },
  bot(s, level, moves) {
    const p = s.turn, m = (s.n - 1) / 2, near = i => Math.abs(i % s.n - m) + Math.abs(Math.floor(i / s.n) - m);
    if (!s.b.some(Boolean)) return moves.sort((a, z) => near(a.t) - near(z.t))[0];
    const rate = () => hexDist(s, 1 - p) * 1.05 - hexDist(s, p);
    const list = moves.map(x => { s.b[x.t] = p + 1; const v = rate(); s.b[x.t] = 2 - p; const w = -rate(); s.b[x.t] = 0; return { x, v: v + w * 0.8 - near(x.t) * 0.06 + Math.random() * (level === 'hard' ? 0.1 : level === 'mid' ? 0.8 : 3) }; }).sort((a, z) => z.v - a.v);
    if (level !== 'hard') return list[0].x;
    let best = list[0].x, top = -Infinity; // ดูตาตอบโต้ที่แรงสุดของคู่แข่งอีกหนึ่งชั้น
    for (const { x, v } of list.slice(0, 8)) { s.b[x.t] = p + 1; let low = Infinity; for (const y of list.slice(0, 26)) if (!s.b[y.x.t]) { s.b[y.x.t] = 2 - p; low = Math.min(low, rate()); s.b[y.x.t] = 0; } s.b[x.t] = 0; if (low * 2 + v * 0.3 > top) { top = low * 2 + v * 0.3; best = x; } }
    return best;
  },
  board(mode) {
    const n = mode === 'mini' ? 6 : 9, spots = {}, P = 0.55, at = (r, c) => [P + 0.5 + c + r * 0.5, P + 0.577 + r * 0.866];
    let g = '';
    const edge = (cells, col) => cells.map(([r, c]) => { const [x, y] = at(r, c); return hexTile(x, y, col, 1.02); }).join('');
    g += edge(range(n + 1).map(c => [-0.5, c - 0.25]), TEAM[0]) + edge(range(n + 1).map(c => [n - 0.5, c - 0.75]), TEAM[0]) + edge(range(n).map(r => [r, -0.45]), TEAM[1]) + edge(range(n).map(r => [r, n - 0.55]), TEAM[1]);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const [x, y] = at(r, c); spots[r * n + c] = [x, y]; g += hexTile(x, y, INK, 1.1); }
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const [x, y] = at(r, c); g += hexTile(x, y, (r + c) % 2 ? PAPER : '#f7eacb', 0.97); }
    return { w: P * 2 + n + (n - 1) * 0.5, h: P * 2 + 1.154 + (n - 1) * 0.866, svg: g, spots };
  },
  pieces: s => range(s.b.length).filter(i => s.b[i]).map(at => ({ at, look: 'p' + s.b[at], svg: disc(s.b[at] - 1), size: 0.8 })),
  who: ['เชื่อมขอบแดง', 'เชื่อมขอบน้ำเงิน'],
  quarter: true,
  thumbMode: 'mini',
  demo: { n: 6, b: range(36).map(i => ({ 3: 1, 9: 1, 14: 1, 20: 1, 19: 2, 8: 2, 21: 2, 16: 2, 26: 1 }[i] || 0)) },
  how: [
    ['เชื่อมขอบสีของตัวเอง', 'กระดานมีขอบแดงสองฝั่ง และขอบน้ำเงินสองฝั่ง คุณต้องต่อหมากให้ถึงกันทั้งสองขอบสีของคุณ', { n: 6, b: Array(36).fill(0) }],
    ['ผลัดกันวางทีละเม็ด', 'วางช่องไหนก็ได้ วางแล้วไม่ย้ายและไม่มีการกิน', null],
    ['ต่อถึงกันก่อนชนะ', 'ทางเดินคดเคี้ยวได้ ขอแค่ช่องติดกัน เกมนี้ไม่มีเสมอ', { n: 6, b: range(36).map(i => ({ 3: 1, 9: 1, 14: 1, 20: 1, 26: 1, 31: 1, 19: 2, 8: 2, 21: 2, 16: 2, 13: 2 }[i] || 0)) }],
  ],
};

// ---------- กระต่ายกับสุนัข ----------
const HN = [[0, 1], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2], [3, 0], [3, 1], [3, 2], [4, 1]]; // [หลัก, แถว]
const HE = [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [1, 4], [1, 5], [2, 5], [3, 5], [3, 6], [4, 5], [5, 6], [4, 7], [5, 7], [5, 8], [5, 9], [6, 9], [7, 8], [8, 9], [7, 10], [8, 10], [9, 10]];
const HA = range(11).map(i => HE.flatMap(([a, b]) => (a === i ? [b] : b === i ? [a] : [])));
const hound = svg(`<circle cx="50" cy="54" r="43" fill="${DARK[0]}"/><circle cx="50" cy="49" r="43" fill="${TEAM[0]}"/><path d="M22 34c-8 14-6 30 2 34l10-16zM78 34c8 14 6 30-2 34L66 52z" fill="#7a4a22" stroke="${INK}" stroke-width="3"/><path d="M50 22c18 0 26 12 26 28 0 18-12 30-26 30S24 68 24 50c0-16 8-28 26-28z" fill="#f3dba2" stroke="${INK}" stroke-width="3"/><circle cx="40" cy="46" r="4.5" fill="${INK}"/><circle cx="60" cy="46" r="4.5" fill="${INK}"/><path d="M43 57h14l-7 8z" fill="${INK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`);
const bunny = svg(`<circle cx="50" cy="54" r="43" fill="${DARK[1]}"/><circle cx="50" cy="49" r="43" fill="${TEAM[1]}"/><path d="M40 46C28 30 30 8 38 8s10 20 8 36zM60 46c12-16 10-38 2-38s-10 20-8 36z" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M50 36c16 0 24 10 24 22S64 80 50 80 26 70 26 58s8-22 24-22z" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="41" cy="55" r="4" fill="${INK}"/><circle cx="59" cy="55" r="4" fill="${INK}"/><path d="M46 63h8l-4 5z" fill="#e8628a"/>`);
export const hare = {
  id: 'hare', name: 'กระต่ายกับสุนัข', min: 2, max: 2, tone: 'forest', tap: 'แตะตัวของคุณ แล้วแตะจุดที่จะไป',
  text: 'สุนัขสามตัวไล่ต้อน กระต่ายหนึ่งตัวหาทางหลุด',
  modes: { classic: { name: 'ต้นตำรับ', text: 'สุนัขเริ่มก่อน', points: ['จบใน 3 นาที'] } },
  init: () => ({ turn: 0, dogs: [0, 1, 3], hare: 10, still: 0, end: null }),
  moves(s) { const free = t => !s.dogs.includes(t) && s.hare !== t; return s.turn ? HA[s.hare].filter(free).map(t => ({ f: s.hare, t })) : s.dogs.flatMap(f => HA[f].filter(t => free(t) && HN[t][0] >= HN[f][0]).map(t => ({ f, t }))); },
  play(s, { f, t }) {
    const p = s.turn;
    if (p) s.hare = t; else { s.dogs[s.dogs.indexOf(f)] = t; s.still = HN[t][0] === HN[f][0] ? s.still + 1 : 0; }
    s.turn = 1 - p;
    if (Math.min(...s.dogs.map(d => HN[d][0])) >= HN[s.hare][0]) s.end = { w: 1, why: 'กระต่ายหลุดวงล้อม' };
    else if (s.still >= 10) s.end = { w: 1, why: 'สุนัขเดินขึ้นลงครบ 10 ครั้ง' };
    else if (!hare.moves(s).length) s.end = s.turn ? { w: 0, why: 'กระต่ายหนีไม่ได้' } : { w: 1, why: 'สุนัขเดินไม่ได้' };
    return [{ t: 'move', f, to: t }];
  },
  eval: (s, me) => (me ? -1 : 1) * (s.dogs.reduce((n, d) => n + HN[d][0], 0) * -1 + HN[s.hare][0] * 5 - HA[s.hare].filter(t => !s.dogs.includes(t)).length * 3),
  board() {
    const spots = {}, X = 0.8, Y = 0.75, pos = i => [X + HN[i][0] * 1.35, Y + HN[i][1] * 1.35];
    let g = `<rect width="7" height="4.2" rx=".5" fill="${INK}"/><rect x=".12" y=".12" width="6.76" height="3.96" rx=".4" fill="#8cc276"/>`;
    for (const [a, b] of HE) { const p = pos(a), q = pos(b); g += `<path d="M${p}L${q}" stroke="#4d7f3c" stroke-width=".14" stroke-linecap="round"/>`; }
    for (const i of range(11)) { const [x, y] = pos(i); spots[i] = [x, y]; g += `<circle cx="${x}" cy="${y}" r=".36" fill="${PAPER}" stroke="#4d7f3c" stroke-width=".08"/>`; }
    return { w: 7, h: 4.2, svg: g, spots };
  },
  pieces: s => [...s.dogs.map((at, i) => ({ id: 'd' + i, at, look: 'd', svg: hound, size: 0.98 })), { id: 'h', at: s.hare, look: 'h', svg: bunny, size: 0.98 }],
  who: ['สุนัข', 'กระต่าย'],
  demo: { dogs: [1, 2, 6], hare: 8 },
  how: [
    ['เดินตามเส้นทีละจุด', 'สุนัขเดินไปข้างหน้าหรือขึ้นลง ถอยหลังไม่ได้ กระต่ายไปทางไหนก็ได้', { dogs: [0, 1, 3], hare: 10, sel: 1, hint: [2, 4, 5] }],
    ['สุนัขชนะเมื่อต้อนจนมุม', 'ล้อมให้กระต่ายไม่มีทางเดิน', { dogs: [7, 8, 9], hare: 10 }],
    ['กระต่ายชนะเมื่อหลุด', 'ผ่านสุนัขทุกตัวไปทางซ้ายได้ หรือสุนัขเดินขึ้นลงอย่างเดียว 10 ครั้ง', { dogs: [4, 5, 9], hare: 2 }],
  ],
};

// ---------- โชงิสวนสัตว์ ----------
const face = { // ตัวการ์ตูนแต่ละตัว วาดในกรอบ 100
  0: '<circle cx="50" cy="52" r="24" fill="#ffd23f"/><circle cx="42" cy="48" r="3.5"/><circle cx="58" cy="48" r="3.5"/><path d="M44 56h12l-6 8z" fill="#f08a24"/>',
  1: '<path d="M27 40c-14 0-14 26 2 26zM73 40c14 0 14 26-2 26z" fill="#9fb3cc"/><circle cx="50" cy="48" r="22" fill="#b9c9dd"/><path d="M45 54v20q5 6 10 0V54z" fill="#b9c9dd"/><circle cx="42" cy="46" r="3.5"/><circle cx="58" cy="46" r="3.5"/>',
  2: '<path d="M40 26v-10M60 26v-10" stroke="#a8661f" stroke-width="5" stroke-linecap="round"/><path d="M34 34q16-14 32 0l-4 32q-12 14-24 0z" fill="#f7c65b"/><circle cx="42" cy="44" r="3.5"/><circle cx="58" cy="44" r="3.5"/><circle cx="38" cy="58" r="4" fill="#c98426"/><circle cx="62" cy="60" r="4" fill="#c98426"/><path d="M44 68h12" stroke-width="3" stroke="#8a5a16"/>',
  3: '<circle cx="50" cy="50" r="31" fill="#d9782d"/><circle cx="50" cy="52" r="21" fill="#ffd27a"/><circle cx="42" cy="48" r="3.5"/><circle cx="58" cy="48" r="3.5"/><path d="M45 57h10l-5 6z"/><path d="M42 67q8 5 16 0" stroke-width="3" stroke="#8a4a16" fill="none"/>',
  4: '<path d="M38 28q4-10 8-2 4-10 8-1 6-6 8 5z" fill="#e8432f"/><circle cx="50" cy="52" r="24" fill="#fff"/><circle cx="42" cy="48" r="3.5"/><circle cx="58" cy="48" r="3.5"/><path d="M43 56h14l-7 9z" fill="#f08a24"/><circle cx="50" cy="69" r="4" fill="#e8432f"/>',
};
const GO = [[[0, -1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[0, -1], [0, 1], [-1, 0], [1, 0]], [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]], [[0, -1], [-1, -1], [1, -1], [-1, 0], [1, 0], [0, 1]]];
const beast = (p, k) => svg(`<rect x="4" y="8" width="92" height="90" rx="16" fill="${DARK[p]}"/><rect x="4" y="3" width="92" height="90" rx="16" fill="${PAPER}" stroke="${TEAM[p]}" stroke-width="7"/><g fill="${INK}">${face[k]}</g>${GO[k].map(([c, r]) => `<circle cx="${50 + c * 37}" cy="${48 + r * 36}" r="5" fill="${TEAM[p]}"/>`).join('')}`);
const KN = ['ลูกเจี๊ยบ', 'ช้าง', 'ยีราฟ', 'สิงโต', 'แม่ไก่'];
export const animals = {
  id: 'animals', name: 'โชงิสวนสัตว์', min: 2, max: 2, tone: 'forest', tap: 'แตะสัตว์ของคุณ แล้วแตะช่องที่จะไป', flip: true, turns: true,
  text: 'หมากรุกญี่ปุ่นฉบับจิ๋ว จับสิงโตให้ได้ สัตว์ที่กินมาใช้ต่อได้',
  modes: { classic: { name: 'ต้นตำรับ', text: 'กระดาน 3×4 ตัวละ 4 ชนิด', points: ['จุดบนตัวบอกทางเดิน'] } },
  init: () => ({ turn: 0, b: [13, 14, 12, 0, 11, 0, 0, 1, 0, 2, 4, 3], hand: [[0, 0, 0], [0, 0, 0]], n: 0, seen: {}, end: null }), // ค่า = คน*10 + ชนิด + 1
  moves(s) {
    const p = s.turn, out = [];
    for (let f = 0; f < 12; f++) {
      const v = s.b[f];
      if (!v || Math.floor(v / 10) !== p) continue;
      for (const [dc, dr] of GO[v % 10 - 1]) { const x = f % 3 + dc, y = Math.floor(f / 3) + (p ? -dr : dr); if (x < 0 || y < 0 || x > 2 || y > 3) continue; const o = s.b[y * 3 + x]; if (!o || Math.floor(o / 10) !== p) out.push({ f, t: y * 3 + x }); }
    }
    out.sort((a, z) => (s.b[z.t] % 10) - (s.b[a.t] % 10));
    for (let k = 2; k >= 0; k--) if (s.hand[p][k]) for (let t = 0; t < 12; t++) if (!s.b[t]) out.push({ f: 'h' + k, t });
    return out;
  },
  play(s, { f, t }) {
    const p = s.turn, o = s.b[t], ev = [], far = p ? 3 : 0;
    if (typeof f === 'string') { const k = +f[1]; s.hand[p][k]--; s.b[t] = p * 10 + k + 1; ev.push({ t: 'place', at: t }); } else {
      let v = s.b[f];
      s.b[f] = 0;
      if (o) { const k = o % 10 - 1; ev.push({ t: 'take', at: [t] }); if (k === 3) s.end = { w: p, why: 'จับสิงโตได้' }; else s.hand[p][k === 4 ? 0 : k]++; }
      if (v % 10 === 1 && Math.floor(t / 3) === far) { v += 4; ev.push({ t: 'say', text: 'เป็นแม่ไก่!', tone: 'gold' }); }
      s.b[t] = v;
      ev.push({ t: 'move', f, to: t });
    }
    s.turn = 1 - p;
    if (!s.end) { // สิงโตเข้าแถวสุดท้ายโดยไม่ถูกจับในตาถัดไป = ชนะ
      const home = p ? 0 : 3, lion = s.b.indexOf((1 - p) * 10 + 4);
      if (Math.floor(lion / 3) === home) s.end = { w: 1 - p, why: 'สิงโตบุกถึงฝั่ง' };
      const key = s.turn + s.b.join() + s.hand.join();
      s.seen[key] = (s.seen[key] || 0) + 1;
      if (!s.end && s.seen[key] >= 3) s.end = { w: -1, why: 'ตำแหน่งซ้ำ 3 ครั้ง' };
    }
    return ev;
  },
  eval(s, me) { const W = [10, 28, 30, 0, 38]; let x = 0; for (const v of s.b) if (v) x += (Math.floor(v / 10) === me ? 1 : -1) * W[v % 10 - 1]; for (const p of [0, 1]) for (const k of [0, 1, 2]) x += (p === me ? 1 : -1) * s.hand[p][k] * (W[k] + 2); return x; },
  board() { const b = grid(3, 4, { fill: '#cfe8b4', line: '#86ad63', pad: 0.12 }); b.svg += '<rect x=".12" y=".12" width="3" height="1" fill="#2a68dc" fill-opacity=".22"/><rect x=".12" y="3.12" width="3" height="1" fill="#e8432f" fill-opacity=".22"/>'; return b; },
  pieces: s => range(12).filter(i => s.b[i]).map(at => { const v = s.b[at], p = Math.floor(v / 10); return { at, look: 'v' + v, svg: beast(p, v % 10 - 1), size: 0.88, own: p }; }),
  hand: (s, i) => [0, 1, 2].filter(k => s.hand[i][k]).map(k => ({ f: 'h' + k, svg: beast(i, k), n: s.hand[i][k], label: KN[k] })),
  demo: { b: [13, 14, 12, 0, 11, 0, 0, 1, 0, 2, 4, 3], hand: [[0, 0, 0], [0, 0, 0]] },
  how: [
    ['จุดบนตัวบอกทางเดิน', 'ทุกตัวเดินทีละช่องตามทิศที่มีจุด ลูกเจี๊ยบเดินหน้าได้อย่างเดียว', { b: [13, 14, 12, 0, 11, 0, 0, 1, 0, 2, 4, 3], hand: [[0, 0, 0], [0, 0, 0]], sel: 10, hint: [6, 8] }],
    ['กินแล้วเอามาใช้เอง', 'สัตว์ที่กินได้เข้ามือคุณ วางลงช่องว่างไหนก็ได้แทนการเดิน', { b: [13, 14, 12, 0, 1, 0, 0, 0, 0, 2, 4, 3], hand: [[1, 0, 0], [0, 0, 0]] }],
    ['ชนะได้สองทาง', 'จับสิงโตของคู่แข่ง หรือพาสิงโตของคุณไปถึงแถวสุดท้ายโดยไม่ถูกจับ', { b: [0, 0, 4, 13, 0, 0, 0, 14, 0, 2, 0, 3], hand: [[0, 0, 0], [0, 0, 0]] }],
  ],
};
