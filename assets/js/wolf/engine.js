// กติกา RTB Werewolf — ไม่แตะ DOM และไม่จับเวลา (เวลาอยู่ใน rules.js)
import { ROLES, WOLVES, recommend, problem, countRoles } from './roles.js';

export const DEFAULT_OPTS = { talk: 120, night: 45, calm: true, open: true, mod: false, roles: null };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rand = a => a[Math.floor(Math.random() * a.length)];

export const isWolf = p => WOLVES.includes(p.role);
export const byId = (g, id) => g.players.find(p => p.id === id);
export const alive = g => g.players.filter(p => p.alive);
const wolves = g => alive(g).filter(isWolf);
const team = p => ROLES[p.role].team;

/** ความซ้ำของการแจกครั้งนี้เทียบกับสองตาก่อน (ใหม่สุดอยู่หน้า) */
function sameness(list, deck, past) {
  let s = 0;
  list.forEach((m, i) => (past[m.id] || []).forEach((r, ago) => {
    const again = r === deck[i] ? (r === 'villager' ? 0.5 : 1.5) : WOLVES.includes(r) && WOLVES.includes(deck[i]) ? 1.5 : 0;
    s += again / (ago + 1);
  }));
  return s;
}
/** สับไพ่แล้วเลี่ยงการได้บทเดิมติดกัน แต่ยังเป็นไปได้เสมอ จะได้เดาไม่ออกว่าคนนี้ไม่ใช่หมาป่าแน่ๆ */
function deal(list, deck, past) {
  if (!list.some(m => past[m.id]?.length)) return shuffle(deck);
  const tries = Array.from({ length: 40 }, () => { const d = shuffle([...deck]); return [d, Math.exp(-sameness(list, d, past))]; });
  let x = Math.random() * tries.reduce((a, t) => a + t[1], 0);
  return (tries.find(t => (x -= t[1]) <= 0) || tries[0])[0];
}
/** จำบทของแต่ละคนไว้สองตาล่าสุด */
export function remember(g, past = {}) {
  const out = { ...past };
  for (const p of g.players) out[p.id] = [p.was, ...(past[p.id] || [])].slice(0, 2);
  return out;
}

export function newGame(members, mode, opts, past = {}) {
  const mod = opts.mod ? opts.host : null, list = members.filter(m => m.id !== mod), n = list.length;
  const set = opts.roles || recommend(n, mode), bad = problem(set, n);
  if (bad) throw new Error(bad);
  const cards = Object.entries(set).flatMap(([r, k]) => Array(k).fill(r));
  while (cards.length < n) cards.push('villager');
  const deck = deal(list, cards, past);
  const count = {};
  for (const r of deck) count[r] = (count[r] || 0) + 1;
  const g = {
    mode, opts: { ...DEFAULT_OPTS, ...opts }, seq: 1, phase: 'reveal', day: 0, mod, deck: count,
    players: list.map((m, i) => ({ id: m.id, name: m.name, role: deck[i], was: deck[i], alive: true, ok: false, pick: null, vote: null, info: [] })),
    deaths: [], lynch: null, shooters: [], next: null, extra: 0, turned: false, heat: {}, log: [], lid: 0, winner: null, winners: [], win: null,
  };
  for (const p of g.players) if (p.role === 'witch') Object.assign(p, { heal: true, poison: true });
  return g;
}

/** บันทึกเหตุการณ์ลงแชทให้ทุกคนย้อนอ่านได้ */
function tell(g, text) { g.log.push({ i: ++g.lid, p: null, ch: 'day', sys: 1, d: g.day, text }); }
const called = (g, ids) => ids.map(id => { const p = byId(g, id); return p.name + (g.opts.open ? ` (${ROLES[p.role].name})` : ''); }).join(', ');

// ---------- กลางคืน ----------
/** สิ่งที่คนนี้ต้องเลือกในคืนนี้ — ทุกคนมีอะไรให้เลือกเสมอ จะได้ดูไม่ออกจากหน้าจอว่าใครมีพลัง */
export function ask(g, p) {
  const others = alive(g).filter(x => x !== p).map(x => x.id), calm = g.day === 1 && g.opts.calm;
  const guess = { k: 'guess', n: 1, pool: others, text: 'คุณคิดว่าใครเป็นหมาป่า (แค่เดาเล่น ไม่มีผล)' };
  if (isWolf(p)) {
    if (p.role === 'sniffer' && wolves(g).length > 1) return { k: 'sniff', n: 1, pool: others.filter(id => !isWolf(byId(g, id))), text: 'ดมหาหมอดู เลือกได้ครั้งเดียวต่อคืน' };
    if (calm) return { ...guess, text: 'คืนแรกยังล่าไม่ได้ คุยกับฝูงแล้วเล็งใครไว้ก่อน' };
    const n = g.extra ? 2 : 1;
    return { k: 'bite', n, pool: others.filter(id => !isWolf(byId(g, id))), text: n > 1 ? 'ฝูงกำลังแค้น เลือกเหยื่อ 2 คน' : 'เลือกเหยื่อของฝูง', turn: p.role === 'alpha' && !g.turned };
  }
  switch (p.role) {
    case 'seer': return { k: 'see', n: 1, pool: others, text: 'ส่องใครดี เลือกได้ครั้งเดียวต่อคืน' };
    case 'detective': return { k: 'match', n: 2, pool: others, text: 'เลือก 2 คน ดูว่าอยู่ฝั่งเดียวกันไหม' };
    case 'doctor': return { k: 'guard', n: 1, pool: alive(g).map(x => x.id).filter(id => id !== p.last), text: 'ป้องกันใครคืนนี้' };
    case 'silencer': return { k: 'hush', n: 1, pool: others, text: 'ปิดปากใครในวันพรุ่งนี้' };
    case 'killer': return calm ? { ...guess, text: 'คืนแรกยังลงมือไม่ได้ เล็งใครไว้ก่อน' } : { k: 'stab', n: 1, pool: others, text: 'ลงมือกับใคร' };
    case 'piper': return { k: 'charm', n: 2, pool: others.filter(id => !byId(g, id).charm), text: 'สะกด 2 คน' };
    case 'cupid': return g.day === 1 ? { k: 'love', n: 2, pool: alive(g).map(x => x.id), text: 'ให้ใครรักกัน เลือก 2 คน' } : guess;
    default: return guess;
  }
}
const LOCKED = ['see', 'sniff', 'match']; // รู้ผลทันที จึงเลือกใหม่ไม่ได้

function act(g, p, a) {
  const q = ask(g, p), to = [...new Set(Array.isArray(a.to) ? a.to : [])];
  if (p.pick && LOCKED.includes(q.k) && p.pick.to.length) throw new Error('คืนนี้เลือกไปแล้ว');
  if (to.some(id => !q.pool.includes(id))) throw new Error('เลือกคนนี้ไม่ได้');
  if (to.length && to.length !== Math.min(q.n, q.pool.length)) throw new Error(`ต้องเลือก ${q.n} คน`);
  p.pick = { k: q.k, to, turn: !!(q.turn && a.turn && to.length) };
  if (!to.length) return;
  const t = byId(g, to[0]), note = x => p.info.push({ d: g.day, ...x });
  if (q.k === 'see') note({ k: 'see', to, r: isWolf(t) || t.role === 'lycan' });
  if (q.k === 'sniff') note({ k: 'sniff', to, r: t.role === 'seer' });
  if (q.k === 'match') note({ k: 'match', to, r: team(t) !== 's' && team(t) === team(byId(g, to[1])) });
}

function goNight(g) {
  g.phase = 'night'; g.day++; g.seq++;
  g.deaths = []; g.lynch = null; g.night = null;
  tell(g, `คืนที่ ${g.day}`);
  for (const p of g.players) { p.pick = null; p.vote = null; p.ok = false; p.mute = false; }
}
/** นับเสียงของฝูง แล้วไปต่อที่แม่มดหรือเช้า */
function endNight(g) {
  const calm = g.day === 1 && g.opts.calm, votes = {}, pack = wolves(g).filter(w => ask(g, w).k === 'bite');
  let turn = false, prey = [];
  for (const w of pack) for (const id of w.pick?.to || []) { votes[id] = (votes[id] || 0) + 1; if (w.pick.turn) turn = true; }
  if (!calm && pack.length) {
    const want = g.extra ? 2 : 1, pool = ask(g, pack[0]).pool;
    if (!Object.keys(votes).length && pack.every(w => !w.pick)) for (const id of shuffle([...pool]).slice(0, want)) votes[id] = 1; // ทั้งฝูงหลับ สุ่มให้
    prey = shuffle(Object.keys(votes)).sort((a, b) => votes[b] - votes[a]).slice(0, want);
  }
  g.night = { prey, turn };
  if (!calm) g.extra = 0;
  const witch = alive(g).find(p => p.role === 'witch');
  if (g.deck.witch && !calm) {
    g.phase = 'witch'; g.seq++;
    g.night.busy = !!witch && (witch.heal || witch.poison); // ถ้าไม่มีแม่มดแล้ว รอหลอกๆ ให้เท่าเดิม
    return;
  }
  dawn(g);
}
function brew(g, p, a) {
  if (g.phase !== 'witch' || p.role !== 'witch' || p.ok) throw new Error('ใช้ยาตอนนี้ไม่ได้');
  if (a.heal) { if (!p.heal || !g.night.prey.includes(a.heal)) throw new Error('ใช้ยาชุบไม่ได้'); p.heal = false; g.night.heal = a.heal; }
  if (a.poison) { if (!p.poison || !byId(g, a.poison)?.alive || a.poison === p.id) throw new Error('ใช้ยาพิษกับคนนี้ไม่ได้'); p.poison = false; g.night.poison = a.poison; }
  p.ok = true;
}

function kill(g, id, how) {
  const p = byId(g, id);
  if (!p?.alive) return;
  p.alive = false; p.how = how;
  g.deaths.push(id);
  if (p.role === 'hunter') g.shooters.push(id);
  if (p.role === 'cub') g.extra = 1;
  if (p.love) kill(g, p.love, 'love');
}
function joinPack(g, p) {
  p.role = 'wolf'; p.since = g.lid;
  p.info.push({ d: g.day, k: 'turned', to: [], r: true });
}

function dawn(g) {
  const picks = k => alive(g).filter(p => p.pick?.k === k && p.pick.to.length);
  for (const p of picks('love')) { const [a, b] = p.pick.to.map(id => byId(g, id)); a.love = b.id; b.love = a.id; }
  for (const p of picks('charm')) for (const id of p.pick.to) byId(g, id).charm = true;
  for (const p of picks('hush')) byId(g, p.pick.to[0]).mute = true;
  const safe = new Set();
  for (const p of alive(g)) if (p.role === 'doctor') { p.last = p.pick?.to[0] || null; if (p.last) safe.add(p.last); }
  g.deaths = [];
  g.night.saved = false;
  const hits = [];
  let turn = g.night.turn;
  for (const id of g.night.prey) {
    const t = byId(g, id);
    if (safe.has(id) || g.night.heal === id) { g.night.saved = true; continue; }
    if (t.role === 'killer') continue;
    if (t.role === 'cursed') { joinPack(g, t); continue; }
    if (turn) { turn = false; g.turned = true; joinPack(g, t); continue; }
    if (t.role === 'elder' && !t.hurt) { t.hurt = true; continue; }
    hits.push([id, 'bite']);
  }
  for (const p of picks('stab')) { const id = p.pick.to[0]; if (safe.has(id)) g.night.saved = true; else hits.push([id, 'stab']); }
  if (g.night.poison) hits.push([g.night.poison, 'poison']);
  for (const [id, how] of hits) kill(g, id, how);
  g.phase = 'dawn'; g.seq++;
  tell(g, `เช้าวันที่ ${g.day}: ${g.deaths.length ? `${called(g, g.deaths)} ตายแล้ว` : 'ไม่มีใครตาย'}`);
  g.next = 'day';
}

// ---------- กลางวัน ----------
function goDay(g) {
  g.phase = 'day'; g.seq++; g.deaths = [];
  for (const p of g.players) { p.ok = false; p.pick = null; p.vote = null; }
}
function goVote(g) { g.phase = 'vote'; g.seq++; for (const p of g.players) { p.vote = null; p.ok = false; } }
export function tally(g) {
  const t = {};
  for (const p of alive(g)) if (p.vote) t[p.vote] = (t[p.vote] || 0) + 1;
  return t;
}
function endVote(g) {
  const t = tally(g), top = Object.entries(t).sort((a, b) => b[1] - a[1]), skip = alive(g).filter(p => p.vote === '').length;
  g.deaths = [];
  g.lynch = { who: null, tie: false, spared: false, votes: Object.fromEntries(alive(g).map(p => [p.id, p.vote])) };
  if (top.length && top[0][1] > skip && top[0][1] !== top[1]?.[1]) {
    const p = byId(g, top[0][0]);
    g.lynch.who = p.id;
    if (p.role === 'prince' && !p.shown) { p.shown = true; g.lynch.spared = true; } else {
      kill(g, p.id, 'vote');
      if (p.role === 'jester') g.fool = p.id;
      for (const v of alive(g)) if (v.vote === p.id && team(p) === 'v') g.heat[v.id] = (g.heat[v.id] || 0) + 0.6;
    }
  } else g.lynch.tie = !!top.length;
  g.phase = 'verdict'; g.seq++;
  const w = g.lynch.who;
  tell(g, g.lynch.spared ? `${byId(g, w).name} คือเจ้าชาย รอดจากการโหวต` : w ? `โหวตออก: ${called(g, g.deaths)}` : g.lynch.tie ? 'โหวตเสมอกัน ไม่มีใครออก' : 'ไม่มีใครถูกโหวตออก');
  g.next = 'night';
}

function shoot(g, p, id) {
  if (g.phase !== 'shoot' || g.shooters[0] !== p.id) throw new Error('ยังยิงไม่ได้');
  if (id && !byId(g, id)?.alive) throw new Error('ยิงคนนี้ไม่ได้');
  g.shooters.shift();
  g.deaths = [];
  g.shot = { by: p.id, to: id || null };
  if (id) kill(g, id, 'shot');
  g.phase = 'bang'; g.seq++;
  tell(g, id ? `นายพราน ${p.name} ยิง ${called(g, g.deaths)}` : `นายพราน ${p.name} ไม่ยิงใคร`);
}

/** หลังมีคนตาย: นายพรานยิงก่อน แล้วเช็กผู้ชนะ แล้วไปช่วงต่อไป */
function proceed(g) {
  if (g.fool) return finish(g, 'jester', [g.fool]);
  if (g.shooters.length) { g.phase = 'shoot'; g.seq++; return; }
  const live = alive(g), pack = live.filter(isWolf), killer = live.find(p => p.role === 'killer'), piper = live.find(p => p.role === 'piper');
  const mixed = p => p.love && team(byId(g, p.love)) !== team(p);
  const side = t => g.players.filter(p => team(p) === t && !mixed(p)).map(p => p.id);
  if (!live.length) return finish(g, 'none', []);
  if (piper && live.every(p => p === piper || p.charm)) return finish(g, 'piper', [piper.id]);
  if (live.length === 2 && live[0].love === live[1].id && team(live[0]) !== team(live[1])) return finish(g, 'love', live.map(p => p.id));
  if (killer) { if (live.length <= 2) return finish(g, 'killer', [killer.id]); } else {
    if (!pack.length) return finish(g, 'v', side('v'));
    if (pack.length * 2 >= live.length) return finish(g, 'w', side('w'));
  }
  if (g.next === 'day') goDay(g); else goNight(g);
}
function finish(g, win, winners) { g.phase = 'over'; g.seq++; g.win = win; g.winners = winners; g.winner = winners[0] || null; }

// ---------- ทางเข้า ----------
/** จบช่วงปัจจุบันเมื่อหมดเวลาหรือทุกคนพร้อม */
export function tick(g) {
  ({ reveal: goNight, night: endNight, witch: dawn, dawn: proceed, day: goVote, vote: endVote, verdict: proceed, bang: proceed, shoot: x => shoot(x, byId(x, x.shooters[0]), null) })[g.phase]?.(g);
  return [];
}
export function apply(g, pid, a) {
  const p = byId(g, pid);
  if (!p) throw new Error('คุณไม่ได้อยู่ในรอบนี้');
  if (a.type === 'shoot') { shoot(g, p, a.to); return []; }
  if (!p.alive) throw new Error('คุณตายแล้ว รอดูต่อได้');
  if (a.type === 'ok' && (g.phase === 'reveal' || g.phase === 'day')) p.ok = !p.ok || g.phase === 'reveal';
  else if (a.type === 'act' && g.phase === 'night') act(g, p, a);
  else if (a.type === 'brew') brew(g, p, a);
  else if (a.type === 'vote' && g.phase === 'vote') {
    if (a.to && (!byId(g, a.to)?.alive || a.to === pid)) throw new Error('โหวตคนนี้ไม่ได้');
    p.vote = a.to || '';
  } else throw new Error('ทำตอนนี้ไม่ได้');
  return [];
}
/** ยังรอคนนี้อยู่ไหม */
export function waitsFor(g, pid) {
  const p = byId(g, pid);
  if (!p) return false;
  if (g.phase === 'shoot') return g.shooters[0] === pid;
  if (!p.alive) return false;
  if (g.phase === 'reveal' || g.phase === 'day') return !p.ok;
  if (g.phase === 'night') return !p.pick;
  if (g.phase === 'witch') return p.role === 'witch' && g.night.busy && !p.ok;
  return g.phase === 'vote' && p.vote === null;
}

// ---------- แชท ----------
const DAYTIME = ['reveal', 'dawn', 'day', 'vote', 'verdict', 'shoot', 'bang', 'over'];
/** ห้องแชทที่คนนี้พิมพ์ได้ตอนนี้ (null = พิมพ์ไม่ได้); sec = พิมพ์ในช่องลับ หมาป่าคุยกับฝูงได้ทั้งกลางวันกลางคืน */
export function channel(g, pid, sec) {
  if (g.phase === 'over') return 'day';
  if (pid === g.mod) return 'mod';
  const p = byId(g, pid);
  if (!p) return null;
  if (!p.alive) return 'dead';
  if (DAYTIME.includes(g.phase)) return sec ? (isWolf(p) ? 'wolf' : 'note') : p.mute ? null : 'day';
  return isWolf(p) ? 'wolf' : p.role === 'medium' ? 'dead' : 'note';
}
export function say(g, pid, text, sec) {
  text = String(text || '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, ' ').trim().slice(0, 160);
  const ch = channel(g, pid, sec);
  if (!text) return null;
  if (!ch) throw new Error(byId(g, pid) ? 'คุณถูกปิดปากวันนี้ พิมพ์ไม่ได้' : 'คุณเป็นคนดู พิมพ์ได้หลังจบรอบ');
  const m = { i: ++g.lid, p: pid, ch, d: g.day, text };
  if (ch === 'wolf' && DAYTIME.includes(g.phase)) m.sun = 1; // เด็กแอบฟังได้ยินเฉพาะตอนกลางคืน
  g.log.push(m);
  if (g.log.length > 260) g.log.splice(0, 60);
  if (ch === 'day' && g.phase !== 'over') hear(g, pid, text);
  return m;
}
/** ข้อความนี้ในสายตาของคนนี้ (null = มองไม่เห็น) */
export function readMsg(g, pid, m) {
  if (m.ch === 'note') return m.p === pid ? m : null;
  const p = byId(g, pid);
  if (m.ch === 'day' || m.ch === 'mod' || !p || g.phase === 'over') return m; // ไม่ได้ลงเล่น = กรรมการหรือคนดู เห็นทุกช่อง
  if (m.ch === 'dead') return !p.alive || p.role === 'medium' ? m : null;
  if (isWolf(p) && m.i > (p.since || 0)) return m;
  return p.role === 'girl' && p.alive && !m.sun ? { ...m, p: '?' } : null;
}
export const readLog = (g, pid) => g.log.map(m => readMsg(g, pid, m)).filter(Boolean).slice(-120);
/** กุญแจสิทธิ์การอ่าน เปลี่ยนเมื่อไรต้องส่งแชทให้ใหม่ทั้งชุด */
export const access = (g, pid) => { const p = byId(g, pid); return g.phase === 'over' ? 'all' : !p ? 'watch' : !p.alive ? 'dead' : isWolf(p) ? 'wolf' : ''; };

/** บอทฟังคำพูด: เอ่ยชื่อใครพร้อมคำกล่าวหา คนนั้นน่าสงสัยขึ้น */
function hear(g, pid, text) {
  for (const p of alive(g)) {
    if (p.id === pid || !text.includes(p.name)) continue;
    if (/ไม่ใช่|เชื่อใจ|บริสุทธิ์|คนดี|ไม่น่า/.test(text)) g.heat[p.id] = (g.heat[p.id] || 0) - 1;
    else if (/หมา|โหวต|สงสัย|โกหก|ออก|ฆ่า|wolf|ตัวร้าย|เงียบ/i.test(text)) g.heat[p.id] = (g.heat[p.id] || 0) + 1.3;
  }
}

// ---------- มุมมองรายคน ----------
export function viewFor(g, pid) {
  const me = byId(g, pid), watch = !me && pid !== g.mod && g.phase !== 'over', all = pid === g.mod || watch || g.phase === 'over', pack = me && isWolf(me), night = g.phase === 'night', live = alive(g);
  const knows = p => all || p === me || p.shown || (!p.alive && g.opts.open) || (me && (pack && isWolf(p) || me.role === 'minion' && isWolf(p) || me.role === 'mason' && p.role === 'mason'));
  const v = {
    mode: g.mode, opts: g.opts, seq: g.seq, phase: g.phase, day: g.day, you: me ? pid : pid === g.mod ? pid : null, mod: g.mod, isMod: pid === g.mod, ...(watch && { watch }),
    deck: g.deck, deaths: g.deaths, lynch: g.lynch, shooter: g.phase === 'shoot' ? g.shooters[0] : null, shot: g.phase === 'bang' ? g.shot : null, extra: g.phase === 'over' ? 0 : pack || all ? g.extra : 0,
    winner: g.winner, winners: g.winners, win: g.win,
    ready: g.phase === 'vote' ? live.filter(p => p.vote !== null).length : g.phase === 'night' ? live.filter(p => p.pick).length : live.filter(p => p.ok).length, live: live.length,
    players: g.players.map(p => ({
      id: p.id, name: p.name, alive: p.alive, role: knows(p) ? (g.phase === 'over' ? p.was : p.role) : null, now: g.phase === 'over' && p.was !== p.role ? p.role : undefined,
      how: !p.alive && (all || p.how === 'vote' || p.how === 'shot' || p.how === 'love') ? p.how : undefined,
      vote: g.phase === 'vote' ? p.vote : g.phase === 'verdict' ? g.lynch.votes[p.id] ?? null : null, mute: DAYTIME.includes(g.phase) && p.alive && !!p.mute,
      love: (all && p.love) || (me && me.love === p.id && me.id) || undefined, charm: (all || me?.role === 'piper') && p.charm || undefined,
      pick: (night || g.phase === 'witch') && (all || (pack && isWolf(p) && p !== me)) ? p.pick : undefined,
    })),
  };
  if (me) {
    v.me = { role: me.role, was: me.was, alive: me.alive, ok: me.ok, pick: me.pick, vote: me.vote, info: me.info, love: me.love || null, charm: !!me.charm && me.role !== 'piper', mute: !!me.mute && DAYTIME.includes(g.phase) };
    if (night && me.alive) v.ask = ask(g, me);
    if (g.phase === 'witch' && me.alive && me.role === 'witch' && g.night.busy) v.brew = { prey: me.heal ? g.night.prey : [], heal: me.heal, poison: me.poison, ok: me.ok };
  }
  if (all && g.night) v.night = { prey: g.night.prey, turn: g.night.turn, heal: g.night.heal, poison: g.night.poison };
  return v;
}

// ---------- บอท ----------
const known = p => new Set(p.info.filter(x => x.k === 'see' && x.r).map(x => x.to[0]));
function doubt(g, p, t) {
  let s = (g.heat[t.id] || 0) + Math.random() * 1.6;
  if (p.info.some(x => x.k === 'see' && x.to[0] === t.id)) s += p.info.find(x => x.k === 'see' && x.to[0] === t.id).r ? 20 : -20;
  if (isWolf(p) || p.role === 'minion') s += isWolf(t) ? -9 : 0.5;
  else if (isWolf(t)) s += 0.16; // สัญชาตญาณเล็กน้อย แทนการจับพิรุธแบบคน
  if (g.phase === 'vote') s += (tally(g)[t.id] || 0) * 0.6 / alive(g).length; // มีคนโหวตเยอะก็เอนตาม
  if (p.role === 'mason' && t.role === 'mason') s -= 20;
  if (p.love === t.id) s -= 20;
  return s;
}
const worst = (g, p, pool) => pool.map(id => [id, doubt(g, p, byId(g, id))]).sort((a, b) => b[1] - a[1])[0];

export function botAct(g, pid) {
  const p = byId(g, pid);
  if (g.phase === 'reveal' || g.phase === 'day') return { type: 'ok' };
  if (g.phase === 'shoot') { const w = worst(g, p, alive(g).map(x => x.id)); return { type: 'shoot', to: w?.[0] || null }; }
  if (g.phase === 'vote') { const w = worst(g, p, alive(g).filter(x => x !== p).map(x => x.id)); return { type: 'vote', to: w && (w[1] > 1 || Math.random() < 0.6) ? w[0] : null }; }
  if (g.phase === 'witch') {
    const a = { type: 'brew' }, prey = g.night.prey[0];
    if (p.heal && prey && Math.random() < 0.6) a.heal = prey;
    const w = worst(g, p, alive(g).filter(x => x !== p && x.id !== prey).map(x => x.id));
    if (p.poison && w && w[1] > 3) a.poison = w[0];
    return a;
  }
  const q = ask(g, p), pool = shuffle([...q.pool]), claimed = pool.find(id => id === g.claim);
  if (!pool.length) return { type: 'act', to: [] };
  let to = pool.slice(0, q.n);
  if (q.k === 'bite') {
    const mate = wolves(g).find(w => w !== p && w.pick?.to.length && w.pick.k === 'bite');
    if (mate) to = mate.pick.to; else if (claimed && q.n === 1) to = [claimed];
  }
  if (q.k === 'see') to = [pool.filter(id => !p.info.some(x => x.to[0] === id)).sort((a, b) => (g.heat[b] || 0) - (g.heat[a] || 0))[0] || pool[0]];
  if (q.k === 'guard' && claimed && Math.random() < 0.7) to = [claimed];
  if (q.k === 'guess') to = [worst(g, p, q.pool)[0]];
  return { type: 'act', to, turn: !!q.turn && g.day >= 2 && Math.random() < 0.5 };
}

const LINES = {
  open: ['เมื่อคืนใครเห็นอะไรบ้าง', 'เช้านี้บรรยากาศแปลกๆ นะ', 'ใครมีข้อมูลบอกหน่อย', 'อย่าเพิ่งรีบโหวต คุยกันก่อน', 'หมาป่าต้องอยู่ในวงนี้แน่ๆ', 'ขอฟังทุกคนก่อน'],
  safe: ['คืนนี้ไม่มีใครตาย หมอเก่งมาก', 'รอดกันครบ โชคดีจัง'],
  sad: ['เสียดาย {d} เลย', 'ทำไมหมาป่าเลือก {d} นะ', 'ใครเถียงกับ {d} เมื่อวานบ้าง'],
  doubt: ['{x} เงียบไปนะ น่าสงสัย', 'เราว่า {x} แปลกๆ', '{x} ดูลนลาน น่าสงสัย', 'โหวต {x} ไหม', '{x} พูดเหมือนมีอะไรซ่อน โกหกหรือเปล่า'],
  me: ['เราไม่ใช่นะ เชื่อเถอะ', 'อย่าโหวตเรา เสียคนดีเปล่าๆ', 'เราชาวบ้านจริงๆ', 'ถ้าโหวตเราออก หมาป่าดีใจแน่'],
  found: ['เราเป็นหมอดู ส่อง {x} แล้ว เป็นหมาป่า', 'หมอดูเองครับ {x} คือหมาป่า โหวตเลย'],
  clear: ['เราส่อง {x} แล้ว ไม่ใช่หมาป่า', '{x} ไม่ใช่หมาป่า เชื่อใจได้'],
};
/** ประโยคของบอทในช่วงกลางวัน และผลต่อความน่าสงสัย */
export function botLine(g, pid) {
  const p = byId(g, pid), say = (k, x) => rand(LINES[k]).replace('{x}', x ? byId(g, x).name : '').replace('{d}', byId(g, g.lastDead)?.name || '');
  const heat = (id, n) => { g.heat[id] = (g.heat[id] || 0) + n; };
  const hit = [...known(p)].find(id => byId(g, id).alive);
  if (p.role === 'seer' && hit) { g.claim = pid; heat(hit, 5); return say('found', hit); }
  if (isWolf(p) && (g.heat[pid] || 0) > 3 && Math.random() < 0.35) { const x = rand(alive(g).filter(t => !isWolf(t))); heat(x.id, 2.5); return say('found', x.id); }
  if ((g.heat[pid] || 0) > 1.8 && Math.random() < 0.7) { heat(pid, -0.8); return say('me'); }
  const ok = p.role === 'seer' && p.info.filter(x => x.k === 'see' && !x.r && byId(g, x.to[0]).alive).at(-1);
  if (ok && Math.random() < 0.3) return say('clear', ok.to[0]);
  if (Math.random() < 0.3) return say(g.lastDead ? 'sad' : g.day > 1 ? 'safe' : 'open');
  if (Math.random() < 0.25) return say('open');
  return say('doubt', worst(g, p, alive(g).filter(x => x !== p).map(x => x.id))[0]);
}
export { countRoles };
