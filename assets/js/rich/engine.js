// กติกา RTB เศรษฐี ไม่ขึ้นกับหน้าจอ — ทุกคนทอยพร้อมกัน (rush) หรือผลัดกันทีละคน (turns) ใช้ทางเดินเดียวกัน
// เหตุการณ์แต่ละอันมี at = เริ่มเล่นที่มิลลิวินาทีไหน หน้าจอเล่นตามนั้น ส่วน g.hold คือเวลารวมก่อนให้กดต่อ
export const MAX = 10, START = 1500, PASS = 200, BAIL = 100, LOAN = 500, ISLE = 8, TOP = 3;
export const RENT = [0.2, 0.6, 1.2, 2.2], BIDS = [1, 1.25, 1.5, 2];
export const DEFAULT_OPTS = { rounds: 15, timer: 15, bot: 'mid' };
const L = (name, price, g) => ({ t: 'land', name, price, g }), H = name => ({ t: 'hop', name, price: 200 }), X = (t, name) => ({ t, name }), LUCK = X('luck', 'โชค');
export const SPOTS = [
  X('go', 'เริ่มต้น'), L('ตลาดนัด', 60, 0), L('ตลาดน้ำ', 80, 0), LUCK, H('ท่ารถ'), L('ขอนแก่น', 100, 1), L('อุดร', 100, 1), L('โคราช', 120, 1),
  X('isle', 'เกาะร้าง'), L('อยุธยา', 140, 2), L('ลพบุรี', 160, 2), X('tax', 'ภาษี'), L('กาญจน์', 180, 3), H('รถไฟ'), L('เขาค้อ', 180, 3), L('เขาใหญ่', 200, 3),
  X('fest', 'เทศกาล'), L('พัทยา', 220, 4), L('ระยอง', 220, 4), LUCK, L('เกาะช้าง', 240, 4), H('ท่าเรือ'), L('เชียงใหม่', 260, 5), L('เชียงราย', 280, 5),
  X('sink', 'เรือแตก'), L('หัวหิน', 300, 6), L('สมุย', 300, 6), LUCK, L('ภูเก็ต', 320, 6), H('สนามบิน'), L('เยาวราช', 360, 7), L('สยาม', 400, 7),
];
export const SIZE = SPOTS.length;
const HOPS = SPOTS.flatMap((s, i) => (s.t === 'hop' ? [i] : [])), GROUPS = Array.from({ length: 8 }, (_, g) => SPOTS.flatMap((s, i) => (s.g === g ? [i] : [])));
export const isPlace = i => SPOTS[i].t === 'land' || SPOTS[i].t === 'hop';
export const mates = i => (SPOTS[i].t === 'hop' ? HOPS : GROUPS[SPOTS[i].g]);
/** การ์ดโชค: [ชื่อ, คำอธิบาย] ผลอยู่ใน luck() */
export const CARDS = {
  lotto: ['ถูกเลขท้าย 2 ตัว', 'รับ 200'], viral: ['คลิปดังข้ามคืน', 'รับค่าโฆษณา 120'], bday: ['วันเกิดคุณ', 'ทุกคนให้คนละ 20'], treat: ['เลี้ยงหมูกระทะทั้งวง', 'จ่ายให้ทุกคน คนละ 15'],
  fine: ['โดนใบสั่ง', 'จ่าย 80 เข้ากองกลาง'], fix: ['บ้านรั่ว ต้องซ่อม', 'จ่าย 30 ต่อหนึ่งชั้นที่สร้างไว้'], home: ['คิดถึงบ้าน', 'กลับไปจุดเริ่มต้น'], isle: ['เรือแตก', 'ไปติดเกาะร้าง'],
  fwd: ['ซ้อนวินมอเตอร์ไซค์', 'เดินหน้า 3 ช่อง'], back: ['ลืมกระเป๋าตังค์', 'ถอยหลัง 3 ช่อง'], shield: ['บัตรพักฟรี', 'ค่าเช่าครั้งหน้าไม่ต้องจ่าย'], build: ['ผู้รับเหมาใจดี', 'สร้างเพิ่มฟรี 1 ชั้น'],
  robin: ['เศรษฐีใจบุญ', 'คนรวยสุดแบ่งให้คนจนสุด 150'], storm: ['พายุเข้า', 'ตึกของคนรวยสุดพังลง 1 ชั้น'], fly: ['ตั๋วเครื่องบินฟรี', 'บินไปที่ว่างที่ใกล้ที่สุด'],
};
export const dice = { roll: () => 1 + Math.floor(Math.random() * 6) }; // แยกไว้ให้เทสต์กำหนดหน้าลูกเต๋าได้
const r5 = n => Math.round(n / 5) * 5, shuffle = l => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

export const upCost = i => r5(SPOTS[i].price * 0.6);
/** คำถามนี้เลือกได้กี่แบบ และแบบที่ k จ่ายเท่าไร: แย่งซื้อ = ระดับราคา, ซื้อเปล่า = พร้อมบ้าน 0–2 ชั้น, สร้าง = 1 ชั้นขึ้นไป */
export const picks = a => (a.k === 'take' || (a.k === 'buy' && !a.vs && SPOTS[a.i].t === 'hop') ? 1 : a.vs ? BIDS.length : a.k === 'buy' ? 3 : TOP - a.l);
export const priceOf = (a, k = 0) => (a.vs ? r5(a.n * BIDS[k]) : a.k === 'buy' ? a.n + k * (k && upCost(a.i)) : a.k === 'up' ? a.n * (k + 1) : a.n);
export const worth = (i, l) => SPOTS[i].price + l * (SPOTS[i].t === 'land' ? upCost(i) : 0);
export const full = (land, i) => !!land[i] && mates(i).every(k => land[k]?.o === land[i].o);
/** ค่าเช่าแพงขึ้น 25% ทุก 5 รอบ; เล่นจนเหลือคนเดียวขึ้นเร็วกว่าและเงินผ่านจุดเริ่มต้นลดลงเรื่อยๆ เกมจะได้จบ */
export const boom = (round, opts) => (opts.rounds ? Math.min(4, 1 + 0.25 * Math.floor((round - 1) / 5)) : Math.min(20, 1 + 0.5 * Math.floor((round - 1) / 4)));
export const passPay = (round, opts) => (opts.rounds ? PASS : Math.max(0, PASS - 50 * Math.floor((round - 1) / 4)));
export function rent(land, i, x = 1, l = land[i]?.l) {
  if (!land[i]) return 0;
  const s = SPOTS[i], { o } = land[i];
  return r5(x * (s.t === 'hop' ? 50 * 2 ** (HOPS.filter(k => land[k]?.o === o).length - 1) : s.price * RENT[l] * (full(land, i) ? 2 : 1)));
}
export const takeCost = (land, i) => r5(worth(i, land[i].l) * 1.5);
export const wealth = (p, land, o) => p.cash - (p.debt || 0) + land.reduce((n, c, i) => n + (c?.o === o ? worth(i, c.l) : 0), 0);
const net = (g, i) => wealth(g.players[i], g.land, i), alive = g => g.players.flatMap((p, i) => (p.out ? [] : [i]));
const richest = (g, but) => alive(g).filter(i => i !== but).sort((a, b) => net(g, b) - net(g, a))[0];

export function newGame(members, mode, opts) {
  if (members.length < 2) throw new Error('ต้องมีผู้เล่นอย่างน้อย 2 คน');
  const g = {
    mode, opts, seq: 0, phase: 'roll', round: 1, turn: 0, again: 0, pot: 0, hold: 500, movers: [], asks: {}, order: [], land: Array(SIZE).fill(null), deck: [], winner: null, winners: null,
    players: shuffle([...members]).map(({ id, name }) => ({ id, name, cash: START, pos: 0, stuck: 0, shield: 0, debt: 0, out: false, dice: null })),
  };
  begin(g);
  return g;
}
function begin(g) {
  g.movers = g.mode === 'rush' ? alive(g) : [g.turn];
  for (const p of g.players) p.dice = null;
  Object.assign(g, { phase: 'roll', asks: {}, order: [] });
  g.seq++;
}
export const waiting = g => (g.phase === 'roll' ? g.movers.filter(i => !g.players[i].dice) : g.phase === 'pick' ? Object.keys(g.asks).map(Number).filter(i => !g.order.includes(i)) : []);

// ---------- เล่าเหตุการณ์ ----------
function teller(g) {
  const k = g.mode !== 'rush' ? 1.35 : g.movers.length > 6 ? 0.85 : 1, ev = [];
  let t = 0;
  const say = (e, d = 0) => { ev.push({ ...e, at: Math.round(t) }); t += d * k; };
  return { ev, say, step: 115 * k, end: () => { g.hold = Math.round(t) + 200; return ev; } };
}
function pay(g, T, i, n, to, why) {
  const p = g.players[i];
  while (p.cash < n) { // เงินไม่พอ: ขายที่ดินคืนธนาคาร 60% เลือกแปลงเล็กสุดที่พอจ่าย ไม่งั้นขายแปลงใหญ่ก่อน
    const own = g.land.flatMap((c, k) => (c?.o === i ? [[k, r5(worth(k, c.l) * 0.6)]] : [])).sort((a, b) => a[1] - b[1]);
    if (!own.length) break;
    const [k, back] = own.find(x => p.cash + x[1] >= n) || own.at(-1);
    g.land[k] = null;
    p.cash += back;
    T.say({ t: 'sell', p: i, i: k, n: back }, 420);
  }
  const got = Math.min(p.cash, n);
  p.cash -= got;
  if (to === 'pot') g.pot += got; else g.players[to].cash += got;
  T.say({ t: 'pay', p: i, to, n: got, ...why }, 480);
  if (got === n) return true;
  if (g.opts.rounds) { p.debt += LOAN; p.cash = LOAN; T.say({ t: 'bust', p: i, loan: LOAN }, 900); } // ยังเล่นต่อได้ แต่หนี้หักตอนนับแต้ม
  else { p.out = true; p.place = alive(g).length + 1; T.say({ t: 'bust', p: i }, 1000); }
  return false;
}
const gain = (g, T, i, n, why) => { g.players[i].cash += n; T.say({ t: 'gain', p: i, n, ...why }, 420); };
/** เดินทีละช่อง ผ่านจุดเริ่มต้นได้เงิน */
function walk(g, i, n) {
  const p = g.players[i], path = [];
  let bonus = 0;
  for (let k = 0; k < Math.abs(n); k++) { p.pos = (p.pos + Math.sign(n) + SIZE) % SIZE; path.push(p.pos); if (n > 0 && !p.pos) bonus = passPay(g.round, g.opts); }
  p.cash += bonus;
  return { p: i, path, ...(bonus && { bonus }) };
}
function sink(g, T, i) { const p = g.players[i]; p.pos = ISLE; p.stuck = 2; T.say({ t: 'fly', p: i, to: ISLE, isle: true }, 900); }

function land(g, T, i, deep = 0) {
  const p = g.players[i], at = p.pos, s = SPOTS[at], c = g.land[at];
  if (p.out) return;
  if (s.t === 'go') { const n = passPay(g.round, g.opts); return n ? gain(g, T, i, n, { why: 'go' }) : undefined; }
  if (s.t === 'tax') return pay(g, T, i, Math.min(200, Math.max(30, r5(p.cash * 0.1))), 'pot', { why: 'tax' });
  if (s.t === 'fest') { const n = g.pot || 50; g.pot = 0; return gain(g, T, i, n, { why: 'fest' }); }
  if (s.t === 'sink') return sink(g, T, i);
  if (s.t === 'luck') return luck(g, T, i, deep);
  if (!isPlace(at) || !c || c.o === i) return;
  const n = rent(g.land, at, boom(g.round, g.opts));
  if (p.shield) { p.shield--; return T.say({ t: 'free', p: i, i: at, n, to: c.o }, 600); }
  pay(g, T, i, n, c.o, { why: 'rent', i: at });
}
function luck(g, T, i, deep) {
  const p = g.players[i], others = alive(g).filter(k => k !== i), hop = n => { const m = walk(g, i, n); T.say({ t: 'go', list: [m], ms: T.step }, m.path.length * T.step + 200); if (deep < 3) land(g, T, i, deep + 1); };
  if (!g.deck.length) g.deck = shuffle(Object.keys(CARDS));
  const c = g.deck.pop();
  T.say({ t: 'card', p: i, c }, 1500);
  if (c === 'lotto') return gain(g, T, i, 200);
  if (c === 'viral') return gain(g, T, i, 120);
  if (c === 'bday') { let n = 0; for (const k of others) { const x = Math.min(20, g.players[k].cash); g.players[k].cash -= x; n += x; } p.cash += n; return T.say({ t: 'all', p: i, n, each: 20 }, 600); }
  if (c === 'treat') { const x = Math.min(15, Math.floor(p.cash / others.length)); p.cash -= x * others.length; for (const k of others) g.players[k].cash += x; return T.say({ t: 'all', p: i, n: -x * others.length, each: -x }, 600); }
  if (c === 'fine') return pay(g, T, i, 80, 'pot', {});
  if (c === 'fix') { const n = 30 * g.land.reduce((k, x) => k + (x?.o === i ? x.l : 0), 0); return n ? pay(g, T, i, n, 'pot', {}) : T.say({ t: 'nil', p: i, why: 'ไม่มีบ้านให้ซ่อม' }, 500); }
  if (c === 'home') { const bonus = passPay(g.round, g.opts); p.pos = 0; p.cash += bonus; return T.say({ t: 'fly', p: i, to: 0, ...(bonus && { bonus }) }, 900); }
  if (c === 'isle') return sink(g, T, i);
  if (c === 'fwd') return hop(3);
  if (c === 'back') return hop(-3);
  if (c === 'shield') { p.shield++; return T.say({ t: 'got', p: i }, 400); }
  const own = g.land.flatMap((x, k) => (x?.o === i && x.l < TOP && SPOTS[k].t === 'land' ? [k] : [])).sort((a, b) => SPOTS[b].price - SPOTS[a].price);
  if (c === 'build') { if (!own.length) return gain(g, T, i, 100); g.land[own[0]].l++; return T.say({ t: 'up', p: i, i: own[0], l: g.land[own[0]].l, n: 0 }, 600); }
  if (c === 'robin') { const a = richest(g), b = alive(g).sort((x, y) => net(g, x) - net(g, y))[0]; return a === b ? undefined : pay(g, T, a, 150, b, {}); }
  if (c === 'storm') { const a = richest(g), k = g.land.flatMap((x, q) => (x?.o === a && x.l ? [q] : [])).sort((x, y) => worth(y, g.land[y].l) - worth(x, g.land[x].l))[0]; if (k === undefined) return T.say({ t: 'nil', p: i, why: 'ไม่มีตึกให้พัง' }, 500); g.land[k].l--; return T.say({ t: 'down', p: a, i: k, l: g.land[k].l }, 700); }
  for (let n = 1; n < SIZE; n++) { // ตั๋วเครื่องบิน
    const to = (p.pos + n) % SIZE;
    if (isPlace(to) && !g.land[to]) { const bonus = to < p.pos ? passPay(g.round, g.opts) : 0; p.pos = to; p.cash += bonus; return T.say({ t: 'fly', p: i, to, ...(bonus && { bonus }) }, 900); }
  }
  gain(g, T, i, 100);
}

// ---------- เดินเกม ----------
function resolve(g) {
  const T = teller(g), go = [], n = g.players.length, first = (g.round - 1) % n, order = [...g.movers].sort((a, b) => (a - first + n) % n - (b - first + n) % n);
  T.say({ t: 'dice', list: order.map(i => [i, ...g.players[i].dice]), cash: g.players.map(p => p.cash), pot: g.pot }, 850);
  for (const i of order) {
    const p = g.players[i], [a, b] = p.dice, twin = a === b;
    if (p.stuck) { if (!twin) { p.stuck--; T.say({ t: 'stay', p: i, left: p.stuck }); continue; } p.stuck = 0; T.say({ t: 'freed', p: i }); }
    if (twin && g.mode !== 'rush' && g.again === 2) { sink(g, T, i); continue; }
    go.push(walk(g, i, a + b));
  }
  if (go.length) T.say({ t: 'go', list: go, ms: T.step }, Math.max(...go.map(m => m.path.length)) * T.step + 250); else T.say({ t: 'nil' }, 700);
  for (const m of go) {
    land(g, T, m.p);
    const p = g.players[m.p];
    if (g.mode === 'rush' && p.dice[0] === p.dice[1] && !p.out) gain(g, T, m.p, 50, { why: 'twin' });
  }
  for (const { p: i } of go) { // ถามหลังเงินทุกคนนิ่งแล้ว
    const p = g.players[i], at = p.pos, c = g.land[at], s = SPOTS[at], ask = (k, cost) => { if (p.cash >= cost) g.asks[i] = { k, i: at, n: cost, ...(c && { o: c.o, l: c.l }) }; };
    if (p.out || p.stuck || !isPlace(at)) continue;
    if (!c) ask('buy', s.price);
    else if (c.o !== i) { if (c.l < TOP) ask('take', takeCost(g.land, at)); } else if (s.t === 'land' && c.l < TOP) ask('up', upCost(at));
  }
  for (const a of Object.values(g.asks)) if (a.k === 'buy') { const all = Object.keys(g.asks).filter(k => g.asks[k].i === a.i); if (all.length > 1) a.vs = all.length; }
  if (!Object.keys(g.asks).length) return next(g, T);
  g.phase = 'pick';
  g.seq++;
  return T.end();
}
function settle(g) {
  const T = teller(g), said = g.order.filter(i => g.asks[i].yes), of = k => said.filter(i => g.asks[i].k === k), late = (i, why) => T.say({ t: 'nil', p: i, why }, 450);
  for (const i of of('up')) { const a = g.asks[i]; g.players[i].cash -= a.pay; g.land[a.i].l += a.bid + 1; T.say({ t: 'up', p: i, i: a.i, l: g.land[a.i].l, n: a.pay }, 450); }
  for (const i of of('take')) {
    const a = g.asks[i], c = g.land[a.i];
    if (!c || c.o !== a.o || c.l !== a.l) { late(i, c?.o === a.o ? 'เจ้าของสร้างเพิ่มทัน ซื้อต่อไม่ได้' : 'มีคนซื้อต่อตัดหน้าไปแล้ว'); continue; }
    g.players[i].cash -= a.n;
    g.players[c.o].cash += a.n;
    c.o = i;
    T.say({ t: 'take', p: i, i: a.i, n: a.n, from: a.o }, 650);
  }
  const buys = of('buy').sort((a, b) => g.asks[b].pay - g.asks[a].pay || g.order.indexOf(a) - g.order.indexOf(b)); // ให้ราคาสูงสุดได้ เท่ากันใครกดก่อนได้
  for (const i of buys) {
    const a = g.asks[i];
    if (g.land[a.i]) { late(i, `สู้ราคา${SPOTS[a.i].name}ไม่ทัน`); continue; }
    g.players[i].cash -= a.pay;
    g.land[a.i] = { o: i, l: a.vs ? 0 : a.bid };
    T.say({ t: 'buy', p: i, i: a.i, n: a.pay, l: g.land[a.i].l, ...(a.vs && { vs: a.vs }) }, 450);
  }
  return next(g, T);
}
function next(g, T) {
  const left = alive(g), p = g.players[g.turn], was = g.round;
  if (g.mode === 'rush') g.round++;
  else if (p.dice[0] === p.dice[1] && !p.stuck && !p.out && g.again < 2) { g.again++; T.say({ t: 'again', p: g.turn }, 500); } else {
    g.again = 0;
    const old = g.turn;
    if (left.length) do g.turn = (g.turn + 1) % g.players.length; while (g.players[g.turn].out);
    if (g.turn <= old) g.round++;
  }
  const done = g.opts.rounds && g.round > g.opts.rounds;
  if (left.length < 2 || done) {
    const best = Math.max(...left.map(i => net(g, i)));
    g.round = was;
    g.phase = 'over';
    g.seq++;
    g.winners = left.filter(i => net(g, i) === best).map(i => g.players[i].id);
    g.winner = g.winners[0] || null;
    T.say({ t: 'end' }, 300);
    return T.end();
  }
  if (boom(g.round, g.opts) > boom(was, g.opts)) T.say({ t: 'boom', x: boom(g.round, g.opts) }, 1100);
  begin(g);
  return T.end();
}

export function apply(g, pid, a) {
  const i = g.players.findIndex(p => p.id === pid), p = g.players[i];
  if (g.phase === 'over') throw new Error('เกมจบแล้ว');
  if (!waiting(g).includes(i)) throw new Error('ยังไม่ถึงตาคุณ');
  if (g.phase === 'roll') {
    if (a.type !== 'roll' && a.type !== 'bail') throw new Error('ต้องทอยลูกเต๋าก่อน');
    if (a.type === 'bail') { if (!p.stuck || p.cash < BAIL) throw new Error('จ่ายค่าเรือไม่ได้'); p.cash -= BAIL; g.pot += BAIL; p.stuck = 0; }
    p.dice = [dice.roll(), dice.roll()];
    return waiting(g).length ? [] : resolve(g);
  }
  if (a.type !== 'pick') throw new Error('เลือกก่อนว่าจะซื้อไหม');
  const q = g.asks[i];
  q.bid = Number.isInteger(a.bid) && a.bid > 0 && a.bid < picks(q) ? a.bid : 0;
  q.pay = priceOf(q, q.bid);
  q.yes = !!a.yes && p.cash >= q.pay;
  g.order.push(i);
  return waiting(g).length ? [] : settle(g);
}

// ---------- บอทและคนที่ปล่อยให้หมดเวลา ----------
export const autoAct = g => (g.phase === 'roll' ? { type: 'roll' } : { type: 'pick', yes: false });
export function botAct(g, pid) {
  const i = g.players.findIndex(p => p.id === pid), p = g.players[i], lv = { easy: 0, mid: 1, hard: 2 }[g.opts.bot] ?? 1;
  if (g.phase === 'roll') return { type: p.stuck && p.cash > 500 && g.land.filter(Boolean).length < 18 ? 'bail' : 'roll' };
  const a = g.asks[i], left = p.cash - a.n, need = [40, 120, 90][lv], set = mates(a.i).filter(k => k !== a.i), mine = set.every(k => g.land[k]?.o === i), blocks = !mine && set.length && set.every(k => g.land[k] && g.land[k].o === g.land[set[0]].o);
  if (lv === 0 && Math.random() < 0.3) return { type: 'pick', yes: Math.random() < 0.5 };
  const most = room => { let k = picks(a) - 1; while (k && p.cash - priceOf(a, k) < room) k--; return k; };
  if (a.k === 'up') return { type: 'pick', yes: left >= need, bid: most(need * 2) };
  if (a.k === 'take') return { type: 'pick', yes: left >= need * 1.5 && (mine || a.l > 0 ? Math.random() < 0.75 : Math.random() < [0.15, 0.3, 0.45][lv]) };
  const bid = !a.vs ? most(lv ? 500 : 900) : [0, mine || blocks ? 3 : 1 + Math.floor(Math.random() * 2)][+(lv > 0 && Math.random() < 0.7)];
  return { type: 'pick', yes: left >= (mine ? 0 : need / 2), bid: p.cash >= priceOf(a, bid) ? bid : 0 };
}

export function viewFor(g, pid) {
  const w = new Set(waiting(g)), me = g.players.findIndex(p => p.id === pid);
  return {
    mode: g.mode, phase: g.phase, seq: g.seq, you: pid, me, opts: g.opts, round: g.round, turn: g.players[g.turn].id, pot: g.pot, hold: g.hold, land: g.land, winner: g.winner, winners: g.winners,
    players: g.players.map((p, i) => ({ ...p, wait: w.has(i), move: g.movers.includes(i), asked: g.asks[i] ? { k: g.asks[i].k, i: g.asks[i].i } : null })),
    ask: w.has(me) && g.phase === 'pick' ? g.asks[me] : null,
  };
}
