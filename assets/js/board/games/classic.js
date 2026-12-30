// เกมยึดพื้นที่และจับกิน: รีเวอร์ซี · หมากฮอส · จุดและสี่เหลี่ยม · มันคาลา · ก้อนสุดท้าย · ฮาซามิโชงิ
import { grid, disc, svg, range, INK, PAPER, TEAM, DARK } from '../geo.js';
import { pick, copy } from '../core.js';

const D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]], D4 = D8.slice(0, 4), DX = D8.slice(4);
const count = (b, v) => { let n = 0; for (const x of b) if (x === v) n++; return n; };

// ---------- รีเวอร์ซี ----------
const flipsOf = (s, t, p) => {
  const { n, b } = s, out = [], r = Math.floor(t / n), c = t % n;
  if (b[t]) return out;
  for (const [dc, dr] of D8) {
    const run = [];
    let x = c + dc, y = r + dr;
    while (x >= 0 && y >= 0 && x < n && y < n && b[y * n + x] === 2 - p) { run.push(y * n + x); x += dc; y += dr; }
    if (run.length && x >= 0 && y >= 0 && x < n && y < n && b[y * n + x] === p + 1) out.push(...run);
  }
  return out;
};
const reversiMoves = (s, p) => range(s.n * s.n).filter(t => !s.b[t] && flipsOf(s, t, p).length);
const two = p => svg(`<circle cx="50" cy="55" r="43" fill="#0004"/><circle cx="50" cy="49" r="43" fill="${p ? '#a68f5c' : '#000'}"/><circle cx="50" cy="46" r="42" fill="${p ? '#fffaf0' : '#1b2338'}"/><circle cx="50" cy="46" r="30" fill="none" stroke="${p ? '#d8c594' : '#46557c'}" stroke-width="4"/>`);
export const reversi = {
  id: 'reversi', name: 'รีเวอร์ซี', min: 2, max: 2, tone: 'forest', tap: 'แตะช่องที่มีจุด',
  text: 'หนีบหมากคู่แข่งให้พลิกเป็นสีเรา ใครมีมากกว่าชนะ',
  modes: { classic: { name: '8×8', text: 'กระดานเต็ม', points: ['มุมสำคัญที่สุด'] }, mini: { name: 'มินิ 6×6', text: 'จบไวในไม่กี่นาที', points: ['เหมาะกับพักเบรก'] } },
  init(_, mode) { const n = mode === 'mini' ? 6 : 8, b = Array(n * n).fill(0), m = n / 2; b[(m - 1) * n + m - 1] = b[m * n + m] = 2; b[(m - 1) * n + m] = b[m * n + m - 1] = 1; return { turn: 0, n, b, end: null }; },
  moves: s => reversiMoves(s, s.turn).map(t => ({ t })),
  play(s, { t }) {
    const p = s.turn, f = flipsOf(s, t, p), ev = [{ t: 'place', at: t }, { t: 'flip', at: f }];
    s.b[t] = p + 1;
    for (const i of f) s.b[i] = p + 1;
    s.turn = 1 - p;
    if (!reversiMoves(s, 1 - p).length) {
      if (reversiMoves(s, p).length) { s.turn = p; ev.push({ t: 'say', text: 'ข้ามตา', sub: 'คู่แข่งไม่มีที่ลง' }); } else { const a = count(s.b, 1), z = count(s.b, 2); s.end = { w: a === z ? -1 : a > z ? 0 : 1, why: `${Math.max(a, z)} ต่อ ${Math.min(a, z)}` }; }
    }
    return ev;
  },
  eval(s, me) {
    const { n, b } = s, last = n - 1;
    let x = 0;
    for (let i = 0; i < b.length; i++) {
      if (!b[i]) continue;
      const r = Math.floor(i / n), c = i % n, er = Math.min(r, last - r), ec = Math.min(c, last - c);
      const w = er + ec === 0 ? 60 : er <= 1 && ec <= 1 ? (b[(r < n / 2 ? 0 : last) * n + (c < n / 2 ? 0 : last)] ? 3 : -18) : !er || !ec ? 6 : 1;
      x += b[i] === me + 1 ? w : -w;
    }
    return x + (reversiMoves(s, me).length - reversiMoves(s, 1 - me).length) * 4;
  },
  board: mode => grid(mode === 'mini' ? 6 : 8, mode === 'mini' ? 6 : 8, { fill: '#1d7a52', line: '#0d4a30' }),
  pieces: s => range(s.b.length).filter(i => s.b[i]).map(at => ({ at, look: 'p' + s.b[at], svg: two(s.b[at] - 1), size: 0.86 })),
  score: (s, i) => count(s.b, i + 1),
  colors: ['#1b2338', '#fffaf0'],
  thumbMode: 'mini',
  demo: { n: 6, b: [0, 0, 0, 2, 0, 0, 0, 0, 2, 1, 0, 0, 0, 1, 2, 1, 1, 0, 0, 2, 1, 2, 0, 0, 0, 0, 1, 1, 2, 0, 0, 0, 0, 0, 0, 0], end: null },
  how: [
    ['หนีบแล้วพลิก', 'วางให้หมากคู่แข่งอยู่ระหว่างหมากของเรา ตัวที่ถูกหนีบจะพลิกเป็นสีเรา', { n: 6, b: range(36).map(i => ({ 13: 1, 14: 2, 15: 2, 20: 2, 21: 1 }[i] || 0)), hint: [16] }],
    ['ต้องหนีบได้ทุกครั้ง', 'ช่องที่ลงได้จะมีจุดบอก ถ้าไม่มีเลยจะข้ามตาให้เอง', { n: 6, b: range(36).map(i => ({ 14: 2, 15: 1, 20: 1, 21: 2 }[i] || 0)), hint: [8, 13, 22, 27] }],
    ['ยึดมุมไว้', 'หมากที่มุมพลิกกลับไม่ได้ จบเกมใครมีหมากมากกว่าชนะ', { n: 6, b: (() => { const b = Array(36).fill(1); for (const i of [7, 8, 9, 10, 13, 14, 19, 20, 25]) b[i] = 2; return b; })() }],
  ],
};

// ---------- หมากฮอสไทย ----------
const jumps = (s, f) => {
  const { n, b } = s, v = b[f], p = (v - 1) % 2, king = v > 2, out = [], r = Math.floor(f / n), c = f % n;
  for (const [dc, dr] of DX) {
    if (!king && dr !== (p ? 1 : -1)) continue;
    let x = c + dc, y = r + dr;
    if (king) while (x > 0 && y > 0 && x < n - 1 && y < n - 1 && !b[y * n + x]) { x += dc; y += dr; }
    const X = x + dc, Y = y + dr;
    if (X < 0 || Y < 0 || X >= n || Y >= n) continue;
    const mid = b[y * n + x];
    if (mid && (mid - 1) % 2 !== p && !b[Y * n + X]) out.push({ f, t: Y * n + X, x: y * n + x });
  }
  return out;
};
const slides = (s, f) => {
  const { n, b } = s, v = b[f], p = (v - 1) % 2, king = v > 2, out = [], r = Math.floor(f / n), c = f % n;
  for (const [dc, dr] of DX) {
    if (!king && dr !== (p ? 1 : -1)) continue;
    for (let x = c + dc, y = r + dr; x >= 0 && y >= 0 && x < n && y < n && !b[y * n + x]; x += dc, y += dr) { out.push({ f, t: y * n + x }); if (!king) break; }
  }
  return out;
};
export const checkers = {
  id: 'checkers', name: 'หมากฮอส', min: 2, max: 2, tone: 'brick', tap: 'แตะหมากของคุณ แล้วแตะช่องที่จะไป', flip: true,
  text: 'หมากฮอสไทย เดินทแยง กินได้ต้องกิน ถึงสุดกระดานเป็นฮอส',
  modes: { classic: { name: 'กติกาไทย', text: 'กระดาน 8×8 คนละ 8 ตัว', points: ['ฮอสเดินไกล'] }, mini: { name: 'มินิ 6×6', text: 'คนละ 6 ตัว จบไว', points: ['ไม่กี่นาทีจบ'] } },
  init(_, mode) { const n = mode === 'mini' ? 6 : 8; return { turn: 0, n, b: range(n * n).map(i => { const r = Math.floor(i / n); return (r + i % n) % 2 ? (r < 2 ? 2 : r >= n - 2 ? 1 : 0) : 0; }), chain: -1, quiet: 0, end: null }; }, // 1/2 ตัวเบี้ย 3/4 ฮอส
  moves(s) {
    const own = s.chain >= 0 ? [s.chain] : range(s.b.length).filter(i => s.b[i] && (s.b[i] - 1) % 2 === s.turn);
    const j = own.flatMap(f => jumps(s, f));
    return j.length || s.chain >= 0 ? j : own.flatMap(f => slides(s, f));
  },
  play(s, { f, t }) {
    const hit = jumps(s, f).find(m => m.t === t), p = s.turn, v = s.b[f], ev = [{ t: 'move', f, to: t }], end = p ? s.n - 1 : 0;
    s.b[f] = 0;
    s.b[t] = v;
    s.quiet = hit || v < 3 ? 0 : s.quiet + 1;
    if (hit) { s.b[hit.x] = 0; ev.push({ t: 'take', at: [hit.x] }); }
    let crowned = false;
    if (v < 3 && Math.floor(t / s.n) === end) { s.b[t] = v + 2; crowned = true; ev.push({ t: 'say', text: 'เป็นฮอส!', tone: 'gold' }); }
    s.chain = hit && !crowned && jumps(s, t).length ? t : -1;
    if (s.chain >= 0) return ev;
    s.turn = 1 - p;
    if (!checkers.moves(s).length) s.end = { w: p, why: s.b.some(x => x && (x - 1) % 2 === 1 - p) ? 'คู่แข่งเดินไม่ได้' : 'กินหมดกระดาน' };
    else if (s.quiet >= 40) s.end = { w: -1, why: 'ไม่มีใครกินใคร 40 ครั้ง' };
    return ev;
  },
  eval(s, me) { let x = 0; for (let i = 0; i < s.b.length; i++) { const v = s.b[i]; if (!v) continue; const p = (v - 1) % 2, r = Math.floor(i / s.n), w = v > 2 ? 32 : 10 + (p ? r : s.n - 1 - r) * 0.5; x += p === me ? w : -w; } return x; },
  board: mode => { const n = mode === 'mini' ? 6 : 8; return grid(n, n, { check: true, fill: '#f4e2b6', alt: '#b5703c', only: (r, c) => (r + c) % 2 }); },
  pieces: s => range(s.b.length).filter(i => s.b[i]).map(at => ({ at, look: 'p' + s.b[at], svg: disc((s.b[at] - 1) % 2, { king: s.b[at] > 2 }), size: 0.88 })),
  score: (s, i) => s.b.filter(v => v && (v - 1) % 2 === i).length,
  thumbMode: 'mini',
  demo: { n: 6, b: range(36).map(i => ({ 1: 2, 5: 2, 8: 2, 15: 2, 22: 1, 27: 1, 30: 1, 32: 1, 13: 3 }[i] || 0)), chain: -1 },
  how: [
    ['เดินทแยงไปข้างหน้า', 'ตัวเบี้ยเดินทีละช่อง แตะหมากแล้วแตะช่องที่สว่าง', { n: 6, b: range(36).map(i => ({ 1: 2, 3: 2, 5: 2, 6: 2, 8: 2, 10: 2, 20: 1, 25: 1, 29: 1, 30: 1, 32: 1, 34: 1 }[i] || 0)), sel: 20, hint: [13, 15] }],
    ['กินได้ต้องกิน', 'กระโดดข้ามคู่แข่งไปช่องว่างด้านหลัง ถ้ากินต่อได้ก็เดินต่อเลย', { n: 6, b: range(36).map(i => ({ 3: 2, 10: 2, 15: 2, 22: 1, 27: 1, 32: 1 }[i] || 0)), sel: 22, hint: [8] }],
    ['ถึงแถวสุดท้ายเป็นฮอส', 'ฮอสเดินทแยงได้ไกลทุกทิศ กินหมดหรือทำให้คู่แข่งเดินไม่ได้ก็ชนะ', { n: 6, b: range(36).map(i => ({ 3: 3, 17: 2, 22: 2, 30: 1 }[i] || 0)), sel: 3, hint: [8, 13, 18, 10] }],
  ],
};

// ---------- จุดและสี่เหลี่ยม ----------
const around = (n, r, c) => [`h${r * n + c}`, `h${(r + 1) * n + c}`, `v${r * (n + 1) + c}`, `v${r * (n + 1) + c + 1}`];
const boxesOf = (n, e) => { const i = +e.slice(1), out = []; if (e[0] === 'h') { const r = Math.floor(i / n), c = i % n; if (r > 0) out.push([r - 1, c]); if (r < n) out.push([r, c]); } else { const r = Math.floor(i / (n + 1)), c = i % (n + 1); if (c > 0) out.push([r, c - 1]); if (c < n) out.push([r, c]); } return out; };
const bar = (p, h) => svg(`<rect width="100" height="100" rx="${h ? 8 : 50}" ry="${h ? 50 : 8}" fill="${TEAM[p]}"/>`);
export const dots = {
  id: 'dots', name: 'จุดและสี่เหลี่ยม', min: 2, max: 4, tone: 'navy', tap: 'แตะเส้นระหว่างจุด', noLast: true,
  text: 'ลากเส้นทีละเส้น ใครปิดช่องได้ ช่องนั้นเป็นของคนนั้น',
  modes: { classic: { name: 'กระดาน 5×5', text: '25 ช่อง', points: ['ปิดช่องแล้วได้เล่นต่อ'] }, mini: { name: 'มินิ 3×3', text: '9 ช่อง จบไว', points: ['เหมาะกับสองคน'] } },
  init: (k, mode) => { const n = mode === 'mini' ? 3 : 5; return { turn: 0, k, n, e: {}, own: Array(n * n).fill(0), end: null }; },
  all: n => [...range(n * (n + 1)).map(i => 'h' + i), ...range(n * (n + 1)).map(i => 'v' + i)],
  moves: s => dots.all(s.n).filter(e => !s.e[e]).map(t => ({ t })),
  play(s, { t }) {
    const p = s.turn, got = [];
    s.e[t] = p + 1;
    for (const [r, c] of boxesOf(s.n, t)) if (around(s.n, r, c).every(e => s.e[e])) { s.own[r * s.n + c] = p + 1; got.push(r * s.n + c); }
    if (!s.own.includes(0)) { const n = range(s.k).map(i => count(s.own, i + 1)), top = Math.max(...n); s.end = { w: count(n, top) > 1 ? -1 : n.indexOf(top), why: n.join(' : ') }; }
    if (!got.length) s.turn = (p + 1) % s.k;
    return [{ t: 'place', at: t }, ...(got.length ? [{ t: 'gain', p, n: got.length }] : [])];
  },
  bot(s, level, moves) {
    const need = e => boxesOf(s.n, e).map(([r, c]) => around(s.n, r, c).filter(x => s.e[x]).length), a = moves.filter(m => need(m.t).includes(3));
    if (a.length) return pick(a);
    const safe = moves.filter(m => !need(m.t).includes(2));
    if (safe.length) return pick(safe);
    if (level !== 'hard') return pick(moves);
    let best = null, low = 99; // ไม่มีเส้นปลอดภัยแล้ว: เปิดทางให้คู่แข่งได้น้อยช่องที่สุด
    for (const m of moves) {
      const t = copy(s);
      dots.play(t, m);
      let n = 0;
      for (let go = true; go && !t.end;) { go = false; for (const x of dots.moves(t)) if (boxesOf(t.n, x.t).some(([r, c]) => around(t.n, r, c).filter(e => t.e[e]).length === 3)) { n++; dots.play(t, x); go = true; break; } }
      if (n < low) { low = n; best = m; }
    }
    return best;
  },
  board(mode) {
    const n = mode === 'mini' ? 3 : 5, p = 0.45, spots = {};
    let g = `<rect width="${n + p * 2}" height="${n + p * 2}" rx=".34" fill="${INK}"/><rect x=".14" y=".14" width="${n + p * 2 - 0.28}" height="${n + p * 2 - 0.28}" rx=".24" fill="${PAPER}"/>`, d = '';
    for (const e of dots.all(n)) { const i = +e.slice(1), h = e[0] === 'h', w = h ? n : n + 1, r = Math.floor(i / w), c = i % w; spots[e] = h ? [p + c + 0.5, p + r, 0.78, 0.5] : [p + c, p + r + 0.5, 0.5, 0.78]; g += h ? `<path d="M${p + c} ${p + r}h1" stroke="#dcc894" stroke-width=".06"/>` : `<path d="M${p + c} ${p + r}v1" stroke="#dcc894" stroke-width=".06"/>`; }
    for (let i = 0; i < n * n; i++) spots['b' + i] = [p + i % n + 0.5, p + Math.floor(i / n) + 0.5];
    for (let r = 0; r <= n; r++) for (let c = 0; c <= n; c++) d += `<circle cx="${p + c}" cy="${p + r}" r=".12" fill="${INK}"/>`;
    return { w: n + p * 2, h: n + p * 2, svg: g, over: d, spots };
  },
  pieces: s => [...s.own.flatMap((v, i) => (v ? [{ id: 'b' + i, at: 'b' + i, look: 'o' + v, size: 0.9, svg: svg(`<rect width="100" height="100" rx="12" fill="${TEAM[v - 1]}" fill-opacity=".82"/>${v % 2 ? '<path d="M50 32l18 18-18 18-18-18z" fill="#fff" fill-opacity=".85"/>' : '<circle cx="50" cy="50" r="16" fill="#fff" fill-opacity=".85"/>'}`) }] : [])),
    ...Object.entries(s.e).map(([at, v]) => ({ at, look: 'e' + v, svg: bar(v - 1, at[0] === 'h'), size: at[0] === 'h' ? [0.8, 0.13] : [0.13, 0.8] }))],
  score: (s, i) => count(s.own, i + 1),
  thumbMode: 'mini',
  demo: { k: 2, n: 3, own: [1, 1, 0, 0, 2, 0, 0, 0, 0], e: { h0: 1, h1: 2, h3: 1, h4: 2, v0: 1, v1: 2, v2: 1, v5: 2, v6: 2, h7: 1, h8: 2 } },
  how: [
    ['ลากเส้นทีละเส้น', 'แตะช่องว่างระหว่างจุดสองจุดเพื่อลากเส้น', { k: 2, n: 3, own: Array(9).fill(0), e: { h0: 1, v1: 2, h7: 1 } }],
    ['ปิดช่องได้คะแนน', 'ใครลากเส้นที่สี่ของช่องไหน ได้ช่องนั้น และได้ลากต่ออีกเส้น', { k: 2, n: 3, own: [0, 0, 0, 0, 1, 0, 0, 0, 0], e: { h4: 2, h7: 1, v5: 2, v6: 1 } }],
    ['อย่าลากเส้นที่สาม', 'ช่องไหนมีสามเส้น คนถัดไปปิดได้ทันที', { k: 2, n: 3, own: Array(9).fill(0), e: { h4: 2, v5: 2, v6: 1 }, hint: ['h7'] }],
  ],
};

// ---------- มันคาลา ----------
const seeds = n => svg(`<circle cx="50" cy="50" r="47" fill="#6d3f1d"/><circle cx="50" cy="54" r="42" fill="#83502a"/>${range(Math.min(n, 13)).map(i => { const a = i * 2.4, d = i ? 8 + Math.sqrt(i) * 7.6 : 0; return `<circle cx="${(50 + Math.cos(a) * d).toFixed(1)}" cy="${(48 + Math.sin(a) * d).toFixed(1)}" r="8.5" fill="${['#f2a916', '#e8432f', '#fff6e0', '#4fb58a', '#6ea0ff'][i % 5]}" stroke="#4a2a12" stroke-width="2"/>`; }).join('')}`);
export const mancala = {
  id: 'mancala', name: 'มันคาลา', min: 2, max: 2, tone: 'sand', tap: 'แตะหลุมที่มีวงเขียวเพื่อหยิบไปหว่าน', flip: true, quarter: true,
  text: 'หยิบเมล็ดหว่านวนไป เก็บเข้าคลังให้มากกว่าคู่แข่ง',
  modes: { classic: { name: 'ต้นตำรับ', text: 'หลุมละ 4 เมล็ด', points: ['ลงคลังพอดี ได้เล่นต่อ'] } },
  init: () => ({ turn: 0, b: range(14).map(i => (i % 7 === 6 ? 0 : 4)), end: null }), // 0–5 หลุมผู้เล่นแรก 6 คลัง · 7–12 หลุมผู้เล่นสอง 13 คลัง
  moves: s => range(6).map(i => 5 - i + s.turn * 7).filter(i => s.b[i]).map(t => ({ t })),
  play(s, { t }) {
    const p = s.turn, home = 6 + p * 7, skip = 13 - p * 7, path = [], ev = [];
    let n = s.b[t], i = t;
    s.b[t] = 0;
    while (n) { i = (i + 1) % 14; if (i === skip) continue; s.b[i]++; n--; path.push(i); }
    ev.push({ t: 'sow', f: t, path });
    const mine = i !== home && Math.floor(i / 7) === p, opp = 12 - i;
    if (mine && s.b[i] === 1 && s.b[opp]) { const k = s.b[opp] + 1; s.b[home] += k; s.b[i] = s.b[opp] = 0; ev.push({ t: 'gain', p, n: k }, { t: 'say', text: `กินได้ ${k}!`, tone: 'gold' }); }
    if (i !== home) s.turn = 1 - p; else ev.push({ t: 'say', text: 'เล่นต่อ!', tone: 'gold' });
    const row = q => range(6).reduce((a, k) => a + s.b[q * 7 + k], 0);
    if (!row(0) || !row(1)) {
      for (const q of [0, 1]) { s.b[6 + q * 7] += row(q); for (const k of range(6)) s.b[q * 7 + k] = 0; }
      const a = s.b[6], z = s.b[13];
      s.end = { w: a === z ? -1 : a > z ? 0 : 1, why: `${Math.max(a, z)} ต่อ ${Math.min(a, z)} เมล็ด` };
    }
    return ev;
  },
  eval: (s, me) => (s.b[6 + me * 7] - s.b[13 - me * 7]) * 4 + (s.turn === me ? 1 : -1),
  board() {
    const spots = {};
    for (const i of range(6)) { spots[i] = [1.65 + i, 2.15]; spots[12 - i] = [1.65 + i, 0.95]; }
    spots[6] = [7.65, 1.55, 0.95, 2.2]; spots[13] = [0.65, 1.55, 0.95, 2.2];
    return { w: 8.3, h: 3.1, svg: `<rect width="8.3" height="3.1" rx=".8" fill="${INK}"/><rect x=".1" y=".08" width="8.1" height="2.86" rx=".72" fill="#a86a38"/><rect x=".1" y=".08" width="8.1" height="2.7" rx=".72" fill="#c4854c"/><path d="M1.3 1.55h5.7" stroke="#8d5629" stroke-width=".05" stroke-dasharray=".1 .1"/>`, spots };
  },
  pieces: s => s.b.map((n, at) => (at % 7 === 6 ? { id: 'w' + at, at, look: 'w' + n, size: [0.9, 2.1], n, svg: svg(`<rect width="90" height="210" rx="45" fill="#6d3f1d"/><rect x="3" y="8" width="84" height="202" rx="42" fill="#83502a"/>${range(Math.min(n, 30)).map(i => `<circle cx="${24 + (i % 3) * 21 + (Math.floor(i / 3) % 2) * 4}" cy="${188 - Math.floor(i / 3) * 16}" r="9" fill="${['#f2a916', '#e8432f', '#fff6e0', '#4fb58a', '#6ea0ff'][i % 5]}" stroke="#4a2a12" stroke-width="2"/>`).join('')}`, '0 0 90 210') } : { id: 'w' + at, at, look: 'w' + n, size: 0.92, n, svg: seeds(n) })),
  score: (s, i) => s.b[6 + i * 7],
  demo: { b: [4, 0, 5, 5, 1, 2, 9, 3, 4, 0, 6, 2, 1, 6] },
  how: [
    ['หยิบทั้งหลุมแล้วหว่าน', 'แตะหลุมฝั่งของคุณ เมล็ดจะหยอดทีละหลุมวนทวนเข็ม รวมถึงคลังใหญ่ของคุณ', { b: [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0], sel: 0, hint: [1, 2, 3, 4] }],
    ['ลงคลังพอดีได้เล่นต่อ', 'ถ้าเมล็ดสุดท้ายตกในคลังของคุณ เล่นอีกตา', { b: [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0], sel: 2, hint: [3, 4, 5, 6] }],
    ['ตกหลุมว่างของตัวเอง ได้กิน', 'ได้เมล็ดนั้นและทุกเมล็ดในหลุมตรงข้าม จบเมื่อแถวใดแถวหนึ่งหมด', { b: [1, 0, 3, 5, 2, 4, 6, 4, 2, 0, 3, 7, 1, 5], sel: 0, hint: [1, 11] }],
  ],
};

// ---------- ก้อนสุดท้าย ----------
const rock = i => svg(`<ellipse cx="50" cy="80" rx="38" ry="12" fill="#0004"/><path d="${['M14 62c-2-22 16-44 40-42 22 2 36 20 32 40-3 16-20 20-38 20-20 0-32-4-34-18z', 'M12 56c2-24 24-38 44-34 20 3 34 18 30 36-4 18-24 22-42 21C24 78 10 74 12 56z'][i % 2]}" fill="${['#8fa3b8', '#a7b6c6', '#7f93aa'][i % 3]}" stroke="${INK}" stroke-width="4"/><path d="M28 44c6-10 16-14 26-13" stroke="#dfe8f1" stroke-width="7" stroke-linecap="round" fill="none"/>`);
export const last = {
  id: 'last', name: 'ก้อนสุดท้าย', min: 2, max: 2, tone: 'plum', tap: 'แตะก้อนหิน หยิบก้อนนั้นไปจนสุดแถว',
  text: 'หยิบหินจากแถวเดียว กี่ก้อนก็ได้ ใครได้ก้อนสุดท้ายแพ้',
  modes: { lose: { name: 'หยิบก้อนสุดท้ายแพ้', text: 'แบบที่นิยมเล่นกัน', points: ['บีบให้คู่แข่งหยิบ'] }, win: { name: 'หยิบก้อนสุดท้ายชนะ', text: 'กลับกติกา', points: ['คิดเลขล้วนๆ'] } },
  init: (_, mode) => ({ turn: 0, lose: mode !== 'win', b: [1, 3, 5, 7], end: null }),
  moves: s => s.b.flatMap((n, r) => range(n).map(c => ({ t: r * 7 + c }))),
  play(s, { t }) {
    const r = Math.floor(t / 7), c = t % 7, p = s.turn, gone = range(s.b[r] - c).map(i => r * 7 + c + i);
    s.b[r] = c;
    s.turn = 1 - p;
    if (!s.b.some(Boolean)) s.end = { w: s.lose ? 1 - p : p, why: s.lose ? 'คู่แข่งหยิบก้อนสุดท้าย' : 'หยิบก้อนสุดท้าย' };
    return [{ t: 'take', at: gone, n: gone.length }];
  },
  bot(s, level, moves) {
    if (level !== 'hard' && Math.random() < (level === 'easy' ? 0.8 : 0.35)) return pick(moves);
    const good = moves.filter(m => { const t = copy(s); last.play(t, m); const x = t.b.reduce((a, n) => a ^ n, 0), big = t.b.filter(n => n > 1).length; return !big && s.lose ? x === 1 : x === 0; });
    return pick(good.length ? good : moves);
  },
  board() { const spots = {}; for (let r = 0; r < 4; r++) for (let c = 0; c < 1 + r * 2; c++) spots[r * 7 + c] = [c + 0.75, r * 1.12 + 0.75]; return { w: 7.5, h: 4.9, svg: `<rect width="7.5" height="4.9" rx=".5" fill="${INK}"/><rect x=".12" y=".12" width="7.26" height="4.66" rx=".4" fill="#e9d5a3"/>${range(3).map(i => `<path d="M.4 ${1.31 + i * 1.12}h6.7" stroke="#cbb277" stroke-width=".05" stroke-dasharray=".14 .14"/>`).join('')}`, spots }; },
  pieces: s => s.b.flatMap((n, r) => range(n).map(c => ({ at: r * 7 + c, look: 'r', svg: rock(r * 3 + c), size: 0.92 }))),
  span: (s, m) => range(s.b[Math.floor(m.t / 7)] - m.t % 7).map(i => m.t + i),
  confirm: (s, m) => `หยิบ ${s.b[Math.floor(m.t / 7)] - m.t % 7} ก้อน`,
  demo: { b: [1, 3, 4, 6] },
  how: [
    ['เลือกแถวเดียว', 'แตะก้อนไหน จะหยิบก้อนนั้นและทุกก้อนทางขวาในแถวเดียวกัน', { b: [1, 3, 5, 7], hint: [24, 25, 26, 27] }],
    ['หยิบกี่ก้อนก็ได้', 'อย่างน้อย 1 ก้อน แต่ข้ามแถวไม่ได้', { b: [1, 3, 2, 7] }],
    ['อย่าเหลือก้อนสุดท้ายไว้กับตัว', 'ใครต้องหยิบก้อนสุดท้ายแพ้ (หรือชนะ ถ้าเลือกโหมดกลับกติกา)', { b: [1, 0, 0, 0] }],
  ],
};

// ---------- ฮาซามิโชงิ ----------
const wedge = p => svg(`<path d="M50 8l30 16 8 66H12l8-66z" fill="#a37c3d"/><path d="M50 4l30 16 8 64H12l8-64z" fill="#f3dba2" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>${p ? `<circle cx="50" cy="54" r="17" fill="${TEAM[1]}"/>` : `<path d="M50 34l20 20-20 20-20-20z" fill="${TEAM[0]}"/>`}`);
export const hasami = {
  id: 'hasami', name: 'ฮาซามิโชงิ', min: 2, max: 2, tone: 'sand', tap: 'แตะหมากของคุณ แล้วแตะช่องที่จะไป', flip: true, turns: true,
  text: 'เดินตรงได้ไกล หนีบคู่แข่งสองข้างเพื่อกิน',
  modes: { quick: { name: 'กินครบ 5 ชนะ', text: 'จบไว', points: ['เริ่มคนละ 9 ตัว'] }, classic: { name: 'ต้นตำรับ', text: 'กินจนคู่แข่งเหลือตัวเดียว', points: ['เกมยาว'] } },
  init: (_, mode) => ({ turn: 0, goal: mode === 'classic' ? 8 : 5, b: range(81).map(i => (i < 9 ? 2 : i >= 72 ? 1 : 0)), n: 0, end: null }),
  moves(s) {
    const out = [];
    for (let f = 0; f < 81; f++) if (s.b[f] === s.turn + 1) for (const [dc, dr] of D4) for (let x = f % 9 + dc, y = Math.floor(f / 9) + dr; x >= 0 && y >= 0 && x < 9 && y < 9 && !s.b[y * 9 + x]; x += dc, y += dr) out.push({ f, t: y * 9 + x });
    return out;
  },
  play(s, { f, t }) {
    const p = s.turn, me = p + 1, gone = [], b = s.b, c = t % 9, r = Math.floor(t / 9);
    b[f] = 0; b[t] = me;
    for (const [dc, dr] of D4) { const run = []; let x = c + dc, y = r + dr; while (x >= 0 && y >= 0 && x < 9 && y < 9 && b[y * 9 + x] === 3 - me) { run.push(y * 9 + x); x += dc; y += dr; } if (run.length && x >= 0 && y >= 0 && x < 9 && y < 9 && b[y * 9 + x] === me) gone.push(...run); }
    for (const [k, a, z] of [[0, 1, 9], [8, 7, 17], [72, 63, 73], [80, 71, 79]]) if (b[k] === 3 - me && b[a] === me && b[z] === me && (t === a || t === z)) gone.push(k);
    for (const i of gone) b[i] = 0;
    s.n++;
    s.turn = 1 - p;
    if (9 - count(b, 3 - me) >= s.goal) s.end = { w: p, why: `กินครบ ${s.goal} ตัว` };
    else if (!hasami.moves(s).length) s.end = { w: p, why: 'คู่แข่งเดินไม่ได้' };
    else if (s.n >= 160) { const a = count(b, 1), z = count(b, 2); s.end = { w: a === z ? -1 : a > z ? 0 : 1, why: 'เดินครบ 160 ครั้ง' }; }
    return [{ t: 'move', f, to: t }, ...(gone.length ? [{ t: 'take', at: gone }] : [])];
  },
  eval(s, me) { let x = 0; for (let i = 0; i < 81; i++) { const v = s.b[i]; if (v) x += (v === me + 1 ? 1 : -1) * (100 + 3 - Math.abs(4 - i % 9) * 0.6 - Math.abs(4 - Math.floor(i / 9)) * 0.5); } return x; },
  board: () => grid(9, 9, { fill: '#efd6a0', line: '#a98a4d' }),
  pieces: s => range(81).filter(i => s.b[i]).map(at => ({ at, look: 'p' + s.b[at], svg: wedge(s.b[at] - 1), size: 0.84, own: s.b[at] - 1 })),
  score: (s, i) => 9 - count(s.b, 2 - i),
  demo: { b: range(81).map(i => ({ 2: 2, 5: 2, 7: 2, 21: 2, 30: 1, 31: 2, 32: 1, 40: 2, 49: 1, 58: 1, 60: 1, 73: 1, 76: 1, 79: 1 }[i] || 0)) },
  how: [
    ['เดินตรงได้ไกล', 'แนวนอนหรือแนวตั้ง กี่ช่องก็ได้ถ้าทางว่าง', { b: range(81).map(i => ({ 40: 1, 43: 2, 13: 2, 74: 1 }[i] || 0)), sel: 40, hint: [41, 42, 39, 38, 37, 36, 31, 22, 49, 58, 67, 76] }],
    ['หนีบสองข้างเพื่อกิน', 'คู่แข่งกี่ตัวเรียงติดกันก็หนีบได้ทีเดียว ที่มุมกระดานใช้สองตัวล้อม', { b: range(81).map(i => ({ 39: 1, 40: 2, 41: 2, 42: 1, 12: 2, 66: 1 }[i] || 0)) }],
    ['เดินเข้าไปกลางวงไม่ตาย', 'เดินเข้าไปอยู่ระหว่างคู่แข่งเองไม่ถือว่าถูกกิน', { b: range(81).map(i => ({ 39: 2, 41: 2, 67: 1, 12: 2 }[i] || 0)), sel: 67, hint: [40] }],
  ],
};
