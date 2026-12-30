// ไมค์ในห้อง: ใครเปิดได้ เปิดได้กี่คน และเจ้าของห้องปิดไมค์คนอื่นได้
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.window ??= globalThis;
const { HostRoom, MAX_MICS } = await import('../assets/js/room.js');
const wolf = await import('../assets/js/wolf/engine.js');

function party(n) {
  const got = new Map(), room = new HostRoom('เจ้าของ', m => { if (m.t === 'lobby') got.set('host', m); }, { game: 'clash' });
  room.online = true;
  room.net = { peer: { id: 'peer-host' }, peerOf: cid => 'peer-' + cid, close() {}, destroy() {}, send(cid, m) { if (!got.has(cid)) got.set(cid, []); got.get(cid).push(m); } };
  for (let i = 1; i <= n; i++) room.receive(i, { t: 'hello', key: 'key-of-guest-' + i, name: 'เพื่อน' + i });
  return { room, got, mics: () => got.get('host').members.filter(m => m.mic).map(m => m.name), last: (cid, t) => got.get(cid).findLast(m => m.t === t) };
}

test('เปิดไมค์แล้วทุกคนเห็น พร้อมที่อยู่สำหรับต่อสาย', () => {
  const { room, last, mics } = party(3);
  room.receive(2, { t: 'mic', on: true });
  assert.deepEqual(mics(), ['เพื่อน2']);
  const m = last(3, 'lobby').members;
  assert.equal(m.find(x => x.name === 'เพื่อน2').peer, 'peer-2');
  assert.equal(m.find(x => x.name === 'เจ้าของ').peer, 'peer-host');
  room.receive(2, { t: 'mic', on: false });
  assert.deepEqual(mics(), []);
});
test('ไมค์เต็มแล้วคนถัดไปได้คำอธิบาย และเปิดได้เมื่อมีคนปิด', () => {
  const { room, last, mics } = party(MAX_MICS + 1);
  for (let i = 1; i <= MAX_MICS + 1; i++) room.receive(i, { t: 'mic', on: true });
  assert.equal(mics().length, MAX_MICS);
  assert.match(last(MAX_MICS + 1, 'mic').why, /เปิดไมค์พร้อมกันได้/);
  room.receive(1, { t: 'mic', on: false });
  room.receive(MAX_MICS + 1, { t: 'mic', on: true });
  assert.equal(mics().length, MAX_MICS);
});
test('หลุดหรือเข้าใหม่ ไมค์ปิดเสมอ และเจ้าของห้องปิดไมค์คนอื่นได้', () => {
  const { room, last, mics } = party(3);
  for (const i of [1, 2, 3]) room.receive(i, { t: 'mic', on: true });
  room.mic(true);
  room.lost(1);
  assert.equal(mics().length, 3);
  room.receive(9, { t: 'hello', key: 'key-of-guest-1', name: 'เพื่อน1' });
  assert.ok(!mics().includes('เพื่อน1'));
  room.hushMic();
  assert.deepEqual(mics(), ['เจ้าของ']);
  assert.match(last(2, 'mic').why, /เจ้าของห้องปิดไมค์/);
});
test('ห้องเล่นกับบอทไม่มีข้อมูลสายเสียง', async () => {
  let l;
  const room = new HostRoom('ฉัน', m => { if (m.t === 'lobby') l = m; }, { game: 'clash' });
  await room.open(false);
  assert.ok(l.members.every(m => !('peer' in m) && !('mic' in m)));
});
