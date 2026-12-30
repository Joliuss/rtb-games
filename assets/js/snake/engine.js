// กติกา RTB บันไดงู: ผจญภัย (ทุกคนทอยพร้อมกัน มีคำถาม กล่องของขวัญ ดวล) และต้นตำรับ — ฟังก์ชันล้วน ไม่แตะ DOM
// เหตุการณ์ทุกตัวมี at (มิลลิวินาทีนับจากเริ่ม) และ g.hold บอกว่าเล่าจบเมื่อไร ทุกเครื่องจึงเห็นตรงกัน
import { ask, wrong, KINDS } from './quiz.js';

export const GOAL = 100, MAX = 10, MAX_CARDS = 2, SAFE = 10; // แถวแรกยังไม่มีดวล
export const DEFAULT_OPTS = { flow: 'all', topic: 'mix', timer: 15, dice: 1, bot: 'mid' };
export const GAIN = { right: 5, wrong: 3, bystand: 1, fast: 1, gate: 6, duel: 3, hook: 5 };
export const CARDS = {
  gold: ['เต๋าทอง', 'เลือกแต้มเองได้ 1–6'],
  twin: ['เต๋าคู่', 'ทอยสองลูก เดินตามแต้มรวม'],
  hook: ['ตะขอ', 'ดึงใครก็ได้ถอยหลัง 5 ช่อง'],
  swap: ['สลับที่', 'สลับที่กับคนที่นำหน้าเราถัดไป'],
  shield: ['เกราะ', 'กันงู ตะขอ การสลับ หรือแพ้ดวลให้เอง 1 ครั้ง'],
};
/** กระดานสามแบบ สุ่มใช้ทุกเกม: จาก → ถึง (มากกว่าคือบันได น้อยกว่าคืองู) */
export const LAYOUTS = [
  { 5: 23, 22: 58, 25: 35, 28: 47, 30: 11, 40: 21, 49: 29, 52: 70, 54: 68, 71: 93, 75: 55, 77: 63, 79: 41, 84: 98, 95: 73, 96: 45 },
  { 8: 26, 11: 48, 24: 17, 28: 47, 36: 25, 38: 56, 51: 73, 55: 35, 58: 65, 60: 40, 63: 77, 75: 53, 86: 96, 90: 71, 97: 84, 99: 59 },
  { 8: 26, 19: 40, 23: 3, 28: 50, 30: 11, 34: 46, 45: 25, 52: 70, 55: 84, 64: 38, 71: 89, 79: 42, 80: 61, 82: 98, 94: 53, 95: 86 },
];
/** จุดกลางช่อง หน่วยเป็นช่อง นับจากมุมซ้ายบน (0 = ยังไม่ออกตัว ยืนรอหน้าช่อง 1) */
export const cellOf = n => { const i = Math.max(1, n) - 1, r = Math.floor(i / 10), c = r % 2 ? 9 - (i % 10) : i % 10; return [c + 0.5, 9.5 - r]; };
const range = n => Array.from({ length: n }, (_, i) => i), rnd = n => Math.floor(Math.random() * n), pick = l => l[rnd(l.length)], d6 = () => 1 + rnd(6);
const mix = l => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const near = ([x, y], [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - ax - t * dx, y - ay - t * dy); };

/** ช่องนี้ไม่มีงูหรือบันไดพาดผ่าน */
export const clear = (b, n, gap = 0.72) => Object.entries(LAYOUTS[b]).every(([a, z]) => near(cellOf(n), cellOf(+a), cellOf(z)) > gap);
/** วางช่องคำถาม 14 ช่องกับกล่องของขวัญ 9 ช่อง กระจายทุกแถวเท่าๆ กัน */
export function special(b) {
  const map = {}, rows = range(10).map(r => mix(range(10).map(i => r * 10 + i + 1).filter(n => n > 2 && n < GOAL && clear(b, n)))), used = rows.map(() => 0);
  for (const t of mix([...Array(14).fill('quiz'), ...Array(9).fill('gift')])) {
    const r = mix(range(10)).filter(k => rows[k].length).sort((a, c) => used[a] - used[c])[0];
    if (r === undefined) break;
    map[rows[r].pop()] = t;
    used[r]++;
  }
  return map;
}

const seatOf = (g, pid) => g.players.findIndex(p => p.id === pid);
const alive = g => range(g.players.length);
export const waiting = g => (g.phase === 'over' ? [] : alive(g).filter(i => g.players[i].wait));
export const jumpOf = (g, n) => LAYOUTS[g.b][n];
/** คนที่นำหน้าเราถัดไป ไม่นับคนที่ถึงประตูแล้ว (-1 = ไม่มี) */
export const ahead = (l, i) => l.reduce((b, p, k) => (p.pos > l[i].pos && p.pos < GOAL && (b < 0 || p.pos < l[b].pos) ? k : b), -1);
export const canUse = (g, i, k) => (k === 'swap' ? ahead(g.players, i) >= 0 : k === 'hook' ? g.players.some((p, j) => j !== i && p.pos > 0) : k !== 'shield');
/** เวลาตัดสินใจของช่วงนี้ (วินาที) */
export const limit = g => (g.phase === 'quiz' ? Math.round(g.opts.timer * KINDS[g.quiz.k][3]) : g.phase === 'duel' ? 8 : 15);

export function newGame(members, mode, opts) {
  if (members.length < 2) throw new Error('ต้องมีผู้เล่นอย่างน้อย 2 คน');
  const b = rnd(LAYOUTS.length), party = mode !== 'classic';
  const g = {
    mode, opts: { ...DEFAULT_OPTS, ...opts }, seq: 1, round: 1, b, map: party ? special(b) : {}, phase: 'roll', hold: 900, turn: -1, extra: false,
    players: members.map(({ id, name }) => ({ id, name, pos: 0, cards: [], wait: false, act: null, ok: 0, asked: 0, up: 0, down: 0 })),
    quiz: null, duel: null, used: [], n: 0, winners: null, winner: null,
  };
  if (!party || g.opts.flow === 'turn') g.turn = 0;
  callRoll(g);
  return g;
}

/** ให้คนที่ต้องทอยทอย; คนที่ยืนหน้าประตูแล้วไม่ต้องทอย รอตอบคำถามได้เลย */
function callRoll(g) {
  g.phase = 'roll';
  g.players.forEach((p, i) => { p.act = null; p.wait = p.pos < GOAL && (g.turn < 0 || g.turn === i); });
}
const tape = () => { const ev = []; let T = 0; return { ev, get T() { return T; }, add(e, ms) { ev.push({ ...e, at: Math.round(T) }); T += ms; }, rest(ms) { T += ms; } }; };
const finish = (g, wins) => { g.phase = 'over'; g.winners = wins.map(i => g.players[i].id); g.winner = g.winners[0]; g.players.forEach(p => { p.wait = false; }); };

// ---------- การเคลื่อนที่ ----------
/** เดินหลายคนพร้อมกัน: moves = [[คน, จำนวนก้าว (ลบ = ถอย)]] */
function go(g, t, moves, bounce) {
  const list = [];
  for (const [p, n] of moves) {
    const path = [], me = g.players[p];
    let x = me.pos, up = Math.sign(n);
    for (let i = 0; i < Math.abs(n); i++) {
      if (x + up > GOAL) { if (!bounce) break; up = -1; }
      if (x + up < 0) break;
      x += up;
      path.push(x);
    }
    me.pos = x;
    if (path.length) list.push({ p, path });
  }
  if (!list.length) return;
  const long = Math.max(...list.map(m => m.path.length)), ms = Math.min(170, 1500 / long);
  t.add({ t: 'go', list, ms: Math.round(ms) }, long * ms + 220);
}
/** หยุดที่ตีนบันไดได้ขึ้น หยุดที่หัวงูต้องไหลลง */
function slide(g, t, who) {
  const list = [];
  for (const p of who) {
    const me = g.players[p], to = jumpOf(g, me.pos);
    if (!to) continue;
    const up = to > me.pos, safe = !up && useShield(me);
    list.push({ p, from: me.pos, to: safe ? me.pos : to, up, safe });
    if (!safe) { me.pos = to; me[up ? 'up' : 'down']++; }
  }
  if (list.length) t.add({ t: 'slide', list }, 1250);
}
function useShield(p) { const k = p.cards.indexOf('shield'); if (k < 0) return false; p.cards.splice(k, 1); return true; }

// ---------- หนึ่งรอบ ----------
function rollAll(g) {
  const t = tape(), who = alive(g).filter(i => g.players[i].act), P = g.players, dice = [];
  for (const i of who.filter(k => ['hook', 'swap'].includes(P[k].act.card)).sort((a, b) => P[a].pos - P[b].pos)) {
    const { card, to } = P[i].act, q = card === 'hook' ? to : ahead(P, i);
    if (q < 0 || (card === 'hook' && !P[q].pos)) continue; // ไม่มีเป้าแล้ว การ์ดยังอยู่กับตัว
    P[i].cards.splice(P[i].cards.indexOf(card), 1);
    const safe = useShield(P[q]), was = [P[i].pos, P[q].pos];
    if (!safe) { if (card === 'hook') P[q].pos = Math.max(0, P[q].pos - GAIN.hook); else [P[i].pos, P[q].pos] = [P[q].pos, P[i].pos]; }
    t.add({ t: 'trick', card, p: i, q, safe, was, now: [P[i].pos, P[q].pos] }, 1500);
  }
  const moves = [];
  for (const i of who) {
    const { card, n } = P[i].act, two = card === 'twin' || (g.mode === 'classic' && g.opts.dice === 2), d = card === 'gold' ? [n] : two ? [d6(), d6()] : [d6()];
    if (card === 'gold' || card === 'twin') P[i].cards.splice(P[i].cards.indexOf(card), 1);
    dice.push([i, d, card === 'gold' || card === 'twin' ? card : '']);
    moves.push([i, d.reduce((a, b) => a + b, 0)]);
  }
  t.add({ t: 'dice', list: dice }, g.turn < 0 ? 950 : 1050);
  go(g, t, moves, g.mode === 'classic');
  const landed = who.map(i => [i, P[i].pos]);
  slide(g, t, who);
  if (g.mode === 'classic') {
    const [i, d] = dice[0];
    g.extra = d.length === 2 ? d[0] === d[1] : d[0] === 6;
    if (P[i].pos === GOAL) { finish(g, [i]); t.rest(500); } else next(g);
    return end(g, t);
  }
  const gifts = landed.filter(([i, n]) => g.map[n] === 'gift' && P[i].pos === n).map(([i]) => { const card = giftFor(g, i); if (P[i].cards.length >= MAX_CARDS) P[i].cards.shift(); P[i].cards.push(card); return [i, card]; });
  if (gifts.length) t.add({ t: 'gift', list: gifts }, 1500);
  g.on = landed.filter(([, n]) => g.map[n] === 'quiz').map(([i]) => i);
  // ดวล: มายืนช่องเดียวกันหลังพ้นแถวแรก
  const by = new Map();
  P.forEach((p, i) => { if (p.pos > SAFE && p.pos < GOAL) (by.get(p.pos) || by.set(p.pos, []).get(p.pos)).push(i); });
  const groups = [...by].filter(([, l]) => l.length > 1 && l.some(i => who.includes(i))).map(([at, l]) => ({ at, list: l }));
  if (groups.length) {
    g.phase = 'duel';
    g.duel = { groups };
    P.forEach((p, i) => { p.act = null; p.wait = groups.some(x => x.list.includes(i)); });
    return end(g, t);
  }
  toQuiz(g);
  return end(g, t);
}
/** คนรั้งท้ายมีลุ้นการ์ดแรงกว่า */
function giftFor(g, i) {
  const back = g.players.filter(p => p.pos > g.players[i].pos).length / Math.max(1, g.players.length - 1);
  return pick(back < 0.34 ? ['shield', 'shield', 'twin', 'gold'] : back < 0.67 ? ['shield', 'twin', 'gold', 'hook', 'swap'] : ['twin', 'gold', 'hook', 'hook', 'swap', 'swap']);
}
function toQuiz(g) {
  g.duel = null;
  const gate = alive(g).filter(i => g.players[i].pos === GOAL), on = (g.on || []).filter(i => g.map[g.players[i].pos] === 'quiz');
  g.on = null;
  if (!gate.length && !on.length) return next(g);
  const { id, ...q } = ask(g.opts.topic, new Set(g.used));
  g.used.push(id);
  if (g.used.length > 60) g.used.shift();
  g.phase = 'quiz';
  g.quiz = { ...q, on, gate };
  g.players.forEach(p => { p.act = null; p.wait = true; });
}
function next(g) {
  g.quiz = g.duel = null;
  if (g.turn < 0) g.round++; else if (!g.extra) { g.turn = (g.turn + 1) % g.players.length; if (!g.turn) g.round++; }
  g.extra = false;
  callRoll(g);
  if (!waiting(g).length) toQuiz(g); // ทุกคนที่ต้องทอยยืนหน้าประตูแล้ว
}
function end(g, t) { g.seq++; g.hold = t.T + (g.phase === 'over' ? 700 : 150); return t.ev; }

function duelAll(g) {
  const t = tape(), P = g.players, lost = [];
  const groups = g.duel.groups.map(({ at, list }) => {
    const signs = list.map(i => P[i].act.sign), kinds = [...new Set(signs)];
    const weak = kinds.length === 2 ? ((kinds[0] + 1) % 3 === kinds[1] ? kinds[0] : kinds[1]) : -1; // 0 ค้อน แพ้ 1 กระดาษ แพ้ 2 กรรไกร แพ้ 0
    return { at, list: list.map((i, k) => { const lose = signs[k] === weak, safe = lose && useShield(P[i]); if (lose && !safe) lost.push(i); return [i, signs[k], lose, safe]; }) };
  });
  t.add({ t: 'duel', groups }, 2300);
  go(g, t, lost.map(i => [i, -GAIN.duel]));
  slide(g, t, lost);
  toQuiz(g);
  return end(g, t);
}
function quizAll(g) {
  const t = tape(), P = g.players, { k, q, key, on, gate } = g.quiz;
  const right = alive(g).filter(i => P[i].act.a === key).sort((a, b) => P[a].act.n - P[b].act.n), fast = right[0] ?? -1, moves = [];
  P.forEach((p, i) => {
    const ok = right.includes(i);
    p.asked++;
    if (ok) p.ok++;
    if (gate.includes(i)) { if (!ok) moves.push([i, -GAIN.gate]); return; }
    const n = (ok ? (on.includes(i) ? GAIN.right : GAIN.bystand) : on.includes(i) ? -GAIN.wrong : 0) + (i === fast ? GAIN.fast : 0);
    if (n) moves.push([i, n]);
  });
  const win = right.find(i => gate.includes(i)) ?? -1;
  t.add({ t: 'answer', k, q, key, on, gate, list: P.map((p, i) => [i, p.act.a]), fast, win }, 3100);
  if (win >= 0) { finish(g, [win]); g.quiz = null; return end(g, t); }
  go(g, t, moves);
  slide(g, t, moves.map(m => m[0]));
  next(g);
  return end(g, t);
}

/** ใช้การกระทำของผู้เล่น; คืนเหตุการณ์เมื่อครบทุกคน */
export function apply(g, pid, a) {
  if (g.phase === 'over') throw new Error('เกมจบแล้ว');
  const i = seatOf(g, pid), p = g.players[i];
  if (!p) throw new Error('รอบนี้คุณเป็นคนดู');
  if (!p.wait) throw new Error('รอคนอื่นก่อน');
  if (g.phase === 'roll') {
    if (a.type !== 'roll') throw new Error('ทอยเต๋าก่อน');
    const act = { card: '' };
    if (a.card) {
      if (!p.cards.includes(a.card) || !canUse(g, i, a.card)) throw new Error('ใช้การ์ดนี้ตอนนี้ไม่ได้');
      act.card = a.card;
      if (a.card === 'gold') { if (!(Number.isInteger(a.n) && a.n > 0 && a.n < 7)) throw new Error('เลือกแต้ม 1–6'); act.n = a.n; }
      if (a.card === 'hook') { if (!g.players[a.to]?.pos || a.to === i) throw new Error('เลือกคนที่จะดึง'); act.to = a.to; }
    }
    p.act = act;
  } else if (g.phase === 'duel') {
    if (a.type !== 'sign' || ![0, 1, 2].includes(a.v)) throw new Error('เลือกค้อน กระดาษ หรือกรรไกร');
    p.act = { sign: a.v };
  } else {
    if (a.type !== 'ans' || !Number.isInteger(a.v)) throw new Error('เลือกคำตอบ');
    p.act = { a: a.v, n: g.n++ };
  }
  p.wait = false;
  if (waiting(g).length) { g.hold = Math.min(g.hold, 0); return []; }
  return g.phase === 'roll' ? rollAll(g) : g.phase === 'duel' ? duelAll(g) : quizAll(g);
}

// ---------- บอท ----------
export const autoAct = (g, pid) => (g.phase === 'roll' ? { type: 'roll' } : g.phase === 'duel' ? { type: 'sign', v: rnd(3) } : { type: 'ans', v: -1 });
const SKILL = { easy: 0.4, mid: 0.62, hard: 0.86 };
export function botAct(g, pid) {
  const i = seatOf(g, pid), p = g.players[i], lv = g.opts.bot;
  if (g.phase === 'duel') return { type: 'sign', v: rnd(3) };
  if (g.phase === 'quiz') return { type: 'ans', v: Math.random() < SKILL[lv] ? g.quiz.key : wrong(g.quiz) };
  const lead = g.players.reduce((b, q, k) => (k !== i && (b < 0 || q.pos > g.players[b].pos) ? k : b), -1), gap = g.players[lead].pos - p.pos, eager = lv === 'easy' ? 0.3 : 0.75;
  for (const c of p.cards) {
    if (!canUse(g, i, c) || Math.random() > eager) continue;
    if (c === 'gold') {
      const worth = n => { const x = Math.min(GOAL, p.pos + n), to = jumpOf(g, x); return to ? to - p.pos : n + (x === GOAL ? 20 : g.map[x] === 'gift' ? 3 : g.map[x] === 'quiz' ? 2 : 0); };
      const n = range(6).map(k => k + 1).sort((a, b) => worth(b) - worth(a))[0];
      if (worth(n) > 6) return { type: 'roll', card: 'gold', n };
    }
    if (c === 'twin') return { type: 'roll', card: 'twin' };
    if (c === 'hook' && (gap > 4 || g.players[lead].pos > 80)) return { type: 'roll', card: 'hook', to: lead };
    if (c === 'swap' && g.players[ahead(g.players, i)].pos - p.pos >= 7) return { type: 'roll', card: 'swap' };
  }
  return { type: 'roll' };
}

/** สิ่งที่แต่ละคนเห็น: กระดานเปิดหมด ยกเว้นเฉลยกับสิ่งที่คนอื่นเลือกไว้ */
export function viewFor(g, pid) {
  const me = seatOf(g, pid), { quiz, used, n, on, ...rest } = g;
  return { ...rest, you: pid, me, limit: g.phase === 'over' ? 0 : limit(g), quiz: quiz && { k: quiz.k, q: quiz.q, on: quiz.on, gate: quiz.gate }, players: g.players.map((p, i) => ({ ...p, act: i === me ? p.act : null })) };
}
