// วิธีที่ห้องเดินเกม RTB Clash: เล่นทีละคนตามตา
import { newGame, apply, botAction, autoAction, viewFor, current, DEFAULT_OPTS } from './engine.js';
import * as codec from './codec.js';

const rnd = (a, b) => a + Math.random() * (b - a);

function watchVuln(room, g) {
  const pid = g.vuln, still = () => room.game === g && g.vuln === pid && g.phase !== 'over';
  if (room.isBot(pid) && Math.random() < 0.75) return room.later(rnd(500, 1300), () => still() && room.commit(pid, { type: 'shout' }));
  const catcher = g.players.filter(p => !p.out && p.id !== pid && room.isBot(p.id))[0];
  if (catcher && Math.random() < 0.6) room.later(rnd(2200, 2800), () => still() && room.commit(catcher.id, { type: 'catch' }));
}

export default {
  id: 'clash', modes: ['classic', 'nomercy'], defaults: DEFAULT_OPTS, codec, apply, viewFor,
  min: () => 2,
  newGame,
  anytime: new Set(['shout', 'catch']), // คำสั่งที่ส่งได้แม้ตาเปลี่ยนไปแล้ว
  waitsFor: (g, pid) => current(g).id === pid,

  schedule(room) {
    clearTimeout(room.timer);
    const g = room.game;
    if (!room.playing) return;
    const p = current(g), m = room.members.find(x => x.id === p.id), bot = room.isBot(p.id);
    const wait = bot ? (g.vuln ? rnd(3000, 3600) : rnd(1000, 1700)) : (m.afk >= 2 ? 5 : g.opts.timer) * 1000;
    room.deadline = Date.now() + wait;
    room.timer = setTimeout(() => {
      if (room.game !== g || current(g) !== p || !room.playing) return;
      if (bot && p.hand.length === 2 && !p.shouted && Math.random() < 0.5) room.commit(p.id, { type: 'shout' });
      if (!bot) m.afk++;
      room.commit(p.id, bot ? botAction(g) : autoAction(g));
    }, wait + (bot ? 0 : 400));
  },
  /** ผู้เล่นหลุด กลับมา หรือออก ระหว่างรอบ */
  changed(room, pid) { if (current(room.game).id === pid) this.schedule(room); },
  note: g => g.vuln,
  after(room, g, vuln) { if (g.vuln && g.vuln !== vuln) watchVuln(room, g); },
};
