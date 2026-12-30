// โต๊ะ Coup: กลางโต๊ะบอกว่าใครอ้างอะไร ล่างสุดคือไพ่ลับของเรากับปุ่มที่กดได้
import { $, esc, icon, modal, closeModal } from '../ui.js';
import { BACK, INK } from '../clash/cards.js';
import { Table } from '../table.js';
import { cover, peekable, isHidden, showSwitch } from '../peek.js';
import { callout, floatText, fly, center, burst, confetti, shake } from '../fx.js';
import { sfx } from '../sound.js';
import { ROLES, ACTS, MUST_COUP } from './engine.js';
import { roleSVG, roleFace, roleMini, plainSVG, coinSVG, HUE } from './art.js';

const GOLDS = ['#f2a916', '#ffd36b', '#fff6e0'];
const SHOW_MS = 2500;
const TAG = { income: '+1', aid: '+2', coup: '−7', tax: 'ดยุค +3', steal: 'กัปตัน +2', kill: 'นักฆ่า −3', swap: 'ทูต' };
const WHY = { lie: 'โกหกแล้วโดนจับได้', wrong: 'จับโกหกผิดคน', kill: 'ถูกลอบสังหาร', coup: 'โดนรัฐประหาร' };
const coinFly = `<div class="chip-fly">${coinSVG}</div>`;
const actCard = a => (ACTS[a].role ? roleSVG(ACTS[a].role) : plainSVG(a));

export class CoupTable extends Table {
  centerHTML = '<div id="court" aria-live="polite"></div><i class="tm" id="ctm"><i></i></i><button id="clog" aria-label="ดูประวัติทั้งหมด"></button>';
  dockHTML = `<i class="tm" id="mtm"><i></i></i><div id="me"></div><div id="coup"><div id="cp-cards" role="group" aria-label="ไพ่ของคุณ"></div><div id="cp-say"></div><div id="cp-acts"></div></div>`;
  ringMin = 330;
  follows = true;
  aim = null;
  sel = new Set();
  todo = [];
  busy = 0;
  timers = [];

  bind() {
    $('#dock').onclick = null;
    $('#seats').onclick = e => { const s = e.target.closest('.seat.can'); if (s) this.hit(s.dataset.p); };
    $('#me').onclick = e => { if (e.target.closest('[data-a=emote]')) this.askEmote(); if (e.target.closest('[data-a=unpin]')) this.pin(this.pinned); };
    $('#coup').addEventListener('click', e => this.click(e));
    $('#clog').onclick = () => this.v && modal(`<h2>ประวัติ</h2><ol class="clog-all">${[...this.v.log].reverse().map(t => `<li>${esc(t)}</li>`).join('') || '<li>ยังไม่มีอะไรเกิดขึ้น</li>'}</ol><div class="row"><button class="btn paper" data-v="1">ปิด</button></div>`);
    peekable($('#cp-cards'), { hold: 1.05, on: on => { $('#coup').classList.toggle('peeking', on); this.lift(on); } });
  }
  reset() {
    super.reset();
    this.timers.forEach(clearTimeout);
    Object.assign(this, { aim: null, sel: new Set(), todo: [], busy: 0, timers: [], built: '', card: '' });
    $('#table').classList.remove('busy');
    delete $('#table').dataset.phase;
    for (const id of ['me', 'cp-cards', 'cp-say', 'cp-acts', 'court', 'clog']) { const el = $('#' + id); el.innerHTML = ''; delete el.dataset.key; }
  }
  at(ms, fn) { this.timers.push(setTimeout(() => this.v && fn(), ms)); }
  put(id, html) { const el = $('#' + id); if (el.dataset.key !== html) { el.dataset.key = html; el.innerHTML = html; } return el; }
  myRect() { return ($('#cp-cards .hc') || $('#cp-cards')).getBoundingClientRect(); }
  purse(id) { return id === this.v.you ? $('#me .purse')?.getBoundingClientRect() : this.seatRect(id); }
  get me() { return this.v.you && this.player(this.v.you); }

  // ---------- ข้อมูลเข้า ----------
  update(v, events, left, members) {
    if (events.some(e => e.t === 'start')) { this.reset(); closeModal(); }
    const first = !this.v, moved = first || this.v.seq !== v.seq, now = Date.now();
    if (moved) { this.aim = null; this.sel = new Set(); this.sent = 0; } else this.sent = 0;
    this.v = v;
    this.members = members;
    document.body.dataset.mode = v.mode;
    if (moved) this.deadline = now + left;
    this.moved ||= moved;
    this.todo.push(...events);
    const d = !first && events.find(e => e.t === 'doubt');
    if (d && !document.hidden) { this.busy = now + SHOW_MS; this.showdown(d); }
    clearTimeout(this.wait);
    const hold = Math.max(0, this.busy - now), go = () => { this.busy = 0; $('#table').classList.remove('busy'); this.settle(first); };
    if (hold) { $('#table').classList.add('busy'); this.wait = setTimeout(() => this.v && go(), hold); } else go();
  }
  settle(first) {
    const { v } = this, key = v.players.map(p => p.id).join() + v.you;
    if (this.built !== key) { this.built = key; this.buildSeats(); this.layout(); }
    const events = this.todo;
    this.todo = [];
    this.render();
    if (this.moved) {
      const over = v.phase === 'over', talk = ['challenge', 'block', 'cblock'].includes(v.phase), left = over ? 0 : Math.max(0, this.deadline - Date.now());
      this.runTimer($(v.ask ? '#mtm i' : '#ctm i'), left, (talk ? v.opts.react : v.opts.timer) * 1000);
      this.moved = false;
    }
    this.play(events, first);
    if (v.phase === 'over' && !$('#modal').classList.contains('result')) { clearTimeout(this.resultT); this.resultT = setTimeout(() => this.onOver?.(), first ? 200 : 2200); }
  }

  // ---------- ที่นั่ง ----------
  seatHTML(p, hue) {
    return `<div class="av" style="--h:${hue}"><span>${esc([...p.name.replace(/^[เแโใไ]+/, '')][0] || '?')}</span><b class="n"></b></div><div class="cc"></div><div class="nm">${esc(p.name)}</div><div class="st"></div>`;
  }
  renderSeats() {
    const { v } = this, react = ['challenge', 'block', 'cblock'].includes(v.phase);
    for (const p of v.players) {
      const el = this.seats.get(p.id);
      if (!el) continue;
      const hit = v.act?.to === p.id && v.phase !== 'over';
      el.className = ['seat', v.turn === p.id && v.phase !== 'over' && 'on', p.out && 'out', this.isAway(p.id) && 'away', p.wait && react && 'think', hit && 'aimed', this.aim && !p.out && 'can', v.winner === p.id && 'won', this.eyed?.id === p.id && 'eyed'].filter(Boolean).join(' ');
      el.querySelector('.n').textContent = p.coins;
      el.querySelector('.n').hidden = p.out;
      const cards = p.cards.map(c => (c.r && (c.up || !v.watch || this.seeAll) ? `<i class="${c.up ? 'up' : ''}">${roleMini(c.r)}</i>` : '<i class="back"></i>')).join(''), box = el.querySelector('.cc');
      if (box.dataset.key !== cards) { box.dataset.key = cards; box.innerHTML = cards; }
      const st = p.out ? `ที่ ${p.place}` : v.phase === 'over' ? '' : react && p.wait ? 'กำลังคิด' : react && p.ok ? 'ผ่าน' : v.lose?.p === p.id ? 'เลือกไพ่' : hit ? 'เป้าหมาย' : '';
      const s = el.querySelector('.st');
      if (s.textContent !== st) s.textContent = st;
      s.className = 'st ' + (st === 'ผ่าน' ? 'yes' : st === 'เป้าหมาย' || st === 'เลือกไพ่' ? 'bad' : '');
    }
  }

  // ---------- กลางโต๊ะ ----------
  render() {
    const { v } = this;
    $('#table').dataset.phase = v.phase;
    this.renderSeats();
    this.renderCourt();
    this.renderMe();
    this.renderCards();
    this.renderActs();
    $('#status').innerHTML = this.statusText();
    this.put('clog', v.log.slice(-4).map(t => `<span>${esc(t)}</span>`).join(''));
  }
  statusText() {
    const { v } = this, n = v.players.filter(p => p.wait).length;
    if (v.phase === 'over') return 'จบเกม';
    if (v.ask) return { turn: '<b>ตาคุณ</b> เลือกหนึ่งอย่าง', swap: '<b>เลือกไพ่ที่จะเก็บ</b>', lose: '<b>เลือกไพ่ที่จะเสีย</b>' }[v.ask.k] || '<b>คุณว่ายังไง</b>';
    if (v.phase === 'turn' || v.phase === 'swap') return `ตาของ <b>${esc(this.name(v.turn))}</b>`;
    return v.phase === 'lose' ? `รอ <b>${esc(this.name(v.lose.p))}</b>` : `รอ <b>${n}</b> คนตัดสินใจ`;
  }
  /** สิ่งที่กำลังเกิดขึ้น: [รูปไพ่, บรรทัดหลัก, บรรทัดรอง, key] */
  scene() {
    const { v } = this, n = id => `<b>${esc(this.name(id))}</b>`, a = v.act && ACTS[v.act.a];
    const deed = a && `${a.name}${v.act.to ? ` ${n(v.act.to)}` : ''}${a.gain ? ` +${a.gain}` : ''}`;
    if (v.phase === 'over') return [`<div class="deck">${BACK}</div>`, `${n(v.winner)} ชนะ`, 'เหลือรอดเป็นคนสุดท้าย'];
    if (v.phase === 'turn') return [`<div class="deck">${BACK}<em>${v.deck}</em></div>`, v.turn === v.you ? '<b>ตาคุณ</b>' : `ตาของ ${n(v.turn)}`, `มี ${this.player(v.turn).coins} เหรียญ`];
    if (v.phase === 'lose') return [BACK, `${n(v.lose.p)} ต้องเสียไพ่ 1 ใบ`, WHY[v.lose.why]];
    if (v.phase === 'swap') return [roleSVG('ambassador'), `${n(v.act.by)} กำลังแลกไพ่`, 'จั่ว 2 ใบ คืน 2 ใบ'];
    if (v.phase === 'cblock') return [roleSVG(v.block.role), `${n(v.block.by)} <span>กันด้วย<b class="r" style="--h:${HUE[v.block.role]}">${ROLES[v.block.role].name}</b></span>`, `${n(v.act.by)} ${deed}`];
    if (a.role && v.phase === 'challenge') return [actCard(v.act.a), `${n(v.act.by)} <span>อ้างว่าเป็น<b class="r" style="--h:${HUE[a.role]}">${ROLES[a.role].name}</b></span>`, deed];
    return [actCard(v.act.a), `${n(v.act.by)} ${deed}`, `กันได้ด้วย${a.stop.map(r => ROLES[r].name).join('หรือ')}`];
  }
  renderCourt() {
    const { v } = this, [pic, a, b] = this.scene(), who = v.act ? v.act.by + v.act.a : v.turn;
    this.put('court', `<div class="claim k-${v.phase}" data-w="${esc(who)}"><div class="cv">${pic}</div><div class="cap"><p>${a}</p>${b ? `<small>${b}</small>` : ''}</div></div>`);
  }
  /** ฉากจับโกหก: ไพ่สั่น พลิก แล้วประทับตรา */
  showdown(e) {
    const n = id => `<b>${esc(this.name(id))}</b>`;
    closeModal();
    this.put('court', `<div class="claim duel ${e.real ? 'real' : 'fake'}"><div class="cv"><div class="turner"><div>${BACK}</div><div>${e.real ? roleSVG(e.role) : BACK}</div></div><b class="stamp">${e.real ? 'จริง!' : 'โกหก!'}</b></div><div class="cap"><p>${n(e.by)} จับโกหก ${n(e.p)}</p><small>${esc(this.name(e.p))} อ้างว่าเป็น${ROLES[e.role].name}</small></div></div>`);
    $('#status').innerHTML = '<b>จับโกหก!</b>';
    document.querySelectorAll('#table .tm i').forEach(i => i.getAnimations().forEach(x => x.cancel()));
    sfx('shout');
    this.at(1000, () => sfx('draw'));
    this.at(1450, () => { sfx(e.real ? 'turn' : 'hit'); if (!e.real) shake($('#felt'), 9); });
  }

  // ---------- ฝั่งเรา ----------
  renderMe() {
    const { v, me } = this;
    this.put('me', me
      ? `<div class="me-tag ${v.ask ? 'on' : ''}"><b>${esc(me.name)}</b></div><div class="purse">${coinSVG}<b>${me.coins}</b><span>เหรียญ</span></div><div class="acts">${showSwitch()}<button class="icon-btn" data-a="emote" aria-label="ส่งข้อความด่วน">${icon('smile')}</button></div>`
      : this.watchBar(this.eyed && `ไพ่ของ <b>${esc(this.eyed.name)}</b> · แตะชื่อเพื่อดูคนอื่น`));
  }
  renderCards() {
    const { v } = this, box = $('#cp-cards'), k = v.ask?.k, swap = k === 'swap';
    const e = this.eyed, list = e ? [...e.cards, ...(e.draw || []).map(r => ({ r, new: true }))] : !v.me ? [] : swap ? [...v.me.cards.filter(c => !c.up), ...v.me.draw.map(r => ({ r, new: true }))] : v.me.cards;
    const key = JSON.stringify([list, swap, e?.id]);
    if (this.card !== key) {
      this.card = key;
      box.innerHTML = list.map((c, i) => `<button class="hc ${c.up ? 'dead' : ''} ${c.new ? 'new' : ''}" data-i="${i}" aria-label="ไพ่ใบที่ ${i + 1}${c.up ? ` ${ROLES[c.r].name} เสียแล้ว` : ''}"><span class="pk">${roleSVG(c.r)}${c.up ? '' : cover()}</span>${c.up ? '<em>เสียแล้ว</em>' : ''}</button>`).join('') + (list.length ? '<p class="peek-tip">กดค้างที่ไพ่เพื่อแง้มดู</p>' : '');
    }
    $('#coup').classList.toggle('many', list.length > 2);
    const can = k === 'lose' || swap;
    box.querySelectorAll('.hc').forEach((b, i) => {
      b.classList.toggle('sel', this.sel.has(i));
      b.classList.toggle('free', can && !list[i].up);
      b.setAttribute('aria-pressed', this.sel.has(i));
    });
  }
  /** ข้อความเหนือปุ่ม: [เปิดเผยได้, ความลับที่เห็นเฉพาะตอนแง้ม] */
  words() {
    const { v } = this, me = v.me;
    if (this.eyed) return [this.eyed.draw ? 'กำลังเลือกไพ่ที่จะเก็บ' : this.eyed.out ? 'ออกจากเกมแล้ว' : this.members?.length > 6 ? 'คนที่รอนานสุดได้ลงเล่นรอบหน้า' : 'รอบหน้าคุณได้เล่นด้วย'];
    if (!me) return [''];
    const k = v.ask?.k, up = r => v.players.flatMap(p => p.cards).filter(c => c.up && c.r === r).length, mine = r => me.cards.filter(c => !c.up && c.r === r).length;
    if (v.phase === 'over') return [v.winner === v.you ? 'คุณรอดเป็นคนสุดท้าย' : ''];
    if (this.me.out) return ['คุณออกจากเกมแล้ว ดูต่อได้จนจบ'];
    const look = isHidden() ? ' กดค้างที่ไพ่เพื่อดูก่อนได้' : '';
    if (k === 'turn') return this.aim ? [`แตะคนที่จะโดน${ACTS[this.aim].name}`] : [this.me.coins >= MUST_COUP ? `มีครบ ${MUST_COUP} เหรียญ ต้องรัฐประหาร` : 'อ้างเป็นใครก็ได้ มีจริงหรือไม่ก็ได้', me.cards.filter(c => !c.up).map(c => ROLES[c.r].name).join(' กับ ')];
    if (k === 'lose') return [`${WHY[v.lose.why]} เลือกไพ่ที่จะเสีย${look}`];
    if (k === 'swap') return [`เลือกเก็บ ${me.cards.filter(c => !c.up).length} ใบ ที่เหลือคืนกอง${look}`];
    if (k === 'block') return [v.act.to ? `จะกัน${ACTS[v.act.a].name}ไหม` : 'จะอ้างดยุคเพื่อกันไหม'];
    if (k) { const r = k === 'cblock' ? v.block.role : v.act.role; return [`เชื่อไหมว่าเป็น${ROLES[r].name}`, `คุณถือ ${mine(r)} ใบ เปิดแล้ว ${up(r)} จาก 3 ใบ`]; }
    if (me.pre) return ['รอดูว่ามีใครจับโกหกไหม'];
    return ['รอคนอื่นก่อน'];
  }
  renderActs() {
    const { v } = this, [a, b] = this.words();
    this.put('cp-say', `<p>${a}</p>${b ? `<p class="secret">${b}</p>` : ''}`);
    this.put('cp-acts', this.buttons()).className = v.ask && v.ask.k !== 'turn' ? 'free' : this.aim ? 'aim' : 'grid';
  }
  buttons() {
    const { v } = this, k = v.ask?.k, off = this.sent ? 'disabled' : '', btn = (d, t, c) => `<button class="btn ${c}" ${d} ${off}>${t}</button>`;
    if (!v.me || this.me.out || v.phase === 'over') return '';
    if (this.aim) return v.players.filter(p => !p.out && p.id !== v.you).map(p => `<button class="btn paper sm" data-to="${esc(p.id)}">${esc(p.name)} <small>${p.coins}</small></button>`).join('') + '<button class="btn sm ghost" data-a="cancel">ยกเลิก</button>';
    if (k === 'lose') return `<button class="btn red" data-a="lose" ${this.sel.size === 1 ? off : 'disabled'}>หงายใบนี้</button>`;
    if (k === 'swap') { const n = v.me.cards.filter(c => !c.up).length; return `<button class="btn gold" data-a="keep" ${this.sel.size === n ? off : 'disabled'}>เก็บ ${this.sel.size}/${n} ใบ</button>`; }
    if (k && k !== 'turn') {
      return (k === 'block' ? '' : btn('data-a="doubt"', 'จับโกหก', 'red'))
        + (v.ask.stop || []).map(r => btn(`data-block="${r}"`, `<i class="face">${roleFace(r)}</i>กันด้วย${ROLES[r].name}`, 'gold')).join('')
        + btn('data-a="pass"', 'ปล่อยผ่าน', 'paper');
    }
    const c = this.me.coins, turn = k === 'turn' && !this.sent;
    return Object.entries(ACTS).map(([id, A]) => {
      const no = !turn || c < (A.cost || 0) || (c >= MUST_COUP && id !== 'coup');
      return `<button class="deed ${A.role ? 'role' : id}" data-do-act="${id}" ${no ? 'disabled' : ''} style="--h:${A.role ? HUE[A.role] : id === 'coup' ? '#a62a1d' : '#2f5d50'}">${A.role ? `<i class="face">${roleFace(A.role)}</i>` : ''}<b>${A.name}</b><small>${TAG[id]}</small></button>`;
    }).join('');
  }
  onHide() { this.renderSeats(); this.renderActs(); }

  // ---------- คำสั่ง ----------
  click(e) {
    const b = e.target.closest('button');
    if (!b || b.disabled || !this.v || this.busy > Date.now()) return;
    const { v } = this, d = b.dataset, k = v.ask?.k;
    if (d.i !== undefined) {
      if (!b.classList.contains('free')) return;
      const i = +d.i, n = k === 'swap' ? v.me.cards.filter(c => !c.up).length : 1;
      if (this.sel.has(i)) this.sel.delete(i); else { if (this.sel.size >= n) this.sel.delete([...this.sel][0]); this.sel.add(i); }
      sfx('tap');
      this.renderCards();
      return this.renderActs();
    }
    if (d.doAct) {
      const A = ACTS[d.doAct], foes = v.players.filter(p => !p.out && p.id !== v.you);
      if (!A.aim) return this.tell({ type: 'do', a: d.doAct });
      this.aim = d.doAct;
      if (foes.length === 1) return this.hit(foes[0].id);
      sfx('tap');
      return this.render();
    }
    if (d.to) return this.hit(d.to);
    if (d.block) return this.tell({ type: 'block', role: d.block });
    if (d.a === 'cancel') { this.aim = null; return this.render(); }
    if (d.a === 'doubt' || d.a === 'pass') return this.tell({ type: d.a });
    if (d.a === 'lose') return this.tell({ type: 'lose', i: [...this.sel][0] });
    if (d.a === 'keep') return this.tell({ type: 'keep', keep: [...this.sel] });
  }
  hit(to) { const a = this.aim; if (!a) return; this.aim = null; this.tell({ type: 'do', a, to }); }
  tell(a) { this.sent = 1; this.renderSeats(); this.renderActs(); this.send(a); }

  // ---------- ฉาก ----------
  play(events, first) {
    if (first) {
      if (events.some(e => e.t === 'start')) {
        const from = $('#court .cv').getBoundingClientRect();
        this.v.players.forEach((p, i) => { for (let k = 0; k < 2; k++) fly(BACK, from, p.id === this.v.you ? $('#cp-cards').querySelectorAll('.hc')[k]?.getBoundingClientRect() : this.smallAt(p.id), { delay: (k * this.v.players.length + i) * 90, ms: 420, spin: -90 }); });
        sfx('draw');
      }
      return;
    }
    const { v } = this;
    let t = 0;
    for (const e of events) {
      const mine = e.p === v.you, name = this.name(e.p);
      if (e.t === 'act') {
        this.at(t, () => {
          sfx(e.a === 'coup' ? 'gun' : 'play');
          if (e.cost) for (let i = 0; i < Math.min(5, e.cost); i++) fly(coinFly, this.dot(this.purse(e.p)), this.dot($('#court').getBoundingClientRect()), { delay: i * 55, ms: 420 });
          if (e.a === 'coup') { callout('รัฐประหาร!', 'red', `${name} ล้ม ${this.name(e.to)}`); shake($('#felt'), 14); }
        });
      } else if (e.t === 'block') this.at(t, () => sfx('skip'));
      else if (e.t === 'stopped') this.at(t, () => { sfx('lose'); callout('ถูกกัน', '', `${ACTS[e.a].name}ไม่สำเร็จ`); });
      else if (e.t === 'coins') {
        this.at(t, () => {
          const from = e.from ? this.purse(e.from) : $('#court').getBoundingClientRect();
          for (let i = 0; i < e.n; i++) fly(coinFly, this.dot(from), this.dot(this.purse(e.p)), { delay: i * 90, ms: 480, spin: 180 });
          setTimeout(() => { sfx('chip'); floatText(this.purse(e.p), `+${e.n}`); if (e.from) floatText(this.purse(e.from), `−${e.n}`, 'red'); }, 420);
        });
      } else if (e.t === 'hit') this.at(t, () => { if (e.a === 'kill') { sfx('gun'); callout('ลอบสังหาร!', 'red', this.name(e.to)); } if (e.to === v.you) shake($('#felt'), 12); });
      else if (e.t === 'lose') {
        this.at(t, () => {
          const el = mine ? $('#cp-cards').querySelectorAll('.hc')[e.i] : this.seats.get(e.p)?.querySelectorAll('.cc i')[e.i];
          el?.animate([{ transform: 'rotateY(180deg) scale(1.9)' }, { transform: 'rotateY(0) scale(1.9)', offset: 0.45 }, { transform: 'rotateY(0) scale(1.9)', offset: 0.7 }, { transform: 'none' }], { duration: 1100, easing: 'ease-in-out' });
          sfx(e.out ? 'out' : 'hit');
          floatText(mine ? this.myRect() : this.seatRect(e.p), `เสีย${ROLES[e.role].name}`, 'red');
          if (e.out) this.at(500, () => callout(mine ? 'คุณตกรอบ' : 'ตกรอบ', 'red', mine ? '' : name));
        });
        t += e.out ? 700 : 300;
      } else if (e.t === 'draw' || e.t === 'swapped') {
        this.at(t, () => { sfx('draw'); const c = this.smallAt(e.p), d = this.dot($('#court .cv').getBoundingClientRect(), 60); for (let i = 0; i < 2; i++) fly(BACK, e.t === 'draw' ? d : c, e.t === 'draw' ? c : d, { delay: i * 90, ms: 460 }); });
      } else if (e.t === 'turn' && mine) this.at(t + 250, () => sfx('turn'));
      else if (e.t === 'over') this.at(t + 300, () => { if (mine) callout('คุณชนะ!', 'gold'); const r = mine ? this.myRect() : this.seatRect(e.p); if (r) { const c = center(r); burst(c.x, c.y, GOLDS, 24, 340); } });
    }
  }
  dot(r, w = 26) { if (!r) return null; const c = center(r); return { left: c.x - w / 2, top: c.y - w * 0.75, width: w, height: w * 1.5 }; }
  celebrate() { sfx('win'); confetti([...GOLDS, INK, '#7a3fa6']); }
}
