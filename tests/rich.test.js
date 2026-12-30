// เศรษฐี: เงินไม่หายไปไหน ที่ดินไม่ซ้ำเจ้าของ เกมจบได้ทุกโหมด และจอเล่าเหตุการณ์แล้วได้ตัวเลขตรงกับห้อง
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../assets/js/rich/engine.js';
import rules from '../assets/js/rich/rules.js';
import { ring } from '../assets/js/rich/art.js';

const people = n => Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'คน' + i })), make = (n, mode = 'rush', o = {}) => E.newGame(people(n), mode, { ...E.DEFAULT_OPTS, ...o });
const withDice = (list, fn) => { const old = E.dice.roll; let k = 0; E.dice.roll = () => list[k++ % list.length]; try { return fn(); } finally { E.dice.roll = old; } };
/** ทำตามเหตุการณ์แบบเดียวกับที่หน้าจอทำ */
function replay(s, ev) {
  for (const e of ev) {
    const { p, n } = e;
    if (e.t === 'dice') { s.cash = [...e.cash]; s.pot = e.pot; }
    if (e.t === 'go') for (const m of e.list) { s.pos[m.p] = m.path.at(-1); s.cash[m.p] += m.bonus || 0; }
    if (e.t === 'fly') { s.pos[p] = e.to; s.cash[p] += e.bonus || 0; }
    if (e.t === 'pay') { s.cash[p] -= n; if (e.to === 'pot') s.pot += n; else s.cash[e.to] += n; }
    if (e.t === 'gain') { s.cash[p] += n; if (e.why === 'fest') s.pot = 0; }
    if (e.t === 'sell') { s.land[e.i] = null; s.cash[p] += n; }
    if (e.t === 'bust' && e.loan) s.cash[p] = e.loan;
    if (e.t === 'bust' && !e.loan) s.out[p] = true;
    if (e.t === 'all') { s.cash.forEach((c, k) => { if (k !== p && !s.out[k]) s.cash[k] -= e.each > 0 ? Math.min(e.each, c) : e.each; }); s.cash[p] += n; }
    if (e.t === 'up' || e.t === 'down') { s.land[e.i] = { ...s.land[e.i], l: e.l }; if (e.t === 'up') s.cash[p] -= n; }
    if (e.t === 'take') { s.land[e.i] = { ...s.land[e.i], o: p }; s.cash[p] -= n; s.cash[e.from] += n; }
    if (e.t === 'buy') { s.land[e.i] = { o: p, l: e.l }; s.cash[p] -= n; }
  }
}
const face = g => ({ cash: g.players.map(p => p.cash), pos: g.players.map(p => p.pos), out: g.players.map(p => p.out), land: g.land.map(c => c && { o: c.o, l: c.l }), pot: g.pot });
function play(g, check) {
  let n = 0;
  while (g.phase !== 'over') {
    assert.ok(++n < 20000, 'เกมไม่จบ');
    const pid = g.players[E.waiting(g)[0]].id, was = check && face(g), { seq } = g, ev = E.apply(g, pid, E.botAct(g, pid));
    if (check && g.seq !== seq) check(g, ev, was);
  }
  return g;
}

test('บอทเล่นจบทุกโหมด ตั้งแต่ 2 ถึง 10 คน เงินไม่ติดลบ และจอเล่าแล้วได้ตัวเลขตรงกับห้อง', () => {
  for (const mode of rules.modes) for (const rounds of [10, 20, 0]) for (const n of [2, 5, 10]) for (const bot of ['easy', 'hard']) play(make(n, mode, { rounds, bot }), (g, ev, s) => {
    replay(s, ev);
    assert.deepEqual(s, face(g));
    assert.ok(g.players.every(p => p.cash >= 0 && Number.isInteger(p.cash)));
    assert.ok(g.land.every((c, i) => !c || (E.isPlace(i) && c.l <= E.TOP && !g.players[c.o].out)));
    assert.ok(ev.every((e, k) => !k || e.at >= ev[k - 1].at) && (!ev.length || ev.at(-1).at < g.hold));
    assert.ok(g.hold < 40000, `ฉากยาวไป ${g.hold}`);
  });
});
test('ผู้ชนะคือคนที่ทรัพย์สินรวมสูงสุด', () => {
  for (let k = 0; k < 20; k++) { const g = play(make(6)), nets = g.players.map((p, i) => E.wealth(p, g.land, i)); assert.equal(nets[g.players.findIndex(p => p.id === g.winner)], Math.max(...nets)); }
});
test('ตกช่องเดียวกันหลายคน ใครให้ราคาสูงสุดได้ เท่ากันใครกดก่อนได้', () => {
  const run = bids => { const g = make(3); withDice([1, 2, 2, 1, 1, 2], () => { g.deck = ['lotto', 'lotto', 'lotto']; g.players.forEach(p => { p.pos = 2; }); for (const p of [...g.players]) E.apply(g, p.id, { type: 'roll' }); }); assert.equal(g.phase, 'pick'); assert.ok(Object.values(g.asks).every(a => a.vs === 3 && a.i === 5)); g.players.map(p => p.id).forEach((id, i) => E.apply(g, id, { type: 'pick', yes: true, bid: bids[i] })); return g; };
  assert.equal(run([0, 3, 1]).land[5].o, 1);
  assert.equal(run([2, 2, 1]).land[5].o, 0);
  assert.equal(run([0, 3, 1]).players[1].cash, 1500 - 200);
});
test('ค่าเช่า ครบย่านคูณ 2 และสายเดินทางแพงขึ้นตามจำนวนที่ถือ', () => {
  const land = Array(E.SIZE).fill(null);
  land[30] = { o: 0, l: 0 };
  assert.equal(E.rent(land, 30), 70);
  land[31] = { o: 0, l: 3 };
  assert.equal(E.rent(land, 30), 145);
  assert.equal(E.rent(land, 31), 1760);
  for (const [k, i] of [4, 13, 21, 29].entries()) { land[i] = { o: 1, l: 0 }; assert.equal(E.rent(land, 4), 50 * 2 ** k); }
});
test('ติดเกาะ: แต้มคู่ออกได้ จ่าย 100 ออกได้ และไม่เกิน 2 ตา', () => {
  const set = () => { const g = make(2, 'turns'), p = g.players[g.turn]; p.pos = E.ISLE; p.stuck = 2; return [g, p]; };
  let [g, p] = set();
  withDice([1, 2], () => E.apply(g, p.id, { type: 'roll' }));
  assert.equal(p.pos, E.ISLE); assert.equal(p.stuck, 1);
  [g, p] = set();
  withDice([1, 1], () => E.apply(g, p.id, { type: 'roll' }));
  assert.equal(p.stuck, 0); assert.equal(p.pos, 10);
  [g, p] = set();
  withDice([1, 1], () => E.apply(g, p.id, { type: 'bail' }));
  assert.equal(p.cash, 1400); assert.equal(g.pot, 100);
});
test('กดแทนคนอื่น กดซ้ำ หรือซื้อเกินเงินไม่ได้', () => {
  const g = make(3);
  E.apply(g, 'p0', { type: 'roll' });
  assert.throws(() => E.apply(g, 'p0', { type: 'roll' }));
  assert.throws(() => E.apply(g, 'p1', { type: 'pick', yes: true }));
  assert.throws(() => E.apply(g, 'ใครก็ไม่รู้', { type: 'roll' }));
  const h = make(2, 'turns'), p = h.players[h.turn];
  p.pos = 28; p.cash = 370; // ไปเยาวราช 360 พร้อมบ้าน 2 หลังไม่ไหว
  withDice([1, 1], () => E.apply(h, p.id, { type: 'roll' }));
  E.apply(h, p.id, { type: 'pick', yes: true, bid: 2 });
  assert.equal(h.land[30], null); assert.equal(p.cash, 370);
});
test('กระดานเรียงเป็นวงครบ 32 ช่อง ไม่ซ้ำ และติดกันทุกช่อง', () => {
  for (let c = 7; c <= 11; c++) { const { at } = ring(c); assert.equal(new Set(at.map(String)).size, 32); at.forEach(([x, y], i) => { const [a, b] = at[(i + 1) % 32]; assert.equal(Math.abs(a - x) + Math.abs(b - y), 1); }); }
});
test('ข้อมูลที่ส่งต่อครั้งไม่ใหญ่เกินไป และคนดูเห็นกระดานได้', () => {
  const g = play(make(10)), v = rules.viewFor(g, 'คนดู');
  assert.equal(v.me, -1); assert.equal(v.ask, null);
  assert.ok(JSON.stringify(v).length < 6000, String(JSON.stringify(v).length));
});
