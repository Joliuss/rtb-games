// วิธีที่ห้องเดินเกมแมวบึ้ม: ผลัดกันเล่น แต่ทุกใบเปิดช่วงสั้นๆ ให้ใครก็ได้กด "ไม่!"
import { newGame, apply, settle, waiting, wantsNo, botAct, autoAct, viewFor, DEFAULT_OPTS, MAX } from './engine.js';
import { seatUp } from '../board/core.js';

const rnd = (a, b) => a + Math.random() * (b - a), ids = g => waiting(g).map(i => g.players[i].id);
function botSoon(room, g, pid) {
  const { seq } = g;
  room.later(g.hold + rnd(900, 1900), () => { if (room.game === g && g.seq === seq && room.isBot(pid) && ids(g).includes(pid)) room.commit(pid, botAct(g, pid)); });
}
export default {
  id: 'boom', modes: ['party', 'classic'], defaults: DEFAULT_OPTS, max: 30, apply, viewFor,
  newGame: (members, mode, opts) => { const on = new Set(seatUp(members, MAX)); return newGame(members.filter(m => on.has(m)), mode, opts); }, // เกิน 10 คน ผลัดกันลง
  over(room, g) { for (const m of room.members) m.king = m.id === g.winner; },
  min: () => 2,
  anytime: new Set(),
  waitsFor: (g, pid) => ids(g).includes(pid) || (g.phase === 'wait' && g.players.some(p => p.id === pid && !p.out)),

  schedule(room) {
    clearTimeout(room.timer);
    const g = room.game;
    if (!room.playing) return;
    const { seq } = g, now = ids(g), m = room.members.find(x => x.id === now[0]);
    const wait = g.hold + (g.phase === 'wait' ? g.opts.react : m && !room.isBot(m.id) && m.afk >= 2 ? 4 : g.opts.timer) * 1000;
    room.deadline = Date.now() + wait;
    if (g.phase === 'wait') {
      g.players.forEach((p, i) => {
        if (room.isBot(p.id) && wantsNo(g, i)) room.later(g.hold + rnd(500, g.opts.react * 800), () => { if (room.game === g && g.seq === seq && room.isBot(p.id)) room.commit(p.id, { type: 'no' }); });
      });
    } else for (const id of now) if (room.isBot(id)) botSoon(room, g, id);
    room.timer = setTimeout(() => {
      if (room.game !== g || g.seq !== seq || !room.playing) return;
      if (g.phase === 'wait') return room.run(settle);
      if (m) m.afk++;
      room.commit(now[0], autoAct(g));
    }, wait + (g.phase === 'wait' ? 150 : 400));
  },
  changed(room, pid) { const g = room.game; if (room.isBot(pid) && ids(g).includes(pid)) botSoon(room, g, pid); },
  after() {},
};
