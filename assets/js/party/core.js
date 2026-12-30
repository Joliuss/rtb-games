// แกนกลางของเกมปริศนาและเกมแตะไว: ทุกคนเล่นโจทย์เดียวกันพร้อมกัน ถูกและไวได้แต้มมาก (ไม่แตะ DOM)
// แต่ละเกมให้ make (โจทย์+เฉลย) judge หรือ points (คิดแต้ม) และ bot — ดูรูปแบบในไฟล์ games/

/** สุ่มแบบกำหนดเมล็ด: ทุกเครื่องได้ลำดับเดียวกันจากเลขเดียวกัน */
export function rng(seed) {
  let s = seed >>> 0;
  const f = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const r = { f, int: n => Math.floor(f() * n), between: (a, b) => a + Math.floor(f() * (b - a + 1)), pick: l => l[Math.floor(f() * l.length)], seed: () => Math.floor(f() * 1e9),
    shuffle: l => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    some: (l, n) => r.shuffle(l).slice(0, n) };
  return r;
}
export const READY = [3400, 1500], SHOW = 3300;
/** เกมที่ทำทีละนิดจนครบ: n = คืบหน้ากี่เปอร์เซ็นต์; ครบก่อนได้มากกว่า ไม่ครบได้ตามที่ทำไป */
export const progress = (n, q, limit, mode, t, done) => (done && n >= 100 ? 600 + 400 * (1 - Math.min(1, t / limit)) : Math.min(n, 99) * 5);
/** ถูกและไว: เต็ม 1000 ลดตามเวลา และลดเมื่อแตะผิด */
export const speedPoints = (t, limit, miss = 0) => Math.max(100, Math.round(1000 - 500 * Math.min(1, t / limit)) - miss * 120);
const SKILL = { easy: [0.55, 1.35], mid: [0.75, 1], hard: [0.93, 0.68] }; // [โอกาสถูก, ตัวคูณเวลา]
export const skill = (level, r) => ({ ok: r.f() < SKILL[level][0], slow: SKILL[level][1] * (0.75 + r.f() * 0.6) });

export function partyRules(P) {
  const by = (g, pid) => g.players.find(p => p.id === pid);
  const limit = g => (typeof P.time === 'function' ? P.time(g.mode, g.q) : P.time) * 1000;
  const blank = p => Object.assign(p, { done: false, ok: false, gain: 0, miss: 0, n: 0, t: 0, a: null, notes: [] });

  function deal(g, first) {
    const r = rng(g.seed + g.round * 7919);
    Object.assign(g, P.make(r, g.round, g.mode, g.players.length));
    g.players.forEach(blank);
    if (P.teams) r.shuffle(g.players).forEach((p, i) => { p.team = i % 2; });
    g.phase = 'ready';
    g.wait = READY[first ? 0 : 1];
    g.seq++;
  }
  function show(g) {
    for (const p of g.players) if (!p.done && P.points) { p.gain = Math.max(0, Math.round(P.points(p.n, g.q, limit(g), g.mode, p.t || limit(g), false))); p.ok = p.gain > 0; }
    P.settle?.(g);
    for (const p of g.players) p.score += p.gain;
    g.phase = 'show';
    g.seq++;
    return [{ t: 'show' }];
  }
  /** หมดเวลาของช่วงนี้ ไปช่วงถัดไป; room มีเมื่อเดินจริงในห้อง */
  function step(g, room) {
    if (g.phase === 'ready') { g.phase = 'play'; g.t0 = Date.now(); g.seq++; return [{ t: 'go' }]; }
    if (g.phase === 'play') return show(g);
    if (g.round >= g.rounds) {
      const top = Math.max(...g.players.map(p => p.score));
      g.phase = 'over';
      g.seq++;
      g.winners = top > 0 ? g.players.filter(p => p.score === top).map(p => p.id) : [];
      g.winner = g.winners[0] || null;
      return [];
    }
    if (room) { // คนที่เพิ่งเข้าได้ลงรอบถัดไป คนที่ออกไปแล้วไม่ต้องรอ
      g.players = g.players.filter(p => room.members.some(m => m.id === p.id));
      for (const m of room.members) if (!by(g, m.id) && g.players.length < 30) g.players.push(blank({ id: m.id, name: m.name, score: 0 }));
    }
    g.round++;
    deal(g);
    return [];
  }
  function apply(g, pid, a) {
    const p = by(g, pid);
    if (g.phase !== 'play' || !p || p.done) return [];
    const real = Date.now() - g.t0, t = Math.round(Math.max(real - 1500, Math.min(real, Number(a.t) || real))); // เวลาจากเครื่องผู้เล่น เผื่อเน็ตช้าได้ไม่เกิน 1.5 วิ
    if (a.type === 'tick') { p.n = Math.max(p.n, Math.min(P.most || 999, Math.floor(Number(a.v)) || 0)); p.t = t; return []; }
    if (a.type !== 'ans') return [];
    p.t = t;
    if (P.points) {
      p.n = Math.max(P.low ?? 0, Math.min(P.most || 1e5, Math.round(Number(a.v)) || 0));
      p.gain = Math.max(0, Math.round(P.points(p.n, g.q, limit(g), g.mode, t, true)));
      p.ok = p.gain > 0;
    } else {
      const x = P.judge(g.key, a.v, g.q);
      if (x.note) p.notes.push(x.note);
      if (!x.ok && p.miss + 1 < (P.tries || 1)) { p.miss++; return []; }
      p.ok = !!x.ok;
      p.gain = x.ok ? Math.max(50, speedPoints(t, limit(g), P.free ? 0 : p.miss) - (P.free ? p.miss * 45 : 0)) : 0;
    }
    p.a = a.v ?? null;
    p.done = true;
    return g.players.every(q => q.done) ? show(g) : [];
  }
  const botGo = (room, g, p, quick) => {
    const r = rng(g.seed ^ (g.round * 131 + p.id.length * 7 + Number(p.id.slice(1)) * 977)), { round } = g, live = () => room.game === g && g.round === round && g.phase === 'play' && !p.done && room.isBot(p.id);
    const level = room.members.find(m => m.id === p.id)?.bot ? g.opts.bot : 'mid', b = P.bot(r, g.q, g.key, level, g.mode, limit(g)), at = Math.min(limit(g) - 300, Math.max(350, b.t)) * (quick ? 0.3 : 1);
    if (P.live) for (let i = 1; i < 6; i++) room.later(at * i / 6, () => { if (live()) room.commit(p.id, { type: 'tick', v: (b.n ?? b.a) * i / 6 }); });
    room.later(at, () => { if (live()) room.commit(p.id, { type: 'ans', v: b.a }); });
  };
  return {
    id: P.id, modes: Object.keys(P.modes), defaults: { rounds: P.rounds[1], bot: 'mid' }, max: 30, party: true, open: true, quiet: true, apply, step,
    min: () => 1,
    anytime: new Set(['tick']),
    /** ข่าวระหว่างรอบ: ตัดโจทย์ที่ทุกเครื่องมีแล้วออก */
    slim(v) { const { q, key, ...rest } = v; return rest; },
    newGame(members, mode, opts) {
      const g = { mode, opts, seq: 0, round: 1, rounds: opts.rounds, seed: Math.floor(Math.random() * 1e9), players: members.map(({ id, name }) => ({ id, name, score: 0 })), winner: null, winners: null };
      deal(g, true);
      return g;
    },
    waitsFor: (g, pid) => g.phase === 'play' && !!by(g, pid) && !by(g, pid).done,
    viewFor(g, pid) {
      const me = by(g, pid), open = g.phase === 'show' || g.phase === 'over';
      return { mode: g.mode, phase: g.phase, seq: g.seq, you: pid, round: g.round, rounds: g.rounds, time: limit(g), wait: g.wait, q: g.phase === 'ready' ? null : g.q, key: open ? g.key : undefined, winner: g.winner, winners: g.winners,
        me: me && { done: me.done, ok: me.ok, miss: me.miss, a: me.a, n: me.n, t: me.t, gain: open ? me.gain : 0, notes: me.notes, team: me.team },
        players: g.players.map(p => ({ id: p.id, name: p.name, score: p.score, done: p.done, team: p.team, ...(P.live || open ? { n: p.n } : {}), ...(open ? { gain: p.gain, ok: p.ok, t: p.t } : {}) })) };
    },
    schedule(room) {
      clearTimeout(room.timer);
      const g = room.game;
      if (!room.playing) return;
      const { seq } = g, ms = g.phase === 'ready' ? g.wait : g.phase === 'play' ? limit(g) : SHOW + (P.showMore || 0);
      room.deadline = Date.now() + ms;
      if (g.phase === 'play') for (const p of g.players) if (room.isBot(p.id)) botGo(room, g, p);
      room.timer = setTimeout(() => { if (room.game === g && g.seq === seq && room.playing) room.run(x => step(x, room)); }, ms + (g.phase === 'play' ? 700 : 0)); // เผื่อคำตอบที่กำลังเดินทาง
    },
    changed(room, pid) { const g = room.game, p = by(g, pid); if (p && g.phase === 'play' && !p.done && room.isBot(pid)) botGo(room, g, p, true); },
    after() {},
  };
}
