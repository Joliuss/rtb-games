import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.window ??= globalThis;
const { onlyEmoji } = await import('../assets/js/emoji.js');

test('ข้อความที่มีแต่อีโมจิเท่านั้นที่แสดงตัวใหญ่', () => {
  for (const t of ['😂', '😂😂 ❤️', '⚰️', '👍🏽', '🐺']) assert.ok(onlyEmoji(t), t);
  for (const t of ['555', '1', '#', '', ' ', '😂ฮา', '😂😂😂😂😂😂😂']) assert.ok(!onlyEmoji(t), t);
});
