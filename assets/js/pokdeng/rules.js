// วิธีที่ห้องเดินเกมป๊อกเด้ง: ทุกขาตัดสินใจพร้อมกัน แล้วเจ้ามือเล่นทีหลัง
import { newGame, apply, tick, waiting, botAction, autoAction, viewFor, DEFAULT_OPTS, HOUSE } from './engine.js';
import * as codec from './codec.js';

const rnd = (a, b) => a + Math.random() * (b - a);
/** เวลาที่หน้าจอใช้แจกและลุ้นไพ่ / ดูผล */
export const dealTime = n => 2700 + Math.min(700, n * 25);
export const SHOW_TIME = 10000;

const guests = (room, g) => g.players.filter(p => p.id !== HOUSE && !room.isBot(p.id));

function botSoon(room, g, pid) {
  const seq = g.seq, dealer = g.phase === 'dealer';
  room.later(dealer ? rnd(1100, 1800) : rnd(700, 2600), () => {
    if (room.game !== g || g.seq !== seq || !room.isBot(pid) || !waiting(g).some(p => p.id === pid)) return;
    room.commit(pid, botAction(g, pid));
  });
}

export default {
  id: 'pokdeng', modes: ['house', 'rotate'], defaults: DEFAULT_OPTS, codec, apply, viewFor,
  min: mode => (mode === 'rotate' ? 2 : 1),
  newGame,
  anytime: new Set(),
  quiet: true, // คำสั่งย่อยที่ไม่เปลี่ยนช่วงของเกม รวบส่งเป็นชุดได้
  waitsFor: (g, pid) => waiting(g).some(p => p.id === pid),

  schedule(room) {
    clearTimeout(room.timer);
    const g = room.game;
    if (!room.playing) return;
    const seq = g.seq, now = waiting(g), people = now.map(p => room.members.find(m => m.id === p.id)).filter(m => m && !room.isBot(m.id));
    const auto = g.phase === 'deal' ? dealTime(g.players.length) : g.phase === 'show' ? SHOW_TIME : 0;
    const wait = auto || (people.length && people.every(m => m.afk >= 2) ? 5 : g.opts.timer) * 1000;
    room.deadline = Date.now() + wait;
    for (const p of now) if (room.isBot(p.id)) botSoon(room, g, p.id);
    room.timer = setTimeout(() => {
      if (room.game !== g || g.seq !== seq || !room.playing) return;
      if (auto) return room.run(() => tick(g, room.members));
      for (const p of waiting(g)) {
        if (g.seq !== seq) break;
        const m = room.members.find(x => x.id === p.id);
        if (m) m.afk++;
        room.commit(p.id, autoAction(g, p.id));
      }
    }, wait + (auto ? 0 : 400));
  },
  changed(room, pid) {
    const g = room.game;
    if (room.isBot(pid) && waiting(g).some(p => p.id === pid)) botSoon(room, g, pid);
    this.after(room, g);
  },
  /** ทุกคนกดไปต่อแล้ว ไม่ต้องรอครบเวลา */
  after(room, g) {
    if (g.phase !== 'show' || room.game !== g) return;
    const list = guests(room, g);
    if (list.length && list.every(p => p.done)) room.run(() => tick(g, room.members));
  },
};
