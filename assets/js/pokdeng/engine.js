// กติกาป๊อกเด้งล้วนๆ ไม่แตะ DOM / network — รันใน Node ได้ (ดู tests/)
// การ์ด 1 ใบ = 2 ตัวอักษร: หน้าไพ่ + ดอก เช่น 'As' 'Td' (s โพดำ, h โพแดง, d ข้าวหลามตัด, c ดอกจิก)
export const RANKS = 'A23456789TJQK';
export const SUITS = 'shdc';
export const MAX_PLAYERS = 30;
export const START_CHIPS = 1000;
export const MIN_BET = 10, MAX_BET = 500;
export const HOUSE = 'house';
export const DEFAULT_OPTS = { timer: 20, rounds: 10 };

export const pointOf = c => { const i = RANKS.indexOf(c[0]) + 1; return i > 9 ? 0 : i; };
export const sumPoints = cards => cards.reduce((n, c) => n + pointOf(c), 0) % 10;

/** อ่านไพ่ในมือ: kind ชนิด, pts แต้ม, deng กี่เด้ง, rank ใช้เทียบ (ตัวแรกคือชั้นของไพ่) */
export function read(cards) {
  const pts = sumPoints(cards), n = cards.length;
  const r = cards.map(c => RANKS.indexOf(c[0]) + 1).sort((a, b) => a - b);
  const flush = n > 1 && cards.every(c => c[1] === cards[0][1]);
  if (n < 3) {
    const deng = n === 2 && (flush || r[0] === r[1]) ? 2 : 1;
    return n === 2 && pts >= 8 ? { kind: 'pok', pts, deng, rank: [6, pts] } : { kind: 'point', pts, deng, rank: [1, pts] };
  }
  const high = x => (x === 1 ? 14 : x);
  if (r[0] === r[2]) return { kind: 'tong', pts, deng: 5, rank: [5, high(r[0])] };
  // A-2-3 เรียงเล็กสุด, Q-K-A เรียงใหญ่สุด, K-A-2 ไม่นับ
  const top = r[1] === r[0] + 1 && r[2] === r[0] + 2 ? r[2] : r[0] === 1 && r[1] === 12 && r[2] === 13 ? 14 : 0;
  if (top && flush) return { kind: 'sflush', pts, deng: 5, rank: [4, top] };
  if (top) return { kind: 'straight', pts, deng: 3, rank: [3, top] };
  if (r[0] >= 11) return { kind: 'yellow', pts, deng: 3, rank: [2, 0] };
  return { kind: 'point', pts, deng: flush ? 3 : 1, rank: [1, pts] };
}

/** ผลของขาเทียบเจ้ามือ เป็นจำนวนเท่าของเดิมพัน: บวกคือขาชนะ (คูณเด้งของขา) ลบคือแพ้ (คูณเด้งของเจ้ามือ) */
export function versus(cards, dealer) {
  const a = read(cards), b = read(dealer), d = a.rank[0] - b.rank[0] || a.rank[1] - b.rank[1];
  return d > 0 ? a.deng : d < 0 ? -b.deng : 0;
}

function shuffle(a, rng) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function buildDeck(hands) {
  const one = [...SUITS].flatMap(s => [...RANKS].map(r => r + s));
  return Array.from({ length: Math.ceil(hands * 3 / 52) }, () => one).flat();
}

const seat = p => ({ id: p.id, name: p.name, chips: START_CHIPS, bet: 0, last: 0, hand: [], done: false, delta: 0 });

/** โหมด house: เจ้ามือเป็นของระบบ / rotate: ผู้เล่นผลัดกันเป็นเจ้ามือทุกตา */
export function newGame(players, mode, opts = {}, rng = Math.random) {
  const min = mode === 'rotate' ? 2 : 1;
  if (players.length < min || players.length > MAX_PLAYERS) throw new Error(`จำนวนผู้เล่นต้องอยู่ระหว่าง ${min}–${MAX_PLAYERS} คน`);
  const s = {
    mode, opts: { ...DEFAULT_OPTS, ...opts }, players: players.map(seat), deck: [],
    round: 1, phase: 'bet', dealer: HOUSE, winner: null, seq: 0,
  };
  if (mode === 'rotate') s.dealer = s.players[Math.floor(rng() * players.length)].id;
  else s.players.unshift({ ...seat({ id: HOUSE, name: 'เจ้ามือ RTB' }), chips: 0 });
  return s;
}

export const dealerOf = s => s.players.find(p => p.id === s.dealer);
const bettors = s => s.players.filter(p => p.id !== s.dealer);
const isPok = p => read(p.hand).kind === 'pok';

/** คนที่เกมกำลังรออยู่ */
export function waiting(s) {
  if (s.phase === 'dealer') return [dealerOf(s)];
  return s.phase === 'bet' || s.phase === 'draw' ? bettors(s).filter(p => !p.done) : [];
}

function go(s, phase) { s.phase = phase; s.seq++; }

function deal(s, rng) {
  s.deck = shuffle(buildDeck(s.players.length), rng);
  for (const p of s.players) { p.hand = []; p.done = false; }
  for (let i = 0; i < 2; i++) for (const p of s.players) p.hand.push(s.deck.pop());
  go(s, 'deal');
  return [{ t: 'deal' }];
}

function settle(s) {
  const d = dealerOf(s);
  d.delta = 0;
  for (const p of bettors(s)) {
    p.delta = p.bet * versus(p.hand, d.hand);
    p.chips += p.delta;
    d.delta -= p.delta;
  }
  d.chips += d.delta;
  for (const p of s.players) p.done = false;
  go(s, 'show');
  return [{ t: 'show' }];
}

/** ขั้นที่เดินต่อเองตามเวลา: แจกไพ่เสร็จ หรือดูผลเสร็จ */
export function tick(s, members = s.players, rng = Math.random) {
  if (s.phase === 'deal') {
    if (isPok(dealerOf(s))) return settle(s);
    for (const p of bettors(s)) p.done = isPok(p);
    if (!waiting({ ...s, phase: 'draw' }).length) return settle(s);
    go(s, 'draw');
    return [];
  }
  if (s.phase === 'show') return nextRound(s, members, rng);
  return [];
}

function nextRound(s, members) {
  const here = new Set(members.map(m => m.id)), had = new Set(s.players.map(p => p.id));
  const stay = p => p.id === HOUSE || here.has(p.id);
  const i = s.players.findIndex(p => p.id === s.dealer);
  const order = [...s.players.slice(i + 1), ...s.players.slice(0, i + 1)].filter(stay);
  const left = s.players.filter(stay);
  const over = s.round >= s.opts.rounds || (s.mode === 'rotate' && members.length < 2);
  if (over) {
    s.winner = ranking(s)[0].id;
    go(s, 'over');
    return [{ t: 'win', p: s.winner }];
  }
  // คนที่เพิ่งเข้าห้องได้ลงเล่นตั้งแต่ตานี้
  s.players = [...left, ...members.filter(m => !had.has(m.id)).map(seat)];
  if (s.mode === 'rotate') s.dealer = (order[0] ?? s.players[0]).id;
  s.round++;
  for (const p of s.players) Object.assign(p, { bet: 0, hand: [], done: false, delta: 0 });
  go(s, 'bet');
  return [{ t: 'round' }];
}

export const ranking = s => s.players.filter(p => p.id !== HOUSE && !p.house).sort((a, b) => b.chips - a.chips);

/** ทำ action ของผู้เล่น; โยน Error ถ้าผิดกติกา, คืนรายการ event สำหรับแอนิเมชัน */
export function apply(s, pid, a, rng = Math.random) {
  const me = s.players.find(p => p.id === pid);
  if (!me) throw new Error('รอเข้าเล่นตาหน้า');
  if (a.type === 'next') {
    if (s.phase !== 'show') throw new Error('ยังไปต่อไม่ได้');
    me.done = true;
    return [];
  }
  if (!waiting(s).includes(me)) throw new Error('ยังไม่ถึงตาคุณ');
  if (a.type === 'bet') {
    if (s.phase !== 'bet') throw new Error('ปิดรับเดิมพันแล้ว');
    if (!Number.isInteger(a.n) || a.n < MIN_BET || a.n > MAX_BET || a.n % 10) throw new Error(`เดิมพันได้ ${MIN_BET}–${MAX_BET} ชิป`);
    me.bet = me.last = a.n;
    me.done = true;
    return waiting(s).length ? [] : deal(s, rng);
  }
  if ((a.type !== 'draw' && a.type !== 'stay') || s.phase === 'bet') throw new Error('คำสั่งไม่ถูกต้อง');
  if (a.type === 'draw') me.hand.push(s.deck.pop());
  me.done = true;
  const ev = a.type === 'draw' ? [{ t: 'draw', p: pid }] : [];
  if (s.phase === 'dealer') return [...ev, ...settle(s)];
  if (!waiting(s).length) { dealerOf(s).done = false; go(s, 'dealer'); }
  return ev;
}

/** action อัตโนมัติเมื่อหมดเวลา: ลงเท่าตาก่อน / แต้มน้อยจั่ว แต้มพอแล้วอยู่ */
export function autoAction(s, pid) {
  const p = s.players.find(x => x.id === pid);
  if (s.phase === 'bet') return { type: 'bet', n: p.last || MIN_BET };
  return { type: sumPoints(p.hand) <= 3 ? 'draw' : 'stay' };
}
export function botAction(s, pid, rng = Math.random) {
  const p = s.players.find(x => x.id === pid);
  if (s.phase === 'bet') return { type: 'bet', n: [10, 20, 50, 50, 100, 100, 150, 200][Math.floor(rng() * 8)] };
  const { pts, deng } = read(p.hand);
  if (pts === 4 && deng === 1) return { type: 'draw' };
  if (pts === 5 && deng === 1) return { type: rng() < 0.4 ? 'draw' : 'stay' };
  return { type: pts < 4 ? 'draw' : 'stay' };
}

const isOpen = (s, p) => s.phase === 'show' || s.phase === 'over' || ((s.phase === 'draw' || s.phase === 'dealer') && p.hand.length === 2 && isPok(p));

/** ข้อมูลที่ผู้เล่น pid มีสิทธิ์เห็น: ไพ่คนอื่นเห็นเมื่อเปิดแล้วเท่านั้น */
export function viewFor(s, pid) {
  const me = s.players.find(p => p.id === pid);
  return {
    mode: s.mode, opts: s.opts, round: s.round, phase: s.phase, dealer: s.dealer, winner: s.winner, seq: s.seq,
    you: me ? pid : null, ...(!me && { watch: s.phase !== 'over' }), hand: me ? me.hand : [], last: me ? me.last : 0,
    players: s.players.map(p => ({
      id: p.id, name: p.name, house: p.id === HOUSE, chips: p.chips, bet: p.bet, done: p.done, n: p.hand.length, delta: p.delta,
      cards: isOpen(s, p) || !me ? p.hand : null, ...(!me && { open: isOpen(s, p) }), // คนดูเห็นไพ่ทุกขา แต่ยังรู้ว่าใครหงายแล้วจริง
    })),
  };
}
