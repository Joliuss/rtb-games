// กติกา RTB แมวบึ้ม ไม่ขึ้นกับหน้าจอ — จั่วเจอระเบิดแล้วไม่มีใบแก้ = ออก เหลือคนสุดท้ายชนะ
// ทุกใบที่เล่นต้องรอช่วงสั้นๆ ให้คนอื่นกด "ไม่!" ก่อน (phase 'wait') ห้องเป็นคนเรียก settle() เมื่อหมดเวลา
export const MAX = 10, DEFAULT_OPTS = { timer: 25, react: 4, hand: 7, bot: 'mid' };
/** ชนิดไพ่: [ชื่อ, คำอธิบายสั้นบนหน้าจอ] */
export const KINDS = {
  bomb: ['แมวระเบิด', 'จั่วเจอแล้วไม่มีใบแก้ ออกจากเกมทันที'],
  fix: ['แก้ระเบิด', 'ใช้เองอัตโนมัติเมื่อจั่วเจอระเบิด แล้วเลือกที่ซ่อนระเบิดคืนกอง'],
  hit: ['โจมตี', 'จบตาโดยไม่ต้องจั่ว คนถัดไปต้องเล่น 2 ตา'],
  aim: ['เจาะจงโจมตี', 'จบตาโดยไม่ต้องจั่ว เลือกได้ว่าใครต้องเล่น 2 ตา'],
  skip: ['ข้าม', 'จบตานี้โดยไม่ต้องจั่ว'],
  leap: ['ข้ามรวด', 'จบทุกตาที่ค้างอยู่ โดยไม่ต้องจั่วเลย'],
  rev: ['กลับทิศ', 'กลับทิศการเล่น และจบตานี้โดยไม่ต้องจั่ว'],
  low: ['จั่วใบล่าง', 'จบตานี้ด้วยการจั่วจากใต้กองแทน'],
  beg: ['ขอหน่อย', 'เลือกเพื่อน 1 คน เขาต้องเลือกไพ่ให้คุณ 1 ใบ'],
  mix: ['สับไพ่', 'สับกองจั่วใหม่ทั้งกอง'],
  see: ['ส่องอนาคต', 'แอบดูไพ่ 3 ใบบนสุดของกอง'],
  sort: ['จัดอนาคต', 'ดูไพ่ 3 ใบบนสุด แล้วเรียงใหม่ได้ตามใจ'],
  no: ['ไม่!', 'ยกเลิกไพ่ที่คนอื่นเพิ่งเล่น กดได้ตลอดแม้ไม่ใช่ตาคุณ'],
  c1: ['แมวส้ม', ''], c2: ['แมววัว', ''], c3: ['แมวดำ', ''], c4: ['แมวขาว', ''], c5: ['แมวสลิด', ''], wild: ['แมวรุ้ง', 'ใช้แทนแมวตัวไหนก็ได้'],
};
const CAT = 'แมวเหมือนกัน 2 ใบ ขโมยไพ่ 1 ใบ, 3 ใบ ขอไพ่ที่ต้องการ, แมว 5 แบบ เลือกจากกองทิ้ง';
for (const k of ['c1', 'c2', 'c3', 'c4', 'c5']) KINDS[k][1] = CAT;
export const COMBO = { two: 'ขโมยไพ่', three: 'ขอไพ่ที่ต้องการ', five: 'เลือกจากกองทิ้ง' };
export const isCat = k => k === 'wild' || /^c\d$/.test(k);
export const named = k => COMBO[k] || KINDS[k][0];
export const aims = k => ['aim', 'beg', 'two', 'three'].includes(k);
/** สัดส่วนไพ่ในกอง จำนวนจริงขยายตามคนเล่น */
const MIX = {
  classic: { hit: 4, skip: 4, beg: 4, mix: 4, see: 5, no: 5, c1: 4, c2: 4, c3: 4, c4: 4, c5: 4 },
  party: { hit: 3, aim: 3, skip: 4, leap: 1, rev: 3, low: 4, beg: 3, mix: 3, see: 4, sort: 3, no: 6, wild: 3, c1: 4, c2: 4, c3: 4, c4: 4 },
};
export const kindsOf = mode => ['bomb', 'fix', ...Object.keys(MIX[mode] || MIX.classic)];
const shuffle = l => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

/** เลือกชนิดให้ครบ total ใบตามสัดส่วน เศษแจกให้ชนิดที่ขาดมากสุดก่อน */
export function counts(mode, total) {
  const w = Object.entries(MIX[mode]), sum = w.reduce((n, [, x]) => n + x, 0), out = w.map(([k, x]) => { const f = x * total / sum; return [k, Math.max(1, Math.floor(f)), f - Math.floor(f)]; });
  let left = total - out.reduce((n, x) => n + x[1], 0);
  for (const x of [...out].sort((a, b) => b[2] - a[2])) if (left > 0) { x[1]++; left--; }
  return Object.fromEntries(out.map(([k, n]) => [k, n]));
}

export function newGame(members, mode, opts) {
  const n = members.length;
  if (n < 2) throw new Error('ต้องมีผู้เล่นอย่างน้อย 2 คน');
  let id = 0;
  const card = k => ({ id: ++id, k }), per = opts.hand, rest = shuffle(Object.entries(counts(mode, per * n + Math.max(16, Math.round(3.6 * n)))).flatMap(([k, c]) => Array.from({ length: c }, () => card(k))));
  const g = {
    mode, opts, seq: 1, phase: 'turn', hold: 1200, dir: 1, turn: 0, left: 1, hit: false, act: null, pile: [], winner: null,
    players: shuffle([...members]).map(m => ({ id: m.id, name: m.name, out: false, known: [], hand: shuffle([card('fix'), ...rest.splice(0, per)]) })),
  };
  g.deck = shuffle([...rest, ...Array.from({ length: n - 1 }, () => card('bomb')), ...Array.from({ length: n > 7 ? 3 : 2 }, () => card('fix'))]);
  return g;
}

export const alive = g => g.players.flatMap((p, i) => (p.out ? [] : [i]));
const nextOf = (g, i = g.turn) => { const n = g.players.length; let k = i; do k = (k + g.dir + n) % n; while (g.players[k].out); return k; };
export const waiting = g => ({ turn: [g.turn], hide: [g.turn], sort: [g.turn], take: [g.turn], give: [g.act?.to] }[g.phase] || []);
/** ใครกด "ไม่!" ได้ตอนนี้: มีใบ และไม่ใช่คนที่เพิ่งลงใบล่าสุด */
export const canNo = (g, i) => g.phase === 'wait' && i !== g.act.last && !g.players[i]?.out && !!g.players[i]?.hand.some(c => c.k === 'no');

/** ไพ่ที่เลือกเล่นด้วยกันได้ไหม คืนชื่อการกระทำ */
export function playOf(ks) {
  if (ks.length === 1) return isCat(ks[0]) || ['fix', 'bomb', 'no'].includes(ks[0]) ? null : ks[0];
  if (!ks.length || !ks.every(isCat)) return null;
  const real = new Set(ks.filter(k => k !== 'wild'));
  if (ks.length === 2 || ks.length === 3) return real.size < 2 ? (ks.length === 2 ? 'two' : 'three') : null;
  return ks.length === 5 && new Set(ks).size === 5 ? 'five' : null;
}

const step = (g, phase, hold, ev) => { g.phase = phase; g.hold = hold; g.seq++; return ev; };
/** จบไปหนึ่งตา */
function endTurn(g, hold, ev, all) {
  g.act = null;
  g.left = all ? 0 : g.left - 1;
  if (g.left < 1) { g.turn = nextOf(g); g.left = 1; g.hit = false; }
  return step(g, 'turn', hold, ev);
}
function attack(g, to, hold, ev) {
  g.left = (g.hit ? g.left : 0) + 2; // โดนอยู่แล้วส่งต่อ ทบตาที่เหลือไปด้วย
  g.turn = to;
  g.hit = true;
  g.act = null;
  return step(g, 'turn', hold, [...ev, { t: 'hit', p: g.players[to].id, n: g.left }]);
}
const know = (g, fn) => g.players.forEach((p, i) => { p.known = fn(p.known, i).slice(0, g.deck.length); });

function draw(g, low) {
  const p = g.players[g.turn], c = low ? g.deck.pop() : g.deck.shift(), ev = [{ t: 'draw', p: p.id, ...(low && { low: 1 }) }];
  know(g, k => (low ? k : k.slice(1)));
  if (c.k !== 'bomb') { p.hand.push(c); return endTurn(g, 550, ev); }
  const i = p.hand.findIndex(x => x.k === 'fix');
  if (i >= 0) {
    g.pile.push(...p.hand.splice(i, 1));
    g.bomb = c;
    g.act = null;
    return step(g, 'hide', 2300, [...ev, { t: 'bomb', p: p.id, ok: 1 }]);
  }
  p.out = true;
  p.place = alive(g).length + 1;
  p.hand = [];
  ev.push({ t: 'bomb', p: p.id });
  const left = alive(g);
  if (left.length === 1) { g.winner = g.players[left[0]].id; g.act = null; return step(g, 'over', 3600, [...ev, { t: 'win', p: g.winner }]); }
  return endTurn(g, 3000, ev, true);
}

/** หมดช่วงกดไม่! แล้ว ไพ่ที่ค้างอยู่ออกผลหรือถูกยกเลิก */
export function settle(g) {
  const a = g.act, p = g.players[a.p], ev = [];
  if (a.no % 2) { g.act = null; return step(g, 'turn', 700, [{ t: 'void', p: p.id, k: a.k }]); }
  const to = a.to === undefined ? null : g.players[a.to];
  switch (a.k) {
    case 'hit': return attack(g, nextOf(g), 900, ev);
    case 'aim': return attack(g, a.to, 900, ev);
    case 'skip': return endTurn(g, 600, [{ t: 'skip', p: p.id }]);
    case 'leap': return endTurn(g, 600, [{ t: 'skip', p: p.id, all: 1 }], true);
    case 'rev': g.dir *= -1; return endTurn(g, 700, [{ t: 'rev', p: p.id }]);
    case 'low': g.act = null; return draw(g, true);
    case 'mix': shuffle(g.deck); know(g, () => []); g.act = null; return step(g, 'turn', 700, [{ t: 'mix', p: p.id }]);
    case 'see': p.known = [...g.deck.slice(0, 3).map(c => c.k), ...p.known.slice(3)]; g.act = null; return step(g, 'turn', 500, [{ t: 'see', p: p.id }]);
    case 'sort': return step(g, 'sort', 300, [{ t: 'see', p: p.id, sort: 1 }]);
    case 'beg': if (!to.hand.length) break; return step(g, 'give', 300, ev);
    case 'two': if (!to.hand.length) break; return moved(g, a, Math.floor(Math.random() * to.hand.length));
    case 'three': { const i = to.hand.findIndex(c => c.k === a.name); if (i < 0) break; return moved(g, a, i); }
    case 'five': return step(g, 'take', 300, ev);
  }
  g.act = null;
  return step(g, 'turn', 700, [{ t: 'miss', p: p.id, to: to?.id, k: a.k, ...(a.name && { name: a.name }) }]);
}
function moved(g, a, i) {
  const p = g.players[a.p], to = g.players[a.to];
  p.hand.push(...to.hand.splice(i, 1));
  g.act = null;
  return step(g, 'turn', 650, [{ t: 'move', from: to.id, p: p.id, k: a.k, ...(a.name && { name: a.name }) }]);
}

export function apply(g, pid, a) {
  const i = g.players.findIndex(p => p.id === pid), p = g.players[i];
  if (g.phase === 'over') throw new Error('เกมจบแล้ว');
  if (!p || p.out) throw new Error('คุณออกจากเกมแล้ว');
  if (a.type === 'no') {
    if (!canNo(g, i)) throw new Error('ตอนนี้กด "ไม่!" ไม่ได้');
    const [c] = p.hand.splice(p.hand.findIndex(x => x.k === 'no'), 1);
    g.pile.push(c);
    g.act.no++;
    g.act.last = i;
    return step(g, 'wait', 350, [{ t: 'no', p: pid, card: c, n: g.act.no }]);
  }
  if (!waiting(g).includes(i)) throw new Error('ยังไม่ถึงตาคุณ');
  if (g.phase === 'turn') {
    if (a.type === 'draw') return draw(g);
    if (a.type !== 'play' || !Array.isArray(a.ids)) throw new Error('เลือกไพ่ก่อน');
    const ids = [...new Set(a.ids)], cards = ids.map(id => p.hand.find(c => c.id === id)), k = cards.every(Boolean) && playOf(cards.map(c => c.k));
    if (!k) throw new Error('ไพ่ชุดนี้เล่นด้วยกันไม่ได้');
    const act = { p: i, k, no: 0, last: i };
    if (aims(k)) {
      act.to = g.players.findIndex(x => x.id === a.to);
      if (act.to < 0 || act.to === i || g.players[act.to].out) throw new Error('เลือกเพื่อนก่อน');
      if (k !== 'aim' && !g.players[act.to].hand.length) throw new Error('คนนี้ไม่มีไพ่แล้ว');
    }
    if (k === 'three') { if (!kindsOf(g.mode).includes(a.name) || a.name === 'bomb') throw new Error('เลือกไพ่ที่อยากได้ก่อน'); act.name = a.name; }
    if (k === 'five' && !g.pile.length) throw new Error('กองทิ้งยังไม่มีไพ่');
    p.hand = p.hand.filter(c => !ids.includes(c.id));
    g.pile.push(...cards);
    g.act = act;
    return step(g, 'wait', 400, [{ t: 'play', p: pid, k, cards, ...(act.to !== undefined && { to: g.players[act.to].id }), ...(act.name && { name: act.name }) }]);
  }
  if (g.phase === 'hide') {
    const at = Math.max(0, Math.min(g.deck.length, Number.isInteger(a.at) ? a.at : Math.floor(Math.random() * (g.deck.length + 1))));
    g.deck.splice(at, 0, g.bomb);
    g.bomb = null;
    know(g, (k, x) => (x !== i ? [] : at <= k.length ? [...k.slice(0, at), 'bomb', ...k.slice(at)] : k));
    return endTurn(g, 700, [{ t: 'hid', p: pid }]);
  }
  if (g.phase === 'sort') {
    const top = g.deck.slice(0, 3), o = a.order;
    if (Array.isArray(o) && o.length === top.length && [...o].sort().every((x, k) => x === k)) g.deck.splice(0, top.length, ...o.map(x => top[x]));
    know(g, (k, x) => (x === i ? [...g.deck.slice(0, 3).map(c => c.k), ...k.slice(3)] : []));
    g.act = null;
    return step(g, 'turn', 500, [{ t: 'sorted', p: pid }]);
  }
  if (g.phase === 'give') {
    const k = p.hand.findIndex(c => c.id === a.id);
    if (k < 0) throw new Error('เลือกไพ่ที่จะให้ก่อน');
    return moved(g, g.act, k);
  }
  const k = g.pile.findIndex(c => c.id === a.id); // เลือกจากกองทิ้ง
  if (k < 0) throw new Error('เลือกไพ่จากกองทิ้งก่อน');
  const [c] = g.pile.splice(k, 1);
  p.hand.push(c);
  g.act = null;
  return step(g, 'turn', 600, [{ t: 'took', p: pid, k: c.k }]);
}

// ---------- บอทและคนที่ปล่อยให้หมดเวลา ----------
const VALUE = { fix: 100, no: 40, leap: 36, skip: 34, hit: 33, aim: 34, sort: 32, rev: 28, low: 24, see: 26, mix: 20, beg: 18, wild: 14 };
const value = (c, hand) => VALUE[c.k] ?? (hand.filter(x => x.k === c.k).length > 1 ? 12 : 4), pick = l => l[Math.floor(Math.random() * l.length)];
const cheap = hand => [...hand].sort((a, b) => value(a, hand) - value(b, hand))[0];
export function autoAct(g) {
  if (g.phase === 'give') return { type: 'give', id: pick(g.players[g.act.to].hand).id };
  if (g.phase === 'take') return { type: 'take', id: g.pile.at(-1).id };
  return { type: g.phase === 'turn' ? 'draw' : g.phase };
}
/** บอทอยากกดไม่! ไหม: ห้ามคนที่เล่นใส่ตัวเอง หรือสู้คืนเมื่อโดนห้าม */
export function wantsNo(g, i) {
  if (!canNo(g, i)) return false;
  const a = g.act, lv = { easy: 0.4, mid: 0.8, hard: 1 }[g.opts.bot] ?? 0.8, blocked = a.no % 2;
  if (a.p === i) return blocked && Math.random() < 0.6 * lv;
  const mine = a.to === i || (a.k === 'hit' && nextOf(g) === i) || (['skip', 'leap', 'rev'].includes(a.k) && nextOf(g) === i && g.deck.length < 8);
  return !blocked && Math.random() < (mine ? 0.7 : alive(g).length < 4 ? 0.18 : 0.05) * lv;
}
export function botAct(g, pid) {
  const i = g.players.findIndex(p => p.id === pid), p = g.players[i], lv = { easy: 0, mid: 1, hard: 2 }[g.opts.bot] ?? 1, { hand } = p;
  if (g.phase === 'give') return { type: 'give', id: cheap(hand).id };
  if (g.phase === 'take') return { type: 'take', id: [...g.pile].sort((a, b) => value(b, hand) - value(a, hand))[0].id };
  if (g.phase === 'hide') return { type: 'hide', at: Math.random() < 0.4 && g.left < 2 ? 0 : Math.random() < 0.5 ? Math.min(g.deck.length, 1 + Math.floor(Math.random() * 3)) : Math.floor(Math.random() * (g.deck.length + 1)) };
  if (g.phase === 'sort') { const t = g.deck.slice(0, 3).map((c, k) => [k, c.k === 'bomb' ? 2 : 0]); return { type: 'sort', order: t.sort((a, b) => a[1] - b[1]).map(x => x[0]) }; }
  const has = k => hand.find(c => c.k === k), use = (c, more) => ({ type: 'play', ids: [c.id], ...more }), bombs = alive(g).length - 1;
  const foes = alive(g).filter(k => k !== i), rich = foes.filter(k => g.players[k].hand.length).sort((a, b) => g.players[b].hand.length - g.players[a].hand.length), mark = rich.length && g.players[Math.random() < 0.6 ? rich[0] : pick(rich)].id;
  const sure = lv ? p.known[0] : undefined, risk = sure ? +(sure === 'bomb') : bombs / g.deck.length, scared = risk > (has('fix') ? 0.45 : [0.3, 0.2, 0.14][lv]);
  const cats = hand.filter(c => isCat(c.k)), pair = cats.map(c => cats.filter(x => x.k === c.k || x.k === 'wild')).filter(l => l.length > 1).sort((a, b) => b.length - a.length)[0];
  if (scared) {
    if (!sure && lv && has('sort')) return use(has('sort'));
    if (!sure && lv && has('see')) return use(has('see'));
    if (sure === 'bomb' && has('sort')) return use(has('sort'));
    for (const k of g.left > 1 ? ['leap', 'hit', 'aim', 'skip', 'rev'] : ['skip', 'rev', 'hit', 'aim', 'leap']) if (has(k)) return use(has(k), k === 'aim' && { to: g.players[pick(foes)].id });
    if (has('low') && p.known.length < g.deck.length) return use(has('low'));
    if (has('mix') && sure === 'bomb') return use(has('mix'));
    if (mark && pair) return pair.length > 2 && !has('fix') ? { type: 'play', ids: pair.slice(0, 3).map(c => c.id), to: mark, name: 'fix' } : { type: 'play', ids: pair.slice(0, 2).map(c => c.id), to: mark };
    if (mark && has('beg')) return use(has('beg'), { to: mark });
  } else if (mark && Math.random() < 0.3) {
    if (pair && !(lv && pair.length > 2)) return { type: 'play', ids: pair.slice(0, 2).map(c => c.id), to: mark };
    if (has('beg')) return use(has('beg'), { to: mark });
  }
  return { type: 'draw' };
}

export function viewFor(g, pid) {
  const i = g.players.findIndex(p => p.id === pid), me = g.players[i], over = g.phase === 'over', now = waiting(g).includes(i), id = k => g.players[k]?.id;
  return {
    mode: g.mode, phase: g.phase, seq: g.seq, you: me ? pid : null, ...(!me && { watch: !over }), opts: g.opts, turn: id(g.turn), left: g.left, dir: g.dir, hold: g.hold, winner: g.winner,
    deck: g.deck.length, bombs: g.phase === 'hide' ? alive(g).length - 2 : alive(g).length - 1, top: g.pile.slice(-5), thrown: g.pile.length,
    act: g.act && { p: id(g.act.p), k: g.act.k, to: id(g.act.to), name: g.act.name, no: g.act.no, last: id(g.act.last) },
    hand: me ? me.hand : [], known: me && !me.out ? me.known : [], canNo: i >= 0 && canNo(g, i), now,
    ...(now && g.phase === 'sort' && { ask: g.deck.slice(0, 3) }), ...(now && g.phase === 'take' && { ask: g.pile }),
    players: g.players.map(p => ({ id: p.id, name: p.name, n: p.hand.length, out: p.out, place: p.place, ...((!me || over) && { hand: p.hand }) })),
  };
}
