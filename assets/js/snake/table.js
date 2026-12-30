// โต๊ะ RTB บันไดงู: กระดาน ตัวเดินของทุกคน และเล่าเหตุการณ์ตามเวลาที่ห้องกำหนด (at) ทุกเครื่องจึงเห็นพร้อมกัน
import { $, esc, icon, modal, closeModal } from '../ui.js';
import { burst, calm, center, confetti, floatText, shake } from '../fx.js';
import { sfx, note } from '../sound.js';
import { Table } from '../table.js';
import { CARDS, GAIN, GOAL, ahead, canUse, jumpOf } from './engine.js';
import { KINDS } from './quiz.js';
import { COLOURS, H, LANE, PAD, SIGNS, W, at, board, cardPic, castle, die, mark, spine, token } from './art.js';

const GOLD = ['#f2a916', '#ffd36b', '#fff6e0'], wait = ms => new Promise(ok => setTimeout(ok, ms));

export class SnakeTable extends Table {
  centerHTML = '<div id="sn"><div id="sn-g"></div><p id="sn-log" aria-live="polite"></p><div id="sn-men"></div></div><div id="sn-stage"></div>';
  dockHTML = `<div id="me"><i class="tm"><i></i></i><span id="sn-me"></span><div class="me-tag" id="sn-say" aria-live="polite"></div><div id="sn-hand"></div><div class="acts" id="sn-acts"></div></div>`;
  vis = null; // สิ่งที่จอแสดงอยู่ตอนนี้ ตามหลังสถานะจริงระหว่างเล่าเหตุการณ์
  jobs = [];
  busy = false;

  bind() {
    $('#sn-stage').addEventListener('click', e => { const b = e.target.closest('[data-sign]'); if (b) this.sign(+b.dataset.sign); });
    $('#dock').addEventListener('click', e => {
      const b = e.target.closest('[data-b]');
      if (!b || !this.v) return;
      const [k, x] = b.dataset.b.split(':');
      if (k === 'emote') this.askEmote(); else if (k === 'roll') this.roll(); else if (k === 'card') this.card(x);
    });
    this.keys ||= (document.addEventListener('keydown', e => {
      if (e.code !== 'Space' || !$('#sn') || document.body.dataset.screen !== 'table' || $('dialog[open]') || e.target.closest?.('button,input,textarea')) return;
      if ($('#sn-acts [data-b=roll]')) { e.preventDefault(); this.roll(); }
    }), true);
  }
  reset() {
    this.stop();
    this.shut();
    super.reset();
    this.vis = this.men = null;
    this.sent = this.stageKey = '';
    for (const s of ['#sn-stage', '#sn-men', '#sn-log', '#sn-g']) if ($(s)) $(s).innerHTML = '';
  }
  onPin() {}
  pin() {} // กระดานเปิดหมด ไม่ต้องเลือกดูใคร

  // ---------- รับสถานะใหม่ ----------
  update(v, events, left, members) {
    if (events.some(e => e.t === 'start')) { this.reset(); closeModal(); }
    const old = this.v, first = !this.vis, tale = events.filter(e => e.at !== undefined);
    if (this.busy && tale.length) { this.stop(); this.snap(old); }
    this.v = v;
    this.members = members || this.members;
    this.endAt = left ? performance.now() + left : 0;
    document.body.dataset.mode = v.mode;
    if (this.seats.size !== v.players.length || v.players.some(p => !this.seats.has(p.id))) this.buildSeats();
    if (first) this.build();
    if (old?.seq !== v.seq) this.sent = '';
    if (first || (tale.length && old && v.seq !== old.seq + 1)) this.snap(v);
    if (tale.length && !first) this.tell(tale); else if (!this.busy) { this.snap(v); this.rest(); } // เผื่อเน็ตหลุดแล้วพลาดเหตุการณ์ไปบางช่วง
    this.renderSeats();
  }
  snap(v) { this.vis = { pos: v.players.map(p => p.pos), cards: v.players.map(p => [...p.cards]) }; this.spread(); }
  stop() { this.jobs.forEach(clearTimeout); this.jobs = []; this.busy = false; }
  /** เล่าเหตุการณ์ตามเวลา แล้วค่อยเปิดปุ่มให้กด */
  tell(list) {
    const { v } = this, t0 = performance.now();
    this.busy = true;
    if (!list.some(e => e.t === 'answer')) this.stage(''); // หน้าคำถามค้างไว้รอเฉลย
    this.runTimer($('#me .tm i'), 0);
    this.renderDock();
    if (document.hidden) { this.stop(); this.stage(''); this.snap(v); return this.rest(); }
    for (const e of list) this.jobs.push(setTimeout(() => { this.now(e); this.renderSeats(); this.renderDock(); }, Math.max(0, e.at - (performance.now() - t0))));
    this.jobs.push(setTimeout(() => { this.stop(); this.snap(this.v); this.rest(); this.renderSeats(); }, v.hold));
  }
  /** ถึงช่วงให้คนตัดสินใจ */
  rest() {
    const { v } = this, left = this.endAt - performance.now(), on = v.phase !== 'over' && left > 0;
    if (v.phase === 'over') { clearTimeout(this.resultT); this.resultT = setTimeout(() => this.onOver?.(), 600); }
    if (v.phase === 'quiz') this.quiz(v, left); else if (v.phase === 'duel') this.duel(v); else this.stage('');
    this.runTimer([$('#me .tm i'), $('#sn-stage .tm i')], on ? left : 0, v.limit * 1000);
    this.renderDock();
  }

  // ---------- เล่าทีละเหตุการณ์ ----------
  who(i) { const p = this.v.players[i]; return p.id === this.v.you ? '<b class="you">คุณ</b>' : `<b style="--h:${COLOURS[i]}">${esc(p.name)}</b>`; }
  names(l) { return l.length > 3 ? `${l.slice(0, 2).map(i => this.who(i)).join(' ')} และอีก ${l.length - 2} คน` : l.map(i => this.who(i)).join(' '); }
  say(html, tone = '') {
    const el = $('#sn-log');
    el.className = tone + (this.vis.pos.includes(0) ? ' low' : ''); // ลานยังมีคนยืนรอออกตัว
    el.innerHTML = `<span>${html}</span>`;
    if (!calm.matches) el.firstChild.animate([{ opacity: 0, transform: 'translateY(60%)' }, { opacity: 1, transform: 'none' }], 220);
  }
  now(e) {
    const { v, vis } = this, mine = l => l.find(x => (x.p ?? x[0]) === v.me);
    switch (e.t) {
      case 'dice': {
        sfx('draw');
        for (const [i, d, card] of e.list) { this.badge(i, d.reduce((a, b) => a + b, 0), card); if (card) this.drop(i, card); }
        const own = mine(e.list) || (e.list.length === 1 && e.list[0]);
        if (own) this.dice(own[1], own[2]);
        this.say(e.list.length > 1 ? 'ทุกคนทอยพร้อมกัน' : `${this.who(e.list[0][0])} ทอยได้ ${e.list[0][1].join(' + ')}`);
        break;
      }
      case 'go': {
        this.stage('');
        const own = mine(e.list) || (e.list.length === 1 && e.list[0]);
        for (const m of e.list) this.walk(m, e.ms);
        if (own) own.path.forEach((_, k) => this.jobs.push(setTimeout(() => note(k), k * e.ms))); else sfx('play');
        break;
      }
      case 'slide': {
        for (const m of e.list) this.slide(m);
        const own = mine(e.list), m = own || e.list[0], more = e.list.length > 1 && !own ? ` และอีก ${e.list.length - 1} คน` : '';
        this.say(m.safe ? `เกราะช่วย ${this.who(m.p)} ไว้จากงู${more}` : `${this.who(m.p)} ${m.up ? `ขึ้นบันไดไป ${m.to}` : `โดนงูพาลงไป ${m.to}`}${more}`, m.up || m.safe ? 'good' : 'bad');
        sfx(m.up ? 'rev' : m.safe ? 'chip' : 'skip');
        break;
      }
      case 'gift':
        for (const [i, k] of e.list) { if (vis.cards[i].length > 1) vis.cards[i].shift(); vis.cards[i].push(k); const r = this.manRect(i); if (r) { const c = center(r); burst(c.x, c.y, ['#d65a9b', '#ffd36b'], 10, 170); } this.pop(i, cardPic(k)); }
        { const own = mine(e.list); if (own) this.stage(`<div class="sn-got">${cardPic(own[1])}<span><small>เปิดกล่องได้</small><b>${CARDS[own[1]][0]}</b><em>${CARDS[own[1]][1]}</em></span></div>`, 'got'); this.say(own ? `คุณได้การ์ด${CARDS[own[1]][0]}` : `${this.names(e.list.map(x => x[0]))} ได้การ์ดจากกล่อง`, 'good'); }
        sfx('chip');
        this.renderDock();
        break;
      case 'trick': this.trick(e); break;
      case 'duel': this.duelEnd(e); break;
      case 'answer': this.answer(e); break;
    }
  }
  drop(i, k) { const l = this.vis.cards[i], at = l.indexOf(k); if (at >= 0) l.splice(at, 1); if (i === this.v.me) this.renderDock(); }
  /** แต้มลอยเหนือหัวตัวเดิน */
  badge(i, n, card = '') { const b = this.men[i].querySelector('b'); b.className = card; b.textContent = n; if (!calm.matches) b.animate([{ scale: 0 }, { scale: 1.35, offset: 0.6 }, { scale: 1 }], 380); this.jobs.push(setTimeout(() => { b.textContent = ''; }, 1500)); }
  pop(i, html) { const s = document.createElement('i'); s.className = 'up'; s.innerHTML = html; this.men[i].append(s); setTimeout(() => s.remove(), 1400); }
  dice(d, card) {
    this.stage(`<div class="sn-dice ${card}">${d.map(() => '<i></i>').join('')}</div>`, 'roll');
    [...$('#sn-stage').querySelectorAll('.sn-dice i')].forEach((el, k) => {
      let n = 0;
      if (calm.matches || card === 'gold') { el.innerHTML = die(d[k]); if (calm.matches) return; }
      const spin = setInterval(() => { if (++n > 5 || !el.isConnected) { clearInterval(spin); el.innerHTML = die(d[k]); if (el.isConnected) sfx('play'); return; } if (card !== 'gold') el.innerHTML = die(1 + Math.floor(Math.random() * 6)); }, 75);
      el.animate([{ transform: `translate(${k ? 90 : -90}px,70px) rotate(${k ? 420 : -380}deg) scale(.6)`, opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: 'rotate(8deg) scale(1.1)', offset: 0.8 }, { transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.2,.7,.3,1)' });
    });
  }
  async trick({ card, p, q, safe, was, now }) {
    const { vis } = this, run = this.jobs;
    this.drop(p, card);
    this.stage(`<div class="sn-got">${cardPic(card)}<span><small>${this.who(p)} ใช้${CARDS[card][0]}</small><b>${card === 'hook' ? `ดึง ${this.who(q)}` : `สลับที่กับ ${this.who(q)}`}</b><em>${safe ? 'แต่เกราะกันไว้ได้' : card === 'hook' ? `ถอยไปช่อง ${now[1]}` : `ช่อง ${was[0]} กับช่อง ${was[1]}`}</em></span></div>`, 'got top');
    this.say(`${this.who(p)} ใช้${CARDS[card][0]}กับ ${this.who(q)}${safe ? ' แต่เกราะกันไว้' : ''}`, q === this.v.me && !safe ? 'bad' : '');
    sfx('shout');
    this.pop(q, cardPic(safe ? 'shield' : card));
    if (safe) { this.drop(q, 'shield'); return; }
    await wait(620);
    if (run !== this.jobs || !this.vis) return;
    sfx('hit');
    if (card === 'swap') { this.leap(p, now[0]); this.leap(q, now[1]); } else this.leap(q, now[1]);
    [vis.pos[p], vis.pos[q]] = now;
    if (q === this.v.me) shake($('#sn'), 8);
  }

  // ---------- ดวล ----------
  duel(v) {
    const mine = v.duel.groups.find(g => g.list.includes(v.me)), can = mine && v.players[v.me].wait && !this.sent;
    const foe = g => g.list.filter(i => i !== v.me).map(i => this.who(i)).join(' ');
    const key = `duel${v.seq}${can}`;
    if (this.stageKey === key) return;
    this.stage(mine
      ? `<div class="sn-duel"><i class="tm"><i></i></i><h2>ชนกันที่ช่อง ${mine.at}!</h2><p>ดวลกับ ${foe(mine)} คนแพ้ถอย ${GAIN.duel} ช่อง</p>${can ? `<div class="sn-signs">${SIGNS.map(([n, s], k) => `<button data-sign="${k}">${s}<b>${n}</b></button>`).join('')}</div>` : `<div class="sn-signs"><button class="sel" disabled>${this.sent || v.players[v.me].act ? SIGNS[this.mySign ?? v.players[v.me].act?.sign ?? 0][1] : ''}<b>รอคู่ดวล</b></button></div>`}</div>`
      : `<div class="sn-got">${SIGNS[0][1]}<span><small>กำลังดวลกัน</small><b>${v.duel.groups.slice(0, 2).map(g => this.names(g.list)).join('<br>')}</b><em>${v.duel.groups.length > 2 ? `รวม ${v.duel.groups.length} คู่ ` : ''}คนแพ้ถอย ${GAIN.duel} ช่อง</em></span></div>`, mine ? '' : 'got top', key);
    if (can) sfx('turn');
  }
  sign(k) {
    const { v } = this;
    if (this.busy || this.sent || v.phase !== 'duel' || !v.players[v.me]?.wait) return;
    this.sent = 'duel';
    this.mySign = k;
    sfx('tap');
    this.send({ type: 'sign', v: k });
    if (!this.busy && this.v.phase === 'duel') this.duel(this.v);
    this.renderDock();
  }
  duelEnd({ groups }) {
    const { v } = this, shown = [...groups].sort((a, b) => b.list.some(x => x[0] === v.me) - a.list.some(x => x[0] === v.me)).slice(0, 3);
    this.stage(`<div class="sn-duel end">${shown.map(g => `<section><small>ช่อง ${g.at}</small><div>${g.list.map(([i, s, lose, safe]) => `<span class="${lose ? 'lose' : ''}"><i>${token(i)}</i>${SIGNS[s][1]}<b>${v.players[i].id === v.you ? 'คุณ' : esc(v.players[i].name)}</b><em>${lose ? (safe ? 'เกราะกันไว้' : `ถอย ${GAIN.duel}`) : g.list.some(x => x[2]) ? 'ชนะ' : 'เสมอ'}</em></span>`).join('')}</div></section>`).join('')}${groups.length > 3 ? `<small>และอีก ${groups.length - 3} คู่</small>` : ''}</div>`);
    const own = groups.flatMap(g => g.list).find(x => x[0] === v.me), beat = groups.find(g => g.list.includes(own))?.list.some(x => x[2]);
    for (const g of groups) for (const [i, , lose, safe] of g.list) if (lose && safe) this.drop(i, 'shield');
    sfx(own ? (own[2] && !own[3] ? 'lose' : beat ? 'shout' : 'chip') : 'hit');
    const lost = groups.flatMap(g => g.list.filter(x => x[2]).map(x => x[0]));
    this.say(lost.length ? `${this.names(lost)} แพ้ดวล` : 'ดวลเสมอ ไม่มีใครถอย', own?.[2] ? 'bad' : '');
  }

  // ---------- คำถาม ----------
  stake(e) {
    const { v } = this, gate = e.gate.includes(v.me), on = e.on.includes(v.me);
    return v.me < 0 ? 'ทุกคนตอบข้อเดียวกัน' : gate ? 'ด่านสุดท้าย ตอบถูกชนะเลย!' : on ? `ถูกเดินหน้า ${GAIN.right} ผิดถอย ${GAIN.wrong}` : `ตอบถูกได้เดินฟรี ${GAIN.bystand} ช่อง`;
  }
  quiz(v, left) {
    const key = 'quiz' + v.seq;
    if (this.stageKey === key) return this.answered();
    this.open({ ...v.quiz }, key, v.players[v.me]?.wait && left > 0);
    sfx(v.quiz.gate.length ? 'bell' : 'turn');
  }
  /** กางป้ายคำถาม; live = ยังตอบได้ */
  open(e, key, live) {
    const K = KINDS[e.k], chips = l => l.map(i => `<i title="${esc(this.v.players[i].name)}">${token(i)}</i>`).join('');
    this.stage(`<div id="sn-q" class="${e.gate.length ? 'gate' : ''}"><i class="tm"><i></i></i><header><span>${e.gate.length ? castle : mark}</span><div><b>${K[2]}</b><small>${this.stake(e)}</small></div><p>${chips(e.gate.length ? e.gate : e.on)}</p></header><div id="sn-qb"><div id="pt-box" class="${live ? '' : 'done'}"></div></div><footer></footer></div>`, 'ask', key);
    const box = $('#pt-box'), off = [], c = this.c = { live, off }, t0 = performance.now();
    const on = (el, type, fn) => { const f = x => { if (c.live) fn(x); }; el.addEventListener(type, f); off.push(() => el.removeEventListener(type, f)); };
    this.fit();
    this.ui = K[4].ui({
      box, q: e.q, sfx, note, v: () => this.v, elapsed: () => performance.now() - t0, on: (type, fn) => on(box, type, fn),
      key: fn => on(document, 'keydown', x => { if (!$('dialog[open]') && !/^(INPUT|TEXTAREA)$/.test(x.target.tagName) && !x.ctrlKey && !x.metaKey && !x.altKey) fn(x); }),
      send: a => { if (!c.live) return; c.live = false; box.classList.add('done'); this.pickd = a; this.sent = 'quiz'; this.send({ type: 'ans', v: a }); if (!this.busy) { this.renderDock(); this.answered(); } },
      bad() {}, pop() {},
    });
    this.fit();
    this.pickd = this.v.players[this.v.me]?.act?.a ?? null;
    this.answered();
  }
  answered() {
    const el = $('#sn-q footer'), { v } = this;
    if (!el || v.phase !== 'quiz') return;
    const n = v.players.filter(p => p.wait).length;
    el.innerHTML = n ? `${v.players.map((p, i) => `<i class="${p.wait ? '' : 'ok'}">${token(i)}</i>`).join('')}<span>${v.players[v.me]?.wait && !this.sent ? 'ตอบแล้ว ' + (v.players.length - n) + ' คน' : `รออีก ${n} คน`}</span>` : '';
  }
  shut() { this.ui?.off?.(); this.c?.off.forEach(f => f()); this.ui = this.c = null; }
  answer(e) {
    const { v } = this, me = v.me;
    if (!$('#sn-q')) this.open(e, 'told', false);
    if (this.c) this.c.live = false;
    this.runTimer($('#me .tm i'), 0);
    $('#pt-box').classList.add('done');
    const mine = me >= 0 ? e.list[me][1] : null, ok = mine === e.key, right = e.list.filter(x => x[1] === e.key).map(x => x[0]);
    this.ui?.show?.({ key: e.key, me: { a: mine < 0 ? null : mine } });
    const step = i => { const good = right.includes(i); return e.gate.includes(i) ? (i === e.win ? 'ชนะ!' : good ? '' : -GAIN.gate) : (good ? (e.on.includes(i) ? GAIN.right : GAIN.bystand) : e.on.includes(i) ? -GAIN.wrong : 0) + (i === e.fast ? GAIN.fast : 0); };
    const foot = $('#sn-q footer');
    foot.className = 'told';
    foot.innerHTML = e.list.map(([i]) => { const s = step(i); return `<i class="${right.includes(i) ? 'ok' : 'no'} ${i === e.fast ? 'fast' : ''}">${token(i)}<b>${s > 0 ? '+' + s : s || ''}</b></i>`; }).join('');
    this.fit();
    const s = me >= 0 && step(me), small = $('#sn-q header small');
    small.textContent = me < 0 ? `ตอบถูก ${right.length} คน` : ok ? (s === 'ชนะ!' ? 'ถูกต้อง คุณเข้าเส้นชัย!' : e.fast === me ? `ถูกและไวที่สุด เดินหน้า ${s}` : s ? `ถูกต้อง เดินหน้า ${s}` : 'ถูกต้อง แต่ช้ากว่าเพื่อน') : s ? `${mine === null || mine < 0 ? 'ไม่ทันตอบ' : 'ยังไม่ถูก'} ถอยหลัง ${-s}` : mine < 0 ? 'ไม่ทันตอบ' : 'ยังไม่ถูก';
    small.className = me < 0 ? '' : ok ? 'good' : 'bad';
    this.say(right.length ? `ตอบถูก ${right.length} คน ไวสุดคือ ${this.who(e.fast)}` : 'ข้อนี้ไม่มีใครตอบถูก');
    sfx(ok ? 'shout' : me < 0 ? 'chip' : 'lose');
    if (e.win >= 0) this.jobs.push(setTimeout(() => { this.stage(''); const r = this.manRect(e.win); this.leap(e.win, GOAL); if (r) { const c = center(r); burst(c.x, c.y, GOLD, 30, 340); } this.say(`${this.who(e.win)} เข้าเส้นชัย!`, 'good'); }, 2300));
  }
  /** วางของกลางโต๊ะ; key กันไม่ให้วาดซ้ำของเดิม */
  stage(html, cls = '', key = '') {
    if (!html && !this.stageKey && !$('#sn-stage').firstChild) return;
    this.shut();
    this.stageKey = html ? key || 'x' : '';
    $('#sn-stage').className = html ? 'on ' + cls : '';
    const box = $('#sn-stage'), el = (box.innerHTML = html, box.firstElementChild);
    if (el && cls !== 'ask') { const k = Math.min(1, (box.clientHeight - 12) / el.offsetHeight, (box.clientWidth - 8) / el.offsetWidth); if (k < 0.99) el.style.scale = k; } // ดวลหลายคู่บนจอเตี้ย ย่อให้พอดี
  }

  // ---------- กระดานและตัวเดิน ----------
  build() {
    const { v } = this;
    $('#sn-g').innerHTML = board(v.b, v.map);
    $('#sn-men').innerHTML = v.players.map((p, i) => `<i class="mn ${i === v.me ? 'me' : ''}">${token(i)}<b></b></i>`).join('');
    this.men = [...$('#sn-men').children];
    this.layout();
  }
  xy(n) { const [x, y] = n ? at(n) : [PAD + 5, W + LANE * 0.42]; return [x * this.u, (y + (n ? 0.1 : 0)) * this.u]; }
  put(x, y, more = '') { return `translate(${x}px,${y}px) translate(-50%,-60%) ${more}`; }
  /** หลายคนยืนช่องเดียวกัน: เรียงเป็นแถวไม่ให้บังกันมิด ตัวเราอยู่หน้าสุด */
  spread(slow) {
    if (!this.men || !this.vis) return;
    const { vis, v, u } = this, by = new Map(), tk = u * 0.74;
    vis.pos.forEach((n, i) => (by.get(n) || by.set(n, []).get(n)).push(i));
    this.slot = [];
    for (const [n, list] of by) {
      const [x, y] = this.xy(n), k = list.length, home = !n, cols = home ? k : k < 3 ? k : k < 5 ? 2 : 3, rows = Math.ceil(k / cols), small = home || k < 2 ? 1 : k < 3 ? 0.84 : 0.7;
      const gx = home ? Math.min(u * 0.92, (9.4 * u - tk) / Math.max(1, k - 1)) : Math.min(tk * small * 0.72, (u * 1.02 - tk * small) / Math.max(1, cols - 1)), gy = u * 0.34;
      if (!home) list.sort((a, b) => (a === v.me) - (b === v.me));
      list.forEach((i, j) => {
        const r = Math.floor(j / cols), inRow = Math.min(cols, k - r * cols);
        this.slot[i] = [x + (j % cols - (inRow - 1) / 2) * gx, y + (r - (rows - 1) / 2) * gy, small];
        this.men[i].style.zIndex = i === v.me ? 40 : 10 + j;
      });
    }
    this.men.forEach((el, i) => { const [x, y, s] = this.slot[i]; el.style.transition = slow && !calm.matches ? 'transform .28s cubic-bezier(.2,.8,.2,1)' : 'none'; el.style.transform = this.put(x, y, `scale(${s})`); });
    $('#sn-log').classList.toggle('low', by.has(0));
  }
  run(i, frames, ms, easing = 'linear') {
    const el = this.men[i];
    el.style.zIndex = i === this.v.me ? 60 : 50;
    if (calm.matches) { this.jobs.push(setTimeout(() => this.spread(), ms)); return; }
    const a = el.animate(frames, { duration: ms, easing, fill: 'forwards' });
    a.finished.then(() => { if (this.vis) this.spread(true); a.cancel(); }, () => {});
  }
  walk({ p, path }, ms) {
    const [sx, sy] = this.slot[p], jump = this.u * 0.34, frames = [{ transform: this.put(sx, sy) }];
    let px = sx, py = sy;
    path.forEach((n, k) => {
      const [x, y] = this.xy(n);
      frames.push({ transform: this.put((px + x) / 2, (py + y) / 2 - jump, 'scale(1.06,1)'), offset: (k + 0.5) / path.length }, { transform: this.put(x, y, 'scale(1.05,.93)'), offset: (k + 1) / path.length });
      [px, py] = [x, y];
    });
    this.vis.pos[p] = path.at(-1);
    this.run(p, frames, path.length * ms);
  }
  slide({ p, from, to, up, safe }) {
    const { u } = this, y0 = 0.1 * u;
    if (safe) { this.drop(p, 'shield'); this.pop(p, cardPic('shield')); return; }
    const a = this.xy(from), b = this.xy(to), n = 9;
    const frames = up ? Array.from({ length: n + 1 }, (_, i) => ({ transform: this.put(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, `rotate(${i === n ? 0 : i % 2 ? 9 : -9}deg)`) }))
      : spine(from, to, 16).map(([x, y], i) => ({ transform: this.put(x * u, y * u + y0 * (i / 16), `rotate(${i === 16 ? 0 : i % 4 < 2 ? 16 : -16}deg) scale(${i === 16 ? 1 : 0.86})`) }));
    this.vis.pos[p] = to;
    this.run(p, frames, 1000, 'ease-in-out');
    if (p === this.v.me) this.jobs.push(setTimeout(() => { const r = this.manRect(p); floatText(r, `${up ? '+' : '−'}${Math.abs(to - from)}`, up ? 'gold' : 'red'); if (up) { const c = center(r); burst(c.x, c.y, GOLD, 16, 220); } else shake($('#sn'), 6); }, 950));
  }
  leap(p, to) {
    const a = this.slot[p], b = this.xy(to);
    this.vis.pos[p] = to;
    this.run(p, [{ transform: this.put(a[0], a[1]) }, { transform: this.put((a[0] + b[0]) / 2, Math.min(a[1], b[1]) - this.u, 'scale(1.5) rotate(14deg)') }, { transform: this.put(...b) }], 680, 'cubic-bezier(.4,0,.3,1)');
  }
  manRect(i) { return this.men?.[i]?.getBoundingClientRect(); }

  // ---------- ปุ่ม ----------
  roll(more = {}) {
    const { v } = this;
    if (this.busy || this.sent || !v.players[v.me]?.wait || v.phase !== 'roll') return;
    this.sent = 'roll';
    sfx('tap');
    this.send({ type: 'roll', ...more });
    this.renderDock();
  }
  /** แตะการ์ด: อ่านว่าทำอะไร แล้วใช้พร้อมทอยได้เลย */
  async card(k) {
    const { v } = this, i = v.me, now = () => !this.busy && !this.sent && this.v.phase === 'roll' && this.v.players[i]?.wait && this.v.seq === v.seq, ok = now() && canUse(v, i, k), [name, text] = CARDS[k], a = k === 'swap' ? ahead(v.players, i) : -1;
    const foes = v.players.map((p, j) => [p, j]).filter(([p, j]) => j !== i && p.pos > 0).sort((x, y) => y[0].pos - x[0].pos);
    const body = !ok ? `<p class="note">${k === 'shield' ? 'ถือไว้เฉยๆ เกราะทำงานเองเมื่อถึงคราวจำเป็น' : now() ? (k === 'swap' ? 'ตอนนี้ไม่มีใครนำหน้าคุณ' : 'ยังไม่มีใครออกตัว') : 'ใช้ได้ตอนถึงตาทอย'}</p><div class="row"><button class="btn gold" data-v="">ปิด</button></div>`
      : k === 'gold' ? `<div class="sn-six">${[1, 2, 3, 4, 5, 6].map(n => { const x = Math.min(GOAL, v.players[i].pos + n), to = jumpOf(v, x); return `<button data-v="${n}">${die(n)}<small class="${to ? (to > x ? 'good' : 'bad') : ''}">${to ? `${to > x ? 'บันไดไป' : 'งูไป'} ${to}` : x === GOAL ? 'ถึงประตู' : v.map[x] === 'quiz' ? 'คำถาม' : v.map[x] === 'gift' ? 'กล่อง' : `ช่อง ${x}`}</small></button>`; }).join('')}</div>`
        : k === 'hook' ? `<div class="sn-foes">${foes.map(([p, j]) => `<button data-v="${j}">${token(j)}<b>${esc(p.name)}</b><small>${p.pos} → ${Math.max(0, p.pos - GAIN.hook)}</small></button>`).join('')}</div>`
          : `<div class="row"><button class="btn paper" data-v="">ยังก่อน</button><button class="btn gold" data-v="1">ใช้แล้วทอยเลย</button></div>`;
    const x = await modal(`<div class="sn-card">${cardPic(k)}<div><h2>${name}</h2><p>${text}${a >= 0 && ok ? ` ตอนนี้คือ ${this.who(a)} ที่ช่อง ${v.players[a].pos}` : ''}</p></div></div>${body}`, { cls: 'snake' });
    if (!x || !now()) return;
    this.roll({ card: k, ...(k === 'gold' && { n: +x }), ...(k === 'hook' && { to: +x }) });
  }
  renderDock() {
    const { v } = this, me = v.players[v.me], say = $('#sn-say'), acts = $('#sn-acts'), hand = $('#sn-hand');
    if (!say) return;
    if (!me) { $('#sn-me').innerHTML = hand.innerHTML = acts.innerHTML = ''; say.className = 'me-tag watch'; say.innerHTML = `<b>${icon('eye')}โหมดคนดู</b><span>รอบหน้าได้เล่น</span>`; return; }
    if ($('#sn-me').dataset.k !== String(v.me)) { $('#sn-me').dataset.k = v.me; $('#sn-me').innerHTML = token(v.me); }
    const { pos, cards } = this.vis, left = v.players.filter(p => p.wait), can = !this.busy && !this.sent && me.wait, go = can && v.phase === 'roll', rank = 1 + pos.filter(p => p > pos[v.me]).length;
    const text = v.phase === 'over' && !this.busy ? 'จบเกม' : this.busy ? '' : can ? (v.phase === 'roll' ? (cards[v.me].length ? 'ทอยหรือใช้การ์ด' : 'ทอยเต๋าได้เลย') : v.phase === 'duel' ? 'เลือกค้อน กระดาษ กรรไกร' : 'แตะคำตอบที่ถูก') : left.length === 1 ? `รอ ${esc(left[0].name)}` : left.length ? `รออีก ${left.length} คน` : '';
    say.className = 'me-tag' + (can ? ' on' : '');
    say.innerHTML = `<b>${pos[v.me] ? `ช่อง ${pos[v.me]}` : 'รอออกตัว'}${v.players.length > 1 && pos[v.me] ? `<i>ที่ ${rank}</i>` : ''}</b><span>${text}</span>`;
    const h = v.mode === 'classic' ? '' : cards[v.me].map(k => `<button class="cd ${go && canUse(v, v.me, k) ? 'can' : ''}" data-b="card:${k}" aria-label="การ์ด${CARDS[k][0]} ${CARDS[k][1]}">${cardPic(k)}<b>${CARDS[k][0]}</b></button>`).join('') || (v.phase === 'over' ? '' : '<span class="cd none">ยังไม่มีการ์ด</span>');
    if (hand.dataset.k !== h) { hand.dataset.k = h; hand.innerHTML = h; }
    const b = `<button class="icon-btn" data-b="emote" aria-label="ส่งข้อความด่วน">${icon('smile')}</button>${go ? '<button class="btn gold" data-b="roll">ทอยเต๋า</button>' : ''}`;
    if (acts.dataset.k !== b) { acts.dataset.k = b; acts.innerHTML = b; }
    if (go && this.rang !== v.seq) { this.rang = v.seq; if (v.turn >= 0) sfx('turn'); }
    if (document.hidden && can) document.title = 'ถึงตาคุณแล้ว!';
  }

  // ---------- รายชื่อ ----------
  seatList() { return this.v.players; }
  seatHTML(p) { const i = this.v.players.indexOf(p); return `<div class="av">${token(i)}<i class="crown">${icon('crown')}</i></div><div class="nm">${esc(p.name)}</div><b class="pts"></b><span class="st"></span>`; }
  buildSeats() {
    super.buildSeats();
    const box = $('#seats'), l = [...this.seats.values()], half = Math.ceil(l.length / 2), side = c => { const d = document.createElement('div'); d.className = 'side ' + c; return d; }, a = side('l'), b = side('r');
    l.forEach((el, k) => (k < half ? a : b).append(el));
    box.replaceChildren(a, b);
  }
  seatRect(id) { return this.seats.get(id)?.querySelector('.av').getBoundingClientRect(); }
  renderSeats() {
    if (!this.vis) return;
    const { v, vis } = this, top = Math.max(...vis.pos), lead = top > 0 && vis.pos.filter(n => n === top).length === 1 ? vis.pos.indexOf(top) : -1;
    v.players.forEach((p, i) => {
      const el = this.seats.get(p.id), put = (q, h) => { const x = el.querySelector(q); if (x.dataset.k !== h) { x.dataset.k = h; x.innerHTML = h; return true; } };
      el.className = `seat sp ${p.id === v.you ? 'me' : ''} ${!this.busy && p.wait ? 'on' : ''} ${this.isAway(p.id) ? 'away' : ''} ${i === lead ? 'top' : ''} ${v.phase === 'over' && !this.busy && v.winners?.includes(p.id) ? 'won' : ''}`;
      if (put('.pts', String(vis.pos[i])) && !calm.matches) el.querySelector('.pts').animate([{ scale: 1.3 }, { scale: 1 }], 300);
      put('.st', vis.cards[i].map(k => `<i>${cardPic(k)}</i>`).join(''));
    });
    const t = v.players[v.turn];
    $('#status').innerHTML = v.phase === 'over' && !this.busy ? `<b>${v.winner === v.you ? 'คุณชนะ!' : `${esc(this.name(v.winner))} ชนะ`}</b>` : t ? (t.id === v.you ? '<b>ตาของคุณ</b>' : `ตาของ <b>${esc(t.name)}</b>`) : `รอบ <b>${v.round}</b>${lead >= 0 ? ` ผู้นำ <b>${v.players[lead].id === v.you ? 'คุณ' : esc(v.players[lead].name)}</b>` : ''}`;
    this.tagReal();
  }
  celebrate() { sfx('win'); confetti([COLOURS[this.v.me] || '#f2a916', ...GOLD]); }

  // ---------- จัดวาง ----------
  layout() {
    const felt = $('#felt'), w = felt.clientWidth, h = felt.clientHeight, wide = w > 700 && w > h * 1.12;
    felt.classList.toggle('wide', wide);
    felt.classList.toggle('low', h < 400);
    felt.classList.toggle('tight', !wide && h < 620);
    felt.style.setProperty('--sh', $('#seats').offsetHeight + 'px');
    felt.dataset.crowd = ''; // ขนาดรายชื่อกำหนดใน snake.css เอง
    felt.style.setProperty('--sc', this.seats.size > 5 ? Math.ceil(this.seats.size / 2) : this.seats.size || 1);
    const box = $('#center');
    if (!$('#sn') || !this.men) return;
    this.u = Math.max(12, Math.min((box.clientWidth - 10) / W, (box.clientHeight - 10) / H));
    $('#sn').style.setProperty('--u', this.u.toFixed(2) + 'px');
    const near = x => Math.max(0, (box.clientWidth - x) / 2 - 22).toFixed(0) + 'px'; // เลื่อนรายชื่อเข้ามาชิดกระดานหรือป้ายคำถาม
    felt.style.setProperty('--in', near(W * this.u));
    felt.style.setProperty('--iq', near(Math.max(W * this.u, 860)));
    this.fit();
    this.spread();
  }
  /** ขนาดเวทีของโจทย์ ใช้ตัวแปรเดียวกับเกมปริศนา */
  fit() {
    const q = $('#sn-qb'), box = $('#pt-box');
    if (!q || !box) return;
    const { clientWidth: w, clientHeight: h } = q;
    q.style.setProperty('--pw', w + 'px');
    q.style.setProperty('--ph', h + 'px');
    q.classList.toggle('flat', w > h * 1.45);
    q.classList.toggle('land', w > h);
    box.style.scale = '';
    const kids = [...box.children];
    if (!kids.length) return;
    const t = Math.min(...kids.map(e => e.offsetTop)), b = Math.max(...kids.map(e => e.offsetTop + e.offsetHeight)), k = Math.min(1, (h - 4) / (b - t));
    if (k < 0.99) box.style.scale = k;
  }
}
