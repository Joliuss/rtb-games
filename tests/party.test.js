// เกมปริศนาและเกมแตะไว: โจทย์ถูกต้อง เฉลยได้จริง คิดแต้มเป็นธรรม และเล่นจบด้วยบอท
import test from 'node:test';
import assert from 'node:assert/strict';
import { PARTY } from '../assets/js/party/index.js';
import { partyRules, rng } from '../assets/js/party/core.js';
import { solutions, sortable, sorted, pour, pourable, grade } from '../assets/js/party/games/puzzle.js';
import { FLAGS, THINGS } from '../assets/js/party/art.js';
import { blend, closeness } from '../assets/js/party/games/quiz.js';

const P = Object.fromEntries(PARTY.map(p => [p.id, p])), each = fn => { for (const p of PARTY) for (const mode in p.modes) for (let round = 1; round <= 12; round++) fn(p, mode, round, p.make(rng(round * 991 + mode.length), round, mode, 6)); };
const start = (id, n = 3, mode) => { const R = partyRules(P[id]), g = R.newGame(Array.from({ length: n }, (_, i) => ({ id: 'p' + (i + 1), name: 'ก' + i })), mode || R.modes[0], { rounds: 2, bot: 'mid' }); R.step(g); return { R, g, at: (pid, v, t) => { g.t0 = Date.now() - t; return R.apply(g, pid, { type: 'ans', v, t }); } }; };

test('ทุกเกมสร้างโจทย์เดิมจากเมล็ดเดิม และข้อมูลส่งผ่านเน็ตได้', () => each((p, mode, round, a) => {
  const b = p.make(rng(round * 991 + mode.length), round, mode, 6);
  assert.deepEqual(a, b, p.id);
  assert.deepEqual(JSON.parse(JSON.stringify(a)), a, p.id);
  assert.ok(JSON.stringify(a).length < 9000, `${p.id} ใหญ่ไป ${JSON.stringify(a).length}`);
}));
test('เกมตอบข้อเดียว มีคำตอบถูกข้อเดียวเสมอ', () => each((p, mode, round, { q, key }) => {
  if (p.id === 'flags') { assert.equal(new Set(q.list).size, 4); assert.equal(q.list[key], q.a); }
  if (p.id === 'maths') {
    assert.equal(new Set(q.opts).size, 4);
    const val = s => Function(`return ${s.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-')}`)();
    const right = q.opts.filter(o => (q.t.includes('?') ? (([l, r]) => val(l.replace('?', o)) === +r)(q.t.split(' = ')) : val(q.t) === o));
    assert.deepEqual(right, [q.opts[key]], q.t);
  }
  if (p.id === 'match') { const [a, b] = q.sides.map(l => l.map(x => x[0])); assert.deepEqual(a.filter(x => b.includes(x)), [key]); }
  if (p.id === 'count') { assert.equal(q.items.filter(i => i[0] === q.want).length, q.opts[key]); assert.equal(new Set(q.opts).size, q.opts.length); assert.ok(q.opts.length >= 3); }
  if (p.id === 'seek') assert.deepEqual(q.all.map((a, i) => (a[0].join() === q.want.join() ? i : -1)).filter(i => i >= 0), [key]);
  if (p.id === 'odd' && mode === 'crit') assert.notDeepEqual(q.a, q.b);
  if (p.id === 'pairs') { const n = {}; for (const c of q.cells) n[c] = (n[c] || 0) + 1; assert.ok(Object.values(n).every(k => k === 2)); }
}));
test('ปริศนาทุกข้อแก้ได้จริง', () => each((p, mode, round, { q }) => {
  if (p.id === 'sudoku') assert.equal(solutions([...q.g], q.n), 1);
  if (p.id === 'tubes') assert.ok(sortable(q.t, 20000));
  if (p.id === 'slide') { // จำนวนคู่สลับของตารางเลื่อนต้องเป็นแบบที่แก้ได้
    const gap = q.n * q.n - 1, l = q.l.filter(k => k !== gap), inv = l.reduce((n, a, i) => n + l.slice(i + 1).filter(b => b < a).length, 0), row = Math.floor(q.l.indexOf(gap) / q.n);
    assert.equal(q.n % 2 ? inv % 2 : (inv + row + 1) % 2, 0, `${mode} ${round}`);
    assert.ok(q.l.some((c, i) => c !== i));
  }
  if (p.id === 'jigsaw') assert.deepEqual([...q.l].sort((a, b) => a - b), q.l.map((_, i) => i));
}));
test('ย้ายบอลได้เฉพาะสีเดียวกันหรือหลอดว่าง', () => {
  const t = [[0, 1, 1], [0], [], [1, 1, 1]];
  assert.ok(!pourable(t, 0, 1));
  assert.ok(pourable(t, 0, 3));
  assert.equal(pour(t, 0, 3), 1);
  assert.deepEqual(t, [[0, 1], [0], [], [1, 1, 1, 1]]);
  assert.ok(!sorted(t));
});
test('คำใบ้รหัสสีนับสีซ้ำถูกต้อง', () => {
  assert.deepEqual(grade([0, 1, 2, 3], [0, 1, 2, 3]), [4, 0]);
  assert.deepEqual(grade([0, 1, 2, 3], [3, 2, 1, 0]), [0, 4]);
  assert.deepEqual(grade([0, 0, 1, 1], [0, 2, 0, 0]), [1, 1]);
  assert.deepEqual(grade([1, 1, 1, 2], [2, 2, 2, 1]), [0, 2]);
});
test('ผสมสี: สูตรเดิมเหมือนร้อย สีต่างกันมากได้น้อย', () => {
  assert.equal(closeness(blend([2, 1, 0, 1, 0]), blend([2, 1, 0, 1, 0])), 100);
  assert.ok(closeness(blend([1, 0, 0, 0, 0]), blend([0, 0, 1, 0, 0])) < 40);
  for (const c of [[0, 0, 0, 1, 0], [0, 0, 0, 0, 1], [3, 3, 3, 0, 5]]) assert.ok(blend(c).every(k => Number.isInteger(k) && k >= 0 && k <= 255));
});
test('ไม่มีชื่อธงหรือของซ้ำ', () => { for (const l of [FLAGS, THINGS]) assert.equal(new Set(l.map(x => x[0])).size, l.length); assert.equal(new Set(FLAGS.map(f => f[1])).size, FLAGS.length); });

test('ตอบถูกไวกว่าได้มากกว่า ตอบผิดได้ศูนย์ ครบทุกคนแล้วเฉลยทันที', () => {
  const { g, at } = start('flags');
  at('p1', g.key, 1000);
  at('p2', g.key, 6000);
  assert.equal(g.phase, 'play');
  at('p3', (g.key + 1) % 4, 500);
  assert.equal(g.phase, 'show');
  const [a, b, c] = g.players.map(p => p.score);
  assert.ok(a > b && b > 0 && c === 0, [a, b, c].join());
});
test('คำตอบมาก่อนเวลาหรือซ้ำไม่นับ และเฉลยไม่หลุดก่อนจบรอบ', () => {
  const { R, g, at } = start('maths');
  assert.equal(R.viewFor(g, 'p1').key, undefined);
  at('p1', (g.key + 1) % 4, 900);
  at('p1', g.key, 1000);
  assert.equal(g.players[0].ok, false);
  assert.equal(R.viewFor(g, 'p2').me.gain, 0);
  R.step(g);
  assert.equal(R.viewFor(g, 'p2').key, g.key);
  R.step(g);
  assert.equal(R.viewFor(g, 'p1').q, null);
  at('p1', g.key, 100);
  assert.equal(g.players[0].done, false);
});
test('โกงเวลาไม่ได้: เวลาที่อ้างน้อยกว่าจริงเกิน 1.5 วินาทีถูกปรับ', () => {
  const { R, g } = start('flags');
  g.t0 = Date.now() - 9000;
  R.apply(g, 'p1', { type: 'ans', v: g.key, t: 10 });
  assert.ok(g.players[0].t >= 7400);
});
test('รหัสสี: เดาผิดได้คำใบ้และเดาต่อได้ ครบ 8 ครั้งจบ', () => {
  const { R, g, at } = start('code', 2), bad = g.key.map(k => (k + 1) % 6);
  for (let i = 1; i <= 7; i++) { at('p1', bad, i * 1000); assert.equal(g.players[0].notes.length, i); assert.ok(!g.players[0].done); }
  assert.equal(R.viewFor(g, 'p2').me.notes.length, 0);
  at('p1', bad, 9000);
  assert.ok(g.players[0].done && !g.players[0].ok);
  at('p2', g.key, 9000);
  assert.ok(g.players[1].score > 500);
});
test('ชักเย่อคิดเฉลี่ยต่อคน และทีมชนะได้โบนัส', () => {
  const { g, at } = start('tug', 5);
  for (const p of g.players) at(p.id, p.team ? 50 : 40, 11000);
  assert.equal(g.q.win, 1);
  assert.deepEqual(g.players.map(p => p.gain), g.players.map(p => (p.team ? 750 : 280)));
});
test('ค่าประหลาดจากเครื่องอื่นไม่ทำให้พัง', () => {
  for (const p of PARTY) for (const v of [null, 'x', NaN, -5, 1e12, {}, [], [1], ['a', 'b', 'c', 'd']]) {
    const { R, g } = start(p.id, 2);
    R.apply(g, 'p1', { type: 'tick', v });
    R.apply(g, 'p1', { type: 'ans', v, t: 'x' });
    R.step(g);
    assert.ok(g.players.every(q => Number.isFinite(q.score) && q.score >= 0 && q.score <= 1100), `${p.id} ${v}`);
  }
});
test('บอทตอบในเวลาและได้แต้มสมเหตุสมผล ทุกเกม ทุกโหมด', () => each((p, mode, round, { q, key }) => {
  const limit = (typeof p.time === 'function' ? p.time(mode, q) : p.time) * 1000;
  assert.ok(limit > 3000 && limit <= 240000, p.id);
  for (const level of ['easy', 'mid', 'hard']) {
    const b = p.bot(rng(round), q, key, level, mode, limit);
    assert.ok(Number.isFinite(b.t) && b.t > 0, `${p.id} ${mode} ${b.t}`);
    if (p.points) { const s = p.points(b.a, q, limit, mode, b.t, true); assert.ok(s >= 0 && s <= 1000.01, `${p.id} ${s}`); } else assert.equal(typeof p.judge(key, b.a, q).ok, 'boolean');
  }
}));
test('เล่นครบทุกรอบแล้วจบ คนแต้มสูงสุดชนะ คนเข้าใหม่ได้ลงรอบถัดไป', () => {
  for (const p of PARTY) {
    const { R, g } = start(p.id, 3), room = { members: [{ id: 'p1', name: 'ก' }, { id: 'p3', name: 'ค' }, { id: 'p9', name: 'ใหม่' }] };
    const b = p.bot(rng(3), g.q, g.key, 'hard', g.mode, 20000);
    g.t0 = Date.now() - 4000;
    R.apply(g, 'p1', { type: 'ans', v: p.judge ? (Array.isArray(g.key) ? g.key : p.id === 'typing' ? g.q.text : g.key) : p.id === 'stop' ? g.q.goal : p.id === 'react' ? 250 : b.a, t: 4000 });
    R.step(g);
    assert.equal(g.phase, 'show', p.id);
    R.step(g, room);
    assert.deepEqual(g.players.map(x => x.id), ['p1', 'p3', 'p9'], p.id);
    R.step(g, room); R.step(g, room); R.step(g, room);
    assert.equal(g.phase, 'over', p.id);
    assert.deepEqual(g.winners, ['p1'], p.id);
  }
});
