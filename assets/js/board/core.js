// แกนกลางของเกมกระดานทุกเกม: เดินตามตา จับเวลา บอทคิดล่วงหน้า และผลัดคนเล่น (ไม่แตะ DOM)
// แต่ละเกมให้แค่ init / moves / play / eval — ดูรูปแบบในไฟล์ games/
export const keyOf = m => `${m.a ?? ''}|${m.f ?? ''}|${m.t ?? ''}|${m.k ?? ''}`;
export const copy = v => {
  if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return typeof v[0] === 'object' ? v.map(copy) : v.slice();
  const o = {};
  for (const k in v) o[k] = copy(v[k]);
  return o;
};
export const pick = l => l[Math.floor(Math.random() * l.length)];

const WIN = 1e6, STOP = Symbol('stop');
const CAP = { easy: [1, 20], mid: [3, 70], hard: [12, 220] }; // [ความลึก, เวลา ms]
/** บอท: มองล่วงหน้าแบบ alpha-beta ภายในเวลาจำกัด (เกมที่มีดวงหรือกระดานใหญ่ให้ bot() ของตัวเอง) */
export function think(L, s, level = 'mid') {
  const moves = L.moves(s);
  if (moves.length < 2) return moves[0];
  if (level === 'easy' && Math.random() < 0.4) return pick(moves);
  if (L.bot) return L.bot(s, level, moves);
  const me = s.turn, [cap, ms] = CAP[level], stop = performance.now() + ms;
  let nodes = 0;
  const look = (st, depth, a, b, ply) => {
    if (st.end) return st.end.w === me ? WIN - ply : st.end.w < 0 ? 0 : ply - WIN;
    if (!depth) return L.eval(st, me);
    if (!(++nodes & 31) && performance.now() > stop) throw STOP;
    const max = st.turn === me;
    let best = max ? -Infinity : Infinity;
    for (const m of L.moves(st)) {
      const t = copy(st);
      L.play(t, m);
      const x = look(t, depth - 1, a, b, ply + 1);
      if (max) { if (x > best) best = x; if (x > a) a = x; } else { if (x < best) best = x; if (x < b) b = x; }
      if (a >= b) break;
    }
    return best;
  };
  let list = moves.map(m => ({ m, x: 0, r: Math.random() })).sort((p, q) => p.r - q.r);
  try {
    for (let d = 1; d <= cap; d++) {
      const next = [];
      let a = -Infinity;
      for (const { m } of list) {
        const t = copy(s);
        L.play(t, m);
        const x = look(t, d - 1, a - 1, Infinity, 1);
        next.push({ m, x });
        if (x > a) a = x;
      }
      list = next.sort((p, q) => q.x - p.x);
      if (list[0].x > WIN / 2 || list.length < 2) break;
    }
  } catch (e) { if (e !== STOP) throw e; }
  return list[0].m;
}

/** เลือกคนลงเล่นเมื่อคนในห้องเกินที่นั่ง: ผู้ชนะอยู่ต่อ คนที่รอนานสุดได้ลงก่อน บอทลงเมื่อคนไม่พอ */
export function seatUp(members, max) {
  const q = m => (m.king ? -1 : m.q || 0);
  const list = members.map((m, i) => ({ m, i })).sort((a, b) => !!a.m.bot - !!b.m.bot || q(a.m) - q(b.m) || a.i - b.i).slice(0, max).map(x => x.m);
  const n = Math.max(0, ...members.map(m => m.q || 0)) + 1;
  for (const m of list) m.q = n;
  if (max === 2 && list.length === 2) list.sort((a, b) => (a.first || 0) - (b.first || 0)); // สลับกันเริ่ม
  if (list[0]) list[0].first = n;
  return list;
}

export function boardRules(L) {
  const seat = (g, pid) => g.players.findIndex(p => p.id === pid);
  const finish = g => {
    const { w } = g.s.end;
    g.phase = 'over';
    g.winners = w < 0 ? [] : [g.players[w].id];
    g.winner = g.winners[0] || null;
  };
  const apply = (g, pid, a) => {
    if (g.phase === 'over') throw new Error('เกมจบแล้ว');
    const i = seat(g, pid);
    if (i < 0) throw new Error('รอบนี้คุณเป็นคนดู');
    let ev = [];
    if (a.type === 'quit') {
      if (g.players.length !== 2) throw new Error('เกมนี้ยอมแพ้ไม่ได้');
      g.s.end = { w: 1 - i, why: `${g.players[i].name} ยอมแพ้` };
    } else {
      if (g.s.turn !== i) throw new Error('ยังไม่ถึงตาคุณ');
      const k = a.m && keyOf(a.m), m = L.moves(g.s).find(x => keyOf(x) === k);
      if (!m) throw new Error('เดินแบบนั้นไม่ได้');
      ev = (L.play(g.s, m) || []).map(e => ({ p: i, ...e }));
      g.last = m;
      g.lastBy = i;
    }
    g.seq++;
    g.hold = ev.reduce((n, e) => n + (e.path ? (e.slide ? 600 : e.path.length * 130) : e.t === 'dice' ? 800 : 0), 0);
    if (g.s.end) finish(g);
    return ev;
  };
  const botSoon = (room, g) => {
    const { seq } = g;
    room.later(g.hold + 550 + Math.random() * 700, () => {
      const p = g.players[g.s.turn];
      if (room.game !== g || g.seq !== seq || !room.isBot(p.id)) return;
      room.commit(p.id, { type: 'mv', m: think(L, g.s, room.members.find(m => m.id === p.id)?.bot ? g.opts.bot : 'mid') });
    });
  };
  return {
    id: L.id, modes: Object.keys(L.modes), defaults: { timer: 45, bot: 'mid' }, max: 30, apply, board: true,
    min: () => L.min,
    anytime: new Set(['quit']),
    newGame(members, mode, opts) {
      const list = seatUp(members, L.max);
      if (list.length < L.min) throw new Error(`ต้องมีผู้เล่นอย่างน้อย ${L.min} คน`);
      return { mode, opts, seq: 1, phase: 'play', hold: 500, players: list.map(({ id, name }) => ({ id, name })), s: L.init(list.length, mode), last: null, lastBy: -1, winner: null, winners: null };
    },
    waitsFor: (g, pid) => g.phase === 'play' && g.players[g.s.turn].id === pid,
    open: !L.hide, // ไม่มีความลับบนกระดาน คนดูคุยได้ตามปกติ
    viewFor: (g, pid) => ({ ...(L.hide && seat(g, pid) < 0 && { watch: g.phase === 'play' }), mode: g.mode, phase: g.phase, seq: g.seq, opts: { timer: g.opts.timer }, you: pid, me: seat(g, pid), turn: g.players[g.s.turn].id, players: g.players, s: L.hide && g.phase === 'play' && seat(g, pid) >= 0 ? L.hide(copy(g.s), seat(g, pid)) : g.s, last: g.last, lastBy: g.lastBy, winner: g.winner, winners: g.winners }),
    schedule(room) {
      clearTimeout(room.timer);
      const g = room.game;
      if (!room.playing) return;
      const { seq } = g, p = g.players[g.s.turn], m = room.members.find(x => x.id === p.id), wait = g.hold + (m && !room.isBot(p.id) && m.afk >= 2 ? 5 : g.opts.timer) * 1000;
      room.deadline = Date.now() + wait;
      if (room.isBot(p.id)) botSoon(room, g);
      room.timer = setTimeout(() => {
        if (room.game !== g || g.seq !== seq || !room.playing) return;
        if (m) m.afk++;
        room.commit(p.id, { type: 'mv', m: think(L, g.s, 'mid') });
      }, wait + 400);
    },
    changed(room, pid) { const g = room.game; if (g.players[g.s.turn].id === pid && room.isBot(pid)) botSoon(room, g); },
    after() {},
    over(room, g) { for (const m of room.members) m.king = g.winners.includes(m.id); },
  };
}
