// แมวบึ้ม: ไพ่ไม่หายไม่งอก ระเบิดพอดีคนเสมอ เกมจบได้ และไม่มีความลับหลุดไปหาคนอื่น
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../assets/js/boom/engine.js';
import rules from '../assets/js/boom/rules.js';

const people = n => Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'คน' + i })), make = (n, mode = 'party', o = {}) => E.newGame(people(n), mode, { ...E.DEFAULT_OPTS, ...o });
const total = g => g.deck.length + g.pile.length + g.players.reduce((n, p) => n + p.hand.length, 0) + (g.bomb ? 1 : 0), cur = g => g.players[g.turn];
/** จัดฉาก: มือของคนที่ถึงตา และไพ่บนกอง */
const rig = (g, hand, top = []) => { let id = 9000; cur(g).hand = hand.map(k => ({ id: ++id, k })); g.deck.unshift(...top.map(k => ({ id: ++id, k }))); return cur(g); };
const use = (g, p, ks, more = {}) => { const left = [...p.hand], ids = ks.map(k => left.splice(left.findIndex(c => c.k === k), 1)[0].id); return E.apply(g, p.id, { type: 'play', ids, ...more }); };
function play(g, check) {
  let n = 0;
  while (g.phase !== 'over') {
    assert.ok(++n < 5000, 'เกมไม่จบ');
    if (g.phase === 'wait') { const i = g.players.findIndex((_, k) => E.wantsNo(g, k)); if (i >= 0) E.apply(g, g.players[i].id, { type: 'no' }); else E.settle(g); } else { const { id } = g.players[E.waiting(g)[0]]; E.apply(g, id, E.botAct(g, id)); }
    check?.(g);
  }
  return n;
}

test('บอทเล่นจบทุกโหมด 2 ถึง 10 คน ระเบิดเท่ากับคนที่เหลือลบหนึ่งเสมอ', () => {
  for (const mode of rules.modes) for (let n = 2; n <= 10; n++) for (const bot of ['easy', 'mid', 'hard']) for (const hand of [5, 7]) {
    const g = make(n, mode, { bot, hand });
    let all = total(g);
    assert.ok(g.players.every(p => p.hand.length === hand + 1 && p.hand.some(c => c.k === 'fix') && !p.hand.some(c => c.k === 'bomb')));
    play(g, () => {
      assert.ok(total(g) <= all); all = total(g);
      if (g.phase !== 'over') assert.equal(g.deck.filter(c => c.k === 'bomb').length + (g.bomb ? 1 : 0), E.alive(g).length - 1);
      const ids = [...g.deck, ...g.pile, ...g.players.flatMap(p => p.hand)].map(c => c.id);
      assert.equal(new Set(ids).size, ids.length);
      for (const p of g.players) assert.deepEqual(p.known, g.deck.slice(0, p.known.length).map(c => c.k), 'ความจำของแต่ละคนต้องตรงกับกองจริง');
    });
    assert.equal(E.alive(g).length, 1); assert.equal(g.players.find(p => !p.out).id, g.winner);
    assert.deepEqual(g.players.filter(p => p.out).map(p => p.place).sort((a, b) => a - b), Array.from({ length: n - 1 }, (_, i) => i + 2));
  }
});
test('โจมตีทบตาที่ค้าง ข้ามลดทีละตา ข้ามรวดจบหมด', () => {
  const g = make(4);
  let p = rig(g, ['hit']);
  use(g, p, ['hit']); E.settle(g);
  assert.equal(g.left, 2); assert.notEqual(cur(g), p);
  p = rig(g, ['skip', 'hit']);
  use(g, p, ['skip']); E.settle(g);
  assert.equal(g.left, 1); assert.equal(cur(g), p);
  use(g, p, ['hit']); E.settle(g);
  assert.equal(g.left, 3);
  p = rig(g, ['leap']);
  use(g, p, ['leap']); E.settle(g);
  assert.equal(g.left, 1); assert.notEqual(cur(g), p);
});
test('ไม่! ยกเลิกได้ ห้ามซ้อนกลับได้ และห้ามใบตัวเองไม่ได้', () => {
  const g = make(3), p = rig(g, ['mix', 'no', 'no']), q = g.players[(g.turn + 1) % 3], turn = g.turn;
  q.hand = [{ id: 8001, k: 'no' }];
  use(g, p, ['mix']);
  assert.throws(() => E.apply(g, p.id, { type: 'no' }));
  E.apply(g, q.id, { type: 'no' });
  assert.equal(g.act.no, 1);
  assert.throws(() => E.apply(g, q.id, { type: 'no' }));
  E.apply(g, p.id, { type: 'no' });
  const top = g.deck.map(c => c.id).join();
  assert.equal(E.settle(g)[0].t, 'mix'); assert.notEqual(g.deck.map(c => c.id).join(), top); assert.equal(g.turn, turn);
});
test('จั่วระเบิด: มีใบแก้ได้ซ่อนคืน ไม่มีก็ออก', () => {
  const g = make(3), p = rig(g, ['fix', 'c1'], ['bomb']);
  g.deck.splice(g.deck.findLastIndex(c => c.k === 'bomb'), 1);
  E.apply(g, p.id, { type: 'draw' });
  assert.equal(g.phase, 'hide'); assert.equal(p.hand.length, 1);
  E.apply(g, p.id, { type: 'hide', at: 1 });
  assert.equal(g.deck[1].k, 'bomb'); assert.equal(p.out, false);
  const q = cur(g);
  q.hand = [];
  g.deck.unshift(g.deck.splice(1, 1)[0]);
  E.apply(g, q.id, { type: 'draw' });
  assert.equal(q.out, true); assert.equal(q.place, 3); assert.equal(g.phase, 'turn');
});
test('ชุดแมว: คู่ขโมย สามขอชื่อ ห้าแบบเลือกจากกองทิ้ง แมวรุ้งแทนได้', () => {
  assert.equal(E.playOf(['c1', 'c1']), 'two'); assert.equal(E.playOf(['c1', 'wild']), 'two'); assert.equal(E.playOf(['c1', 'c2']), null);
  assert.equal(E.playOf(['c1', 'wild', 'c1']), 'three'); assert.equal(E.playOf(['c1', 'c2', 'c3', 'c4', 'wild']), 'five'); assert.equal(E.playOf(['c1', 'c2', 'c3', 'c4', 'c4']), null);
  for (const k of ['fix', 'no', 'bomb', 'c1']) assert.equal(E.playOf([k]), null);
  const g = make(2), p = rig(g, ['c1', 'c1', 'c1']), q = g.players[1 - g.turn];
  q.hand = [{ id: 8001, k: 'fix' }, { id: 8002, k: 'see' }];
  use(g, p, ['c1', 'c1', 'c1'], { to: q.id, name: 'fix' }); E.settle(g);
  assert.deepEqual(p.hand.map(c => c.k), ['fix']); assert.equal(q.hand.length, 1);
});
test('ขอหน่อย: คนโดนขอเป็นคนเลือก และเล่นไพ่ที่ไม่มีหรือใส่ตัวเองไม่ได้', () => {
  const g = make(3), p = rig(g, ['beg']), q = g.players[(g.turn + 1) % 3];
  assert.throws(() => use(g, p, ['beg'], { to: p.id }));
  assert.throws(() => E.apply(g, p.id, { type: 'play', ids: [q.hand[0].id], to: q.id }));
  use(g, p, ['beg'], { to: q.id }); E.settle(g);
  assert.equal(g.phase, 'give');
  assert.throws(() => E.apply(g, p.id, { type: 'draw' }));
  const c = q.hand[2];
  E.apply(g, q.id, { type: 'give', id: c.id });
  assert.deepEqual(p.hand, [c]);
});
test('ความลับไม่หลุด: มือคนอื่น กองจั่ว และไพ่ที่แอบดู เห็นเฉพาะเจ้าตัว', () => {
  const g = make(5), p = rig(g, ['see', 'c1', 'c1']), q = g.players[(g.turn + 1) % 5];
  use(g, p, ['see']);
  const ev = E.settle(g);
  assert.equal(E.viewFor(g, p.id).known.length, 3); assert.equal(E.viewFor(g, q.id).known.length, 0);
  assert.ok(!JSON.stringify(ev).includes('"k"'));
  const v = E.viewFor(g, q.id);
  assert.ok(v.players.every(x => !x.hand)); assert.equal(typeof v.deck, 'number');
  assert.ok(!JSON.stringify(use(g, p, ['c1', 'c1'], { to: q.id }).concat(E.settle(g)).filter(e => e.t === 'move')).includes('card'));
  const w = E.viewFor(g, 'คนดู');
  assert.equal(w.watch, true); assert.ok(w.players.every(x => Array.isArray(x.hand)));
  assert.throws(() => E.apply(g, 'คนดู', { type: 'draw' })); assert.throws(() => E.apply(g, cur(g).id, { type: 'settle' }));
});
