// ข้อความยาวต้องแบ่งส่งได้ ไม่งั้นคนรับหลุดจากห้อง
import test from 'node:test';
import assert from 'node:assert/strict';
import { split, joiner } from '../assets/js/net.js';

const bytes = x => new TextEncoder().encode(JSON.stringify(x)).byteLength;
const LIMIT = 16300; // chunkedMTU ของ PeerJS

test('ข้อความสั้นส่งตรงๆ ข้อความยาวแบ่งท่อนไม่เกินเพดาน แล้วต่อกลับได้เหมือนเดิม', () => {
  const small = { t: 'ping' };
  assert.deepEqual(split(small), [small]);
  for (const text of ['ก็'.repeat(80), 'a"\\'.repeat(53), '😂'.repeat(80), 'ก😂"'.repeat(40)]) {
    const big = { t: 'chat', all: true, list: Array.from({ length: 130 }, (_, i) => ({ i, p: 'p1', ch: 'day', text: text.slice(i % 3) })) };
    assert.ok(bytes(big) > LIMIT);
    const parts = split(big), got = [], feed = joiner(m => got.push(m));
    assert.ok(parts.length > 1);
    for (const x of parts) { assert.ok(bytes(x) < LIMIT, `${bytes(x)}`); feed(JSON.parse(JSON.stringify(x))); }
    assert.deepEqual(got, [big]);
  }
});
test('ท่อนที่ขาดหรือปลอมถูกทิ้ง และข้อความถัดไปยังใช้ได้', () => {
  const big = { t: 'x', s: 'ข'.repeat(12000) }, parts = split(big), got = [], feed = joiner(m => got.push(m));
  feed(parts[0]); feed(parts[2]); // ท่อนกลางหาย
  feed({ t: 'ping' });
  feed({ t: '~', i: 0, n: 1, s: '{พัง' });
  feed({ t: '~', i: 0, n: 1e9, s: 'x' });
  for (const x of parts) feed(x);
  assert.deepEqual(got, [{ t: 'ping' }, big]);
});
