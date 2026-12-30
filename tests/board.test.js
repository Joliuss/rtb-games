import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARDS } from '../assets/js/board/index.js';
import { boardRules, seatUp, think, keyOf, copy } from '../assets/js/board/core.js';
import { runAt } from '../assets/js/board/games/lines3.js';

const by = Object.fromEntries(BOARDS.map(L => [L.id, L]));
const people = n => Array.from({ length: n }, (_, i) => ({ id: 'p' + (i + 1), name: 'P' + (i + 1) }));
/** เล่นจนจบด้วยบอทง่ายหรือสุ่ม พร้อมตรวจทุกตาว่าหน้าจอวาดได้ */
function run(L, mode, n, level) {
  const s = L.init(n, mode), B = L.board(mode, n), used = {};
  let k = 0;
  while (!s.end) {
    const ms = L.moves(s), p = s.turn;
    assert.ok(ms.length, `${L.id} ${mode}: ไม่มีทางเดินแต่เกมไม่จบ`);
    assert.equal(new Set(ms.map(keyOf)).size, ms.length, `${L.id}: ตาเดินซ้ำกัน`);
    for (const m of ms) { if (m.t !== undefined) assert.ok(B.spots[m.t], `${L.id}: ไม่มีจุด ${m.t}`); if (m.f !== undefined && !L.hand?.(s, p).some(h => h.f === m.f)) assert.ok(B.spots[m.f], `${L.id}: ไม่มีจุด ${m.f}`); if (m.a) assert.ok(L.acts[m.a]); }
    for (const me of [-1, 0, 1]) { const ids = L.pieces(s, me, mode).map(x => { assert.ok(B.spots[x.at], `${L.id}: วางชิ้นที่ ${x.at} ไม่ได้`); assert.match(x.svg, /^<svg/); return x.id ?? 'at' + x.at; }); assert.equal(new Set(ids).size, ids.length, `${L.id}: ชิ้นซ้ำ`); }
    for (let i = 0; i < n; i++) L.score?.(s, i);
    const m = level ? think(L, s, level) : ms[Math.floor(Math.random() * ms.length)];
    assert.ok(ms.some(x => keyOf(x) === keyOf(m)), `${L.id}: บอทเดินผิดกติกา ${keyOf(m)}`);
    L.play(s, m);
    used[p] = 1;
    assert.ok(++k < 4000, `${L.id} ${mode}: ไม่จบ`);
  }
  assert.ok(s.end.w >= -1 && s.end.w < n);
  return [k, s];
}

for (const L of BOARDS) test(`${L.name}: เล่นจบทุกโหมดทุกจำนวนคน`, () => {
  for (const mode of Object.keys(L.modes)) for (let n = L.min; n <= L.max; n++) for (let i = 0; i < 3; i++) run(L, mode, n, i ? null : 'easy');
  assert.equal(L.how.length, 3);
  const small = L.thumbMode || Object.keys(L.modes)[0]; // ภาพตัวอย่างบนชั้นเกมและหน้าวิธีเล่นต้องวาดได้
  for (const x of [L.demo, ...L.how.map(h => h[2] || L.demo)]) { const s = { ...L.init(x.k || Math.min(4, L.max), small), end: null, ...x }, B = L.board(small, s.k || 2); for (const p of L.pieces(s, 0, small)) assert.ok(B.spots[p.at], `${L.id}: ภาพตัวอย่างวาง ${p.at} ไม่ได้`); }
});

test('หมากรุก: จำนวนตาเดินตรงกับค่ามาตรฐาน (perft)', () => {
  const C = by.chess, perft = (s, d) => { if (!d) return 1; let n = 0; for (const m of C.moves(s)) { const t = copy(s); C.play(t, m); n += t.end ? (d === 1 ? 1 : 0) : perft(t, d - 1); } return n; };
  assert.deepEqual([1, 2, 3].map(d => perft(C.init(2, 'classic'), d)), [20, 400, 8902]);
  // ตำแหน่ง Kiwipete: ครบทั้งเข้าป้อม กินผ่าน และเลื่อนขั้น
  const fen = 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R', b = [];
  for (const ch of fen.replace(/\//g, '')) if (+ch) b.push(...Array(+ch).fill(0)); else b.push('pnbrqk'.indexOf(ch.toLowerCase()) + 1 + (ch === ch.toLowerCase() ? 10 : 0));
  assert.deepEqual([1, 2, 3].map(d => perft({ ...C.init(2, 'classic'), b: b.slice(), turn: 0 }, d)), [48, 2039, 97862]);
});
test('หมากรุก 960: คิงอยู่ระหว่างเรือ และบิชอปคนละสีช่อง', () => {
  for (let i = 0; i < 200; i++) { const r = by.chess.init(2, 'r960').b.slice(56), k = r.indexOf(6), B = r.flatMap((x, j) => (x === 3 ? [j] : [])); assert.ok(r.indexOf(4) < k && k < r.lastIndexOf(4)); assert.equal((B[0] + B[1]) % 2, 1); assert.equal([...r].sort().join(''), '22334456'); }
});
test('หมากฮอส: กินได้ต้องกิน กินต่อเนื่อง และฮอสลงติดหลังตัวที่กิน', () => {
  const C = by.checkers, s = { ...C.init(2, 'classic'), b: Array(64).fill(0) };
  s.b[44] = 1; s.b[35] = 2; s.b[17] = 2; s.b[62] = 1; // 44 กิน 35 → 26 แล้วกิน 17 → 8
  assert.deepEqual(C.moves(s).map(keyOf), ['|44|26|']);
  C.play(s, { f: 44, t: 26 });
  assert.equal(s.turn, 0);
  C.play(s, { f: 26, t: 8 });
  assert.equal(s.end.w, 0);
  const k = { ...C.init(2, 'classic'), b: Array(64).fill(0) };
  k.b[56] = 3; k.b[35] = 2; k.b[7] = 2;
  assert.deepEqual(C.moves(k).map(m => m.t), [28]);
});
test('มันคาลา: ลงคลังได้เล่นต่อ และกินหลุมตรงข้าม', () => {
  const M = by.mancala, s = M.init();
  M.play(s, { t: 2 });
  assert.equal(s.turn, 0); assert.equal(s.b[6], 1);
  const c = M.init(); c.b = [1, 0, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0];
  M.play(c, { t: 0 });
  assert.equal(c.b[6], 5); assert.equal(c.b[11], 0); assert.equal(c.turn, 1);
});
test('แข่งกำแพง: ปิดทางตายไม่ได้ และกระโดดข้ามได้', () => {
  const W = by.walls, s = W.init(2, 'classic');
  s.at = [40, 31];
  assert.ok(W.moves(s).some(m => m.t === 22));
  s.H = [0, 2, 4, 6]; s.at = [76, 4]; // แถวบนถูกกั้น 8 จาก 9 ช่อง เหลือช่องขวาสุด
  assert.ok(!W.moves(s).some(m => m.f === 'V' && m.t === 'w7' && (() => { const t = copy(s); W.play(t, m); t.turn = 0; return !W.moves(t).length; })()));
});
test('โชงิสวนสัตว์ ซูเปอร์โอเอ็กซ์ จุดและสี่เหลี่ยม: เงื่อนไขชนะ', () => {
  const A = by.animals, s = A.init(); s.b = [0, 0, 14, 4, 0, 0, 0, 0, 0, 0, 0, 0]; // สิงโตแดงเดินเข้าแถวสุดท้ายโดยไม่มีใครจับ
  A.play(s, { f: 3, t: 0 }); assert.equal(s.end, null); A.play(s, { f: 2, t: 5 }); assert.deepEqual(s.end.w, 0);
  const D = by.dots, d = D.init(2, 'mini'); for (const [e, t] of [['h0', 1], ['h3', 0], ['v0', 1], ['v1', 1]]) { D.play(d, { t: e }); assert.equal(d.turn, t); } assert.equal(d.own[0], 2);
  const U = by.superttt, u = U.init(); U.play(u, { t: 40 }); assert.equal(u.go, 4); assert.ok(U.moves(u).every(m => [30, 31, 32, 39, 41, 48, 49, 50].includes(m.t)));
  assert.equal(runAt([1, 1, 1, 0, 0, 0, 0, 0, 0], 3, 3, 0, 3).length, 3);
});
test('ศึกทะเล: มองไม่เห็นเรือคู่แข่งที่ยังไม่จม', () => {
  const R = boardRules(by.ships), g = R.newGame(people(2), 'mini', { ...R.defaults }), other = g.players[1].id, v = R.viewFor(g, g.players[0].id);
  assert.equal(v.s.fleet[1].length, 0); assert.equal(v.s.fleet[0].length, 4); assert.equal(g.s.fleet[1].length, 4); assert.equal(R.viewFor(g, 'คนดู').s.fleet.flat().length, 8); assert.ok(!('watch' in v)); assert.equal(R.viewFor(g, other).s.fleet[0].length, 0);
});
test('บอทยากชนะบอทสุ่ม', () => {
  for (const id of ['ttt', 'four', 'reversi', 'gomoku', 'last', 'hare']) { const L = by[id], mode = id === 'gomoku' || id === 'reversi' ? 'mini' : Object.keys(L.modes)[0]; 
    const won = () => { const s = L.init(2, mode); while (!s.end) { const ms = L.moves(s); L.play(s, s.turn ? ms[Math.floor(Math.random() * ms.length)] : think(L, s, 'hard')); } return s.end.w === 0; };
    assert.ok(won() || (won() && won()), id); // บอทสุ่มฟลุกชนะได้บ้าง พลาดหนึ่งครั้งให้แก้มือสองเกม
  }
});
test('คนเกินที่นั่ง: ผู้ชนะอยู่ต่อ คนรอได้ลง บอทลงทีหลัง', () => {
  const m = [...people(4), { id: 'b', name: 'บอท', bot: true }], ids = l => l.map(x => x.id).sort().join();
  assert.equal(ids(seatUp(m, 2)), 'p1,p2'); m[1].king = true;
  assert.equal(ids(seatUp(m, 2)), 'p2,p3'); m[1].king = false; m[2].king = true;
  assert.equal(ids(seatUp(m, 2)), 'p3,p4'); m[2].king = false; m[3].king = true;
  assert.equal(ids(seatUp(m, 2)), 'p1,p4');
  const [a, z] = people(2), first = [1, 2, 3].map(() => seatUp([a, z], 2)[0].id);
  assert.deepEqual(first, ['p1', 'p2', 'p1']);
});
