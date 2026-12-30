// หมากรุกสากล: 8×8 · Chess960 · มินิ 5×5 (Gardner)
import { grid, svg, range, INK } from '../geo.js';
import { pick } from '../core.js';

// ค่าในช่อง: 0 ว่าง หรือ คน*10 + ชนิด (1 เบี้ย 2 ม้า 3 บิชอป 4 เรือ 5 ควีน 6 คิง)
const KNIGHT = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]], DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]], ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]], ALL = [...DIAG, ...ORTH];
const RAYS = { 3: DIAG, 4: ORTH, 5: ALL };
const PROMO = { q: 5, r: 4, b: 3, n: 2 };
const VAL = [0, 100, 310, 325, 500, 930, 0];
const who = v => (v > 10 ? 1 : 0);

function gen(b, n, p, ep, onlyHits, out = []) {
  for (let f = 0; f < n * n; f++) {
    const v = b[f];
    if (!v || who(v) !== p) continue;
    const k = v % 10, r = (f / n) | 0, c = f % n;
    if (k === 1) {
      const d = p ? 1 : -1, y = r + d, last = p ? n - 1 : 0;
      if (y < 0 || y >= n) continue;
      const put = t => { if (y === last) for (const q of [5, 2, 4, 3]) out.push([f, t, q]); else out.push([f, t, 0]); };
      for (const dc of [-1, 1]) { const x = c + dc, t = y * n + x; if (x >= 0 && x < n && ((b[t] && who(b[t]) !== p) || t === ep)) put(t); }
      if (!b[y * n + c] && (!onlyHits || y === last)) { put(y * n + c); if (n === 8 && r === (p ? 1 : 6) && !b[(y + d) * n + c]) out.push([f, (y + d) * n + c, 0]); }
      continue;
    }
    const one = k === 2 || k === 6;
    for (const [dc, dr] of k === 2 ? KNIGHT : k === 6 ? ALL : RAYS[k]) for (let x = c + dc, y = r + dr; x >= 0 && y >= 0 && x < n && y < n; x += dc, y += dr) {
      const t = y * n + x, o = b[t];
      if (o) { if (who(o) !== p) out.push([f, t, 0]); break; }
      if (!onlyHits) out.push([f, t, 0]);
      if (one) break;
    }
  }
  return out;
}
function attacked(b, n, sq, by) {
  const r = (sq / n) | 0, c = sq % n, is = (x, y, k) => x >= 0 && y >= 0 && x < n && y < n && b[y * n + x] === by * 10 + k, d = by ? -1 : 1;
  if (is(c - 1, r + d, 1) || is(c + 1, r + d, 1)) return true;
  for (const [x, y] of KNIGHT) if (is(c + x, r + y, 2)) return true;
  for (const [dc, dr] of ALL) {
    const diag = dc && dr;
    for (let x = c + dc, y = r + dr, i = 0; x >= 0 && y >= 0 && x < n && y < n; x += dc, y += dr, i++) {
      const v = b[y * n + x];
      if (!v) continue;
      if (who(v) === by) { const k = v % 10; if (k === 5 || k === (diag ? 3 : 4) || (k === 6 && !i)) return true; }
      break;
    }
  }
  return false;
}
const kingAt = (b, p) => b.indexOf(p * 10 + 6);
/** เดินบนกระดานดิบ คืนข้อมูลสำหรับย้อนกลับ */
const make = (b, n, [f, t, q], ep) => {
  const v = b[f], cap = b[t], side = v % 10 === 1 && t === ep && !cap ? t + (who(v) ? -n : n) : -1, sv = side >= 0 ? b[side] : 0;
  b[t] = q ? who(v) * 10 + q : v; b[f] = 0;
  if (side >= 0) b[side] = 0;
  return () => { b[f] = v; b[t] = cap; if (side >= 0) b[side] = sv; };
};
const epAfter = (b, n, [f, t]) => (b[t] % 10 === 1 && Math.abs(t - f) === 2 * n ? (f + t) / 2 : -1);

function castles(s, p) {
  const { b, rook } = s, k = kingAt(b, p), out = [], row = p ? 0 : 56;
  if (!s.can[p].some(Boolean) || attacked(b, 8, k, 1 - p)) return out;
  [0, 1].forEach(side => {
    if (!s.can[p][side]) return;
    const r = row + rook[side], kt = row + (side ? 6 : 2), rt = row + (side ? 5 : 3), lo = Math.min(k, r, kt, rt), hi = Math.max(k, r, kt, rt);
    for (let i = lo; i <= hi; i++) if (b[i] && i !== k && i !== r) return;
    b[k] = 0; const rv = b[r]; b[r] = 0;
    let ok = true;
    for (let i = Math.min(k, kt); ok && i <= Math.max(k, kt); i++) if (attacked(b, 8, i, 1 - p)) ok = false;
    b[k] = p * 10 + 6; b[r] = rv;
    if (ok) out.push({ f: k, t: s.fr ? r : kt, c: side });
  });
  return out;
}
const legal = s => {
  const { b, n, turn: p } = s, out = [];
  for (const m of gen(b, n, p, s.ep)) { const undo = make(b, n, m, s.ep); if (!attacked(b, n, kingAt(b, p), 1 - p)) out.push({ f: m[0], t: m[1], ...(m[2] ? { k: 'nbrq'[m[2] - 2] } : {}) }); undo(); }
  return s.can ? [...out, ...castles(s, p)] : out;
};

const STOP = Symbol('stop');
function rate(b, n, p) {
  let x = 0;
  const mid = (n - 1) / 2;
  for (let i = 0; i < n * n; i++) {
    const v = b[i];
    if (!v) continue;
    const k = v % 10, q = who(v), r = (i / n) | 0, c = i % n, cen = mid - Math.max(Math.abs(c - mid), Math.abs(r - mid)), up = q ? r : n - 1 - r;
    const w = VAL[k] + (k === 1 ? up * 7 + (c > 1 && c < n - 2 ? cen * 9 : 0) : k === 6 ? -cen * 12 - up * 8 : k === 4 ? 0 : k === 5 ? cen * 3 : cen * 12);
    x += q === p ? w : -w;
  }
  return x;
}
function best(s, level) {
  const { n } = s, b = s.b.slice(), end = performance.now() + (level === 'hard' ? 380 : level === 'mid' ? 120 : 30), cap = level === 'hard' ? 8 : level === 'mid' ? 2 : 1;
  let nodes = 0;
  const order = l => l.sort((a, z) => (b[z[1]] % 10) * 10 - b[z[0]] % 10 + z[2] - ((b[a[1]] % 10) * 10 - b[a[0]] % 10 + a[2]));
  const go = (p, d, a, z, ep, ply) => {
    if (!(++nodes & 255) && performance.now() > end) throw STOP;
    const quiet = d <= 0;
    if (quiet) { const x = rate(b, n, p); if (d < -5 || x >= z) return x; if (x > a) a = x; }
    let any = false;
    for (const m of order(gen(b, n, p, ep, quiet))) {
      const undo = make(b, n, m, ep);
      if (attacked(b, n, kingAt(b, p), 1 - p)) { undo(); continue; }
      any = true;
      const x = -go(1 - p, d - 1, -z, -a, epAfter(b, n, m), ply + 1);
      undo();
      if (x > a) a = x;
      if (a >= z) return a;
    }
    if (!any && !quiet) return attacked(b, n, kingAt(b, p), 1 - p) ? ply - 1e5 : 0;
    return a;
  };
  let list = legal(s).map(m => ({ m, x: 0, r: Math.random() })).sort((a, z) => a.r - z.r);
  try {
    for (let d = 1; d <= cap; d++) {
      const next = [];
      let a = -Infinity;
      for (const { m } of list) {
        const raw = [m.f, m.t, m.k ? PROMO[m.k] : 0], undo = m.c === undefined ? make(b, n, raw, s.ep) : null;
        const x = undo ? -go(1 - s.turn, d - 1, -Infinity, -a + 12, epAfter(b, n, raw), 1) : 45;
        undo?.();
        const seen = level !== 'easy' && s.seen[after(s, m)] ? 60 : 0; // เลี่ยงเดินวน
        next.push({ m, x: x - seen + Math.random() * (level === 'hard' ? 4 : 18) });
        if (x > a) a = x;
      }
      list = next.sort((p, q) => q.x - p.x);
      if (list[0].x > 9e4) break;
    }
  } catch (e) { if (e !== STOP) throw e; }
  return list[0].m;
}
const sig = s => s.b.join('') + s.turn + s.ep + (s.can || '');
const after = (s, m) => { const b = s.b.slice(); make(b, s.n, [m.f, m.t, m.k ? PROMO[m.k] : 0], s.ep); return b.join('') + (1 - s.turn) + -1 + (s.can || ''); };

function back960() {
  const r = Array(8).fill(0), free = () => range(8).filter(i => !r[i]);
  r[pick([0, 2, 4, 6])] = 3; r[pick([1, 3, 5, 7])] = 3; r[pick(free())] = 5; r[pick(free())] = 2; r[pick(free())] = 2;
  const [a, k, z] = free(); r[a] = 4; r[k] = 6; r[z] = 4;
  return r;
}

const base = '<path d="M24 90h52v-9q0-5-6-5H30q-6 0-6 5z"/>';
const SHAPE = {
  1: `<path d="M50 20a15 15 0 0 1 10 26c6 4 5 9 0 10 2 9 5 15 11 21H29c6-6 9-12 11-21-5-1-6-6 0-10a15 15 0 0 1 10-26z"/>${base}`,
  2: `<path d="M35 77c0-14 12-20 11-31-6 6-13 6-18 9-5-2-7-7-5-11 6-6 8-16 17-22l1-11 9 8c20 2 28 22 26 58z"/>${base}`,
  3: `<path d="M50 12a6 6 0 0 1 4 11c13 9 18 24 9 35-3 3-3 10 5 19H32c8-9 8-16 5-19-9-11-4-26 9-35a6 6 0 0 1 4-11z"/>${base}`,
  4: `<path d="M26 18h11v8h8v-8h10v8h8v-8h11v20l-9 7 3 32H32l3-32-9-7z"/>${base}`,
  5: `<path d="M20 30l13 20 5-28 12 26 12-26 5 28 13-20-9 47H29z"/><circle cx="20" cy="27" r="5"/><circle cx="38" cy="19" r="5"/><circle cx="62" cy="19" r="5"/><circle cx="80" cy="27" r="5"/>${base}`,
  6: `<path d="M46 8h8v8h8v8h-8v8c20-8 34 6 26 22-4 8-9 13-10 23H30c-1-10-6-15-10-23-8-16 6-30 26-22v-8h-8v-8h8z"/>${base}`,
};
const EXTRA = { 2: '<circle cx="42" cy="33" r="3.4" stroke="none"/>', 3: '<path d="M50 34v18M42 43h16" fill="none"/>', 4: '<path d="M35 45h30" fill="none"/>', 6: '<path d="M50 40v24" fill="none"/>' };
const man = (p, k) => svg(`<ellipse cx="50" cy="91" rx="31" ry="6" fill="#0003"/><g fill="${p ? '#2b3550' : '#fffaf0'}" stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${SHAPE[k]}</g><g fill="${p ? '#fff6e0' : INK}" stroke="${p ? '#fff6e0' : INK}" stroke-width="4.5" stroke-linecap="round">${EXTRA[k] || ''}</g>`);

export const chess = {
  id: 'chess', name: 'หมากรุกสากล', min: 2, max: 2, tone: 'brick', tap: 'แตะหมากของคุณ แล้วแตะช่องที่จะไป', flip: true,
  text: 'หมากรุกฝรั่งเต็มกติกา รุกฆาตคิงให้ได้',
  modes: {
    classic: { name: 'ต้นตำรับ', text: 'กระดาน 8×8 ครบทุกกติกา', points: ['เข้าป้อม กินผ่าน เลื่อนขั้น'] },
    mini: { name: 'มินิ 5×5', text: 'หมากครบชุดบนกระดานจิ๋ว', points: ['จบไว ช่องใหญ่'] },
    r960: { name: '960', text: 'สุ่มแถวหลังใหม่ทุกครั้ง', points: ['ท่องตำราไม่ได้'] },
  },
  init(_, mode) {
    if (mode === 'mini') return { turn: 0, n: 5, b: [14, 12, 13, 15, 16, 11, 11, 11, 11, 11, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 4, 2, 3, 5, 6], ep: -1, can: null, half: 0, seen: {}, end: null };
    const row = mode === 'r960' ? back960() : [4, 2, 3, 5, 6, 3, 2, 4];
    return { turn: 0, n: 8, b: [...row.map(k => 10 + k), ...Array(8).fill(11), ...Array(32).fill(0), ...Array(8).fill(1), ...row], ep: -1, fr: mode === 'r960', rook: [row.indexOf(4), row.lastIndexOf(4)], can: [[1, 1], [1, 1]], half: 0, seen: {}, end: null };
  },
  moves: s => legal(s).map(({ c, ...m }) => m),
  play(s, { f, t, k }) {
    const { b, n, turn: p } = s, v = b[f], ev = [], row = p ? 0 : 56;
    const castle = v % 10 === 6 && s.can && !(Math.abs(t - f) === 1 && b[t] !== p * 10 + 4) && Math.floor(t / 8) === row / 8 && (s.fr ? b[t] === p * 10 + 4 : Math.abs(t - f) === 2);
    if (castle) {
      const side = t > f ? 1 : 0, r = row + s.rook[side], kt = row + (side ? 6 : 2), rt = row + (side ? 5 : 3);
      b[f] = 0; b[r] = 0; b[kt] = v; b[rt] = p * 10 + 4;
      if (f !== kt) ev.push({ t: 'move', f, to: kt });
      if (r !== rt) ev.push({ t: 'move', f: r, to: rt });
      s.half++;
      s.ep = -1;
    } else {
      const cap = b[t], pass = v % 10 === 1 && t === s.ep && !cap;
      make(b, n, [f, t, k ? PROMO[k] : 0], s.ep);
      if (cap) ev.push({ t: 'take', at: [t] }); else if (pass) ev.push({ t: 'take', at: [t + (p ? -n : n)] });
      ev.push({ t: 'move', f, to: t });
      s.ep = v % 10 === 1 && Math.abs(t - f) === 2 * n ? (f + t) / 2 : -1;
      s.half = cap || v % 10 === 1 ? 0 : s.half + 1;
      if (s.half === 0) s.seen = {};
    }
    if (s.can) for (const q of [0, 1]) { const o = q ? 0 : 56; if (b[o + s.rook[0]] !== q * 10 + 4) s.can[q][0] = 0; if (b[o + s.rook[1]] !== q * 10 + 4) s.can[q][1] = 0; }
    if (s.can && v % 10 === 6) s.can[p] = [0, 0];
    s.turn = 1 - p;
    const key = sig(s), check = attacked(b, n, kingAt(b, 1 - p), p), left = b.filter(x => x && x % 10 !== 6);
    s.seen[key] = (s.seen[key] || 0) + 1;
    s.check = check ? kingAt(b, 1 - p) : -1;
    if (!legal(s).length) s.end = check ? { w: p, why: 'รุกฆาต' } : { w: -1, why: 'อับ ไม่มีทางเดิน' };
    else if (s.seen[key] >= 3) s.end = { w: -1, why: 'ตำแหน่งซ้ำ 3 ครั้ง' };
    else if (s.half >= 100) s.end = { w: -1, why: '50 ตาไม่มีการกิน' };
    else if (!left.length || (left.length === 1 && [2, 3].includes(left[0] % 10))) s.end = { w: -1, why: 'หมากไม่พอรุกฆาต' };
    else if (check) ev.push({ t: 'say', text: 'รุก!', tone: 'red' });
    return ev;
  },
  bot: (s, level) => { const { c, ...m } = best(s, level); return m; },
  board: mode => { const n = mode === 'mini' ? 5 : 8; return grid(n, n, { check: true, fill: '#f3e3bd', alt: '#7f9d6b' }); },
  pieces: s => range(s.b.length).filter(i => s.b[i]).map(at => ({ at, look: 'v' + s.b[at], svg: man(who(s.b[at]), s.b[at] % 10), size: 0.94, cls: s.check === at ? 'check' : '' })),
  ask: { title: 'เลื่อนขั้นเป็น', of: (m, p) => ({ svg: man(p, PROMO[m.k]), name: { q: 'ควีน', r: 'เรือ', b: 'บิชอป', n: 'ม้า' }[m.k] }) },
  score: (s, i) => { const v = q => s.b.reduce((a, x) => a + (x && who(x) === q ? [0, 1, 3, 3, 5, 9, 0][x % 10] : 0), 0), d = v(i) - v(1 - i); return d > 0 ? '+' + d : ''; },
  colors: ['#fffaf0', '#2b3550'],
  thumbMode: 'mini',
  demo: { n: 5, b: [14, 0, 13, 15, 16, 11, 11, 0, 11, 11, 12, 0, 11, 0, 0, 0, 1, 1, 0, 1, 4, 2, 3, 5, 6] },
  how: [
    ['แต่ละตัวเดินไม่เหมือนกัน', 'แตะหมาก แล้วช่องที่เดินได้จะสว่างขึ้นมาให้เลือก ไม่ต้องจำก็เล่นได้', { n: 5, b: range(25).map(i => ({ 12: 2, 0: 16, 24: 6 }[i] || 0)), sel: 12, hint: [1, 3, 5, 9, 15, 19, 21, 23] }],
    ['รุกฆาตชนะ', 'ขู่กินคิงโดยที่คู่แข่งหนีไม่ได้ ถ้าคิงถูกขู่อยู่ ต้องแก้ก่อนเสมอ', { n: 5, b: [16, 0, 0, 0, 0, 0, 5, 0, 0, 0, 0, 0, 6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], check: 0 }],
    ['ไม่มีทางเดินคือเสมอ', 'ถ้าไม่ได้ถูกรุกแต่เดินไม่ได้เลย เกมเสมอ รวมถึงตำแหน่งซ้ำสามครั้ง', { n: 5, b: range(25).map(i => ({ 0: 16, 11: 5, 24: 6 }[i] || 0)) }],
  ],
  more: '<h3>การเดินของแต่ละตัว</h3><ul class="g-list bd-men">' + [[6, 'คิง', 'ทุกทิศ ทีละช่อง'], [5, 'ควีน', 'ทุกทิศ กี่ช่องก็ได้'], [4, 'เรือ', 'ตรง กี่ช่องก็ได้'], [3, 'บิชอป', 'ทแยง กี่ช่องก็ได้'], [2, 'ม้า', 'ตัว L กระโดดข้ามได้'], [1, 'เบี้ย', 'หน้า 1 ช่อง กินทแยง ถึงแถวสุดท้ายเลื่อนขั้น']].map(([k, n, t]) => `<li><span>${man(0, k)}</span><p><b>${n}</b><br>${t}</p></li>`).join('') + '</ul><h3>กติกาพิเศษ</h3><p>เข้าป้อม: แตะคิงแล้วแตะช่องห่างไปสองช่อง (โหมด 960 ให้แตะเรือของตัวเอง) ทางต้องว่าง ทั้งคู่ยังไม่เคยเดิน และคิงไม่ผ่านช่องที่ถูกขู่</p>',
};
