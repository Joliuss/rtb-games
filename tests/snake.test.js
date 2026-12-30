// บันไดงู: เกมจบได้ทุกแบบ ตำแหน่งบนจอตรงกับกติกาเสมอ เฉลยไม่หลุดก่อนตอบ
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../assets/js/snake/engine.js';
import * as Q from '../assets/js/snake/quiz.js';
import { rng } from '../assets/js/party/core.js';
import rules from '../assets/js/snake/rules.js';

const people = n => Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'คน' + i })), make = (n, mode = 'party', o = {}) => E.newGame(people(n), mode, { ...E.DEFAULT_OPTS, ...o });
/** ให้ทุกคนที่ต้องกดกดครบ คืนเหตุการณ์ของรอบนั้น */
const step = (g, pick = (i, id) => E.botAct(g, id)) => { let ev = []; const { seq } = g; while (g.seq === seq && g.phase !== 'over') { const i = E.waiting(g)[0]; ev = E.apply(g, g.players[i].id, pick(i, g.players[i].id)); } return ev; };
/** เล่าเหตุการณ์แบบเดียวกับที่จอทำ แล้วคืนตำแหน่งสุดท้าย */
function replay(from, ev) {
  const pos = [...from];
  for (const e of ev) {
    if (e.t === 'trick') { assert.deepEqual([pos[e.p], pos[e.q]], e.was); [pos[e.p], pos[e.q]] = e.now; }
    if (e.t === 'go') for (const m of e.list) { for (const x of m.path) { assert.equal(Math.abs(x - pos[m.p]), 1, 'ต้องเดินทีละช่อง'); pos[m.p] = x; } }
    if (e.t === 'slide') for (const m of e.list) { assert.equal(pos[m.p], m.from); pos[m.p] = m.to; }
  }
  return pos;
}

test('กระดานทุกแบบ: งูกับบันไดไม่ต่อกันเอง และช่องพิเศษไม่ทับ', () => {
  E.LAYOUTS.forEach((l, b) => {
    const heads = Object.keys(l).map(Number), all = [...heads, ...Object.values(l)];
    assert.equal(new Set(all).size, all.length);
    assert.ok(all.every(n => n > 1 && n < E.GOAL));
    for (let k = 0; k < 40; k++) {
      const m = E.special(b), kinds = Object.values(m);
      assert.equal(kinds.filter(x => x === 'quiz').length, 14); assert.equal(kinds.filter(x => x === 'gift').length, 9);
      assert.ok(Object.keys(m).every(n => !all.includes(+n) && E.clear(b, +n)));
    }
  });
});
test('บอทเล่นจบทุกโหมด 2 ถึง 10 คน และภาพที่เล่าตรงกับตำแหน่งจริงทุกจังหวะ', () => {
  for (const [mode, o] of [['party', {}], ['party', { flow: 'turn' }], ['party', { topic: 'know', bot: 'easy' }], ['party', { topic: 'puzzle', bot: 'hard' }], ['classic', {}], ['classic', { dice: 2 }]]) for (let n = 2; n <= 10; n++) for (let k = 0; k < 4; k++) {
    const g = make(n, mode, o);
    for (let i = 0; g.phase !== 'over'; i++) {
      assert.ok(i < 3000, 'เกมไม่จบ');
      const from = g.players.map(p => p.pos), ev = step(g);
      assert.deepEqual(replay(from, ev), g.players.map(p => p.pos));
      assert.ok(ev.every((e, j) => e.at >= 0 && (!j || e.at >= ev[j - 1].at)) && g.hold >= (ev.at(-1)?.at ?? 0));
      assert.ok(g.players.every(p => p.pos >= 0 && p.pos <= 100 && p.cards.length <= E.MAX_CARDS));
      if (g.phase !== 'over') assert.ok(E.waiting(g).length, 'ต้องมีคนให้รอเสมอ');
      if (g.phase === 'roll') assert.ok(E.waiting(g).every(i => g.players[i].pos < 100));
    }
    assert.equal(g.players.find(p => p.id === g.winner).pos, 100);
    if (mode === 'classic') assert.ok(g.players.every(p => !p.cards.length && !p.asked));
  }
});
test('ช่องคำถาม: คนบนช่อง +5/−3 คนอื่น +1 คนไวสุดได้เพิ่ม', () => {
  const g = make(4);
  g.phase = 'quiz'; g.b = 0; g.map = {};
  g.quiz = { k: 'know', q: { t: 'x', o: ['a', 'b', 'c', 'd'] }, key: 2, on: [0, 1], gate: [] };
  g.players.forEach((p, i) => { p.pos = [60, 60, 85, 85][i]; p.wait = true; });
  const send = (i, v) => E.apply(g, 'p' + i, { type: 'ans', v });
  assert.deepEqual(send(3, 2), []); send(0, 2); send(1, 0); const ev = send(2, -1);
  const go = ev.find(e => e.t === 'go').list, steps = i => { const m = go.find(x => x.p === i); return m ? m.path.at(-1) - [60, 60, 85, 85][i] : 0; };
  assert.deepEqual([0, 1, 2, 3].map(steps), [5, -3, 0, 2]);
  assert.equal(ev[0].fast, 3); assert.equal(ev[0].key, 2);
});
test('ด่านประตู: ตอบถูกชนะ ตอบผิดถอย 6 และถ้าถูกหลายคนคนไวกว่าชนะ', () => {
  const g = make(3), gate = () => { g.phase = 'quiz'; g.quiz = { k: 'know', q: { t: 'x', o: ['a', 'b', 'c', 'd'] }, key: 1, on: [], gate: [0, 2] }; g.b = 0; g.players.forEach((p, i) => { p.pos = [100, 50, 100][i]; p.wait = true; }); };
  gate();
  for (const i of [0, 1, 2]) E.apply(g, 'p' + i, { type: 'ans', v: 0 });
  assert.deepEqual(g.players.map(p => p.pos), [94, 50, 94]); assert.equal(g.phase, 'roll');
  gate();
  for (const i of [1, 2, 0]) E.apply(g, 'p' + i, { type: 'ans', v: 1 });
  assert.equal(g.phase, 'over'); assert.equal(g.winner, 'p2');
});
test('ดวล: ค้อนชนะกรรไกร กระดาษชนะค้อน กรรไกรชนะกระดาษ ครบสามอย่างหรือเหมือนกันหมดคือเสมอ', () => {
  const duel = (...signs) => { const g = make(signs.length); g.b = 0; g.map = {}; g.phase = 'duel'; g.duel = { groups: [{ at: 60, list: signs.map((_, i) => i) }] }; g.players.forEach(p => { p.pos = 60; p.wait = true; }); signs.forEach((v, i) => E.apply(g, 'p' + i, { type: 'sign', v })); return g.players.map(p => p.pos); };
  assert.deepEqual(duel(0, 2), [60, 57]); assert.deepEqual(duel(0, 1), [57, 60]); assert.deepEqual(duel(1, 2), [57, 60]);
  assert.deepEqual(duel(0, 1, 2), [60, 60, 60]); assert.deepEqual(duel(1, 1), [60, 60]); assert.deepEqual(duel(0, 0, 1), [57, 57, 60]);
});
test('การ์ด: เต๋าทอง ตะขอ สลับที่ เกราะ และห้ามใช้การ์ดที่ไม่มี', () => {
  const g = make(3), set = (pos, cards) => { g.phase = 'roll'; g.b = 0; g.map = {}; g.quiz = g.duel = null; g.players.forEach((p, i) => { p.pos = pos[i]; p.cards = cards[i] || []; p.wait = true; p.act = null; }); };
  set([57, 40, 20], [['gold'], [], []]);
  assert.throws(() => E.apply(g, 'p1', { type: 'roll', card: 'gold', n: 3 })); assert.throws(() => E.apply(g, 'p0', { type: 'roll', card: 'gold', n: 7 })); assert.throws(() => E.apply(g, 'p0', { type: 'ans', v: 1 }));
  let ev = step(g, i => (i ? { type: 'roll' } : { type: 'roll', card: 'gold', n: 2 }));
  assert.deepEqual(ev.find(e => e.t === 'dice').list[0], [0, [2], 'gold']); assert.deepEqual(g.players[0].cards, []);
  set([50, 90, 20], [['hook'], ['shield'], ['swap']]);
  ev = step(g, i => (i === 0 ? { type: 'roll', card: 'hook', to: 1 } : i === 2 ? { type: 'roll', card: 'swap' } : { type: 'roll' }));
  const tricks = ev.filter(e => e.t === 'trick');
  assert.deepEqual([tricks[0].card, tricks[0].q, tricks[0].now], ['swap', 0, [50, 20]]);
  assert.deepEqual([tricks[1].card, tricks[1].q, tricks[1].safe, tricks[1].now[1]], ['hook', 1, true, 90]);
  assert.deepEqual(g.players[1].cards, []);
});
test('ต้นตำรับ: ต้องพอดี 100 เกินแล้วถอยกลับ และได้ 6 ทอยอีกครั้ง', () => {
  const real = Math.random;
  try {
    const g = make(2, 'classic');
    g.b = 0; g.players[0].pos = 97; Math.random = () => 0.999;
    const ev = E.apply(g, 'p0', { type: 'roll' });
    assert.deepEqual(ev.find(e => e.t === 'go').list[0].path, [98, 99, 100, 99, 98, 97]); assert.equal(g.turn, 0, 'ได้ 6 ทอยอีกครั้ง');
    Math.random = () => 0.4; E.apply(g, 'p0', { type: 'roll' });
    assert.equal(g.phase, 'over'); assert.equal(g.winner, 'p0');
  } finally { Math.random = real; }
});
test('เฉลยและสิ่งที่คนอื่นเลือกไม่หลุดก่อนถึงเวลา', () => {
  const g = make(4);
  g.phase = 'quiz'; g.quiz = { ...Q.ask('know'), on: [0], gate: [] }; g.players.forEach(p => { p.wait = true; });
  E.apply(g, 'p1', { type: 'ans', v: g.quiz.key });
  for (const id of ['p0', 'p1', 'p2', 'คนดู']) {
    const v = E.viewFor(g, id);
    assert.equal(v.quiz.key, undefined); assert.equal(v.used, undefined);
    v.players.forEach(p => assert.ok(!p.act || p.id === id));
  }
});
test('คลังคำถาม: สร้างได้ทุกแบบ มีคำตอบเดียว ไม่ซ้ำตัวเลือก และบอทเลือกผิดได้จริง', () => {
  const r = rng(5);
  for (const [k, [topic, , , , K]] of Object.entries(Q.KINDS)) for (let i = 0; i < 300; i++) {
    const { q, key } = K.make(r);
    assert.ok(['know', 'puzzle'].includes(topic)); assert.ok(Number.isInteger(key) && key >= 0, k);
    if (q.o) { assert.equal(q.o.length, 4, q.t); assert.equal(new Set(q.o).size, 4, q.t + q.o); assert.ok(key < 4); }
    const w = Q.wrong({ k, q, key }); assert.ok(Number.isInteger(w) && w !== key, k);
  }
  const used = new Set();
  for (let i = 0; i < 40; i++) { const x = Q.ask('know', used); assert.ok(!used.has(x.id), 'ถามซ้ำ'); used.add(x.id); }
});
test('ห้องเกิน 10 คน: เล่นทีละ 10 คนที่เหลือเป็นคนดู', () => {
  const m = Array.from({ length: 14 }, (_, i) => ({ id: 'm' + i, name: 'n' + i, seen: 0 })), g = rules.newGame(m, 'party', E.DEFAULT_OPTS);
  assert.equal(g.players.length, 10);
});
