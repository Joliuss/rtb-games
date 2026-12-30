import test from 'node:test';
import assert from 'node:assert/strict';
import { ROLES, ACTS, newGame, apply, waiting, askOf, viewFor, botAct, autoAct, odds, byId, live, alive, current } from '../assets/js/coup/engine.js';

const people = n => Array.from({ length: n }, (_, i) => ({ id: 'p' + (i + 1), name: 'คน' + (i + 1) }));
/** วงที่กำหนดไพ่เอง คนแรกเริ่ม: hands = ['duke captain', ...] */
function table(hands, coins = 2) {
  const g = newGame(people(hands.length), 'original', {});
  const pool = Object.keys(ROLES).flatMap(r => [r, r, r]);
  g.players.forEach((p, i) => { p.coins = coins; p.cards = hands[i].split(' ').map(r => { pool.splice(pool.indexOf(r), 1); return { r }; }); });
  g.deck = pool;
  g.turn = 0;
  return g;
}
const act = (g, pid, a, to) => apply(g, pid, { type: 'do', a, to });
const pass = (g, ...ids) => ids.forEach(id => apply(g, id, { type: 'pass' }));
const total = g => g.deck.length + (g.draw?.length || 0) + g.players.reduce((n, p) => n + p.cards.length, 0);

test('แจกไพ่และเหรียญตามต้นตำรับ', () => {
  for (let n = 3; n <= 6; n++) {
    const g = newGame(people(n), 'original');
    assert.ok(g.players.every(p => p.coins === 2 && p.cards.length === 2));
    assert.equal(g.deck.length, 15 - 2 * n);
    const all = [...g.deck, ...g.players.flatMap(p => p.cards.map(c => c.r))];
    for (const r of Object.keys(ROLES)) assert.equal(all.filter(x => x === r).length, 3);
  }
  const g = newGame(people(2), 'original');
  assert.equal(current(g).coins, 1); assert.equal(g.players.find(p => p !== current(g)).coins, 2);
  assert.throws(() => newGame(people(7), 'original'), /2–6/);
  assert.throws(() => newGame(people(1), 'original'));
});
test('รายได้ เงินช่วยเหลือ และภาษี', () => {
  const g = table(['duke captain', 'contessa contessa', 'assassin assassin']);
  act(g, 'p1', 'income'); assert.equal(byId(g, 'p1').coins, 3); assert.equal(current(g).id, 'p2');
  act(g, 'p2', 'aid'); assert.equal(g.phase, 'block'); pass(g, 'p1'); assert.equal(g.phase, 'block'); pass(g, 'p3'); assert.equal(byId(g, 'p2').coins, 4);
  act(g, 'p3', 'tax'); assert.equal(g.phase, 'challenge'); pass(g, 'p1', 'p2'); assert.equal(byId(g, 'p3').coins, 5); // โกหกแต่ไม่มีใครจับ
});
test('ดยุคกันเงินช่วยเหลือ จับโกหกคนกันได้', () => {
  let g = table(['captain captain', 'duke contessa', 'assassin assassin']);
  act(g, 'p1', 'aid'); apply(g, 'p2', { type: 'block', role: 'duke' }); assert.equal(g.phase, 'cblock');
  assert.ok(waiting(g).some(p => p.id === 'p1') && waiting(g).some(p => p.id === 'p3'));
  pass(g, 'p1', 'p3'); assert.equal(byId(g, 'p1').coins, 2); assert.equal(current(g).id, 'p2');
  g = table(['captain captain', 'contessa contessa', 'assassin assassin']);
  act(g, 'p1', 'aid'); apply(g, 'p2', { type: 'block', role: 'duke' }); apply(g, 'p3', { type: 'doubt' });
  assert.equal(g.phase, 'lose'); assert.equal(g.lose.p, 'p2');
  apply(g, 'p2', { type: 'lose', i: 0 }); assert.equal(byId(g, 'p1').coins, 4); assert.equal(live(byId(g, 'p2')).length, 1);
});
test('จับโกหกถูก: การกระทำเป็นโมฆะ และนักฆ่าได้เหรียญคืน', () => {
  const g = table(['duke captain', 'contessa contessa', 'duke captain'], 3);
  act(g, 'p1', 'kill', 'p2'); assert.equal(byId(g, 'p1').coins, 0);
  apply(g, 'p3', { type: 'doubt' }); assert.equal(g.lose.p, 'p1'); assert.equal(byId(g, 'p1').coins, 3);
  apply(g, 'p1', { type: 'lose', i: 1 }); assert.equal(live(byId(g, 'p2')).length, 2); assert.equal(current(g).id, 'p2');
});
test('จับโกหกผิด: คนจับเสียไพ่ ไพ่ที่พิสูจน์สับคืนกอง แล้วเป้าหมายยังกันได้', () => {
  const g = table(['assassin captain', 'contessa duke', 'duke captain'], 3);
  act(g, 'p1', 'kill', 'p2'); const e = apply(g, 'p3', { type: 'doubt' });
  assert.deepEqual(e.find(x => x.t === 'doubt'), { t: 'doubt', by: 'p3', p: 'p1', role: 'assassin', real: true });
  assert.equal(total(g), 15); apply(g, 'p3', { type: 'lose', i: 0 });
  assert.equal(g.phase, 'block'); assert.deepEqual(waiting(g).map(p => p.id), ['p2']);
  apply(g, 'p2', { type: 'block', role: 'contessa' }); pass(g, 'p1', 'p3');
  assert.equal(live(byId(g, 'p2')).length, 2); assert.equal(byId(g, 'p1').coins, 0); // ถูกกัน เหรียญไม่คืน
});
test('เสียสองใบในตาเดียวจากการลอบสังหาร', () => {
  let g = table(['assassin captain', 'duke duke', 'contessa captain'], 3); // อ้างคอนเทสซาแล้วโดนจับ
  act(g, 'p1', 'kill', 'p2'); apply(g, 'p2', { type: 'block', role: 'contessa' }); assert.equal(g.phase, 'challenge'); pass(g, 'p3');
  assert.equal(g.phase, 'cblock'); apply(g, 'p1', { type: 'doubt' }); apply(g, 'p2', { type: 'lose', i: 0 });
  assert.ok(byId(g, 'p2').out); assert.equal(byId(g, 'p2').coins, 0); assert.equal(byId(g, 'p2').place, 3); assert.equal(current(g).id, 'p3');
  g = table(['assassin captain', 'duke duke', 'contessa captain'], 3); // จับโกหกนักฆ่าตัวจริง แล้วโดนฆ่าซ้ำ
  act(g, 'p1', 'kill', 'p2'); apply(g, 'p2', { type: 'doubt' }); apply(g, 'p2', { type: 'lose', i: 0 }); assert.equal(g.phase, 'block');
  pass(g, 'p2'); assert.ok(byId(g, 'p2').out);
});
test('ขโมยได้เท่าที่มี กันด้วยกัปตันหรือทูต', () => {
  let g = table(['captain duke', 'duke duke', 'contessa contessa']);
  byId(g, 'p2').coins = 1; act(g, 'p1', 'steal', 'p2'); assert.deepEqual(askOf(g, 'p2').stop, ['captain', 'ambassador']); assert.deepEqual(askOf(g, 'p3').stop, []);
  assert.throws(() => apply(g, 'p3', { type: 'block', role: 'captain' }));
  pass(g, 'p2', 'p3'); assert.equal(byId(g, 'p1').coins, 3); assert.equal(byId(g, 'p2').coins, 0);
  g = table(['captain duke', 'ambassador duke', 'contessa contessa']);
  act(g, 'p1', 'steal', 'p2'); apply(g, 'p2', { type: 'block', role: 'ambassador' }); pass(g, 'p3'); apply(g, 'p1', { type: 'doubt' });
  assert.equal(g.lose.p, 'p1'); apply(g, 'p1', { type: 'lose', i: 1 }); assert.equal(byId(g, 'p2').coins, 2); assert.equal(current(g).id, 'p2');
});
test('ทูตแลกไพ่ และห้ามเก็บเกิน', () => {
  const g = table(['ambassador duke', 'captain duke', 'contessa contessa']);
  act(g, 'p1', 'swap'); pass(g, 'p2', 'p3'); assert.equal(g.phase, 'swap'); assert.equal(viewFor(g, 'p1').me.draw.length, 2); assert.equal(viewFor(g, 'p2').me.draw, null);
  const pool = ['ambassador', 'duke', ...g.draw];
  for (const keep of [[0], [0, 1, 2], [0, 0], [0, 9], 'x', undefined]) assert.throws(() => apply(g, 'p1', { type: 'keep', keep }), /เลือกเก็บ/);
  apply(g, 'p1', { type: 'keep', keep: [1, 3] }); assert.deepEqual(byId(g, 'p1').cards.map(c => c.r), [pool[1], pool[3]]); assert.equal(total(g), 15);
});
test('รัฐประหาร: จ่าย 7 กันไม่ได้ ครบ 10 ต้องทำ', () => {
  const g = table(['duke duke', 'contessa captain'], 7);
  assert.throws(() => act(g, 'p1', 'coup'), /เลือกคน/); assert.throws(() => act(g, 'p1', 'coup', 'p1'));
  act(g, 'p1', 'coup', 'p2'); assert.equal(g.phase, 'lose'); assert.equal(byId(g, 'p1').coins, 0); apply(g, 'p2', { type: 'lose', i: 0 });
  byId(g, 'p2').coins = 10; assert.throws(() => act(g, 'p2', 'income'), /ต้องรัฐประหาร/); act(g, 'p2', 'coup', 'p1'); apply(g, 'p1', { type: 'lose', i: 0 });
  assert.throws(() => act(g, 'p1', 'coup', 'p2'), /7/); byId(g, 'p1').coins = 8; act(g, 'p1', 'coup', 'p2');
  assert.equal(g.phase, 'over'); assert.equal(g.winner, 'p1');
});
test('คำสั่งมั่วถูกปฏิเสธโดยสถานะไม่เปลี่ยน', () => {
  const g = table(['duke captain', 'contessa contessa', 'assassin assassin']), was = JSON.stringify({ ...g, hold: 0 });
  for (const [p, a] of [['p2', { type: 'do', a: 'income' }], ['p1', { type: 'do', a: 'toString' }], ['p1', { type: 'do', a: 'kill', to: 'p2' }], ['p1', { type: 'pass' }], ['p1', { type: 'doubt' }], ['p1', { type: 'lose', i: 0 }], ['p1', { type: 'x' }], ['zz', { type: 'pass' }], ['p1', { type: 'steal', to: 'p9' }], ['p1', { type: 'do', a: 'steal', to: 'p9' }]]) assert.throws(() => apply(g, p, a), JSON.stringify(a));
  assert.equal(JSON.stringify({ ...g, hold: 0 }), was);
});
test('มุมมองไม่บอกไพ่คนอื่นและไม่บอกว่าเตรียมกันไว้', () => {
  const g = table(['captain duke', 'ambassador duke', 'contessa contessa']);
  act(g, 'p1', 'steal', 'p2'); apply(g, 'p2', { type: 'block', role: 'captain' });
  const v = viewFor(g, 'p3'); assert.deepEqual(v.players.map(p => p.cards), [[{}, {}], [{}, {}], [{}, {}]]); assert.equal(v.me.pre, null); assert.equal(v.act.pre, undefined);
  assert.equal(viewFor(g, 'p2').me.pre, 'captain'); assert.equal(viewFor(g, 'zz').me, undefined);
  assert.ok(!/ambassador|"duke"/.test(JSON.stringify({ ...v, ask: 0 })));
});
test('ความน่าจะเป็นที่บอทคิด', () => {
  const g = table(['duke duke', 'duke captain', 'contessa contessa']);
  g.players[2].cards[0] = { r: 'duke', up: true };
  assert.equal(odds(g, byId(g, 'p1'), byId(g, 'p2'), 'duke'), 0);
  assert.ok(odds(g, byId(g, 'p1'), byId(g, 'p2'), 'captain') > 0.35);
});
test('บอทเล่นกันเองจนจบทุกจำนวนคน ไพ่ไม่หาย', () => {
  let turns = 0, games = 0;
  for (let n = 2; n <= 6; n++) for (let k = 0; k < 150; k++) {
    let g = newGame(people(n), 'original'), i = 0;
    while (g.phase !== 'over' && i++ < 3000) {
      const w = waiting(g); assert.ok(w.length, g.phase);
      const p = w[Math.floor(Math.random() * w.length)];
      apply(g, p.id, k % 5 ? botAct(g, p.id) : Math.random() < 0.5 ? autoAct(g, p.id) : botAct(g, p.id));
      assert.equal(total(g), 15); assert.ok(g.players.every(x => x.coins >= 0 && x.coins < 14));
      if (i % 40 === 0) g = JSON.parse(JSON.stringify(g)); // บันทึกแล้วเปิดใหม่ได้
    }
    assert.equal(g.phase, 'over'); assert.equal(alive(g).length, 1); assert.equal(g.winner, alive(g)[0].id);
    assert.deepEqual(g.players.map(p => p.place).sort(), Array.from({ length: n }, (_, j) => j + 1));
    turns += g.no; games++;
  }
  console.log('ตาเฉลี่ยต่อเกม', (turns / games).toFixed(1));
});
