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
for (const [mode, bots, opts] of [['classic', 6, {}], ['extreme', 11, {}], ['extreme', 29, { mod: true }], ['extreme', 15, { calm: false, open: false }]]) {
  test(`แวร์วูฟ ${mode} บอท ${bots}${opts.mod ? ' มีกรรมการ' : ''}: คนไม่กดอะไรเลย เกมเดินจนจบ และแชทลับไม่รั่ว`, async () => {
    const { room, log } = await play('wolf', mode, bots, { opts });
    const g = room.game, me = g.players.find(p => p.id === 'p1');
    assert.equal(g.phase, 'over');
    assert.equal(!me, !!opts.mod);
    assert.deepEqual(room.members.filter(m => m.wins).map(m => m.id).sort(), [...g.winners].sort());
    assert.ok(!log.some(m => m.t === 'err'), JSON.stringify(log.find(m => m.t === 'err')));
    const chat = log.filter(m => m.t === 'chat');
    assert.ok(chat.some(m => m.list.some(x => x.sys)) && chat.some(m => m.list.some(x => x.p && x.ch === 'day')));
    assert.ok(chat.at(-1).all, 'จบเกมแล้วต้องได้แชททั้งหมด');
    room.leave(); await flush();
  });
}
test('แวร์วูฟ: กรรมการหยุดเวลา เพิ่มเวลา และข้ามช่วงได้', async () => {
  const { room } = await play('wolf', 'classic', 7, { opts: { mod: true }, max: 1 });
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: Date.now() });
  const g = room.game;
  room.run((await import('../assets/js/wolf/engine.js')).tick);
  assert.equal(g.phase, 'night');
  room.send({ type: 'mod', do: 'pause' });
  mock.timers.tick(300000);
  assert.equal(g.phase, 'night');
  room.send({ type: 'mod', do: 'pause' });
  const d = room.deadline;
  room.send({ type: 'mod', do: 'more' });
  assert.equal(room.deadline - d, 30000);
  room.send({ type: 'mod', do: 'next' });
  assert.notEqual(g.phase, 'night');
  mock.timers.reset();
  room.leave(); await flush();
});

test('แก้ชื่อในล็อบบี้: ทุกคนเห็นชื่อในเกมคู่กับชื่อจริง ชื่อไม่ซ้ำ และระหว่างเล่นแก้ไม่ได้', () => {
  let l;
  const room = new HostRoom('ต้น', m => { if (m.t === 'lobby') l = m; }, { game: 'clash', real: 'สมชาย' });
  room.net = { send() {}, close() {}, destroy() {} };
  room.receive('c', { t: 'hello', key: 'key-of-somebody', name: 'ต้น', real: 'สมหญิง' });
  const see = () => l.members.map(m => `${m.name}/${m.real}`);
  assert.deepEqual(see(), ['ต้น/สมชาย', 'ต้น 2/สมหญิง']);
  room.receive('c', { t: 'name', name: '  เงาดำ\u200b ', real: 'หญิง' });
  assert.deepEqual(see(), ['ต้น/สมชาย', 'เงาดำ/หญิง']);
  room.receive('c', { t: 'name', name: 'ต้น', real: '' });
  assert.deepEqual(see(), ['ต้น/สมชาย', 'ต้น 2/']);
  room.receive('c', { t: 'name', name: '', real: 'x' });
  room.rename('ต้น', 'ชาย');
  assert.deepEqual(see(), ['ต้น/ชาย', 'ต้น 2/']);
  room.start();
  room.receive('c', { t: 'name', name: 'ใหม่', real: '' });
  assert.equal(room.members[1].name, 'ต้น 2');
  room.leave();
});
test('เปลี่ยนเกมในล็อบบี้: คนอยู่ครบ ต้องอ่านวิธีเล่นใหม่เฉพาะเกมที่ยังไม่เคยอ่าน และจำตัวเลือกเดิมไว้', () => {
  const room = new HostRoom('ต้น', () => {}, { game: 'clash', mode: 'nomercy' });
  room.net = { send() {}, close() {}, destroy() {} };
  room.receive('c', { t: 'hello', key: 'key-of-somebody', name: 'เอ' });
  const a = room.members[1];
  room.receive('c', { t: 'ready', g: 'clash' }); room.setOpt('timer', 10); assert.ok(a.ready);
  room.setGame('coup'); assert.equal(room.gameId, 'coup'); assert.equal(room.mode, 'original'); assert.equal(room.members.length, 2);
  assert.ok(!a.ready && room.members[0].ready); assert.notEqual(room.opts.timer, 10);
  room.receive('c', { t: 'ready', g: 'clash' }); assert.ok(!a.ready, 'กดพร้อมของเกมก่อนไม่นับ');
  room.receive('c', { t: 'ready', g: 'coup' }); assert.ok(a.ready);
  room.setGame('ไม่มี'); assert.equal(room.gameId, 'coup');
  room.setGame('clash'); assert.ok(a.ready); assert.equal(room.mode, 'nomercy'); assert.equal(room.opts.timer, 10);
  room.start(); room.setGame('coup'); assert.equal(room.gameId, 'clash', 'กลางเกมเปลี่ยนไม่ได้');
  room.leave();
});
test('จบเกมแล้วโหวตเกมต่อไป: โหวตได้ตอนจบเท่านั้น แตะซ้ำคือยกเลิก เปลี่ยนใจได้ และล้างเมื่อเริ่มเกมใหม่', async () => {
  let l;
  const { room } = await play('clash', 'classic', 2, { opts: { timer: 10 } });
  room.on = m => { if (m.t === 'lobby') l = m; };
  const [me, a] = room.members, want = id => l.members.find(m => m.id === id).want;
  room.setWant(a, 'wolf'); assert.equal(want(a.id), 'wolf');
  room.setWant(a, 'coup'); assert.equal(want(a.id), 'coup');
  room.setWant(a, 'ไม่มี'); assert.equal(want(a.id), 'coup', 'เกมที่ไม่มีจริงไม่นับ');
  room.setWant(a, 'coup'); assert.ok(!want(a.id));
  room.setWant(me, 'coup'); room.toLobby(); assert.ok(!want(me.id));
  room.setWant(me, 'coup'); assert.ok(!want(me.id), 'อยู่ล็อบบี้ไม่ต้องโหวต');
  room.start(); room.setWant(a, 'coup'); assert.ok(!want(a.id), 'กลางเกมโหวตไม่ได้');
  room.leave(); await flush();
});
