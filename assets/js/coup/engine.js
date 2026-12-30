// กติกา Coup ต้นตำรับ 2–6 คน: ไพ่ 15 ใบ ตัวละคร 5 แบบ แบบละ 3 ใบ (ไม่แตะ DOM ทดสอบด้วย node ได้)
// ลำดับหนึ่งตา: turn → challenge (จับโกหกคนทำ) → block (กัน) → cblock (จับโกหกคนกัน) → ผล → ตาถัดไป
// ใครเสียไพ่จะเข้าช่วง lose แล้วเดินต่อตาม g.lose.then
export const ROLES = {
  duke: { name: 'ดยุค', en: 'DUKE', does: 'เก็บภาษี รับ 3 เหรียญ', stops: 'กันเงินช่วยเหลือ' },
  assassin: { name: 'นักฆ่า', en: 'ASSASSIN', does: 'จ่าย 3 เหรียญ ลอบสังหารไพ่คนอื่น 1 ใบ', stops: '' },
  captain: { name: 'กัปตัน', en: 'CAPTAIN', does: 'ขโมยคนอื่น 2 เหรียญ', stops: 'กันการขโมย' },
  ambassador: { name: 'ทูต', en: 'AMBASSADOR', does: 'จั่ว 2 ใบ เลือกเก็บ แล้วคืน 2 ใบ', stops: 'กันการขโมย' },
  contessa: { name: 'คอนเทสซา', en: 'CONTESSA', does: '', stops: 'กันการลอบสังหาร' },
};
export const ACTS = {
  income: { name: 'รับรายได้', gain: 1 },
  aid: { name: 'ขอเงินช่วยเหลือ', gain: 2, stop: ['duke'] },
  coup: { name: 'รัฐประหาร', cost: 7, aim: true },
  tax: { name: 'เก็บภาษี', role: 'duke', gain: 3 },
  steal: { name: 'ขโมยเหรียญ', role: 'captain', aim: true, stop: ['captain', 'ambassador'] },
  kill: { name: 'ลอบสังหาร', role: 'assassin', cost: 3, aim: true, stop: ['contessa'] },
  swap: { name: 'แลกไพ่', role: 'ambassador' },
};
export const DEFAULT_OPTS = { timer: 40, react: 15 };
export const MAX = 6, MUST_COUP = 10;
/** เวลาที่หน้าจอใช้เล่นฉากจับโกหก (ms) — บอทและนาฬิการอให้จบก่อน */
export const SHOWDOWN = 2600;

const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const byId = (g, id) => g.players.find(p => p.id === id);
export const live = p => p.cards.filter(c => !c.up);
export const alive = g => g.players.filter(p => !p.out);
export const current = g => g.players[g.turn];

let ev = [];
const say = (g, text) => { g.log.push(text); if (g.log.length > 40) g.log.shift(); };
const who = (g, id) => byId(g, id).name;

export function newGame(members, mode, opts = {}) {
  if (members.length < 2 || members.length > MAX) throw new Error(`Coup เล่นได้ 2–${MAX} คน`);
  const deck = shuffle(Object.keys(ROLES).flatMap(r => [r, r, r]));
  const g = {
    mode, opts: { ...DEFAULT_OPTS, ...opts }, seq: 1, no: 1, phase: 'turn', deck, log: [], ok: [], act: null, block: null, lose: null, draw: null, hold: 1600, winner: null,
    players: members.map(m => ({ id: m.id, name: m.name, coins: 2, cards: [{ r: deck.pop() }, { r: deck.pop() }], out: false, place: 0, said: {} })),
    turn: Math.floor(Math.random() * members.length),
  };
  if (members.length === 2) current(g).coins = 1; // สองคน คนเริ่มได้เหรียญเดียว
  return g;
}

/** ใครต้องตัดสินใจตอนนี้ */
export function waiting(g) {
  switch (g.phase) {
    case 'turn': case 'swap': return [current(g)];
    case 'lose': return [byId(g, g.lose.p)];
    case 'challenge': return alive(g).filter(p => p.id !== g.act.by && !g.ok.includes(p.id));
    case 'block': return (g.act.to ? [byId(g, g.act.to)] : alive(g).filter(p => p.id !== g.act.by)).filter(p => !g.ok.includes(p.id));
    case 'cblock': return alive(g).filter(p => p.id !== g.block.by && !g.ok.includes(p.id));
    default: return [];
  }
}
/** ปุ่มที่คนนี้กดได้ตอนนี้ */
export function askOf(g, pid) {
  const p = byId(g, pid);
  if (!p || !waiting(g).includes(p)) return null;
  if (g.phase === 'challenge') return { k: 'challenge', stop: g.act.to === pid ? ACTS[g.act.a].stop || [] : [] };
  if (g.phase === 'block') return { k: 'block', stop: ACTS[g.act.a].stop };
  return { k: g.phase };
}

// ---------- เดินช่วง ----------
function enter(g, phase) { g.phase = phase; g.ok = []; g.seq++; }
function next(g) {
  if (alive(g).length < 2) return finish(g);
  do g.turn = (g.turn + 1) % g.players.length; while (current(g).out);
  Object.assign(g, { act: null, block: null, lose: null, draw: null, no: g.no + 1 });
  enter(g, 'turn');
  ev.push({ t: 'turn', p: current(g).id });
}
function finish(g) {
  const w = alive(g)[0];
  w.place = 1;
  g.winner = w.id;
  Object.assign(g, { lose: null, draw: null });
  enter(g, 'over');
  say(g, `${w.name} ชนะ`);
  ev.push({ t: 'over', p: w.id });
}
function pay(g, p, n, from) { p.coins += n; ev.push({ t: 'coins', p: p.id, n, from }); }

function flip(g, p, card, why) {
  card.up = true;
  const out = !live(p).length;
  ev.push({ t: 'lose', p: p.id, i: p.cards.indexOf(card), role: card.r, why, out });
  say(g, `${p.name} เสีย${ROLES[card.r].name}${out ? ' และออกจากเกม' : ''}`);
  g.hold += 900;
  if (out) { p.out = true; p.coins = 0; p.place = alive(g).length + 1; }
}
/** ให้ p เสียไพ่หนึ่งใบ แล้วค่อยเดินต่อที่ then */
function lose(g, p, why, then) {
  if (p.out) return go(g, then);
  const left = live(p);
  if (left.length === 1) { flip(g, p, left[0], why); return go(g, then); }
  g.lose = { p: p.id, why, then };
  enter(g, 'lose');
}
function go(g, then) {
  g.lose = null;
  if (alive(g).length < 2) return finish(g);
  if (then === 'next') return next(g);
  if (then === 'proved') return afterClaim(g, true);
  if (then === 'stopped') return stopped(g);
  return resolve(g);
}
/** ไม่มีใครจับโกหกได้แล้ว ถึงคิวกัน */
function afterClaim(g, again) {
  const { act } = g, stop = ACTS[act.a].stop, t = act.to && byId(g, act.to);
  if (!stop) return resolve(g);
  if (t.out) return next(g);
  if (act.pre) return setBlock(g, t, act.pre);
  // เป้าหมายกดปล่อยผ่านไปแล้วทั้งที่เห็นปุ่มกัน จึงไม่ถามซ้ำ ยกเว้นเพิ่งมีการจับโกหกพลาด
  if (again) return enter(g, 'block');
  return resolve(g);
}
function setBlock(g, p, role) {
  g.block = { by: p.id, role };
  p.said[role] = (p.said[role] || 0) + 1;
  say(g, `${p.name} กันด้วย${ROLES[role].name}`);
  ev.push({ t: 'block', p: p.id, role });
  g.hold += 500;
  enter(g, 'cblock');
}
function stopped(g) {
  say(g, `${ACTS[g.act.a].name}ถูกกัน`);
  ev.push({ t: 'stopped', p: g.act.by, by: g.block.by, a: g.act.a });
  g.hold += 700;
  next(g);
}
function resolve(g) {
  const { act } = g, A = ACTS[act.a], me = byId(g, act.by), t = act.to && byId(g, act.to);
  if (A.gain) { pay(g, me, A.gain); g.hold += 400; return next(g); }
  if (act.a === 'swap') {
    g.draw = [g.deck.pop(), g.deck.pop()];
    ev.push({ t: 'draw', p: me.id });
    return enter(g, 'swap');
  }
  if (!t || t.out) return next(g);
  if (act.a === 'steal') {
    const n = Math.min(2, t.coins);
    t.coins -= n;
    say(g, `${me.name} ขโมย ${n} เหรียญจาก ${t.name}`);
    if (n) pay(g, me, n, t.id);
    g.hold += 500;
    return next(g);
  }
  ev.push({ t: 'hit', a: act.a, p: me.id, to: t.id });
  g.hold += 700;
  lose(g, t, act.a, 'next');
}

// ---------- คำสั่ง ----------
export function apply(g, pid, a) {
  ev = [];
  g.hold = 0;
  const p = byId(g, pid);
  if (g.phase === 'over') throw new Error('เกมจบแล้ว');
  if (!p || !waiting(g).includes(p)) throw new Error('ยังไม่ถึงคิวคุณ');
  const ask = askOf(g, pid), no = () => { throw new Error('ทำแบบนั้นตอนนี้ไม่ได้'); };

  if (a.type === 'do') {
    if (g.phase !== 'turn') no();
    const A = Object.hasOwn(ACTS, a.a) && ACTS[a.a];
    if (!A) no();
    if (p.coins >= MUST_COUP && a.a !== 'coup') throw new Error(`มีครบ ${MUST_COUP} เหรียญ ต้องรัฐประหาร`);
    if (p.coins < (A.cost || 0)) throw new Error(`ต้องมี ${A.cost} เหรียญ`);
    const t = A.aim && byId(g, a.to);
    if (A.aim && (!t || t.out || t === p)) throw new Error('เลือกคนที่จะโดนก่อน');
    g.act = { a: a.a, by: pid, to: t ? t.id : null, role: A.role || null };
    if (A.cost) p.coins -= A.cost;
    if (A.role) p.said[A.role] = (p.said[A.role] || 0) + 1;
    say(g, `${p.name} ${A.name}${t ? ` ${t.name}` : ''}${A.role ? ` อ้างว่าเป็น${ROLES[A.role].name}` : ''}`);
    ev.push({ t: 'act', p: pid, a: a.a, to: g.act.to, role: g.act.role, cost: A.cost || 0 });
    g.hold += 500;
    if (A.role) enter(g, 'challenge');
    else if (A.stop) enter(g, 'block');
    else resolve(g);
    return ev;
  }
  if (a.type === 'doubt') {
    if (g.phase !== 'challenge' && g.phase !== 'cblock') no();
    const first = g.phase === 'challenge', role = first ? g.act.role : g.block.role, c = byId(g, first ? g.act.by : g.block.by);
    const card = live(c).find(x => x.r === role);
    say(g, `${p.name} จับโกหก ${c.name} ${card ? `แต่${ROLES[role].name}เป็นของจริง` : 'และจับได้'}`);
    ev.push({ t: 'doubt', by: pid, p: c.id, role, real: !!card });
    g.hold += SHOWDOWN;
    c.said = card ? { ...c.said, [role]: 0 } : {};
    if (card) { // ไพ่ที่พิสูจน์แล้วสับคืนกอง จั่วใบใหม่
      g.deck.push(card.r);
      shuffle(g.deck);
      card.r = g.deck.pop();
      lose(g, p, 'wrong', first ? 'proved' : 'stopped');
    } else {
      const { cost } = ACTS[g.act.a];
      if (first && cost) pay(g, c, cost); // โกหกแล้วโดนจับ การกระทำเป็นโมฆะ ได้เหรียญคืน
      lose(g, c, 'lie', first ? 'next' : 'resolve');
    }
    return ev;
  }
  if (a.type === 'block') {
    if (!ask.stop?.includes(a.role)) no();
    if (g.phase === 'challenge') { g.act.pre = a.role; g.ok.push(pid); if (!waiting(g).length) afterClaim(g); } // กันไว้ก่อน รอดูว่ามีใครจับโกหกไหม
    else setBlock(g, p, a.role);
    return ev;
  }
  if (a.type === 'pass') {
    if (!['challenge', 'block', 'cblock'].includes(g.phase)) no();
    g.ok.push(pid);
    if (waiting(g).length) return ev;
    if (g.phase === 'challenge') afterClaim(g);
    else if (g.phase === 'cblock') stopped(g);
    else resolve(g);
    return ev;
  }
  if (a.type === 'lose') {
    const card = g.phase === 'lose' && p.cards[a.i];
    if (!card || card.up) no();
    const { why, then } = g.lose;
    flip(g, p, card, why);
    go(g, then);
    return ev;
  }
  if (a.type === 'keep') {
    if (g.phase !== 'swap') no();
    const mine = live(p), pool = [...mine.map(c => c.r), ...g.draw], keep = [...new Set(Array.isArray(a.keep) ? a.keep : [])];
    if (keep.length !== mine.length || !keep.every(i => Number.isInteger(i) && i >= 0 && i < pool.length)) throw new Error(`เลือกเก็บ ${mine.length} ใบ`);
    mine.forEach((c, k) => { c.r = pool[keep[k]]; });
    g.deck.push(...pool.filter((_, i) => !keep.includes(i)));
    shuffle(g.deck);
    p.said = {};
    say(g, `${p.name} แลกไพ่แล้ว`);
    ev.push({ t: 'swapped', p: pid });
    g.hold += 600;
    next(g);
    return ev;
  }
  return no();
}

// ---------- มุมมองของแต่ละคน ----------
export function viewFor(g, pid) {
  const me = byId(g, pid), over = g.phase === 'over', now = waiting(g);
  return {
    mode: g.mode, phase: g.phase, seq: g.seq, no: g.no, opts: g.opts, you: me ? pid : null, ...(!me && { watch: !over }), turn: current(g).id, deck: g.deck.length, winner: g.winner,
    players: g.players.map(p => ({
      id: p.id, name: p.name, coins: p.coins, out: p.out, place: p.place, ok: g.ok.includes(p.id), wait: now.includes(p),
      cards: p.cards.map(c => (c.up || over || !me ? { r: c.r, up: !!c.up } : {})), // คนดูเห็นไพ่ทุกคน
      ...(!me && g.phase === 'swap' && current(g) === p && { draw: g.draw }),
    })),
    act: g.act && { a: g.act.a, by: g.act.by, to: g.act.to, role: g.act.role },
    block: g.block, lose: g.lose && { p: g.lose.p, why: g.lose.why },
    me: me && { cards: me.cards.map(c => ({ r: c.r, up: !!c.up })), draw: g.phase === 'swap' && current(g) === me ? g.draw : null, pre: g.act?.to === pid ? g.act.pre || null : null },
    ask: askOf(g, pid), log: g.log.slice(-24),
  };
}

// ---------- บอท ----------
const WORTH = { duke: 5, captain: 4, assassin: 4, contessa: 3.4, ambassador: 2.4 };
const pick = list => list[Math.floor(Math.random() * list.length)];
const holds = (p, r) => live(p).some(c => c.r === r);
/** โอกาสที่ t มีไพ่ r เท่าที่ p มองเห็น */
export function odds(g, p, t, r) {
  const seen = g.players.flatMap(x => x.cards.filter(c => c.up || x === p)).map(c => c.r);
  const left = 3 - seen.filter(x => x === r).length, all = 15 - seen.length;
  if (!left) return 0;
  let miss = 1;
  for (let i = 0; i < live(t).length; i++) miss *= Math.max(0, all - left - i) / (all - i);
  const base = 1 - miss;
  return base + (1 - base) * Math.min(0.35, 0.14 * (t.said[r] || 0));
}
const worst = p => { // ใบที่ทิ้งแล้วเสียดายน้อยสุด
  const mine = p.cards.map((c, i) => ({ c, i })).filter(x => !x.c.up), w = x => WORTH[x.c.r] - (mine.some(y => y !== x && y.c.r === x.c.r) ? 2.5 : 0);
  return mine.sort((a, b) => w(a) - w(b))[0].i;
};
const best = (pool, n) => {
  const left = pool.map((r, i) => ({ r, i })), out = [];
  while (out.length < n) {
    left.sort((a, b) => (WORTH[b.r] - (out.some(o => o.r === b.r) ? 2.5 : 0)) - (WORTH[a.r] - (out.some(o => o.r === a.r) ? 2.5 : 0)));
    out.push(left.shift());
  }
  return out.map(o => o.i);
};
function target(g, p, a) {
  const list = alive(g).filter(x => x !== p), s = x => live(x).length * 3 + x.coins * (a === 'steal' ? 1 : 0.6) + Math.random() * 3 - (a === 'steal' && x.coins < 2 ? 9 : 0);
  return list.map(x => [x, s(x)]).sort((x, y) => y[1] - x[1])[0][0];
}
function botTurn(g, p) {
  const c = p.coins;
  if (c >= MUST_COUP || (c >= 7 && Math.random() < 0.85)) return { type: 'do', a: 'coup', to: target(g, p, 'coup').id };
  const gone = r => g.players.flatMap(x => x.cards).filter(x => x.up && x.r === r).length + live(p).filter(x => x.r === r).length;
  const nerve = live(p).length === 1 ? 0.5 : 1, w = {
    income: 0.7, aid: 1.6 - 0.35 * (alive(g).length - 1) + (gone('duke') === 3 ? 4 : 0),
    tax: holds(p, 'duke') ? 6 : gone('duke') < 3 ? 1.5 * nerve : 0,
    steal: alive(g).some(x => x !== p && x.coins >= 2) ? (holds(p, 'captain') ? 4.5 : gone('captain') < 3 ? 0.9 * nerve : 0) : 0,
    kill: c >= 3 ? (holds(p, 'assassin') ? 6 : gone('assassin') < 3 ? 0.8 * nerve : 0) : 0,
    swap: holds(p, 'ambassador') ? 2.6 : gone('ambassador') < 3 ? 0.5 * nerve : 0,
  };
  let x = Math.random() * Object.values(w).reduce((s, n) => s + Math.max(0, n), 0), a = 'income';
  for (const [k, n] of Object.entries(w)) { x -= Math.max(0, n); if (x <= 0) { a = k; break; } }
  return { type: 'do', a, to: ACTS[a].aim ? target(g, p, a).id : undefined };
}
function botReact(g, p) {
  const first = g.phase === 'challenge', stop = askOf(g, p.id).stop || [], one = live(p).length === 1;
  const dying = g.phase !== 'cblock' && g.act.a === 'kill' && g.act.to === p.id && !holds(p, 'contessa');
  if (g.phase !== 'block') {
    const role = first ? g.act.role : g.block.role, t = byId(g, first ? g.act.by : g.block.by), lie = 1 - odds(g, p, t, role);
    let q = Math.max(0, lie - 0.45) * 0.5 * (one ? 0.5 : 1);
    if (dying) q += one ? 0.4 : 0.1;
    if (!first && g.act.by === p.id) q += 0.08;
    if (lie === 1 || Math.random() < q) return { type: 'doubt' };
  }
  const real = stop.filter(r => holds(p, r));
  if (real.length && Math.random() < (g.act.to ? 0.96 : 0.6)) return { type: 'block', role: pick(real) };
  if (stop.length && !real.length) {
    const fake = stop.filter(r => odds(g, { ...p, cards: p.cards }, p, r) >= 0 && g.players.flatMap(x => x.cards).filter(x => x.up && x.r === r).length < 3);
    if (fake.length && Math.random() < (dying ? (one ? 1 : 0.35) : g.act.to ? 0.16 : 0.04)) return { type: 'block', role: pick(fake) };
  }
  return { type: 'pass' };
}
export function botAct(g, pid) {
  const p = byId(g, pid);
  if (g.phase === 'turn') return botTurn(g, p);
  if (g.phase === 'lose') return { type: 'lose', i: worst(p) };
  if (g.phase === 'swap') return { type: 'keep', keep: best([...live(p).map(c => c.r), ...g.draw], live(p).length) };
  return botReact(g, p);
}
/** หมดเวลา: เล่นแบบปลอดภัยที่สุดให้ */
export function autoAct(g, pid) {
  const p = byId(g, pid);
  if (g.phase === 'turn') return p.coins >= MUST_COUP ? { type: 'do', a: 'coup', to: pick(alive(g).filter(x => x !== p)).id } : { type: 'do', a: 'income' };
  if (g.phase === 'lose') return { type: 'lose', i: worst(p) };
  if (g.phase === 'swap') return { type: 'keep', keep: live(p).map((_, i) => i) };
  return { type: 'pass' };
}
