// ห้องกับบอทล้วน เดินเวลาเอง: ทั้งสองเกมต้องเล่นจนจบได้โดยไม่ค้าง
import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
globalThis.window ??= globalThis;
const { HostRoom, savedHost } = await import('../assets/js/room.js');

const flush = () => new Promise(r => setImmediate(r));
async function play(game, mode, bots, { opts = {}, human, until = r => r.game?.phase === 'over', max = 40000 } = {}) {
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: Date.now() });
  const log = [];
  const room = new HostRoom('ฉัน', m => { log.push(m); human?.(room, m); }, { game, mode });
  await room.open(false);
  room.addBots(bots);
  for (const k in opts) room.setOpt(k, opts[k]);
  room.start();
  for (let i = 0; i < max && !until(room); i++) mock.timers.tick(100);
  mock.timers.reset();
  return { room, log };
}
for (const [game, mode] of [['clash', 'classic'], ['clash', 'nomercy'], ['pokdeng', 'house'], ['pokdeng', 'rotate']]) {
  test(`${game} ${mode}: คนไม่กดอะไรเลย เกมเดินจนจบ`, async () => {
    const { room, log } = await play(game, mode, 4, { opts: { timer: 10 } });
    assert.equal(room.game.phase, 'over');
    assert.equal(room.members.reduce((n, m) => n + m.wins, 0), 1);
    assert.ok(!log.some(m => m.t === 'err'), JSON.stringify(log.find(m => m.t === 'err')));
    room.leave(); await flush();
  });
}
test('ป๊อกเด้ง: เล่นคนเดียวกับเจ้ามือ RTB และกดไปต่อแล้วไม่ต้องรอเวลา', async () => {
  let shows = 0;
  const human = (room, m) => {
    if (m.t !== 'game') return;
    const me = m.v.players.find(p => p.id === m.v.you), s = m.v.seq;
    if (m.v.phase === 'bet' && !me.done) setTimeout(() => room.send({ type: 'bet', n: 100, s }), 50);
    if (m.v.phase === 'draw' && !me.done) setTimeout(() => room.send({ type: 'stay', s }), 50);
    if (m.v.phase === 'show' && !me.done) { shows++; setTimeout(() => room.send({ type: 'next', s }), 50); }
  };
  const t0 = Date.now();
  const { room, log } = await play('pokdeng', 'house', 0, { opts: { rounds: 5 }, human, max: 500 });
  assert.equal(room.game.phase, 'over', `ต้องจบใน 50 วินาที (${Date.now() - t0})`);
  assert.equal(shows, 5);
  assert.ok(!log.some(m => m.t === 'err'));
  assert.equal(room.game.players[1].chips + room.game.players[0].chips, 1000);
  room.leave();
});
test('ป๊อกเด้ง: คำสั่งพร้อมกันหลายคนถูกรวบส่ง และเกมกู้คืนจากที่บันทึกไว้ได้', async () => {
  const { room, log } = await play('pokdeng', 'rotate', 29, { opts: { timer: 10 }, until: r => r.game?.phase === 'show' });
  const views = log.filter(m => m.t === 'game').length;
  assert.ok(views < 60, `ส่งสถานะ ${views} ครั้งต่อหนึ่งตา`);
  const saved = savedHost();
  assert.equal(saved.data.gameId, 'pokdeng');
  const again = [];
  const r2 = new HostRoom('', m => again.push(m), { saved });
  await r2.open(false);
  assert.equal(again.at(-1).v.phase, 'show');
  assert.equal(again.find(m => m.t === 'lobby').game, 'pokdeng');
  room.leave(); r2.leave();
});
