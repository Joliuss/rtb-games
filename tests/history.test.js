// ประวัติการเล่น และเลขเวอร์ชันของเว็บ
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const { makeRecord, remember, records, clearRecords, when, tally } = await import('../assets/js/history.js');
const { build } = await import('../tools/version.mjs');

const G = { id: 'clash', name: 'RTB Clash', modes: { classic: { name: 'Classic' } } };
const v = (o = {}) => ({ mode: 'classic', you: 'p2', winner: 'p1', ...o });
const x = { title: 'ต้น &amp; เอ ชนะ<small class="bd-why">เพราะเก่ง</small>', rows: [['p1', 'ต้น & เอ', '<b>ชนะ</b>'], ['p2', 'ฟ้า', 'เหลือ 3 ใบ']] };

test('จดผลเกมครบ: ใครชนะ เราคือใคร ชื่อจริง และไม่มีแท็กหลุดมา', () => {
  const r = makeRecord(G, v(), x, [{ id: 'p1', name: 'ต้น & เอ', real: 'สมชาย' }, { id: 'p2', name: 'ฟ้า', real: 'ฟ้า' }], 1000);
  assert.deepEqual(r, { t: 1000, g: 'clash', n: 'RTB Clash', m: 'Classic', head: 'ต้น & เอ', win: 0, in: 1, rows: [['ต้น & เอ', 'สมชาย', 'ชนะ', 1, 0], ['ฟ้า', '', 'เหลือ 3 ใบ', 0, 1]] });
  assert.equal(makeRecord(G, v({ winner: 'p2' }), x).win, 1);
  const team = makeRecord(G, v({ winners: ['p1', 'p2'] }), { ...x, title: 'หมู่บ้านชนะ คุณชนะด้วย' });
  assert.equal(team.head, 'หมู่บ้านชนะ');
  assert.equal(team.win, 1);
  const watch = makeRecord(G, v({ you: 'mod', winner: null }), { ...x, title: 'เสมอกัน' });
  assert.deepEqual([watch.in, watch.win, watch.head], [0, 0, 'เสมอกัน']);
});
test('รีเฟรชหน้าสรุปไม่จดซ้ำ แต่ชนะแบบเดิมสองรอบติดนับสองครั้ง และเก็บแค่ 80 รอบ', () => {
  clearRecords();
  const r = t => makeRecord(G, v({ winner: 'p2' }), x, [], t);
  remember(r(1), true);
  remember(r(2), false);
  assert.equal(records().length, 1);
  remember(r(3), true);
  assert.equal(records().length, 2);
  assert.deepEqual(tally(records()), { played: 2, won: 2, top: 'RTB Clash' });
  for (let i = 0; i < 90; i++) remember(r(10 + i), true);
  assert.equal(records().length, 80);
  assert.equal(records()[0].t, 99);
  clearRecords();
  assert.deepEqual(records(), []);
});
test('เวลาอ่านง่าย', () => {
  const now = new Date(2026, 11, 30, 20, 0).getTime();
  assert.equal(when(new Date(2026, 11, 30, 9, 5).getTime(), now), 'วันนี้ 09:05');
  assert.equal(when(new Date(2026, 11, 29, 23, 59).getTime(), now), 'เมื่อวาน 23:59');
  assert.match(when(new Date(2026, 11, 1, 8, 0).getTime(), now), /^1 .*08:00$/);
});
test('เลขเวอร์ชันตรงกับไฟล์จริง (ถ้าไม่ผ่านให้รัน npm run version)', () => {
  const { js, json } = build();
  assert.equal(readFileSync(new URL('../assets/js/version.js', import.meta.url), 'utf8'), js);
  assert.equal(readFileSync(new URL('../version.json', import.meta.url), 'utf8'), json);
});
