// ห้องเกมฝั่ง host (ผู้คุมกติกา) และฝั่งผู้เล่นที่เข้าร่วม — ทั้งคู่ให้ interface เดียวกันกับ UI
// กติกาและจังหวะของแต่ละเกมอยู่ใน games.js
import { rulesOf, MAX_PLAYERS } from './games.js';
import * as webrtc from './net.js';
import * as claudeRoom from './net-claude.js';
import { session } from './store.js';

const pickNet = () => (claudeRoom.onClaude() ? claudeRoom : webrtc);

const BOT_NAMES = ['มะม่วง', 'ข้าวตู', 'โมจิ', 'ปลาทู', 'ชาเย็น', 'ถั่วแดง', 'บัวลอย', 'ลูกชุบ', 'เฉาก๊วย', 'ทองหยอด',
  'กล้วยทอด', 'ขนมครก', 'ไข่เจียว', 'ส้มโอ', 'แตงไทย', 'มะปราง', 'ต้มยำ', 'กะทิ', 'งาดำ', 'ลอดช่อง', 'สังขยา', 'เต้าฮวย',
  'ฟักทอง', 'น้อยหน่า', 'ลำไย', 'มังคุด', 'ชมพู่', 'กระท้อน', 'ขนุน', 'ละมุด'];
const SAVE_KEY = 'rtb.host';
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const DEAD_AFTER = 20000;
export const MAX_MICS = 10; // แต่ละไมค์ส่งเสียงตรงไปหาทุกคนในห้อง เปิดพร้อมกันมากไปเน็ตมือถือไม่ไหว

const randomString = n => Array.from(crypto.getRandomValues(new Uint32Array(n)), x => ALPHABET[x % ALPHABET.length]).join('');
export const newCode = () => randomString(5);
export const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
export const cleanName = s => String(s || '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').trim().match(/^.{0,14}/u)[0];

function myKey() {
  let k = session.get('rtb.key');
  if (!k) session.set('rtb.key', k = randomString(20));
  return k;
}

export function savedHost() {
  try {
    const s = JSON.parse(session.get(SAVE_KEY));
    return s && Date.now() - s.at < 15 * 60e3 ? s : null;
  } catch { return null; }
}

export class HostRoom {
  isHost = true;
  members = []; // {id,key,name (aka),real (ชื่อจริง),bot,online,cid,wins,seen,afk,ready}
  game = null;
  nextPid = 1;
  past = {}; // สิ่งที่แต่ละคนได้ในตาก่อนๆ (เกมที่แจกบทบาทใช้เลี่ยงการได้ซ้ำ) อยู่ที่เครื่องเจ้าของห้องเท่านั้น
  kept = {}; // โหมดและตัวเลือกของเกมที่เคยเปิดในห้องนี้ เปลี่ยนกลับมาแล้วไม่ต้องตั้งใหม่
  timer = null;
  sideTimers = new Set();
  deadline = 0;

  constructor(name, on, { game = 'clash', mode, saved, real = '' } = {}) {
    this.on = on;
    this.gameId = saved?.data.gameId || game;
    this.mode = mode || this.rules.modes[0];
    this.opts = { ...this.rules.defaults };
    if (saved) {
      Object.assign(this, saved.data);
      for (const m of this.members) { m.mic = false; if (!m.bot && m.id !== this.meId) Object.assign(m, { online: false, cid: null }); }
    } else {
      this.code = newCode();
      this.meId = this.addMember({ name, real, online: true, ready: true }).id; // อ่านวิธีเล่นและกดพร้อมมาแล้วก่อนสร้างห้อง
    }
  }

  get rules() { return rulesOf(this.gameId); }
  get max() { return this.rules.max || MAX_PLAYERS; }

  async open(online, resume) {
    this.online = online;
    if (online) {
      this.net = await pickNet().hostNet(this.code, {
        message: (cid, m) => this.receive(cid, m),
        close: cid => this.lost(cid),
        down: () => this.on({ t: 'err', text: 'หลุดจากระบบออนไลน์ รีเฟรชหน้านี้เพื่อเปิดห้องเดิมต่อ' }),
      }, resume);
      if (!this.net.shared) this.beat = setInterval(() => this.heartbeat(), 5000);
    }
    this.sync();
    if (this.game) { this.pushGame([]); if (this.game.phase !== 'over') this.rules.schedule(this); this.rules.hello?.(this, this.members.find(m => m.id === this.meId)); }
  }

  save() {
    const { code, members, gameId, mode, opts, game, nextPid, past, kept, meId, online } = this;
    session.set(SAVE_KEY, JSON.stringify({ at: Date.now(), online, data: { code, members, gameId, mode, opts, game, nextPid, past, kept, meId } }));
  }

  addMember(m) {
    const x = { id: 'p' + this.nextPid++, name: 'ผู้เล่น', real: '', bot: false, online: true, cid: null, wins: 0, afk: 0, ready: false, ...m };
    this.members.push(x);
    return x;
  }

  // ---- ข้อความจากผู้เล่น ----
  receive(cid, m) {
    if (m.t === 'hello') return this.hello(cid, m);
    const who = this.members.find(x => x.cid === cid);
    if (!who) return;
    who.seen = Date.now();
    if (m.t === 'act') this.act(who, m.a);
    else if (m.t === 'emote') this.emoteFrom(who, m.e);
    else if (m.t === 'ready') this.setReady(who, m.g);
    else if (m.t === 'want') this.setWant(who, m.g);
    else if (m.t === 'mic') this.setMic(who, !!m.on);
    else if (m.t === 'name') this.setName(who, m);
    else if (m.t === 'leave') { this.net.close(cid); this.remove(who); }
  }

  hello(cid, m) {
    const key = String(m.key || '').slice(0, 100), name = cleanName(m.name);
    if (key.length < 10 || !name) return this.net.close(cid);
    let who = this.members.find(x => x.key === key);
    if (who) {
      if (who.cid && who.cid !== cid) { this.net.send(who.cid, { t: 'bye', why: 'เปิดห้องนี้จากแท็บอื่นแล้ว' }); this.net.close(who.cid); }
      Object.assign(who, { cid, online: true, afk: 0, mic: false });
    } else {
      if (this.members.length >= this.max) {
        const bot = !this.playing && this.members.findLast(x => x.bot);
        if (!bot) { this.net.send(cid, { t: 'bye', why: `ห้องเต็มแล้ว (${this.max} คน)` }); return this.net.close(cid); }
        this.members = this.members.filter(x => x !== bot);
      }
      const nick = this.uniqueName(name);
      if (this.game) this.toast(this.playing && !this.rules.open ? `${nick} เข้ามาเป็นคนดู เห็นทุกอย่าง` : `${nick} เข้าห้องแล้ว`);
      who = this.addMember({ key, name: nick, real: cleanName(m.real), cid });
    }
    who.seen = Date.now();
    this.sync();
    if (this.game) { this.pushGame([], who); this.rules.hello?.(this, who); }
    if (this.playing) this.rules.changed(this, who.id);
  }

  uniqueName(name, me) {
    const used = new Set(this.members.filter(x => x !== me).map(x => x.name));
    let n = name, i = 2;
    while (used.has(n)) n = `${name.slice(0, 11)} ${i++}`;
    return n;
  }

  lost(cid) {
    const who = this.members.find(x => x.cid === cid);
    if (!who) return;
    who.cid = null;
    who.online = who.mic = false;
    if (!this.playing) {
      // ให้เวลาต่อกลับก่อนเอาออกจากล็อบบี้
      this.later(30000, () => { if (!who.online && !this.playing) this.remove(who); });
    } else this.toast(this.watching(who.id) ? `${who.name} ที่ดูอยู่ หลุดจากห้อง` : `${who.name} หลุด บอทเล่นแทนให้ก่อน`);
    this.sync();
    if (this.playing) this.rules.changed(this, who.id);
  }

  remove(who) {
    if (!this.members.includes(who)) return;
    this.members = this.members.filter(x => x !== who); // ในรอบที่เล่นอยู่ บอทจะเล่นมือนี้ต่อ
    if (this.game) this.toast(`${who.name} ออกจากห้อง`);
    this.sync();
    if (this.playing) this.rules.changed(this, who.id);
  }

  heartbeat() {
    const now = Date.now();
    for (const m of this.members) if (m.cid) {
      if (now - m.seen > DEAD_AFTER) { const cid = m.cid; this.net.close(cid); this.lost(cid); } else this.net.send(m.cid, { t: 'ping' });
    }
  }

  // ---- ส่งออก ----
  emit(m, msg) {
    if (m.id === this.meId) this.on(msg);
    else if (m.cid) this.net.send(m.cid, msg);
  }
  /** ข้อความเดียวกันถึงทุกคน */
  broadcast(msg) {
    if (!this.net?.shared) { for (const m of this.members) this.emit(m, msg); return; }
    this.on(msg);
    this.net.say(msg);
  }
  toast(text) { this.broadcast({ t: 'toast', text }); }
  sync() {
    const lobby = {
      t: 'lobby', code: this.code, online: this.online, game: this.gameId, mode: this.mode, opts: this.opts, host: this.meId, playing: this.playing, inGame: !!this.game,
      members: this.members.map(({ id, name, real, bot, online, wins, ready, want }) => ({ id, name, real: real || '', bot, online, wins, ready: bot || !!ready, ...(want && { want }) })),
    };
    if (this.net?.peer) this.members.forEach((m, i) => { // ที่อยู่สำหรับต่อสายเสียงถึงกัน
      const peer = m.id === this.meId ? this.net.peer.id : m.cid && this.net.peerOf(m.cid);
      if (peer) Object.assign(lobby.members[i], { peer, mic: !!m.mic });
    });
    if (this.net?.shared) {
      this.on({ ...lobby, you: this.meId });
      this.net.lobby(lobby, this.members, this.game);
    } else for (const m of this.members) this.emit(m, { ...lobby, you: m.id });
    this.save();
  }
  /** brief = ข่าวสั้นระหว่างรอบ ไม่แนบส่วนที่ทุกเครื่องมีแล้ว */
  pushGame(events, only, brief) {
    const { slim } = this.rules, viewFor = brief && slim ? (g, id) => slim(this.rules.viewFor(g, id)) : this.rules.viewFor;
    if (!only) { clearTimeout(this.soon); this.soon = null; }
    const left = Math.max(0, this.deadline - Date.now());
    if (this.net?.shared) {
      if (!only || only.id === this.meId) this.on({ t: 'game', v: viewFor(this.game, this.meId), ev: events, left });
      if (!only || only.id !== this.meId) this.net.game(this.game, events, left, this.members);
      return;
    }
    for (const m of only ? [only] : this.members) this.emit(m, { t: 'game', v: viewFor(this.game, m.id), ev: events, left });
  }

  /** คนที่กดเห็นผลทันที ที่เหลือได้รับรวมกันเป็นชุด (30 คนกดพร้อมกันจะได้ไม่ต้องส่ง 900 ข้อความ)
   *  คนเยอะยิ่งเว้นนานขึ้น เจ้าของห้องที่ใช้มือถือจะได้ไม่หน่วง */
  pushSoon(pid) {
    const who = this.members.find(m => m.id === pid && !m.bot);
    if (who && !(this.net?.shared && pid !== this.meId)) this.pushGame([], who, true);
    this.soon ??= setTimeout(() => { this.soon = null; if (this.game) { this.pushGame([], null, true); this.save(); } }, 180 + this.members.length * 12);
  }

  // ---- วงจรเกม ----
  get playing() { return !!this.game && this.game.phase !== 'over'; }
  isBot(pid) { const m = this.members.find(x => x.id === pid); return !m || m.bot || !m.online; }
  later(ms, fn) { const t = setTimeout(() => { this.sideTimers.delete(t); fn(); }, ms); this.sideTimers.add(t); }

  /** อยู่ในห้องแต่ไม่ได้ลงเล่นรอบนี้ (เข้าช้า หรือรอคิว): ดูได้อย่างเดียว */
  watching(pid) { return this.playing && pid !== this.game.mod && !this.game.players.some(p => p.id === pid); }

  act(who, a) {
    if (!this.game || !a || typeof a !== 'object') return;
    if (this.watching(who.id)) return this.emit(who, { t: 'err', text: 'คุณเป็นคนดู กดได้หลังจบรอบ' });
    if (a.s !== undefined && a.s !== this.game.seq && !this.rules.anytime.has(a.type)) return;
    try {
      if (this.rules.extra?.(this, who, a)) return;
      const mine = this.rules.waitsFor(this.game, who.id);
      this.commit(who.id, a);
      if (mine) who.afk = 0;
    } catch (e) {
      this.emit(who, { t: 'err', text: e.message });
      if (!this.net?.shared || who.id === this.meId) this.pushGame([], who);
    }
  }

  commit(pid, a) { this.run(g => this.rules.apply(g, pid, a), this.rules.party && a.type === 'tick' ? null : pid); }
  /** เดินเกมหนึ่งขั้น แล้วตั้งเวลาขั้นต่อไปและส่งสถานะให้ทุกคน */
  run(step, actor) {
    const g = this.game, seq = g.seq, note = this.rules.note?.(g);
    const ev = step(g);
    if (g.phase === 'over') {
      clearTimeout(this.timer);
      for (const m of this.members) if ((g.winners || [g.winner]).includes(m.id)) m.wins++;
      this.deadline = 0;
      this.pushGame(ev);
      this.rules.over?.(this, g);
      this.sync();
      return;
    }
    if (g.seq !== seq) this.rules.schedule(this);
    if (this.rules.quiet && g.seq === seq) { this.pushSoon(actor); this.rules.after(this, g, note); return; } // บันทึกพร้อมชุดที่ส่ง
    this.pushGame(ev);
    this.rules.after(this, g, note);
    this.save();
  }

  // ---- ปุ่มของเจ้าของห้อง ----
  start() {
    this.members = this.members.filter(m => m.bot || m.online);
    const min = this.rules.min(this.mode, this.opts);
    if (this.members.length < min) return this.on({ t: 'err', text: `ต้องมีผู้เล่นอย่างน้อย ${min} คน เพิ่มบอทหรือชวนเพื่อนก่อน` });
    let game;
    try { game = this.rules.newGame(this.members, this.mode, { ...this.opts, host: this.meId }, ...(this.rules.remember ? [this.past] : [])); } catch (e) { return this.on({ t: 'err', text: e.message }); }
    for (const t of this.sideTimers) clearTimeout(t);
    this.sideTimers.clear();
    for (const m of this.members) Object.assign(m, { afk: 0, ready: true, want: '' });
    this.game = game;
    if (this.rules.remember) this.past = this.rules.remember(game, this.past);
    this.sync();
    this.keys = null;
    this.rules.schedule(this);
    this.pushGame([{ t: 'start' }]);
    this.save();
  }
  toLobby() {
    clearTimeout(this.timer);
    clearTimeout(this.soon);
    this.soon = null;
    this.game = null;
    this.members = this.members.filter(m => m.bot || m.online);
    for (const m of this.members) m.want = '';
    this.sync();
  }
  /** จบรอบแล้วบอกว่าอยากเล่นอะไรต่อ แตะซ้ำคือเปลี่ยนใจ */
  setWant(who, id) {
    if (!who || this.playing || !this.game || rulesOf(id).id !== id) return;
    who.want = who.want === id ? '' : id;
    this.sync();
  }
  setMode(mode) { this.mode = mode; if (this.opts.roles) this.opts = { ...this.opts, roles: null }; this.sync(); }
  setReady(who, g = this.gameId) {
    if (who.ready || g !== this.gameId) return; // อ่านวิธีเล่นของเกมก่อนอยู่ แล้วเจ้าของห้องเปลี่ยนเกมพอดี
    who.ready = true;
    who.read = [...(who.read || []), g];
    this.sync();
  }
  /** เปลี่ยนเกมในล็อบบี้: ทุกคนอยู่ครบ ต้องกดพร้อมใหม่เฉพาะเกมที่ยังไม่เคยอ่านวิธีเล่นในห้องนี้ */
  setGame(id, mode) {
    if (this.game || id === this.gameId || rulesOf(id).id !== id) return;
    this.kept[this.gameId] = { mode: this.mode, opts: this.opts };
    const old = this.kept[id];
    this.gameId = id;
    this.mode = old?.mode || (this.rules.modes.includes(mode) ? mode : this.rules.modes[0]);
    this.opts = old?.opts || { ...this.rules.defaults };
    for (const m of this.members) { m.king = false; m.ready = m.id === this.meId || !!m.read?.includes(id); }
    this.sync();
  }
  setOpt(k, v) { this.opts = { ...this.opts, [k]: v }; this.sync(); }
  addBots(n) {
    for (let i = 0; i < n && this.members.length < this.max; i++) {
      const used = new Set(this.members.map(x => x.name));
      const free = BOT_NAMES.filter(x => !used.has(x));
      this.addMember({ name: free[Math.floor(Math.random() * free.length)], bot: true });
    }
    this.sync();
  }
  kick(id) {
    const m = this.members.find(x => x.id === id);
    if (!m || id === this.meId) return;
    if (m.cid) { this.net.send(m.cid, { t: 'bye', why: 'เจ้าของห้องนำคุณออกจากห้อง' }); this.net.close(m.cid); }
    m.cid = null;
    this.members = this.members.filter(x => x !== m);
    this.sync();
  }

  /** แก้ชื่อในล็อบบี้: name = ชื่อในเกม (aka), real = ชื่อจริง; ระหว่างเล่นแก้ไม่ได้ เพราะทุกคนจำชื่อกันแล้ว */
  setName(who, { name, real }) {
    const n = cleanName(name), r = cleanName(real);
    if (!who || !n || this.game) return;
    const was = who.name, next = this.uniqueName(n, who);
    if (was === next && who.real === r) return;
    Object.assign(who, { name: next, real: r });
    this.sync();
    if (was !== next) this.toast(`${was} เปลี่ยนชื่อเป็น ${next}`);
  }

  setMic(who, on) {
    if (!who || !!who.mic === on) return;
    if (on && this.members.filter(m => m.mic).length >= MAX_MICS) return this.emit(who, { t: 'mic', why: `เปิดไมค์พร้อมกันได้ ${MAX_MICS} คน รอเพื่อนปิดก่อน` });
    who.mic = on;
    this.sync();
  }
  /** เจ้าของห้องปิดไมค์ให้คนอื่น; ไม่ระบุ = ทุกคนยกเว้นตัวเอง */
  hushMic(id) {
    const list = this.members.filter(m => m.mic && m.id !== this.meId && (!id || m.id === id));
    for (const m of list) { m.mic = false; this.emit(m, { t: 'mic', why: 'เจ้าของห้องปิดไมค์ของคุณ กดเปิดใหม่ได้' }); }
    if (list.length) this.sync();
  }

  // ---- interface ร่วมกับ GuestRoom ----
  mic(on) { this.setMic(this.members.find(m => m.id === this.meId), on); }
  rename(name, real) { this.setName(this.members.find(m => m.id === this.meId), { name, real }); }
  send(a) { this.act(this.members.find(m => m.id === this.meId), a); }
  emote(e) { this.emoteFrom(this.members.find(m => m.id === this.meId), e); }
  emoteFrom(who, e) {
    const now = Date.now();
    if (!Number.isInteger(e) || now - (who.emoteAt || 0) < 700) return;
    if (this.watching(who.id) && !this.rules.open) return; // เห็นไพ่ทุกคนอยู่ ส่งสัญญาณบอกใครไม่ได้
    who.emoteAt = now;
    this.broadcast({ t: 'emote', p: who.id, e });
  }
  leave() {
    clearTimeout(this.timer);
    clearTimeout(this.soon);
    clearInterval(this.beat);
    for (const t of this.sideTimers) clearTimeout(t);
    this.game = null;
    session.del(SAVE_KEY);
    const bye = { t: 'bye', why: 'เจ้าของห้องปิดห้องแล้ว' };
    if (this.net?.shared) this.net.say(bye);
    else for (const m of this.members) if (m.cid) this.net.send(m.cid, bye);
    const net = this.net;
    setTimeout(() => net?.destroy(), 600);
  }
}

export class GuestRoom {
  isHost = false;
  constructor(code, name, on, real = '') { this.code = code; this.name = name; this.real = real; this.on = on; }

  /** patient = กลับเข้าห้องเดิมหลังรีเฟรช เจ้าของห้องอาจกำลังรีเฟรชอยู่เหมือนกัน จึงรอได้นานกว่า */
  patient = false;
  async open() {
    // สายแรกพลาดได้เป็นครั้งคราว (เน็ตมือถือ หรือเพิ่งรีเฟรช) จึงลองใหม่เองก่อนบอกว่าเข้าไม่ได้
    for (let i = 0; ; i++) {
      try { await this.connect(); break; } catch (e) {
        const away = this.patient && e?.type === 'peer-unavailable' && i < 12;
        if (this.gone || (!away && (i >= 2 || !['timeout', 'network', 'webrtc', 'disconnected', 'socket-error', 'socket-closed'].includes(e?.type)))) throw e;
        await new Promise(r => setTimeout(r, away ? 2000 : 600));
      }
    }
    this.beat = setInterval(() => {
      this.net?.send({ t: 'ping' });
      if (this.net && !this.net.managed && Date.now() - this.seen > DEAD_AFTER) this.dropped();
    }, 5000);
  }
  async connect() {
    const net = await pickNet().joinNet(this.code, {
      message: m => {
        this.seen = Date.now();
        if (m?.t === 'ping') return;
        if (m?.t === 'bye') { this.leave(true); }
        this.on(m);
      },
      close: () => this.dropped(),
    });
    if (this.gone) return net.destroy();
    this.net = net;
    this.seen = Date.now();
    net.send({ t: 'hello', key: myKey(), name: this.name, real: this.real });
  }
  async dropped() {
    if (this.gone || this.retrying) return;
    this.retrying = true;
    this.net?.destroy();
    this.net = null;
    this.on({ t: 'link', ok: false });
    for (let i = 0; i < 20 && !this.gone; i++) {
      try {
        await this.connect();
        this.retrying = false;
        if (!this.gone) this.on({ t: 'link', ok: true });
        return;
      } catch { await new Promise(r => setTimeout(r, 2500)); }
    }
    if (!this.gone) { this.leave(true); this.on({ t: 'bye', why: 'ต่อกลับเข้าห้องไม่ได้ เจ้าของห้องอาจปิดห้องไปแล้ว' }); }
  }
  ready(g) { this.net?.send({ t: 'ready', g }); }
  want(g) { this.net?.send({ t: 'want', g }); }
  send(a) { this.net?.send({ t: 'act', a }); }
  emote(e) { this.net?.send({ t: 'emote', e }); }
  mic(on) { this.net?.send({ t: 'mic', on }); }
  rename(name, real) { Object.assign(this, { name, real }); this.net?.send({ t: 'name', name, real }); }
  leave(silent) {
    this.gone = true;
    clearInterval(this.beat);
    const net = this.net;
    if (!silent) net?.send({ t: 'leave' });
    setTimeout(() => net?.destroy(), 300);
  }
}
