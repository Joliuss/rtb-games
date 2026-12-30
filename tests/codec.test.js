import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, apply, botAction, viewFor, current } from '../assets/js/clash/engine.js';
import { packCards, unpackCards, packPublic, packHand, unpackView } from '../assets/js/clash/codec.js';
import { buildDeck } from '../assets/js/clash/engine.js';

const ps = n => Array.from({ length: n }, (_, i) => ({ id: 'p' + (i + 1), name: 'P' + i }));

test('ย่อการ์ดทุกแบบแล้วได้กลับเหมือนเดิม', () => {
  for (const m of ['classic', 'nomercy']) { const d = buildDeck(m, 5); assert.deepEqual(unpackCards(packCards(d)), d); }
});

for (const mode of ['classic', 'nomercy']) for (const n of [2, 30]) {
  test(`view ที่ประกอบกลับตรงกับของจริงทุกตา และไม่เกินขนาด: ${mode} ${n} คน`, () => {
    let maxPub = 0, maxHands = 0;
    for (let round = 0; round < 6; round++) {
      const s = newGame(ps(n), mode, { stack: round % 2 === 0 });
      for (let i = 0; s.phase !== 'over' && i < 5000; i++) {
        apply(s, current(s).id, botAction(s));
        const pub = JSON.parse(JSON.stringify(packPublic(s, 1234)));
        for (const p of [s.players[0], current(s)]) {
          assert.deepEqual(unpackView(pub, packHand(s, p.id), p.id, id => s.players.find(x => x.id === id).name), viewFor(s, p.id));
        }
        maxPub = Math.max(maxPub, JSON.stringify(pub).length);
        // มือที่เข้ารหัสแล้วของ 6 คนต่อกลุ่ม: +28 ไบต์ แล้ว base64
        for (let g = 0; g < n; g += 6) maxHands = Math.max(maxHands, s.players.slice(g, g + 6).reduce((a, p) => a + Math.ceil((packHand(s, p.id).length + 28) * 4 / 3) + 9, 0));
      }
    }
    assert.ok(maxPub + maxHands < 3900, `${maxPub} + ${maxHands}`);
  });
}

test('ข้อมูลสาธารณะไม่มีไพ่ในมือ', () => {
  const s = newGame(ps(4), 'classic');
  const pub = packPublic(s, 0);
  assert.equal(unpackCards(pub.u).length, 1);
  const spectator = unpackView(pub, null, 'p99', () => '');
  assert.deepEqual([spectator.you, spectator.hand], [null, []]);
});
