// เกมทอยเต๋าและเกมซ่อน: บันไดงู · ลูโด้ · ศึกทะเล
import { grid, pawn, die, svg, range, INK, PAPER, PAPER2, TEAM, DARK } from '../geo.js';
import { pick } from '../core.js';

const roll = () => 1 + Math.floor(Math.random() * 6);
const OFF = [[0, 0], [-0.2, -0.16], [0.2, -0.16], [-0.2, 0.2], [0.2, 0.2], [0, 0.02]];

// ---------- บันไดงู ----------
const JUMP = { 4: 25, 13: 46, 33: 49, 42: 63, 50: 69, 62: 81, 74: 92, 27: 5, 40: 3, 43: 18, 54: 31, 66: 45, 76: 58, 89: 53, 99: 41 };
const cellOf = n => { const i = n - 1, r = Math.floor(i / 10), c = r % 2 ? 9 - i % 10 : i % 10; return [c + 0.68, 9 - r + 0.68]; };
export const snakes = {
  id: 'snakes', name: 'บันไดงู', min: 2, max: 6, best: '3–6', tone: 'forest', tap: 'กดทอยเต๋า',
  text: 'ทอยเต๋าเดินไปให้ถึง 100 เจอบันไดขึ้น เจองูลง',
  modes: { classic: { name: 'ต้นตำรับ', text: 'เต๋าลูกเดียว ได้ 6 ทอยอีก', points: ['เล่นได้ทุกวัย'] }, quick: { name: 'ด่วน', text: 'เต๋าสองลูก ได้แต้มคู่ทอยอีก', points: ['จบไวกว่าครึ่ง'] } },
  init: (k, mode) => ({ turn: 0, k, two: mode === 'quick', at: Array(k).fill(0), dice: null, end: null }),
  moves: () => [{ a: 'roll' }],
  play(s) {
    const p = s.turn, d = s.two ? [roll(), roll()] : [roll()], n = d.reduce((a, x) => a + x, 0), path = [], ev = [{ t: 'dice', v: d }];
    let x = s.at[p];
    for (let i = 0, up = 1; i < n; i++) { if (x === 100) up = -1; x += up; path.push('n' + x); }
    ev.push({ t: 'move', id: 'k' + p, path });
    if (JUMP[x]) { ev.push({ t: 'move', id: 'k' + p, path: ['n' + JUMP[x]], slide: true }, { t: 'say', text: JUMP[x] > x ? 'ขึ้นบันได!' : 'โดนงูกิน!', tone: JUMP[x] > x ? 'gold' : 'red' }); x = JUMP[x]; }
    s.at[p] = x;
    s.dice = d;
    if (x === 100) s.end = { w: p, why: 'ถึง 100 ก่อน' };
    else if (s.two ? d[0] !== d[1] : d[0] !== 6) s.turn = (p + 1) % s.k;
    return ev;
  },
  bot: (s, l, m) => m[0],
  acts: { roll: 'ทอยเต๋า' },
  board() {
    const b = grid(10, 10, { fill: PAPER, line: '#e5d3a4' }), tint = ['#ffe3a8', '#d3ecd9', '#d5e2fb', '#fbd9d3', PAPER], spots = { n0: [0.68, 9.68] };
    let g = `<rect width="10.36" height="10.36" rx=".34" fill="${INK}"/>`, over = '';
    for (let n = 1; n <= 100; n++) { const [x, y] = cellOf(n); spots['n' + n] = [x, y]; g += `<rect x="${x - 0.5}" y="${y - 0.5}" width="1.005" height="1.005" fill="${tint[(n * 3 + Math.floor((n - 1) / 10)) % 5]}"/><text x="${x - 0.42}" y="${y - 0.2}" font-size=".27" font-weight="600" fill="${INK}" fill-opacity=".62">${n}</text>`; }
    for (const [a, z] of Object.entries(JUMP)) {
      const [x1, y1] = cellOf(+a), [x2, y2] = cellOf(z), dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
      if (z > a) { over += `<g stroke="#a8661f" stroke-width=".1" stroke-linecap="round"><path d="M${x1 + nx * 0.2} ${y1 + ny * 0.2}L${x2 + nx * 0.2} ${y2 + ny * 0.2}M${x1 - nx * 0.2} ${y1 - ny * 0.2}L${x2 - nx * 0.2} ${y2 - ny * 0.2}"/>${range(Math.floor(L / 0.45)).slice(1).map(i => { const k = i * 0.45 / L; return `<path stroke="#d99a4e" d="M${x1 + dx * k + nx * 0.2} ${y1 + dy * k + ny * 0.2}L${x1 + dx * k - nx * 0.2} ${y1 + dy * k - ny * 0.2}"/>`; }).join('')}</g>`; } else {
        const w = 0.42, col = ['#149c68', '#7b5bd6', '#d65a9b', '#1f9fb5'][+a % 4], q = (k, o) => `${(x1 + dx * k + nx * o).toFixed(2)} ${(y1 + dy * k + ny * o).toFixed(2)}`;
        const d = `M${q(0, 0)}C${q(0.15, w)} ${q(0.25, w)} ${q(0.4, 0)}S${q(0.65, -w)} ${q(0.75, 0)}S${q(0.92, w * 0.7)} ${q(1, 0)}`;
        over += `<path d="${d}" fill="none" stroke="${INK}" stroke-width=".25" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width=".17" stroke-linecap="round"/><circle cx="${x1}" cy="${y1}" r=".21" fill="${col}" stroke="${INK}" stroke-width=".05"/><circle cx="${x1 - 0.07}" cy="${y1 - 0.05}" r=".045" fill="#fff"/><circle cx="${x1 + 0.07}" cy="${y1 - 0.05}" r=".045" fill="#fff"/>`;
      }
    }
    return { w: 10.36, h: 10.36, svg: g + over, spots: { ...b.spots, ...spots } };
  },
  pieces: s => s.at.map((n, p) => { const same = s.at.map((x, i) => (x === n ? i : -1)).filter(i => i >= 0), o = same.length > 1 ? OFF[(same.indexOf(p) % 4) + 1] : OFF[0]; return { id: 'k' + p, at: 'n' + n, look: 'k' + p, svg: pawn(p), size: 0.78, dx: o[0], dy: o[1] - 0.06, cls: n ? '' : 'wait' }; }),
  dice: s => s.dice,
  score: (s, i) => s.at[i],
  luck: true, soloBots: 3,
  demo: { at: [38, 61, 24], k: 3 },
  how: [
    ['กดทอยเต๋า', 'ตัวเดินขยับเองตามแต้ม ทอยได้ 6 ได้ทอยอีก (โหมดด่วนต้องได้แต้มคู่)', null],
    ['บันไดพาขึ้น งูพาลง', 'หยุดที่ตีนบันไดได้ขึ้นลัด หยุดที่หัวงูต้องไหลลงไปที่หาง', { at: [46, 5], k: 2 }],
    ['ถึง 100 พอดีชนะ', 'ถ้าแต้มเกินจะเดินถอยกลับจาก 100', { at: [100, 88], k: 2 }],
  ],
};

// ---------- ลูโด้ ----------
const TRACK = (() => { const o = [], go = (r, c, dr, dc, n) => { for (let i = 0; i < n; i++) o.push([r + dr * i, c + dc * i]); }; go(6, 1, 0, 1, 5); go(5, 6, -1, 0, 6); go(0, 7, 0, 1, 1); go(0, 8, 1, 0, 6); go(6, 9, 0, 1, 6); go(7, 14, 0, 1, 1); go(8, 14, 0, -1, 6); go(9, 8, 1, 0, 6); go(14, 7, 0, 1, 1); go(14, 6, -1, 0, 6); go(8, 5, 0, -1, 6); go(7, 0, 0, 1, 1); go(6, 0, 0, 1, 1); return o; })();
const LANE = [i => [7, 1 + i], i => [1 + i, 7], i => [7, 13 - i], i => [13 - i, 7]], YARD = [[2.5, 2.5], [2.5, 11.5], [11.5, 11.5], [11.5, 2.5]], SAFE = [0, 13, 26, 39, 8, 21, 34, 47];
const slot = (s, p) => (s.k === 2 ? p * 2 : p);
const spotOf = (s, p, i, at = s.pos[p][i]) => (at < 0 ? `y${slot(s, p)}${i}` : at < 51 ? `r${(at + slot(s, p) * 13) % 52}` : at < 56 ? `l${slot(s, p)}${at - 51}` : `g${slot(s, p)}`);
const canGo = (s, i) => { const at = s.pos[s.turn][i], d = s.dice?.[0]; return at < 0 ? d === 6 : at + d <= 56; };
export const ludo = {
  id: 'ludo', name: 'ลูโด้', min: 2, max: 4, best: '3–4', tone: 'navy', tap: 'แตะตัวที่จะเดิน',
  text: 'ทอยเต๋าพาตัวหมากวนรอบกระดานเข้าบ้านให้ครบก่อน',
  modes: { quick: { name: 'ด่วน', text: 'คนละ 2 ตัว ออกมารอแล้ว 1 ตัว', points: ['ราว 5 นาที'] }, classic: { name: 'ต้นตำรับ', text: 'คนละ 4 ตัว ต้องได้ 6 ถึงออก', points: ['เกมยาว'] } },
  init: (k, mode) => ({ turn: 0, k, pos: range(k).map(() => (mode === 'classic' ? [-1, -1, -1, -1] : [0, -1])), dice: null, live: false, six: 0, end: null }),
  options(s) { const seen = new Set(); return s.pos[s.turn].map((_, i) => i).filter(i => canGo(s, i) && !seen.has(s.pos[s.turn][i]) && seen.add(s.pos[s.turn][i])); },
  moves: s => (s.live ? ludo.options(s).map(i => ({ t: spotOf(s, s.turn, i) })) : [{ a: 'roll' }]),
  pass(s) { s.live = false; s.six = 0; s.turn = (s.turn + 1) % s.k; },
  play(s, m) {
    const p = s.turn, ev = [];
    if (m.a) {
      s.dice = [roll()];
      s.live = true;
      s.six = s.dice[0] === 6 ? s.six + 1 : 0;
      ev.push({ t: 'dice', v: s.dice });
      const o = ludo.options(s);
      if (s.six === 3) { ev.push({ t: 'say', text: '6 สามครั้ง', sub: 'เสียตา' }); ludo.pass(s); return ev; }
      if (!o.length) { ludo.pass(s); return ev; }
      if (o.length > 1) return ev;
      return [...ev, ...ludo.step(s, o[0])]; // เดินได้ตัวเดียว เดินให้เลย
    }
    return ludo.step(s, s.pos[p].findIndex((_, i) => canGo(s, i) && spotOf(s, p, i) === m.t));
  },
  step(s, i) {
    const p = s.turn, from = s.pos[p][i], d = s.dice[0], path = from < 0 ? [spotOf(s, p, i, 0)] : range(d).map(k => spotOf(s, p, i, from + k + 1)), ev = [{ t: 'move', id: `k${p}${i}`, path }];
    const to = from < 0 ? 0 : from + d;
    s.pos[p][i] = to;
    let more = d === 6;
    if (to < 51) {
      const cell = (to + slot(s, p) * 13) % 52;
      if (!SAFE.includes(cell)) for (let q = 0; q < s.k; q++) if (q !== p) s.pos[q].forEach((x, j) => { if (x >= 0 && x < 51 && (x + slot(s, q) * 13) % 52 === cell) { s.pos[q][j] = -1; more = true; ev.push({ t: 'hit', id: `k${q}${j}` }, { t: 'say', text: 'เตะกลับบ้าน!', tone: 'red' }); } });
    }
    if (to === 56) { more = true; ev.push({ t: 'say', text: 'เข้าบ้าน!', tone: 'gold' }); }
    s.live = false;
    if (s.pos[p].every(x => x === 56)) s.end = { w: p, why: 'พาเข้าบ้านครบก่อน' }; else if (!more) ludo.pass(s);
    return ev;
  },
  say: s => (s.live ? 'แตะตัวที่จะเดิน' : 'กดทอยเต๋า ได้ 6 ถึงออกจากคอก'),
  bot(s, level, moves) {
    if (!s.live || level === 'easy') return pick(moves);
    const p = s.turn, d = s.dice[0], worth = i => { // กินได้ดีที่สุด รองลงมาคือเข้าบ้าน หนีอันตราย ออกจากคอก
      const a = s.pos[p][i], to = a < 0 ? 0 : a + d, cell = x => (x + slot(s, p) * 13) % 52, foe = c => s.pos.some((l, q) => q !== p && l.some(x => x >= 0 && x < 51 && (x + slot(s, q) * 13) % 52 === c)), chased = x => x < 51 && !SAFE.includes(cell(x)) && range(6).some(k => foe((cell(x) - k - 1 + 52) % 52));
      return (to < 51 && !SAFE.includes(cell(to)) && foe(cell(to)) ? 90 : 0) + (to === 56 ? 50 : to > 50 && a < 51 ? 30 : 0) + (a < 0 ? 35 : 0) + (a >= 0 && chased(a) ? 25 : 0) - (chased(to) ? 22 : 0) + a * 0.3;
    };
    const top = ludo.options(s).sort((a, z) => worth(z) - worth(a))[0];
    return { t: spotOf(s, p, top) };
  },
  acts: { roll: 'ทอยเต๋า' },
  dice: s => s.dice,
  board(mode, k = 4) {
    const p = 0.2, spots = {}, col = q => (k === 2 ? (q === 2 ? 1 : q === 0 ? 0 : -1) : q < k ? q : -1), paint = q => (col(q) < 0 ? '#c9bfa6' : TEAM[col(q)]), sq = (r, c, f) => `<rect x="${p + c + 0.03}" y="${p + r + 0.03}" width=".94" height=".94" rx=".14" fill="${f}"/>`;
    let g = `<rect width="15.4" height="15.4" rx=".6" fill="${INK}"/><rect x=".12" y=".12" width="15.16" height="15.16" rx=".5" fill="${PAPER2}"/>`;
    YARD.forEach(([r, c], q) => { const x = p + c + 0.5 - 3, y = p + r + 0.5 - 3; g += `<rect x="${x + 0.08}" y="${y + 0.08}" width="5.84" height="5.84" rx=".7" fill="${paint(q)}"/><rect x="${x + 0.9}" y="${y + 0.9}" width="4.2" height="4.2" rx=".6" fill="${PAPER}"/>`; for (const i of range(4)) { const X = p + c + 0.5 + (i % 2 ? 1 : -1) * 0.95, Y = p + r + 0.5 + (i > 1 ? 1 : -1) * 0.95; spots[`y${q}${i}`] = [X, Y]; g += `<circle cx="${X}" cy="${Y}" r=".66" fill="${paint(q)}" fill-opacity=".28"/>`; } });
    TRACK.forEach(([r, c], i) => { spots['r' + i] = [p + c + 0.5, p + r + 0.5]; const st = i % 13 === 0 ? i / 13 : -1; g += sq(r, c, st >= 0 ? paint(st) : PAPER); if (SAFE.includes(i)) g += `<path transform="translate(${p + c + 0.5} ${p + r + 0.5}) scale(.32)" d="M0-1L.3-.3 1-.3.45.15.65.9 0 .45-.65.9-.45.15-1-.3-.3-.3z" fill="${st >= 0 ? '#fff' : '#cdb988'}"/>`; });
    LANE.forEach((f, q) => { for (const i of range(5)) { const [r, c] = f(i); spots[`l${q}${i}`] = [p + c + 0.5, p + r + 0.5]; g += sq(r, c, paint(q)); } const [r, c] = f(5); spots['g' + q] = [p + c + 0.5, p + r + 0.5]; });
    const m = p + 7.5, a = p + 6, b = p + 9;
    g += [[a, a, a, b], [a, a, b, a], [b, a, b, b], [a, b, b, b]].map(([x1, y1, x2, y2], q) => `<path d="M${m} ${m}L${x1} ${y1}L${x2} ${y2}z" fill="${paint(q)}" stroke="${PAPER}" stroke-width=".06"/>`).join('');
    return { w: 15.4, h: 15.4, svg: g, spots };
  },
  pieces(s) {
    const n = {};
    return s.pos.flatMap((l, p) => l.map((x, i) => { const at = spotOf(s, p, i), j = n[at] = (n[at] ?? -1) + 1, o = j ? OFF[1 + (j - 1) % 4] : OFF[0]; return { id: `k${p}${i}`, at, look: 'k' + p, svg: pawn(p), size: 1.02, dx: o[0], dy: o[1] - 0.14 }; }));
  },
  score: (s, i) => s.pos[i].filter(x => x === 56).length + '/' + s.pos[i].length,
  scoreName: 'เข้าบ้าน', soloBots: 3,
  demo: { k: 4, pos: [[4, 22, -1, -1], [-1, 9, -1, 53], [30, -1, -1, -1], [-1, 14, 40, -1]] },
  how: [
    ['ได้ 6 ถึงออกจากคอก', 'กดทอยเต๋า แล้วแตะตัวที่จะเดิน ได้ 6 ทอยอีกครั้ง', { k: 4, pos: [[0, -1, -1, -1], [-1, -1, -1, -1], [-1, -1, -1, -1], [-1, -1, -1, -1]] }],
    ['ทับใคร คนนั้นกลับคอก', 'เตะได้แล้วทอยอีก แต่ช่องที่มีดาวปลอดภัย เตะกันไม่ได้', { k: 4, pos: [[20, -1, -1, -1], [-1, 9, -1, -1], [-1, -1, -1, -1], [-1, -1, -1, -1]] }],
    ['เข้าบ้านครบก่อนชนะ', 'วนครบรอบแล้วเลี้ยวเข้าช่องสีตัวเอง ต้องได้แต้มพอดีถึงเข้ากลางกระดาน', { k: 4, pos: [[56, 53, 40, -1], [-1, -1, -1, 9], [-1, -1, -1, 5], [-1, -1, -1, -1]] }],
  ],
};

// ---------- ศึกทะเล ----------
const fleetOf = n => (n === 8 ? [4, 3, 3, 2] : [5, 4, 3, 3, 2]);
const deploy = n => { const used = new Set(), out = []; let tries = 0; for (const len of fleetOf(n)) for (;;) { if (++tries > 400) return deploy(n); const h = Math.random() < 0.5, r = Math.floor(Math.random() * (h ? n : n - len + 1)), c = Math.floor(Math.random() * (h ? n - len + 1 : n)), l = range(len).map(i => (r + (h ? 0 : i)) * n + c + (h ? i : 0)); if (l.some(x => used.has(x))) continue; for (const x of l) for (const d of [0, 1, -1, n, -n]) used.add(x + d); out.push(l); break; } return out; };
const hull = (len, h, sunk) => svg(`<g transform="${h ? '' : `translate(100 0) rotate(90)`}"><path d="M8 30q0-16 18-16h${len * 100 - 80}q34 0 46 36-12 36-46 36H26Q8 86 8 70z" fill="${sunk ? '#6b3a3a' : '#8fa3b8'}" stroke="${INK}" stroke-width="6"/>${range(len).map(i => `<circle cx="${50 + i * 100}" cy="50" r="15" fill="${sunk ? '#472323' : '#5e7389'}"/>`).join('')}</g>`, h ? `0 0 ${len * 100} 100` : `0 0 100 ${len * 100}`);
const FIRE = svg('<circle cx="50" cy="50" r="40" fill="#a92a1a"/><path d="M50 12c4 18 26 24 26 48a26 26 0 0 1-52 0c0-12 8-16 10-26 8 4 10 8 12 14 6-10 6-22 4-36z" fill="#ff7a3c"/><path d="M50 50c2 8 12 12 12 22a12 12 0 0 1-24 0c0-8 10-12 12-22z" fill="#ffd36b"/>'), SPLASH = svg('<circle cx="50" cy="50" r="24" fill="#e6f3ff" fill-opacity=".85"/><circle cx="50" cy="50" r="12" fill="#7fb4e6"/>');
export const ships = {
  id: 'ships', name: 'ศึกทะเล', min: 2, max: 2, tone: 'navy', tap: 'แตะช่องในน่านน้ำคู่แข่งเพื่อยิง',
  text: 'ยิงหาเรือที่ซ่อนอยู่ในน่านน้ำคู่แข่ง จมหมดก่อนชนะ',
  modes: { mini: { name: 'น่านน้ำ 8×8', text: 'เรือ 4 ลำ ช่องใหญ่แตะง่าย', points: ['ยิงโดนได้ยิงต่อ'] }, classic: { name: 'น่านน้ำ 10×10', text: 'เรือ 5 ลำ แบบต้นตำรับ', points: ['เกมยาวขึ้น'] } },
  init: (_, mode) => { const n = mode === 'classic' ? 10 : 8; return { turn: 0, n, fleet: [deploy(n), deploy(n)], shot: [Array(n * n).fill(0), Array(n * n).fill(0)], ready: [0, 0], end: null }; }, // shot: 1 พลาด 2 โดน 3 จม
  hide: (s, me) => { s.fleet = s.fleet.map((l, p) => (p === me ? l : l.filter(c => c.every(x => s.shot[p][x] === 3)))); return s; },
  moves: s => (s.ready[s.turn] ? range(s.n * s.n).filter(i => !s.shot[1 - s.turn][i]).map(i => ({ t: 'e' + i })) : [{ a: 'ok' }, { a: 'mix' }]),
  play(s, m) {
    const p = s.turn;
    if (m.a === 'mix') { s.fleet[p] = deploy(s.n); return [{ t: 'shuffle' }]; }
    if (m.a) { s.ready[p] = 1; s.turn = 1 - p; return []; }
    const i = +m.t.slice(1), foe = s.shot[1 - p], ship = s.fleet[1 - p].find(c => c.includes(i));
    foe[i] = ship ? 2 : 1;
    if (!ship) { s.turn = 1 - p; return [{ t: 'splash', at: m.t }]; }
    const ev = [{ t: 'boom', at: m.t }];
    if (ship.every(x => foe[x] >= 2)) { for (const x of ship) foe[x] = 3; ev.push({ t: 'say', text: 'จมแล้ว!', tone: 'red', sub: `เรือ ${ship.length} ช่อง` }); }
    if (s.fleet[1 - p].flat().every(x => foe[x] === 3)) s.end = { w: p, why: 'จมเรือหมดทุกลำ' };
    return ev;
  },
  bot(s, level, moves) {
    if (moves[0].a) return moves[0];
    const { n } = s, foe = s.shot[1 - s.turn], hot = range(n * n).filter(i => foe[i] === 2), score = new Float32Array(n * n);
    if (level === 'easy' && !hot.length) return pick(moves);
    const gone = s.fleet[1 - s.turn].filter(c => c.every(x => foe[x] === 3)).map(c => c.length), left = fleetOf(n).filter(l => { const k = gone.indexOf(l); if (k < 0) return true; gone.splice(k, 1); return false; });
    for (const len of left) for (const h of [1, 0]) for (let r = 0; r < (h ? n : n - len + 1); r++) for (let c = 0; c < (h ? n - len + 1 : n); c++) { // ทุกตำแหน่งที่เรือยังอยู่ได้
      const l = range(len).map(i => (r + (h ? 0 : i)) * n + c + (h ? i : 0));
      if (l.some(x => foe[x] === 1 || foe[x] === 3)) continue;
      const k = l.filter(x => foe[x] === 2).length;
      if (hot.length && !k) continue;
      for (const x of l) if (!foe[x]) score[x] += k ? k * k * 40 : 1;
    }
    const noise = level === 'hard' ? 0.5 : hot.length ? 3 : 14;
    return moves.map(m => ({ m, x: score[+m.t.slice(1)] + Math.random() * noise })).sort((a, z) => z.x - a.x)[0].m;
  },
  acts: { ok: 'พร้อมรบ', mix: 'สุ่มที่ซ่อนใหม่' },
  seen: (id, by, me) => (typeof id === 'string' && by !== me && id[0] === 'e' ? 'm' + id.slice(1) : id),
  say: (s, mine) => (mine && !s.ready[s.turn] ? 'กระดานเล็กคือกองเรือของคุณ ไม่ชอบก็สุ่มใหม่ได้' : null),
  sides: true,
  board(mode, _, land, names) { // names = คนดู บอกว่ากระดานไหนของใคร; จอแนวนอนวางสองน่านน้ำข้างกัน จอแนวตั้งวางซ้อนกัน
    const n = mode === 'classic' ? 10 : 8, p = 0.2, k = 0.6, spots = {}, full = n + p * 2, m = names ? 0.75 : 0, x0 = land ? n + 1 : (full - n * k) / 2, top = m + (land ? (full - n * k) / 2 : n + 0.75 + m / 2);
    const sea = (x, y, z, id) => { let g = `<rect x="${x - 0.2 * z}" y="${y - 0.2 * z}" width="${n * z + 0.4 * z}" height="${n * z + 0.4 * z}" rx="${0.34 * z}" fill="${INK}"/><rect x="${x}" y="${y}" width="${n * z}" height="${n * z}" fill="${id === 'e' ? '#1f6fb5' : '#1b8a8a'}"/>`; for (let i = 1; i < n; i++) g += `<path d="M${x + i * z} ${y}v${n * z}M${x} ${y + i * z}h${n * z}" stroke="#fff" stroke-opacity=".22" stroke-width="${0.04 * z}"/>`; for (let i = 0; i < n * n; i++) spots[id + i] = [x + (i % n + 0.5) * z, y + (Math.floor(i / n) + 0.5) * z, z, z]; return g; };
    const say = (x, y, t, r = 0) => `<text transform="translate(${x} ${y})${r ? ` rotate(${r})` : ''}" text-anchor="middle">${t}</text>`, cx = x0 + n * k / 2;
    const tags = names ? say(p + n / 2, m - 0.25, `เรือของ ${names[1]}`) + say(cx, top - 0.38, `เรือของ ${names[0]}`) : say(x0 - 0.35, top + n * k / 2, 'กองเรือของคุณ', -90);
    return { w: land ? x0 + n * k + 0.2 : full, h: land ? full + m : top + n * k + 0.2, svg: sea(p, p + m, 1, 'e') + sea(x0, top, k, 'm') + `<g font-size="${names ? 0.42 : 0.34}" font-weight="600" fill="${PAPER}">${tags}</g>`, spots, k };
  },
  pieces(s, me) {
    const mine = me < 0 ? 0 : me, k = 0.6, { n } = s, out = [];
    for (const [id, p, z] of [['e', 1 - mine, 1], ['m', mine, k]]) {
      s.fleet[p].forEach(c => { const h = c[1] === c[0] + 1, sunk = c.every(x => s.shot[p][x] === 3); out.push({ id: id + 's' + c[0] + c.length, at: id + c[0], look: 's' + c.length + h + sunk, size: h ? [c.length * z * 0.94, z * 0.94] : [z * 0.94, c.length * z * 0.94], dx: h ? (c.length - 1) / 2 * z : 0, dy: h ? 0 : (c.length - 1) / 2 * z, svg: hull(c.length, h, sunk) }); });
      s.shot[p].forEach((v, i) => { if (v) out.push({ id: id + 'x' + i, at: id + i, look: 'x' + (v > 1), size: z * (v > 1 ? 0.74 : 0.8), svg: v > 1 ? FIRE : SPLASH }); });
    }
    return out;
  },
  mark: () => ({ size: 0.8, svg: svg('<g fill="none" stroke="#fff6e0" stroke-width="7"><circle cx="50" cy="50" r="30"/><path d="M50 6v26M50 68v26M6 50h26M68 50h26"/></g>') }),
  score: (s, i) => s.shot[1 - i].filter(v => v > 1).length,
  scoreName: 'ยิงโดน',
  crop: [0, 0, 8.4, 8.4], // ภาพบนชั้นเกมเอาเฉพาะน่านน้ำคู่แข่ง
  thumbMode: 'mini',
  get demo() { const n = 8, shot = [Array(64).fill(0), Array(64).fill(0)]; for (const i of [18, 19, 20]) shot[1][i] = 3; for (const i of [3, 9, 30, 44, 53, 25, 62]) shot[1][i] = 1; shot[1][37] = 2; for (const i of [12, 40, 50]) shot[0][i] = 1; shot[0][33] = 2; return { n, fleet: [[[9, 10, 11, 12], [33, 41, 49], [36, 37, 38], [54, 62]], [[18, 19, 20]]], shot, ready: [1, 1] }; },
  get how() {
    const d = this.demo, sea = Array(64).fill(0);
    return [
      ['เรือถูกซ่อนให้อัตโนมัติ', 'กองเรือของคุณอยู่กระดานเล็ก กดสุ่มใหม่ได้จนพอใจแล้วกดพร้อมรบ', { ...d, shot: [sea, sea], crop: [1.6, 8.55, 5.2, 5.2] }],
      ['แตะเพื่อยิง', 'กระดานใหญ่คือน่านน้ำคู่แข่ง ไฟคือยิงโดน วงฟองคือพลาด ยิงโดนได้ยิงต่อ', { ...d, fleet: [[], []], shot: [sea, sea.map((_, i) => ({ 27: 2, 28: 2, 19: 1, 44: 1, 50: 1, 9: 1, 38: 1 })[i] || 0)], hint: ['e29'] }],
      ['จมหมดก่อนชนะ', 'โดนครบทุกช่องของเรือ เรือลำนั้นจมและโผล่ให้เห็น', d],
    ];
  },
};
