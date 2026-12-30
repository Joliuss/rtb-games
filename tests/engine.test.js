import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, apply, buildDeck, botAction, autoAction, viewFor, current, alive } from '../assets/js/clash/engine.js';

function rng(seed) {
  return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
}
const ps = n => Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' + i }));
const C = (() => { let id = 90000; return (c, k) => ({ id: id++, c, k }); })();

/** เกมที่จัดมือเอง: ตาแรกเป็น p0, ใบกลางโต๊ะแดง 5 */
function rig(n, mode, hands, opts) {
  const s = newGame(ps(n), mode, opts, rng(1));
  s.turn = 0; s.discard = [C('r', '5')]; s.color = 'r';
  hands.forEach((h, i) => { s.players[i].hand = h; });
  return s;
}
const play = (s, p, card, extra) => apply(s, p, { type: 'play', id: card.id, ...extra }, rng(2));

test('ขนาดสำรับ', () => {
  assert.equal(buildDeck('classic', 1).length, 108);
  assert.equal(buildDeck('nomercy', 1).length, 168);
});

test('จำกัด 2–30 คน และ 30 คนแจกไพ่ได้ครบ', () => {
  assert.throws(() => newGame(ps(31), 'classic'));
  assert.throws(() => newGame(ps(1), 'classic'));
  for (const m of ['classic', 'nomercy']) {
    const s = newGame(ps(30), m);
    assert.ok(s.players.every(p => p.hand.length === 7));
  }
});

test('ลงการ์ดผิดสีผิดเลข / ผิดตาไม่ได้', () => {
  const bad = C('b', '3'), ok = C('b', '5');
  const s = rig(3, 'classic', [[bad, ok, C('g', '1')]]);
  assert.throws(() => play(s, 'p0', bad));
  assert.throws(() => play(s, 'p1', s.players[1].hand[0]));
  play(s, 'p0', ok);
  assert.equal(s.color, 'b');
  assert.equal(current(s).id, 'p1');
});

test('classic: skip, reverse, +2 ไม่ซ้อน', () => {
  let c = C('r', 'skip');
  let s = rig(4, 'classic', [[c, C('g', '1'), C('g', '2')]]);
  play(s, 'p0', c); assert.equal(current(s).id, 'p2');

  c = C('r', 'rev'); s = rig(4, 'classic', [[c, C('g', '1'), C('g', '2')]]);
  play(s, 'p0', c); assert.equal(current(s).id, 'p3');

  c = C('r', 'rev'); s = rig(2, 'classic', [[c, C('g', '1'), C('g', '2')]]);
  play(s, 'p0', c); assert.equal(current(s).id, 'p0');

  c = C('r', 'd2'); s = rig(4, 'classic', [[c, C('g', '1'), C('g', '2')]]);
  play(s, 'p0', c);
  assert.equal(s.players[1].hand.length, 9);
  assert.equal(current(s).id, 'p2');
});

test('stack: ต้องเท่าหรือสูงกว่า และรับรวมทั้งหมด', () => {
  const a = C('r', 'd4'), lo = C('r', 'd2'), hi = C('w', 'wd6');
  const s = rig(3, 'nomercy', [[a, C('g', '1'), C('g', '2')], [lo, hi, C('g', '3')]]);
  play(s, 'p0', a);
  assert.throws(() => play(s, 'p1', lo));
  play(s, 'p1', hi, { color: 'g' });
  assert.equal(s.pending.n, 10);
  apply(s, 'p2', { type: 'draw' }, rng(3));
  assert.equal(s.players[2].hand.length, 17);
  assert.equal(s.pending, null);
  assert.equal(current(s).id, 'p0');
});

test('ตะโกน RTB และจับคนลืม', () => {
  const c = C('r', '1');
  let s = rig(3, 'classic', [[c, C('g', '1')]]);
  play(s, 'p0', c);
  assert.equal(s.vuln, 'p0');
  apply(s, 'p2', { type: 'catch' });
  assert.equal(s.players[0].hand.length, 3);

  s = rig(3, 'classic', [[c, C('g', '1')]]);
  apply(s, 'p0', { type: 'shout' });
  play(s, 'p0', c);
  assert.equal(s.vuln, null);
  assert.throws(() => apply(s, 'p1', { type: 'catch' }));
});

test('nomercy: 7 สลับมือ, 0 ส่งต่อมือ', () => {
  const seven = C('r', '7'), x = C('g', '1'), y = C('g', '2');
  let s = rig(3, 'nomercy', [[seven, x, y]]);
  const theirs = s.players[2].hand;
  assert.throws(() => play(s, 'p0', seven));
  play(s, 'p0', seven, { target: 'p2' });
  assert.equal(s.players[0].hand, theirs);
  assert.deepEqual(s.players[2].hand, [x, y]);

  const zero = C('r', '0');
  s = rig(3, 'nomercy', [[zero, x, y]]);
  const [, h1, h2] = s.players.map(p => p.hand);
  play(s, 'p0', zero);
  assert.deepEqual(s.players[1].hand, [x, y]);
  assert.equal(s.players[2].hand, h1);
  assert.equal(s.players[0].hand, h2);
});

test('nomercy: ทิ้งทั้งสี, ข้ามทุกคน, รูเล็ตสี', () => {
  const all = C('r', 'all'), g = C('g', '1');
  let s = rig(3, 'nomercy', [[all, C('r', '1'), C('r', 'skip'), g]]);
  play(s, 'p0', all);
  assert.deepEqual(s.players[0].hand, [g]);

  const sa = C('r', 'skipall');
  s = rig(3, 'nomercy', [[sa, g, C('g', '4')]]);
  play(s, 'p0', sa);
  assert.equal(current(s).id, 'p0');

  const ro = C('w', 'roul');
  s = rig(3, 'nomercy', [[ro, g, C('g', '4')]]);
  play(s, 'p0', ro);
  assert.equal(s.phase, 'roulette');
  s.deck.push(C('b', '1'), C('g', '1'), C('w', 'wd6'));
  apply(s, 'p1', { type: 'roulette', color: 'b' });
  assert.equal(s.players[1].hand.length, 10);
  assert.equal(s.color, 'b');
  assert.equal(current(s).id, 'p2');
});

test('nomercy: ครบ 25 ใบตกรอบ เหลือคนเดียวชนะ', () => {
  const c = C('w', 'wd10');
  const s = rig(2, 'nomercy', [[c, C('g', '1'), C('g', '2')], Array.from({ length: 16 }, () => C('y', '1'))]);
  play(s, 'p0', c, { color: 'g' });
  apply(s, 'p1', { type: 'draw' });
  assert.ok(s.players[1].out);
  assert.equal(s.winner, 'p0');
});

test('view ไม่เปิดเผยการ์ดคนอื่น', () => {
  const s = newGame(ps(4), 'classic');
  const v = JSON.stringify({ ...viewFor(s, 'p0'), hand: [], top: [] });
  for (const c of s.players[1].hand) assert.ok(!v.includes(`"id":${c.id},`));
});

for (const mode of ['classic', 'nomercy']) for (const n of [2, 3, 7, 30]) {
  test(`จำลองจนจบ: ${mode} ${n} คน`, () => {
    for (let seed = 1; seed <= 40; seed++) {
      const r = rng(seed * 7919);
      const s = newGame(ps(n), mode, { stack: seed % 2 === 0 }, r);
      let i = 0;
      while (s.phase !== 'over') {
        const p = current(s);
        assert.ok(!p.out);
        apply(s, p.id, r() < 0.05 ? autoAction(s) : botAction(s, r), r);
        if (s.vuln && r() < 0.5) apply(s, alive(s).find(x => x.id !== s.vuln).id, { type: 'catch' }, r);
        const ids = [...s.deck, ...s.discard, ...s.players.flatMap(x => x.hand)].map(c => c.id);
        if (i % 25 === 0) { assert.equal(new Set(ids).size, ids.length); assert.equal(ids.length, s.nextId - 1); }
        assert.ok(++i < 60000, 'เกมไม่จบ');
      }
      assert.ok(s.winner);
    }
  });
}
