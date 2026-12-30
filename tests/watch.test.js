// โหมดคนดู: คนที่เข้าห้องตอนเล่นไปแล้ว เห็นทุกอย่าง ทำอะไรไม่ได้ และได้เล่นรอบหน้า
import test from 'node:test';
import assert from 'node:assert/strict';
const { RULES } = await import('../assets/js/games.js');
const { HostRoom } = await import('../assets/js/room.js');
const wolf = await import('../assets/js/wolf/engine.js');

const people = n => Array.from({ length: n }, (_, i) => ({ id: 'p' + (i + 1), name: 'คน' + (i + 1), bot: false }));
const start = (id, n) => { const R = RULES[id]; return [R, R.newGame(people(n), R.modes[0], { ...R.defaults, mod: false, host: 'p1' })]; };

test('คนดูเห็นไพ่ลับทุกใบ แต่ผู้เล่นไม่เห็นของคนอื่นและไม่มีข้อมูลเกินมา', () => {
  let [R, g] = start('clash', 4), v = R.viewFor(g, 'ดู');
  assert.ok(v.watch); assert.deepEqual(v.players.map(p => p.hand.length), g.players.map(p => p.hand.length)); assert.deepEqual(v.hand, []);
  v = R.viewFor(g, 'p1'); assert.ok(!('watch' in v)); assert.ok(v.players.every(p => !('hand' in p)));

  [R, g] = start('coup', 4); v = R.viewFor(g, 'ดู');
  assert.ok(v.watch); assert.ok(v.players.every(p => p.cards.length === 2 && p.cards.every(c => c.r)));
  v = R.viewFor(g, 'p1'); assert.ok(!('watch' in v)); assert.ok(v.players.every(p => p.cards.every(c => !c.r)));

  [R, g] = start('pokdeng', 4); for (const p of g.players) if (p.id !== g.dealer) R.apply(g, p.id, { type: 'bet', n: 20 });
  v = R.viewFor(g, 'ดู'); assert.ok(v.watch); assert.ok(v.players.every(p => p.cards?.length === 2 && 'open' in p));
  v = R.viewFor(g, 'p1'); assert.ok(!('watch' in v)); assert.ok(v.players.every(p => !('open' in p)));

  [R, g] = start('wolf', 8); v = R.viewFor(g, 'ดู');
  assert.ok(v.watch); assert.equal(v.players.filter(p => p.role).length, 8);
  v = R.viewFor(g, 'p1'); assert.ok(!('watch' in v));

  [R, g] = start('ships', 2); assert.ok(R.viewFor(g, 'ดู').watch); assert.ok(!('watch' in R.viewFor(g, 'p1')));
  [R, g] = start('ttt', 2); assert.ok(R.open); assert.ok(!('watch' in R.viewFor(g, 'ดู'))); // เกมที่ไม่มีความลับ คนดูคุยได้ตามเดิม
});

test('แวร์วูฟ: คนดูอ่านแชทฝูงและแชทคนตายได้ แต่โน้ตส่วนตัวไม่เห็น และพิมพ์ไม่ได้', () => {
  const [, g] = start('wolf', 8), w = g.players.find(p => ['wolf', 'alpha', 'cub'].includes(p.role)), t = g.players.find(p => p.role === 'villager') || g.players.find(p => p !== w);
  g.phase = 'day';
  assert.ok(wolf.readMsg(g, 'ดู', wolf.say(g, w.id, 'กัดใครดี', true)));
  const n = wolf.say(g, t.id, 'จดไว้', true); assert.equal(n.ch, 'note'); assert.equal(wolf.readMsg(g, 'ดู', n), null);
  t.alive = false; assert.ok(wolf.readMsg(g, 'ดู', wolf.say(g, t.id, 'ฮือ')));
  assert.throws(() => wolf.say(g, 'ดู', 'หมาป่าคือ'), /คนดู/);
});

for (const game of ['clash', 'pokdeng', 'coup', 'wolf', 'ships']) test(`${game}: มาสายได้ดู กดและพิมพ์ไม่ได้ รอบหน้าได้เล่น`, () => {
  const got = [], room = new HostRoom('ต้น', () => {}, { game });
  room.net = { send: (c, m) => got.push(m), close() {}, destroy() {} };
  room.addBots(game === 'ships' ? 1 : 6);
  room.start();
  const n = room.game.players.length;
  room.receive('c', { t: 'hello', key: 'key-of-latecomer', name: 'สาย' });
  const m = room.members.find(x => x.name === 'สาย');
  assert.ok(room.watching(m.id)); assert.equal(room.game.players.length, n);
  assert.ok(got.some(x => x.t === 'game' && x.v.watch), 'ได้มุมมองคนดู');
  const before = JSON.stringify(room.game); got.length = 0;
  for (const a of [{ type: 'draw' }, { type: 'bet', n: 20 }, { type: 'pass' }, { type: 'say', text: 'บอกให้' }, { type: 'mod', do: 'next' }, { type: 'vote', to: 'p1' }]) room.receive('c', { t: 'act', a });
  room.receive('c', { t: 'emote', e: 1 });
  assert.equal(JSON.stringify(room.game), before, 'เกมไม่ขยับ');
  assert.equal(got.filter(x => x.t === 'err').length, 6); assert.ok(!got.some(x => x.t === 'emote'));
  room.toLobby();
  room.start();
  assert.ok(!room.watching(m.id) && room.game.players.some(p => p.id === m.id), 'รอบใหม่ได้ลง');
  room.leave();
});

test('Coup ห้องเกิน 6 คน: เล่นทีละ 6 ที่เหลือดู ผู้ชนะอยู่ต่อ คนรอได้ลง', () => {
  const R = RULES.coup, m = people(8), g = R.newGame(m, 'original', { ...R.defaults }), sat = g.players.map(p => p.id);
  assert.equal(R.max, 30); assert.equal(sat.length, 6);
  g.winner = sat[2]; R.over({ members: m }, g);
  const next = R.newGame(m, 'original', { ...R.defaults }).players.map(p => p.id);
  assert.equal(next.length, 6); assert.ok(next.includes(sat[2])); for (const p of m) if (!sat.includes(p.id)) assert.ok(next.includes(p.id), p.id);
});
