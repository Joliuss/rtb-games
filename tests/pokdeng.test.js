import test from 'node:test';
import assert from 'node:assert/strict';
import { read, versus, newGame, apply, tick, waiting, botAction, autoAction, viewFor, buildDeck, dealerOf, ranking, HOUSE } from '../assets/js/pokdeng/engine.js';
import { packPublic, packHand, unpackView } from '../assets/js/pokdeng/codec.js';

function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; }; }
const ps = n => Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' + i }));
const h = s => s.split(' ');
const is = (s, kind, pts, deng) => { const r = read(h(s)); assert.deepEqual([r.kind, r.pts, r.deng], [kind, pts, deng], s); };

test('นับแต้มและเด้ง', () => {
  is('9s 9h', 'pok', 8, 2); is('Ks 9h', 'pok', 9, 1); is('4s 4s', 'pok', 8, 2); is('7d 2d', 'pok', 9, 2);
  is('Ts Kh', 'point', 0, 1); is('Ks Kh', 'point', 0, 2); is('8h 7c', 'point', 5, 1); is('As 3s', 'point', 4, 2);
  is('2s 3s 4h', 'straight', 9, 3); is('2s 9s 7s', 'point', 8, 3); is('5s 5h 9c', 'point', 9, 1);
  is('7s 7h 7c', 'tong', 1, 5); is('Js Jh Jc', 'tong', 0, 5); is('5h 6h 7h', 'sflush', 8, 5);
  is('Js Jh Kc', 'yellow', 0, 3); is('Js Qh Kc', 'straight', 0, 3); is('Js Qs Ks', 'sflush', 0, 5);
  is('Js Js Ks', 'yellow', 0, 3);
});
test('ไพ่เรียงที่มี A', () => {
  is('As 2h 3c', 'straight', 6, 3); is('Qs Kh Ac', 'straight', 1, 3); is('Ks Ah 2c', 'point', 3, 1);
  assert.ok(versus(h('Qs Kh Ac'), h('Js Qh Kc')) > 0);
  assert.ok(versus(h('As 2h 3c'), h('2s 3h 4c')) < 0);
});
test('ลำดับไพ่จากใหญ่ไปเล็ก', () => {
  const order = ['Ks 9h', '9s 9h', 'As Ah Ac', '2s 2h 2c', '5h 6h 7h', 'Qs Kh Ac', 'As 2h 3c', 'Js Jh Kc', '2h 2c 5d', 'Ts Kh'].map(h);
  for (let i = 0; i < order.length; i++) for (let j = i + 1; j < order.length; j++) {
    assert.ok(versus(order[i], order[j]) > 0, `${order[i]} > ${order[j]}`);
    assert.ok(versus(order[j], order[i]) < 0);
  }
});
test('ชนะคูณเด้งเรา แพ้คูณเด้งเจ้ามือ แต้มเท่ากันเสมอแม้เด้งต่างกัน', () => {
  assert.equal(versus(h('4s 3s'), h('5s Th')), 2);
  assert.equal(versus(h('5s Th'), h('4s 3s')), -2);
  assert.equal(versus(h('4s 3s'), h('7s Th')), 0);
  assert.equal(versus(h('Js Jh Kc'), h('Qs Qh Kc')), 0);
  assert.equal(versus(h('8s Th'), h('7s 7h 7c')), 1);
});

const deal = (s, hands) => { // จัดไพ่เองหลังแจก
  for (const p of s.players) if (s.phase === 'bet' && p.id !== s.dealer) apply(s, p.id, { type: 'bet', n: 100 }, rng(3));
  s.players.forEach((p, i) => { p.hand = h(hands[i]); });
};
test('หนึ่งตาครบวงจรกับเจ้ามือ RTB', () => {
  const s = newGame(ps(3), 'house');
  assert.equal(s.dealer, HOUSE);
  deal(s, ['5s Th', '8s Th', '2s Th', '4s 3s']);
  assert.equal(s.phase, 'deal');
  assert.throws(() => apply(s, 'p1', { type: 'draw' }));
  tick(s);
  assert.equal(s.phase, 'draw');
  assert.deepEqual(waiting(s).map(p => p.id), ['p1', 'p2']); // p0 ป๊อกแล้ว
  assert.throws(() => apply(s, 'p0', { type: 'draw' }));
  s.deck.push('9h');
  apply(s, 'p1', { type: 'draw' });
  assert.throws(() => apply(s, 'p1', { type: 'draw' }), 'จั่วได้ใบเดียว');
  apply(s, 'p2', { type: 'stay' });
  assert.equal(s.phase, 'dealer');
  apply(s, HOUSE, { type: 'stay' });
  assert.equal(s.phase, 'show');
  assert.deepEqual(s.players.map(p => p.delta), [-200, 100, -100, 200]);
  assert.deepEqual(s.players.slice(1).map(p => p.chips), [1100, 900, 1200]);
  tick(s);
  assert.deepEqual([s.phase, s.round, s.players[1].hand.length], ['bet', 2, 0]);
});
test('เจ้ามือป๊อก เปิดทันที ไม่มีใครได้จั่ว', () => {
  const s = newGame(ps(2), 'house');
  deal(s, ['9s Th', '8s Th', '2s 2h']);
  tick(s);
  assert.equal(s.phase, 'show');
  assert.deepEqual(s.players.map(p => p.delta), [200, -100, -100]);
});
test('ทุกขาป๊อก ข้ามไปเปิดไพ่เลย', () => {
  const s = newGame(ps(1), 'house');
  deal(s, ['5s Th', '8s Th']);
  tick(s);
  assert.equal(s.phase, 'show');
});
test('เดิมพันนอกช่วงหรือซ้ำไม่ได้ และเจ้ามือไม่ต้องลง', () => {
  const s = newGame(ps(3), 'rotate', {}, () => 0);
  assert.equal(s.dealer, 'p0');
  assert.throws(() => apply(s, 'p0', { type: 'bet', n: 100 }));
  for (const n of [0, 5, 15, 510, -10, 10.5, '100', NaN, undefined]) assert.throws(() => apply(s, 'p1', { type: 'bet', n }));
  apply(s, 'p1', { type: 'bet', n: 500 });
  assert.throws(() => apply(s, 'p1', { type: 'bet', n: 10 }));
  assert.throws(() => apply(s, 'zz', { type: 'bet', n: 10 }));
});
test('เวียนเจ้ามือ คนเข้าใหม่ได้เล่นตาถัดไป คนออกหายไป', () => {
  const s = newGame(ps(3), 'rotate', {}, () => 0);
  const go = m => { deal(s, s.players.map(() => '9s Th')); tick(s); tick(s, m); };
  go(ps(4));
  assert.deepEqual([s.dealer, s.players.length, s.players[3].chips], ['p1', 4, 1000]);
  go(ps(4).filter(p => p.id !== 'p2')); // เจ้ามือคนถัดไปออกพอดี
  assert.deepEqual([s.dealer, s.players.map(p => p.id).join()], ['p3', 'p0,p1,p3']);
  go(ps(1));
  assert.equal(s.phase, 'over');
});
test('สำรับพอสำหรับทุกจำนวนคน', () => {
  for (let n = 2; n <= 31; n++) assert.ok(buildDeck(n).length >= n * 3);
  assert.throws(() => newGame(ps(31), 'house'));
  assert.throws(() => newGame(ps(1), 'rotate'));
});
test('มุมมองผู้เล่นไม่มีไพ่ของคนอื่นก่อนเปิด ยกเว้นป๊อก', () => {
  const s = newGame(ps(3), 'house');
  deal(s, ['5s Th', '8s Th', '2s Th', '4s 3s']);
  assert.ok(viewFor(s, 'p1').players.every(p => p.cards === null), 'ระหว่างแจกยังไม่เปิด');
  tick(s);
  const v = viewFor(s, 'p1');
  assert.deepEqual(v.players.map(p => p.cards && p.cards.join()), [null, '8s,Th', null, null]);
  assert.deepEqual(v.hand, ['2s', 'Th']);
  assert.ok(!('deck' in v));
});
test('บอทเล่นจนจบได้ทุกโหมด ชิปรวมคงที่ และ codec ให้ view ตรงกับต้นฉบับ', () => {
  for (const [mode, n, seed] of [['house', 1, 1], ['house', 30, 2], ['rotate', 2, 3], ['rotate', 30, 4], ['rotate', 7, 5]]) {
    const r = rng(seed), s = newGame(ps(n), mode, { rounds: 20 }, r);
    let guard = 0;
    while (s.phase !== 'over' && guard++ < 5000) {
      const w = waiting(s)[0];
      if (w) apply(s, w.id, r() < 0.2 ? autoAction(s, w.id) : botAction(s, w.id, r), r); else tick(s, undefined, r);
      assert.equal(s.players.reduce((a, p) => a + p.chips, 0), n * 1000);
      for (const id of ['p0', null]) {
        const pub = JSON.parse(JSON.stringify(packPublic(s, 1234.5)));
        const v = viewFor(s, id);
        if (!id) { delete v.watch; for (const p of v.players) { if (!p.open) p.cards = null; delete p.open; } } // ข้อมูลเพิ่มสำหรับคนดูไม่อยู่ใน codec
        assert.deepEqual(unpackView(pub, packHand(s, id), id, x => 'P' + x.slice(1)), v);
        assert.ok(JSON.stringify(pub).length < 1500);
      }
    }
    assert.equal(s.phase, 'over');
    assert.equal(s.round, 20);
    assert.equal(s.winner, ranking(s)[0].id);
    assert.ok(s.winner !== HOUSE && dealerOf(s));
  }
});
