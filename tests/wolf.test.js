import test from 'node:test';
import assert from 'node:assert/strict';
import { ROLES, WOLVES, recommend, problem, balance, countRoles } from '../assets/js/wolf/roles.js';
import { newGame, tick, apply, botAct, viewFor, waitsFor, alive, byId, ask, say, readMsg, readLog, remember, isWolf, DEFAULT_OPTS } from '../assets/js/wolf/engine.js';

const people = n => Array.from({ length: n }, (_, i) => ({ id: 'p' + (i + 1), name: 'คน' + (i + 1) }));
/** วงที่กำหนดบทบาทเอง */
function table(roles, opts = {}) {
  const set = {}; for (const r of roles) if (r !== 'villager') set[r] = (set[r] || 0) + 1;
  const g = newGame(people(roles.length), 'extreme', { ...DEFAULT_OPTS, calm: false, roles: set });
  g.players.forEach((p, i) => { p.role = p.was = roles[i]; delete p.heal; delete p.poison; if (roles[i] === 'witch') Object.assign(p, { heal: true, poison: true }); });
  Object.assign(g.opts, opts);
  tick(g);
  return g;
}
const act = (g, pid, ...to) => apply(g, pid, { type: 'act', to });
const night = g => { tick(g); if (g.phase === 'witch') tick(g); };
const run = g => { let i = 0; while (g.phase !== 'over' && i++ < 400) { for (const p of g.players) if (waitsFor(g, p.id)) apply(g, p.id, botAct(g, p.id)); tick(g); } return i; };

test('ชุดแนะนำใช้ได้จริงทุกจำนวนคน', () => {
  for (const mode of ['classic', 'extreme']) for (let n = 5; n <= 30; n++) {
    const set = recommend(n, mode);
    assert.equal(problem(set, n), '', `${mode} ${n}`);
    for (const [r, k] of Object.entries(set)) assert.ok(k <= (ROLES[r].max || 99), r);
    assert.ok(Math.abs(balance(set, n)) <= 15, `${mode} ${n} สมดุล ${balance(set, n)}`);
  }
});
test('ชุดที่เลือกผิดถูกปฏิเสธพร้อมเหตุผล', () => {
  assert.match(problem({ seer: 1 }, 6), /หมาป่า/);
  assert.match(problem({ wolf: 3 }, 6), /เยอะ/);
  assert.match(problem({ wolf: 1, seer: 1, doctor: 1, witch: 1, hunter: 1, prince: 1 }, 5), /บทบาท/);
  assert.throws(() => newGame(people(4), 'classic', DEFAULT_OPTS));
});
test('บอทเล่นจบทุกขนาดวง และมีผู้ชนะถูกต้อง', () => {
  for (const mode of ['classic', 'extreme']) for (let n = 5; n <= 30; n++) for (let k = 0; k < 12; k++) {
    const g = newGame(people(n), mode, DEFAULT_OPTS);
    assert.ok(run(g) < 400, `${mode} ${n} ไม่จบ`);
    assert.ok(g.win);
    if (g.win === 'w') assert.ok(alive(g).some(isWolf) && g.winners.length);
    if (g.win === 'v') assert.ok(!alive(g).some(isWolf));
  }
});
test('หมอป้องกันได้ และป้องกันซ้ำคนเดิมไม่ได้', () => {
  const g = table(['wolf', 'doctor', 'seer', 'villager', 'villager', 'villager']);
  act(g, 'p1', 'p3'); act(g, 'p2', 'p3'); night(g);
  assert.deepEqual(g.deaths, []); assert.ok(byId(g, 'p3').alive);
  tick(g); tick(g); tick(g); tick(g); assert.equal(g.phase, 'night');
  assert.throws(() => act(g, 'p2', 'p3'));
});
test('แม่มดชุบและวางยา ใช้ได้อย่างละครั้ง', () => {
  const g = table(['wolf', 'witch', 'seer', 'villager', 'villager', 'villager', 'villager']);
  act(g, 'p1', 'p3'); tick(g); assert.equal(g.phase, 'witch');
  assert.deepEqual(viewFor(g, 'p2').brew.prey, ['p3']); assert.equal(viewFor(g, 'p3').brew, undefined);
  apply(g, 'p2', { type: 'brew', heal: 'p3', poison: 'p4' }); tick(g);
  assert.deepEqual(g.deaths, ['p4']);
  tick(g); tick(g); tick(g); tick(g); act(g, 'p1', 'p5'); tick(g);
  assert.equal(g.night.busy, false); assert.throws(() => apply(g, 'p2', { type: 'brew', heal: 'p5' }));
});
test('นายพรานตายแล้วได้ยิง คู่รักตายตามกัน', () => {
  const g = table(['wolf', 'cupid', 'hunter', 'villager', 'villager', 'villager', 'villager', 'villager']);
  act(g, 'p2', 'p3', 'p4'); act(g, 'p1', 'p3'); night(g);
  assert.deepEqual(g.deaths.sort(), ['p3', 'p4']);
  tick(g); assert.equal(g.phase, 'shoot'); assert.ok(waitsFor(g, 'p3'));
  apply(g, 'p3', { type: 'shoot', to: 'p1' }); assert.equal(g.phase, 'bang'); tick(g);
  assert.equal(g.win, 'v');
});
test('คู่รักคนละฝั่งเหลือสองคน คู่รักชนะ', () => {
  const g = table(['wolf', 'cupid', 'villager', 'villager', 'villager']);
  act(g, 'p2', 'p1', 'p3'); act(g, 'p1', 'p2'); night(g); // ถ้าฝูงไม่เลือก เกมจะสุ่มเหยื่อ อาจโดนคู่รัก
  for (const id of ['p2', 'p4', 'p5']) byId(g, id).alive = false;
  tick(g); assert.equal(g.win, 'love'); assert.deepEqual(g.winners.sort(), ['p1', 'p3']);
});
test('คำสาป จ่าฝูง ผู้เฒ่า และลูกหมาป่า', () => {
  let g = table(['wolf', 'cursed', 'seer', 'villager', 'villager', 'villager']);
  act(g, 'p1', 'p2'); night(g); assert.equal(byId(g, 'p2').role, 'wolf'); assert.equal(viewFor(g, 'p2').me.was, 'cursed'); assert.deepEqual(g.deaths, []);
  g = table(['alpha', 'villager', 'seer', 'villager', 'villager', 'villager']);
  apply(g, 'p1', { type: 'act', to: ['p3'], turn: true }); night(g); assert.equal(byId(g, 'p3').role, 'wolf'); assert.equal(ask({ ...g, day: 2, phase: 'night' }, byId(g, 'p1')).turn, false);
  g = table(['wolf', 'elder', 'seer', 'villager', 'villager', 'villager']);
  act(g, 'p1', 'p2'); night(g); assert.ok(byId(g, 'p2').alive); tick(g); tick(g); tick(g); tick(g); act(g, 'p1', 'p2'); night(g); assert.ok(!byId(g, 'p2').alive);
  g = table(['wolf', 'cub', 'seer', 'villager', 'villager', 'villager', 'villager', 'villager']);
  night(g); tick(g); tick(g); assert.equal(g.phase, 'vote');
  for (const p of alive(g)) if (p.id !== 'p2') apply(g, p.id, { type: 'vote', to: 'p2' });
  tick(g); tick(g); assert.equal(g.phase, 'night'); assert.equal(ask(g, byId(g, 'p1')).n, 2);
});
test('ตัวตลก เจ้าชาย ฆาตกร คนเป่าปี่', () => {
  const vote = (g, to) => { night(g); tick(g); tick(g); for (const p of alive(g)) if (p.id !== to) apply(g, p.id, { type: 'vote', to }); tick(g); };
  let g = table(['wolf', 'jester', 'seer', 'villager', 'villager', 'villager', 'villager']); byId(g, 'p2').role = 'jester'; act(g, 'p1', 'p7'); vote(g, 'p2'); tick(g);
  assert.equal(g.win, 'jester'); assert.deepEqual(g.winners, ['p2']);
  g = table(['wolf', 'prince', 'seer', 'villager', 'villager', 'villager', 'villager']); act(g, 'p1', 'p7'); vote(g, 'p2');
  assert.ok(g.lynch.spared && byId(g, 'p2').alive); assert.equal(viewFor(g, 'p3').players[1].role, 'prince');
  g = table(['wolf', 'killer', 'seer', 'villager', 'villager', 'villager']); act(g, 'p1', 'p2'); act(g, 'p2', 'p3'); night(g); assert.ok(byId(g, 'p2').alive); assert.deepEqual(g.deaths, ['p3']);
  g = table(['wolf', 'piper', 'villager', 'villager', 'villager']); act(g, 'p1', 'p5'); act(g, 'p2', 'p1', 'p3'); night(g); tick(g); assert.notEqual(g.phase, 'over'); byId(g, 'p4').charm = true; tick(g); tick(g); tick(g); assert.equal(g.win, 'piper');
});
test('ผลส่องถูกต้อง และเลือกใหม่ไม่ได้', () => {
  const g = table(['wolf', 'seer', 'lycan', 'minion', 'detective', 'villager', 'villager']);
  act(g, 'p2', 'p1'); assert.equal(byId(g, 'p2').info[0].r, true); assert.throws(() => act(g, 'p2', 'p3'));
  act(g, 'p5', 'p1', 'p4'); assert.equal(byId(g, 'p5').info[0].r, true);
});
test('ข้อมูลลับไม่รั่วในมุมมองของคนอื่น', () => {
  const g = table(['wolf', 'cub', 'seer', 'minion', 'mason', 'mason', 'girl', 'medium', 'villager', 'witch']);
  act(g, 'p1', 'p9'); act(g, 'p2', 'p9'); act(g, 'p3', 'p1');
  const roles = id => viewFor(g, id).players.filter(p => p.role).map(p => p.id).join();
  assert.equal(roles('p9'), 'p9'); assert.equal(roles('p1'), 'p1,p2'); assert.equal(roles('p4'), 'p1,p2,p4'); assert.equal(roles('p5'), 'p5,p6');
  const v = JSON.stringify(viewFor(g, 'p9')); for (const w of ['"bite"', '"see"', '"prey"', 'heat']) assert.ok(!v.includes(w), w);
  assert.ok(viewFor(g, 'p1').players[1].pick); assert.ok(!viewFor(g, 'p3').players[0].pick); assert.equal(viewFor(g, 'zz').players.filter(p => p.role).length, 0);
  const m = say(g, 'p1', 'กัด p9'); assert.equal(m.ch, 'wolf');
  assert.ok(readMsg(g, 'p2', m)); assert.equal(readMsg(g, 'p7', m).p, '?'); for (const id of ['p3', 'p4', 'p8', 'p9', 'zz']) assert.equal(readMsg(g, id, m), null, id);
  const note = say(g, 'p9', 'จด'); assert.equal(note.ch, 'note'); assert.equal(readMsg(g, 'p1', note), null);
  byId(g, 'p9').alive = false; const d = say(g, 'p9', 'ฮือ'); assert.equal(d.ch, 'dead'); assert.ok(readMsg(g, 'p8', d)); assert.equal(readMsg(g, 'p1', d), null);
});
test('กรรมการเห็นทุกอย่างแต่ไม่ได้เล่น', () => {
  const g = newGame(people(7), 'classic', { ...DEFAULT_OPTS, mod: true, host: 'p1' });
  assert.equal(g.players.length, 6); assert.ok(viewFor(g, 'p1').isMod); assert.equal(viewFor(g, 'p1').players.filter(p => p.role).length, 6);
  assert.throws(() => apply(g, 'p1', { type: 'ok' })); assert.equal(say(g, 'p1', 'สวัสดี').ch, 'mod');
});
test('แม่เฒ่าปิดปาก: พิมพ์ไม่ได้หนึ่งวัน', () => {
  const g = table(['wolf', 'silencer', 'seer', 'villager', 'villager', 'villager']); act(g, 'p2', 'p4'); act(g, 'p1', 'p6'); night(g); tick(g);
  assert.throws(() => say(g, 'p4', 'ฮัลโหล')); assert.ok(say(g, 'p5', 'x')); tick(g); tick(g); tick(g); assert.equal(g.phase, 'night'); assert.ok(say(g, 'p4', 'โน้ต'));
});
test('แชทฝูงใช้ได้ทั้งกลางวันกลางคืน และคนอื่นไม่เห็น', () => {
  const g = table(['wolf', 'cub', 'seer', 'minion', 'girl', 'medium', 'villager', 'witch']);
  g.phase = 'day'; // ข้ามคืนไปตรงๆ ให้ทุกคนยังอยู่ครบ (ถ้าไม่เลือกเหยื่อ เกมจะสุ่มให้)
  assert.equal(say(g, 'p1', 'สวัสดีครับ').ch, 'day');
  const m = say(g, 'p1', 'โหวต p3 กัน', true); assert.equal(m.ch, 'wolf');
  assert.ok(readMsg(g, 'p2', m)); for (const id of ['p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'zz']) { assert.equal(readMsg(g, id, m), null, id); assert.ok(!JSON.stringify(readLog(g, id)).includes('โหวต p3'), id); }
  assert.equal(say(g, 'p7', 'แอบส่ง', true).ch, 'note'); // คนที่ไม่ใช่หมาป่าส่งช่องลับ ได้แค่โน้ตของตัวเอง
  byId(g, 'p1').mute = true; assert.throws(() => say(g, 'p1', 'x')); assert.equal(say(g, 'p1', 'คุยกับฝูงได้', true).ch, 'wolf');
  byId(g, 'p2').alive = false; assert.equal(say(g, 'p2', 'ตายแล้ว', true).ch, 'dead');
});
test('เล่นอีกครั้งแจกบทใหม่ เลี่ยงคนเดิมแต่ไม่ถึงกับเป็นไปไม่ได้', () => {
  const N = 1500, count = (n, fair) => {
    let past = {}, prev = null, wolfAgain = 0, wolfAll = 0, sameRole = 0, special = 0; const total = {};
    for (let k = 0; k < N; k++) {
      const g = newGame(people(n), 'extreme', { ...DEFAULT_OPTS }, fair ? past : {});
      past = remember(g, past);
      assert.equal(g.players.length, n); assert.equal(Object.values(past)[0].length, Math.min(2, k + 1));
      const now = Object.fromEntries(g.players.map(p => [p.id, p.role]));
      for (const p of g.players) {
        if (isWolf(p)) total[p.id] = (total[p.id] || 0) + 1;
        if (!prev) continue;
        if (WOLVES.includes(prev[p.id])) { wolfAll++; if (isWolf(p)) wolfAgain++; }
        if (prev[p.id] !== 'villager') { special++; if (prev[p.id] === p.role) sameRole++; }
      }
      prev = now;
    }
    return { wolf: wolfAgain / wolfAll, role: sameRole / special, spread: Object.values(total) };
  };
  for (const n of [5, 8, 12]) {
    const plain = count(n, false), fair = count(n, true);
    assert.ok(fair.wolf < plain.wolf * 0.6, `${n}: ${fair.wolf} / ${plain.wolf}`); assert.ok(fair.wolf > 0.01, `${n}: ยังเป็นหมาป่าซ้ำได้ ${fair.wolf}`);
    assert.ok(fair.role < plain.role * 0.6, `${n}: ${fair.role} / ${plain.role}`);
    const avg = fair.spread.reduce((a, b) => a + b, 0) / n; assert.ok(fair.spread.every(x => Math.abs(x - avg) < avg * 0.3), 'ทุกคนได้เป็นหมาป่าพอๆ กัน ' + fair.spread);
    if (process.env.SHOW) console.log(n, plain.wolf.toFixed(3), fair.wolf.toFixed(3), plain.role.toFixed(3), fair.role.toFixed(3), fair.spread.join());
  }
});
