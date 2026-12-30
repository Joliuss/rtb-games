// วิธีที่ห้องเดินเกม Coup: ผลัดกันเล่น แต่ทุกคนแทรกจับโกหกหรือกันได้
import { newGame, apply, waiting, botAct, autoAct, viewFor, DEFAULT_OPTS, MAX } from './engine.js';
import { seatUp } from '../board/core.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const TALK = ['challenge', 'block', 'cblock'];

function botSoon(room, g, pid) {
  const { seq } = g;
  room.later(g.hold + (TALK.includes(g.phase) ? rnd(1100, 2800) : rnd(1200, 2200)), () => {
    if (room.game !== g || g.seq !== seq || !room.isBot(pid) || !waiting(g).some(p => p.id === pid)) return;
    room.commit(pid, botAct(g, pid));
  });
}

export default {
  id: 'coup', modes: ['original'], defaults: DEFAULT_OPTS, max: 30, apply, viewFor,
  newGame: (members, mode, opts) => { const on = new Set(seatUp(members, MAX)); return newGame(members.filter(m => on.has(m)), mode, opts); }, // เกิน 6 คน ผลัดกันลง คนที่เหลือดูสด
  over(room, g) { for (const m of room.members) m.king = m.id === g.winner; },
  min: () => 2,
  anytime: new Set(),
  quiet: true, // ปล่อยผ่านไม่เปลี่ยนช่วง รวบส่งเป็นชุดได้
  waitsFor: (g, pid) => waiting(g).some(p => p.id === pid),

  schedule(room) {
    clearTimeout(room.timer);
    const g = room.game;
    if (!room.playing) return;
    const { seq } = g, now = waiting(g), people = now.map(p => room.members.find(m => m.id === p.id)).filter(m => m && !room.isBot(m.id));
    const wait = g.hold + (people.length && people.every(m => m.afk >= 2) ? 5 : TALK.includes(g.phase) ? g.opts.react : g.opts.timer) * 1000;
    room.deadline = Date.now() + wait;
    for (const p of now) if (room.isBot(p.id)) botSoon(room, g, p.id);
    room.timer = setTimeout(() => {
      if (room.game !== g || g.seq !== seq || !room.playing) return;
      for (const p of waiting(g)) {
        if (g.seq !== seq) break;
        const m = room.members.find(x => x.id === p.id);
        if (m) m.afk++;
        room.commit(p.id, autoAct(g, p.id));
      }
    }, wait + 400);
  },
  changed(room, pid) {
    const g = room.game;
    if (room.isBot(pid) && waiting(g).some(p => p.id === pid)) botSoon(room, g, pid);
  },
  after() {},
};
