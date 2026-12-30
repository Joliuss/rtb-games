// วิธีที่ห้องเดินเกมแวร์วูฟ: จับเวลาแต่ละช่วง บอท แชทแยกห้อง และปุ่มของกรรมการ
import { newGame, remember, apply, tick, waitsFor, botAct, botLine, viewFor, say, readMsg, readLog, access, alive, byId, DEFAULT_OPTS } from './engine.js';
import { MIN_PLAYERS } from './roles.js';

const rnd = (a, b) => a + Math.random() * (b - a);
/** เวลาแต่ละช่วง (วินาที) และเวลาต่ำสุดก่อนข้ามได้เมื่อทุกคนพร้อม */
const LONG = { reveal: () => 30, night: g => g.opts.night, witch: g => (g.night.busy ? 25 : rnd(7, 10)), dawn: g => 6.5 + g.deaths.length * 1.6, day: g => g.opts.talk, vote: () => 35, verdict: g => (g.lynch.who ? 8 : 5), shoot: () => 25, bang: () => 5.5 };
const SHORT = { reveal: 3, night: 9, witch: 6, day: 6, vote: 4 };

function deliver(room, g, msg) {
  for (const m of room.members) { const x = readMsg(g, m.id, msg); if (x) room.emit(m, { t: 'chat', list: [x] }); }
}
/** ส่งข้อความที่ยังไม่ได้ส่ง (คำพูดและข่าวของเกม) ให้คนที่มีสิทธิ์อ่าน */
function flush(room, g) { for (const m of g.log) if (m.i > (g.told || 0)) deliver(room, g, m); g.told = g.lid; }
function speak(room, g, pid, text, sec) { if (say(g, pid, text, sec)) { flush(room, g); room.save(); } }
function hello(room, m) { if (room.game) room.emit(m, { t: 'chat', all: true, list: readLog(room.game, m.id) }); }

function botsGo(room, g) {
  const seq = g.seq, still = () => room.game === g && g.seq === seq && !room.paused;
  const [lo, hi] = { reveal: [1000, 6000], night: [2500, 11000], witch: [4000, 9000], day: [9000, 26000], vote: [2500, 11000], shoot: [3000, 6000] }[g.phase] || [];
  if (!lo) return;
  for (const p of g.players) if (room.isBot(p.id) && waitsFor(g, p.id)) room.later(rnd(lo, g.phase === 'day' ? Math.min(hi, g.opts.talk * 700) : hi), function go() {
    if (room.game !== g || g.seq !== seq || !room.isBot(p.id) || !waitsFor(g, p.id)) return;
    if (room.paused) return room.later(1500, go);
    room.commit(p.id, botAct(g, p.id));
  });
  if (g.phase !== 'day') return;
  // บอทคุยกันวันละไม่กี่ประโยค ไม่ให้แชทท่วม
  const talkers = alive(g).filter(p => room.isBot(p.id) && !p.mute).sort(() => Math.random() - 0.5).slice(0, 7);
  const seer = alive(g).find(p => p.role === 'seer' && room.isBot(p.id) && !p.mute);
  if (seer && !talkers.includes(seer)) talkers.push(seer);
  talkers.forEach((p, i) => room.later(1800 + i * rnd(1700, 3200), () => { if (still() && p.alive && room.isBot(p.id)) speak(room, g, p.id, botLine(g, p.id)); }));
}

export default {
  id: 'wolf', modes: ['extreme', 'classic'], defaults: DEFAULT_OPTS, apply, viewFor, waitsFor, newGame, remember,
  min: (mode, opts) => MIN_PLAYERS + (opts?.mod ? 1 : 0),
  anytime: new Set(), quiet: true,
  hello,

  /** คำสั่งที่ไม่ใช่การเดินเกม: แชท และปุ่มกรรมการ */
  extra(room, who, a) {
    const g = room.game;
    if (a.type === 'say') {
      const now = Date.now();
      if (now - (who.saidAt || 0) < 500) return true;
      who.saidAt = now;
      speak(room, g, who.id, a.text, a.sec === true);
      return true;
    }
    if (a.type !== 'mod') return false;
    if (who.id !== g.mod || !room.playing) return true;
    if (a.do === 'next') { room.paused = 0; room.run(tick); } else if (a.do === 'more') {
      if (room.paused) room.paused += 30000; else { this.arm(room, g, Math.max(0, room.deadline - Date.now()) + 30000); }
      room.pushGame([]);
    } else if (a.do === 'pause') {
      if (room.paused) { const left = room.paused; room.paused = 0; this.arm(room, g, left); } else { room.paused = Math.max(1000, room.deadline - Date.now()); clearTimeout(room.timer); room.deadline = 0; }
      room.pushGame([{ t: 'pause', on: !!room.paused }]);
    }
    return true;
  },

  arm(room, g, ms) {
    clearTimeout(room.timer);
    const seq = g.seq;
    room.deadline = Date.now() + ms;
    room.timer = setTimeout(() => {
      if (room.game !== g || g.seq !== seq || !room.playing) return;
      for (const p of g.players) if (waitsFor(g, p.id)) { const m = room.members.find(x => x.id === p.id); if (m && !m.bot && g.phase !== 'day') m.afk++; }
      room.run(tick);
    }, ms + 300);
  },
  schedule(room) {
    clearTimeout(room.timer);
    const g = room.game;
    if (!room.playing) return;
    room.paused = 0;
    if (g.phase === 'dawn' || g.phase === 'verdict' || g.phase === 'bang') g.lastDead = g.deaths[0] || null;
    this.arm(room, g, LONG[g.phase](g) * 1000);
    room.minAt = Date.now() + (SHORT[g.phase] || 0) * 1000;
    botsGo(room, g);
    this.shareChat(room, g);
    flush(room, g);
  },
  /** ใครเพิ่งได้สิทธิ์อ่านห้องใหม่ (ตาย กลายเป็นหมาป่า จบเกม) ส่งแชทให้ใหม่ทั้งชุด */
  shareChat(room, g) {
    room.keys ??= new Map();
    for (const m of room.members) { const k = access(g, m.id); if (room.keys.get(m.id) !== k) { room.keys.set(m.id, k); hello(room, m); } }
  },
  over(room, g) { flush(room, g); this.shareChat(room, g); },
  changed(room, pid) {
    const g = room.game, seq = g.seq;
    if (room.isBot(pid) && waitsFor(g, pid)) room.later(rnd(1500, 5000), () => { if (room.game === g && g.seq === seq && room.isBot(pid) && waitsFor(g, pid)) room.commit(pid, botAct(g, pid)); });
    this.after(room, g);
  },
  /** ทุกคนเลือกครบแล้ว ไปต่อได้เลย (แต่ไม่เร็วกว่าเวลาต่ำสุด จะได้เดาไม่ออกว่าใครทำอะไร) */
  after(room, g) {
    if (room.game !== g || !SHORT[g.phase] || !room.playing) return;
    // บอทในฝูงตามเสียงของหมาป่าที่เป็นคน
    if (g.phase === 'night') {
      const lead = g.players.find(p => p.alive && p.pick?.k === 'bite' && p.pick.to.length && !room.isBot(p.id));
      if (lead) for (const p of g.players) if (p !== lead && p.alive && room.isBot(p.id) && p.pick?.k === 'bite') p.pick = { ...p.pick, to: lead.pick.to };
    }
    const live = alive(g), idle = p => (room.members.find(m => m.id === p.id)?.afk || 0) >= 2;
    const left = live.filter(p => waitsFor(g, p.id) && !(idle(p) && g.phase !== 'witch')).length;
    const done = g.phase === 'day' ? live.filter(p => p.ok).length * 2 > live.length && live.filter(p => !room.isBot(p.id) && !p.ok).length * 2 <= live.filter(p => !room.isBot(p.id)).length : g.phase === 'witch' ? g.night.busy && !left : !left;
    if (!done || room.paused) return;
    const seq = g.seq, wait = Math.max(g.phase === 'vote' ? 1500 : 500, room.minAt - Date.now());
    if (room.closing === seq) return;
    room.closing = seq;
    room.later(wait, () => {
      if (room.closing === seq) room.closing = 0;
      if (room.game !== g || g.seq !== seq || !room.playing || room.paused) return;
      if (g.phase === 'day' && live.filter(p => p.ok).length * 2 <= live.length) return; // มีคนกดยกเลิก
      room.run(tick);
    });
  },
  /** ข้อความของคนที่ชนะ ใช้ในสรุปผล */
  names: g => g.winners.map(id => byId(g, id)?.name),
};
