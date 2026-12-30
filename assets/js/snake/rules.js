// วิธีที่ห้องเดินเกมบันไดงู: รอให้ทุกคนที่ต้องกดกดครบ หรือหมดเวลา
import { newGame, apply, waiting, botAct, autoAct, viewFor, limit, DEFAULT_OPTS, MAX } from './engine.js';
import { seatUp } from '../board/core.js';

const ids = g => waiting(g).map(i => g.players[i].id);
const THINK = { roll: [300, 900], duel: [900, 2200], quiz: [2600, 5200] };
const SLOW = { easy: 1.4, mid: 1, hard: 0.7 };
function botSoon(room, g, pid) {
  const { seq } = g, [a, b] = THINK[g.phase], k = g.phase === 'quiz' ? SLOW[g.opts.bot] : 1;
  room.later(g.hold + (a + Math.random() * b) * k, () => {
    if (room.game === g && g.seq === seq && room.isBot(pid) && ids(g).includes(pid)) room.commit(pid, botAct(g, pid));
  });
}
export default {
  id: 'snakes', modes: ['party', 'classic'], defaults: DEFAULT_OPTS, max: 30, apply, viewFor,
  open: true, // ไม่มีความลับบนกระดาน คนดูคุยได้ตามปกติ
  quiet: true, // กดทีละคนไม่เปลี่ยนช่วง รวบส่งเป็นชุดได้
  min: () => 2,
  anytime: new Set(),
  newGame: (members, mode, opts) => { const on = new Set(seatUp(members, MAX)); return newGame(members.filter(m => on.has(m)), mode, opts); },
  waitsFor: (g, pid) => ids(g).includes(pid),
  over(room, g) { for (const m of room.members) m.king = g.winners.includes(m.id); },
  schedule(room) {
    clearTimeout(room.timer);
    const g = room.game;
    if (!room.playing) return;
    const { seq } = g, now = ids(g), people = now.map(id => room.members.find(m => m.id === id)).filter(m => m && !room.isBot(m.id));
    const wait = g.hold + (people.length && people.every(m => m.afk >= 2) ? 3 : limit(g)) * 1000;
    room.deadline = Date.now() + wait;
    for (const id of now) if (room.isBot(id)) botSoon(room, g, id);
    room.timer = setTimeout(() => {
      if (room.game !== g || g.seq !== seq || !room.playing) return;
      for (const id of ids(g)) {
        if (g.seq !== seq) break;
        const m = room.members.find(x => x.id === id);
        if (m) m.afk++;
        room.commit(id, autoAct(g, id));
      }
    }, wait + 400);
  },
  changed(room, pid) { const g = room.game; if (room.isBot(pid) && ids(g).includes(pid)) botSoon(room, g, pid); },
  after() {},
};
