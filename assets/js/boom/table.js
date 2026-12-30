// โต๊ะแมวบึ้ม: มือไพ่ กองจั่ว ช่วงกด "ไม่!" และฉากระเบิด
import { $, esc, icon, modal, closeModal } from '../ui.js';
import { HandTable } from '../hand.js';
import { AV } from '../table.js';
import { cover, peekable, showSwitch } from '../peek.js';
import { cardSVG, pic, tint, BACK, boomArt, blast } from './art.js';
import { KINDS, playOf, named, aims, isCat, kindsOf } from './engine.js';
import { fly, burst, confetti, callout, floatText, shake, center, calm } from '../fx.js';
import { sfx } from '../sound.js';

const RANK = Object.fromEntries(Object.keys(KINDS).map((k, i) => [k, i]));
const FIRE = ['#ff6a3c', '#f2a916', '#fff6e0', '#8f1d14'], HAPPY = ['#f2a916', '#e66fa8', '#58c4dd', '#149c68', '#7b5bd6'];
const face = k => cardSVG(k), HID = cover(BACK);

export class BoomTable extends HandTable {
  centerHTML = `<div id="orbit" class="bm-orbit" aria-hidden="true"><svg viewBox="0 0 200 200"><g fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"><path d="M100 10a90 90 0 0 1 64 27M190 100a90 90 0 0 1-27 64M100 190a90 90 0 0 1-64-27M10 100a90 90 0 0 1 27-64"/></g><g fill="currentColor"><path d="m173 46-20 1 18-20ZM154 173l-1-20 20 18ZM27 154l20-1-18 20ZM46 27l1 20-20-18Z"/></g></svg></div>
    <div id="bm-act" aria-live="polite"></div><div id="bm-known"></div>
    <button id="deck" aria-label="จั่วไพ่ จบตา">${BACK}<span id="deck-n"></span></button><div id="pile"></div><div id="bm-odds"></div><div id="bm-boom" aria-hidden="true"></div>`;
  dockHTML = `<div id="me"></div><p id="bm-tip"></p><div id="hand" role="group" aria-label="ไพ่ในมือ"></div><p class="peek-tip">กดค้างที่ไพ่เพื่อแง้มดู</p>`;
  up = new Set(); // ใบที่เลือกไว้
  dying = null; // คนที่กำลังจะระเบิด ยังไม่เฉลยจนกว่าฉากจะจบ
  jobs = new Set();

  face(c) { return face(c.k); }
  back() { return HID; }
  label(c) { return `${KINDS[c.k][0]} ${KINDS[c.k][1]}`; }
  order(a, b) { return RANK[a.k] - RANK[b.k]; }
  state(c) { return { ok: this.mine && this.usable(c), no: false }; }
  isUp(id) { return this.up.has(id); }

  bind() {
    $('#deck').onclick = () => this.draw();
    const hand = $('#hand');
    hand.addEventListener('click', e => { const b = e.target.closest('.card'); if (b) this.tap(+b.dataset.id); });
    hand.addEventListener('pointerover', e => { const b = e.pointerType === 'mouse' && e.target.closest('.card'); if (b) this.renderTip(+b.dataset.id); });
    hand.addEventListener('pointerleave', () => this.v && this.renderTip());
    $('#me').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) this.command(b.dataset.a); });
    peekable(hand, { hold: 1.05 });
    peekable($('#bm-known'), { hold: 3.2 });
  }
  reset() {
    super.reset();
    this.up.clear();
    this.dying = null;
    for (const t of this.jobs) clearTimeout(t);
    this.jobs.clear();
    for (const id of ['hand', 'pile', 'me', 'bm-act', 'bm-known', 'bm-odds', 'bm-tip', 'bm-boom']) { const el = $('#' + id); if (el) { el.innerHTML = ''; delete el.dataset.key; } }
  }
  later(ms, fn) { const t = setTimeout(() => { this.jobs.delete(t); if (this.v) fn(); }, ms); this.jobs.add(t); }

  // ---------- ข้อมูลเข้า ----------
  update(v, events, leftMs, members) {
    if (events.some(e => e.t === 'start') || (this.v && this.v.players.length !== v.players.length)) { this.reset(); closeModal(); }
    const prev = this.v, first = !prev, was = this.snapshot();
    this.v = v;
    this.members = members;
    document.body.dataset.mode = v.mode;
    document.body.dataset.colour = 'r';
    if (first) this.buildSeats();
    const fresh = !prev || prev.seq !== v.seq;
    if (fresh) {
      if (!this.mine || prev?.phase !== v.phase) this.up.clear();
      if ($('#modal').open && $('#modal').classList.contains('choice')) closeModal();
    }
    for (const id of this.up) if (!v.hand.some(c => c.id === id)) this.up.delete(id);
    const boom = events.find(e => e.t === 'bomb'), move = events.find(e => e.t === 'move' || e.t === 'took');
    if (boom) this.dying = boom.p;
    this.left = leftMs;
    this.until = Date.now() + leftMs;
    if (move && move.p === v.you) this.dealFrom = move.t === 'took' ? $('#pile').getBoundingClientRect() : was.seats.get(move.from);
    this.renderSeats();
    this.renderCenter(events.find(e => e.t === 'play' || e.t === 'no'));
    this.renderHand(first);
    this.renderMe();
    this.renderTip();
    this.renderTimer(leftMs);
    if (first) this.layout();
    this.play(events, was);

    if (v.now && fresh && ['hide', 'sort', 'take'].includes(v.phase)) this.later(first ? 200 : boom ? 2100 : 450, () => this.ask());
    if (v.now && v.phase !== 'over' && (!prev || !prev.now)) {
      sfx('turn');
      if (document.hidden) document.title = 'ถึงตาคุณแล้ว! · RTB GAMES';
      if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(40);
    }
    if (v.phase === 'over' && !$('#modal').classList.contains('result')) this.resultT = setTimeout(() => this.onOver?.(), first ? 100 : 3600);
  }
  onPin() { this.renderSeats(); this.renderHand(); this.renderMe(); this.renderTip(); }
  get mine() { return this.v.now && this.v.phase === 'turn'; }
  usable(c) { return !['fix', 'bomb', 'no'].includes(c.k); }
  get chosen() { return this.v.hand.filter(c => this.up.has(c.id)); }
  nextId() { const { players, turn, dir } = this.v, n = players.length; let i = players.findIndex(p => p.id === turn); do i = (i + dir + n) % n; while (players[i].out); return players[i].id; }

  // ---------- ที่นั่ง ----------
  seatHTML(p, hue) { return super.seatHTML(p, hue) + '<em class="x2"></em>'; }
  renderSeats() {
    const { v } = this, on = this.dying || (v.phase === 'give' ? v.act.to : v.phase === 'over' ? null : v.turn);
    for (const p of v.players) {
      const el = this.seats.get(p.id);
      if (!el) continue;
      const out = p.out && this.dying !== p.id;
      el.classList.toggle('on', on === p.id);
      el.classList.toggle('out', out);
      el.classList.toggle('away', this.isAway(p.id));
      el.classList.toggle('eyed', this.eyed?.id === p.id);
      el.classList.toggle('mark', v.phase === 'wait' && v.act.to === p.id);
      el.querySelector('.n').textContent = out ? '×' : p.n;
      const x = v.turn === p.id && v.left > 1 && !this.dying && v.phase !== 'over' ? `${v.left} ตา` : '', e = el.querySelector('.x2');
      if (e.textContent !== x) e.textContent = x;
      el.title = `${p.name} · ${out ? 'ระเบิดไปแล้ว' : p.n + ' ใบ'}`;
    }
    const el = this.seats.get(on), box = $('#seats');
    if (el && box.scrollHeight > box.clientHeight + 4) box.scrollTo({ top: el.offsetTop - box.clientHeight / 2, behavior: 'smooth' });
  }

  // ---------- กลางโต๊ะ ----------
  renderCenter(played) {
    const { v } = this, pile = $('#pile'), keep = new Set(v.top.map(c => String(c.id))), risk = v.deck ? v.bombs / v.deck : 1;
    v.top.forEach((c, i) => {
      let el = pile.querySelector(`[data-id="${c.id}"]`);
      if (!el) {
        el = document.createElement('div');
        el.dataset.id = c.id;
        el.className = 'pcard';
        el.style.setProperty('--r', ((c.id * 47) % 29) - 14 + 'deg');
        el.innerHTML = face(c.k);
        pile.append(el);
      }
      el.style.zIndex = i;
    });
    for (const el of [...pile.children]) if (!keep.has(el.dataset.id)) el.remove();
    pile.classList.toggle('none', !v.top.length);
    $('#center').classList.toggle('ccw', v.dir < 0);
    $('#deck-n').textContent = v.deck;
    $('#deck').disabled = !this.mine;
    $('#deck').classList.toggle('hot', risk >= 0.3 && v.phase !== 'over');
    const odds = $('#bm-odds'), pct = Math.round(risk * 100), key = `${v.bombs}/${v.deck}`;
    if (odds.dataset.key !== key) {
      odds.dataset.key = key;
      odds.className = pct >= 40 ? 'hi' : pct >= 20 ? 'mid' : '';
      odds.innerHTML = v.phase === 'over' ? '' : `${boomArt}<span>ระเบิด <b>${v.bombs}</b> ใน ${v.deck} ใบ</span><b class="pc">${pct}%</b>`;
    }
    const known = $('#bm-known'), kk = v.known.join();
    if (known.dataset.key !== kk) {
      known.dataset.key = kk;
      known.innerHTML = v.known.length ? `<b>ใบถัดไป</b>${v.known.slice(0, 5).map((k, i) => `<div class="${k === 'bomb' ? 'bad' : ''}" title="${KINDS[k][0]}"><i>${i + 1}</i><span class="pk">${face(k)}${HID}</span></div>`).join('')}` : '';
    }
    this.renderAct();
    $('#status').innerHTML = this.statusText();
    this.landing = played ? (played.cards || [played.card]).map(c => pile.querySelector(`[data-id="${c.id}"]`)).filter(Boolean) : [];
  }
  /** แถบบอกว่าใครกำลังทำอะไรใส่ใคร และเหลือเวลาห้ามเท่าไหร่ */
  renderAct() {
    const { v } = this, a = v.act, box = $('#bm-act'), key = a && v.phase === 'wait' ? `${a.p}${a.k}${a.to}${a.no}${v.seq}` : '';
    if (box.dataset.key === key) return;
    box.dataset.key = key;
    if (!key) { box.innerHTML = ''; return; }
    const off = a.no % 2, to = a.to || (a.k === 'hit' ? this.nextId() : ''), k = { two: 'c1', three: 'c3', five: 'wild' }[a.k] || a.k;
    box.innerHTML = `<div class="${off ? 'off' : ''}" style="--t:${tint(k)}"><span>${pic(k)}</span><p><b>${esc(this.name(a.p))}</b> ${named(a.k)}${a.name ? ` “${KINDS[a.name][0]}”` : ''}${to ? ` <i>${icon('back')}</i> <b>${esc(this.name(to))}</b>` : ''}<small>${off ? `<b>${esc(this.name(a.last))}</b> บอกว่า “ไม่!”` : a.no ? `<b>${esc(this.name(a.last))}</b> ห้ามคนที่ห้าม ไพ่กลับมามีผล` : 'ใครจะห้าม กด “ไม่!” ตอนนี้'}</small></p>${off ? '<em>ไม่!</em>' : ''}<i class="tm"><i></i></i></div>`;
  }
  statusText() {
    const { v } = this, who = `<b>${esc(this.name(v.turn))}</b>`, me = v.you && this.player(v.you);
    if (this.dying) return `<b>${esc(this.name(this.dying))}</b> จั่วเจอแมวระเบิด!`;
    if (v.phase === 'over') return 'จบเกมแล้ว';
    const dead = me?.out ? 'คุณออกแล้ว · ' : '';
    if (v.phase === 'wait') return dead + 'รอดูว่าใครจะห้าม';
    if (v.phase === 'give') return v.now ? `<b>เลือกไพ่ 1 ใบ</b> ให้ ${esc(this.name(v.act.p))}` : `${dead}<b>${esc(this.name(v.act.to))}</b> กำลังเลือกไพ่ให้ ${esc(this.name(v.act.p))}`;
    if (v.phase === 'hide') return v.now ? '<b>ซ่อนระเบิด</b> คืนกองตรงไหนดี' : `${dead}${who} กำลังซ่อนระเบิดคืนกอง`;
    if (v.phase === 'sort') return v.now ? '<b>เรียงไพ่ 3 ใบบน</b> ได้ตามใจ' : `${dead}${who} กำลังจัดอนาคต`;
    if (v.phase === 'take') return v.now ? '<b>เลือกไพ่</b> จากกองทิ้ง' : `${dead}${who} กำลังเลือกจากกองทิ้ง`;
    return this.mine ? `<b>ตาคุณ</b>${v.left > 1 ? ` (${v.left} ตา)` : ''} เล่นไพ่กี่ใบก็ได้ แล้วจั่วเพื่อจบตา` : `${dead}ตาของ ${who}${v.left > 1 ? ` (${v.left} ตา)` : ''}`;
  }

  // ---------- แถบของเรา ----------
  renderMe() {
    const { v } = this, me = v.you && this.player(v.you), box = $('#me');
    if (!me) {
      const e = this.eyed, key = 'watch' + [e?.id, e?.n, e?.out, this.pinned];
      if (box.dataset.key !== key) { box.dataset.key = key; box.innerHTML = this.watchBar(e && `${e.out ? `<b>${esc(e.name)}</b> ระเบิดไปแล้ว` : `มือของ <b>${esc(e.name)}</b> ${e.n} ใบ`} · แตะชื่อเพื่อดูคนอื่น`); }
      return;
    }
    const b = [], sel = this.chosen, k = this.mine && playOf(sel.map(c => c.k)), out = me.out && this.dying !== v.you;
    if (this.mine) {
      if (sel.length) b.push(`<button class="btn sm gold" data-a="play" ${k ? '' : 'disabled'}>${k ? named(k) : sel.length < 2 ? 'เลือกแมวเพิ่ม' : 'ใช้ด้วยกันไม่ได้'}</button>`);
      b.push(`<button class="btn sm ${sel.length ? 'paper' : 'red'}" data-a="draw">จั่ว จบตา</button>`);
    }
    if (v.phase === 'give' && v.now) b.push(`<button class="btn sm gold" data-a="give" ${sel.length ? '' : 'disabled'}>ให้ใบนี้</button>`);
    if (v.now && ['hide', 'sort', 'take'].includes(v.phase)) b.push('<button class="btn sm gold" data-a="ask">เลือก</button>');
    if (v.canNo) b.push('<button class="btn red bm-no" data-a="no">ไม่!</button>');
    const key = b.join('') + me.n + out + v.now + v.left;
    if (box.dataset.key === key && box.firstChild) return;
    box.dataset.key = key;
    box.innerHTML = `<div class="me-tag ${v.now ? 'on' : ''}"><b>${esc(me.name)}</b><span>${out ? `ออกแล้ว อันดับ ${me.place}` : `${me.n} ใบ`}</span></div><div class="acts">${b.join('')}${out ? '' : showSwitch()}<button class="icon-btn" data-a="emote" aria-label="ส่งข้อความด่วน">${icon('smile')}</button></div><i class="tm"><i></i></i>`;
    this.renderTimer(Math.max(0, (this.until || 0) - Date.now()));
  }
  /** บอกว่าไพ่ที่เลือกหรือชี้อยู่ทำอะไร จะได้ไม่ต้องจำ */
  renderTip(id) {
    const { v } = this, sel = this.chosen, over = id && [...v.hand, ...(this.eyed?.hand || [])].find(c => c.id === id), k = sel.length > 1 ? playOf(sel.map(c => c.k)) : null, c = over || sel[0];
    let t = '';
    if (k && !over) t = `<b>${named(k)}</b> ${{ two: 'สุ่มหยิบ 1 ใบจากเพื่อนที่เลือก', three: 'บอกชื่อไพ่ที่อยากได้ ถ้าเพื่อนมีต้องให้', five: 'หยิบใบไหนก็ได้จากกองทิ้ง' }[k]}`;
    else if (c) t = `<b>${KINDS[c.k][0]}</b> ${KINDS[c.k][1]}`;
    else if (v.phase === 'over' || (v.you && this.player(v.you).out)) t = '';
    else if (v.canNo) t = 'คุณมีใบ “ไม่!” กดห้ามได้เลยถ้าไม่ยอม';
    else if (this.mine) t = 'แตะไพ่เพื่อดูว่าทำอะไร แตะซ้ำเพื่อเล่น';
    else if (v.you) t = 'แตะไพ่เพื่ออ่านว่าทำอะไร';
    if (this.tipText !== t || !$('#bm-tip').innerHTML) { this.tipText = t; $('#bm-tip').innerHTML = t; }
  }
  renderTimer(left) {
    if (this.dying) return this.runTimer(null, 0); // ยังไม่เฉลย อย่าเพิ่งบอกว่าถึงตาใคร
    const { v } = this, bar = v.phase === 'wait' ? $('#bm-act .tm i') : v.now ? $('#me .tm i') : this.seats.get(v.phase === 'give' ? v.act.to : v.turn)?.querySelector('.tm i');
    this.runTimer(bar, v.phase === 'over' ? 0 : left, (v.phase === 'wait' ? v.opts.react : v.opts.timer) * 1000);
  }

  // ---------- คำสั่ง ----------
  tap(id) {
    const { v } = this, c = v.hand.find(x => x.id === id);
    if (!c) return;
    const was = this.up.has(id);
    if (this.mine && was && !isCat(c.k) && this.up.size === 1 && this.usable(c)) return this.go();
    if (was) this.up.delete(id);
    else {
      if (!this.mine || !isCat(c.k) || this.chosen.some(x => !isCat(x.k))) this.up.clear();
      this.up.add(id);
    }
    sfx('tap');
    this.layoutHand();
    this.renderMe();
    this.renderTip();
  }
  draw() { if (this.mine) this.send({ type: 'draw' }); }
  async go() {
    const sel = this.chosen, k = playOf(sel.map(c => c.k)), { seq } = this.v;
    if (!this.mine || !k) return;
    const a = { type: 'play', ids: sel.map(c => c.id) };
    if (aims(k)) { a.to = await this.askTarget(k); if (!a.to) return; }
    if (k === 'three') { a.name = await this.askKind(); if (!a.name) return; }
    if (this.v?.seq === seq) this.send(a);
  }
  command(a) {
    if (a === 'unpin') return this.pin(this.pinned);
    if (a === 'draw') return this.draw();
    if (a === 'play') return this.go();
    if (a === 'ask') return this.ask();
    if (a === 'emote') return this.askEmote();
    if (a === 'give') { const c = this.chosen[0]; return c && this.send({ type: 'give', id: c.id }); }
    this.send({ type: a });
  }
  askTarget(k) {
    const { v } = this, list = this.seatList().filter(p => !p.out && (k === 'aim' || p.n));
    return modal(`<h2>${{ aim: 'ให้ใครเล่น 2 ตา', beg: 'ขอไพ่จากใคร', two: 'ขโมยไพ่จากใคร', three: 'ขอไพ่จากใคร' }[k]}</h2><div class="targets bm-who">${list.map(p => `<button data-v="${p.id}"><i style="--h:${AV[v.players.indexOf(p) % AV.length]}"></i><b>${esc(p.name)}</b><span>${p.n} ใบ</span></button>`).join('')}</div>`, { cls: 'choice' });
  }
  askKind() { return modal(`<h2>อยากได้ไพ่อะไร</h2><div class="bm-pick">${kindsOf(this.v.mode).filter(k => k !== 'bomb').map(k => `<button data-v="${k}" aria-label="${KINDS[k][0]}">${face(k)}</button>`).join('')}</div>`, { cls: 'choice' }); }
  /** หน้าต่างเลือกของเราเอง: ซ่อนระเบิด เรียงอนาคต หยิบจากกองทิ้ง */
  async ask() {
    const { v } = this, { seq, phase } = v;
    if (!v.now || $('#modal').open) return;
    let a;
    if (phase === 'hide') {
      const n = v.deck, spots = [['0', 'บนสุด', 'คนถัดไปจั่วเจอเลย'], ['1', 'ใบที่ 2', ''], ['2', 'ใบที่ 3', ''], ['3', 'ใบที่ 4', ''], [String(Math.floor(n / 2)), 'กลางกอง', ''], [String(n), 'ล่างสุด', ''], ['x', 'สุ่มให้เลย', 'แม้แต่คุณก็ไม่รู้']].filter(([p], i) => i > 3 || +p <= n);
      const at = await modal(`<div class="bm-hide">${boomArt}</div><h2>ซ่อนระเบิดไว้ตรงไหน</h2><p class="bm-sub">คนอื่นไม่เห็นว่าคุณเลือกอะไร</p><div class="bm-spots">${spots.map(([p, t, s]) => `<button data-v="${p}"><b>${t}</b>${s ? `<small>${s}</small>` : ''}</button>`).join('')}</div>`, { cls: 'choice' });
      if (at === null) return;
      a = { type: 'hide', ...(at !== 'x' && { at: +at }) };
    } else if (phase === 'take') {
      const seen = new Map();
      for (const c of v.ask) seen.set(c.k, c);
      const id = await modal(`<h2>หยิบใบไหนจากกองทิ้ง</h2><div class="bm-pick">${[...seen.values()].sort((x, y) => RANK[x.k] - RANK[y.k]).map(c => `<button data-v="${c.id}" aria-label="${KINDS[c.k][0]}">${face(c.k)}</button>`).join('')}</div>`, { cls: 'choice' });
      if (id === null) return;
      a = { type: 'take', id: +id };
    } else {
      let order = v.ask.map((_, i) => i), from = null;
      const draw = () => order.map((x, i) => `<button data-i="${i}" class="${from === i ? 'on' : ''}" aria-label="ใบที่ ${i + 1} ${KINDS[v.ask[x].k][0]}"><i>${i + 1}</i><span class="pk">${face(v.ask[x].k)}${HID}</span></button>`).join('');
      const done = modal(`<h2>เรียงไพ่ 3 ใบบน</h2><p class="bm-sub">แตะสองใบเพื่อสลับกัน ใบที่ 1 จะถูกจั่วก่อน</p><div class="bm-sort">${draw()}</div><div class="bm-foot">${showSwitch()}<button class="btn gold" data-v="ok">เรียงแบบนี้</button></div>`, { cls: 'choice' });
      const box = $('#modal .bm-sort');
      peekable(box, { hold: 3.2 });
      box.addEventListener('click', e => {
        const i = e.target.closest('button')?.dataset.i;
        if (i === undefined) return;
        if (from === null) from = +i; else { [order[from], order[+i]] = [order[+i], order[from]]; from = null; }
        sfx('tap');
        box.innerHTML = draw();
      });
      if (await done === null) return;
      a = { type: 'sort', order };
    }
    if (this.v?.seq === seq) this.send(a);
  }

  // ---------- แอนิเมชันจาก event ----------
  small(id, was) { const r = was?.seats.get(id); if (!r) return this.smallAt(id); const c = center(r); return { left: c.x - 14, top: c.y - 21, width: 28, height: 42 }; }
  play(events, was) {
    const { v } = this, pile = () => $('#pile').getBoundingClientRect(), deck = () => $('#deck').getBoundingClientRect();
    for (const e of events) {
      const isMe = e.p === v.you, at = () => (isMe ? $('#me').getBoundingClientRect() : this.seatRect(e.p)), say = (t, tone) => { const r = at(); if (r) floatText(r, t, tone); };
      if (e.t === 'start') { callout('แมวบึ้ม!', 'red', `${v.players.length} คน เหลือรอดคนเดียว`); sfx('shout'); }
      else if (e.t === 'play' || e.t === 'no') {
        const list = e.cards || [e.card], land = this.landing, to = pile();
        list.forEach((c, i) => {
          const el = land.find(x => x.dataset.id === String(c.id)), from = isMe ? was.cards.get(c.id) : this.small(e.p, was);
          if (el) el.style.visibility = 'hidden';
          fly(face(c.k), from, to, { delay: i * 70, endRot: parseFloat(el?.style.getPropertyValue('--r')) || 0, spin: isMe ? 0 : -70, ms: 340 }).then(() => { if (el) el.style.visibility = ''; if (this.v) sfx(e.t === 'no' ? 'hit' : 'play'); });
        });
        if (e.t === 'no') this.later(320, () => { shake($('#felt'), 9); callout('ไม่!', 'red', e.n % 2 ? `${this.name(e.p)} ไม่ยอม` : `${this.name(e.p)} ห้ามกลับ`); burst(center(to).x, center(to).y, FIRE, 18, 300); });
        else if ((e.to || (e.k === 'hit' && this.nextId())) === v.you) this.later(360, () => { shake($('#dock'), 6); navigator.userActivation?.hasBeenActive && navigator.vibrate?.(60); });
      } else if (e.t === 'draw') {
        sfx('draw');
        if (!isMe) fly(BACK, deck(), this.smallAt(e.p), { ms: 380 });
        if (e.low) say('จั่วใบล่าง');
      } else if (e.t === 'bomb') this.explode(e);
      else if (e.t === 'hid') { sfx('draw'); fly(BACK, this.smallAt(e.p), deck(), { ms: 460 }); this.later(420, () => { shake($('#deck'), 5); say('ซ่อนแล้ว…'); }); }
      else if (e.t === 'hit') { sfx('hit'); const r = this.seatRect(e.p); if (r) burst(center(r).x, center(r).y, FIRE, 18, 260); say(`เล่น ${e.n} ตา!`, 'red'); if (isMe) callout(`เล่น ${e.n} ตา!`, 'red', 'โดนโจมตีเข้าเต็มๆ'); }
      else if (e.t === 'skip') { sfx('skip'); say(e.all ? 'ข้ามรวด!' : 'ข้าม!'); }
      else if (e.t === 'rev') { sfx('rev'); callout('กลับทิศ', ''); }
      else if (e.t === 'mix') { sfx('rev'); callout('สับไพ่', '', 'ที่แอบดูไว้ใช้ไม่ได้แล้ว'); $('#deck').animate([0, -9, 9, -7, 7, 0].map(x => ({ transform: `translateX(${x}px) rotate(${x}deg)` })), { duration: 520 }); }
      else if (e.t === 'see') { sfx('peek'); if (!isMe) say(e.sort ? 'จัดอนาคต…' : 'แอบดู 3 ใบ'); }
      else if (e.t === 'sorted') { sfx('draw'); if (!isMe) say('เรียงใหม่แล้ว'); }
      else if (e.t === 'void') { sfx('skip'); say('โดนห้าม', 'red'); }
      else if (e.t === 'miss') { sfx('skip'); say(e.name ? `ไม่มี ${KINDS[e.name][0]}` : 'ไม่ได้อะไรเลย'); }
      else if (e.t === 'took') { sfx('draw'); if (!isMe) fly(face(e.k), pile(), this.smallAt(e.p), { ms: 420 }); say(`หยิบ ${KINDS[e.k][0]}`); }
      else if (e.t === 'move') {
        sfx('draw');
        if (!isMe) fly(BACK, this.smallAt(e.from), this.smallAt(e.p), { ms: 480 });
        const r = this.seatRect(e.from);
        if (r) floatText(r, '-1', 'red');
        this.later(300, () => say(e.name ? `ได้ ${KINDS[e.name][0]}` : '+1'));
      } else if (e.t === 'win') this.later(2300, () => { sfx('win'); confetti(HAPPY); callout(isMe ? 'คุณรอดคนเดียว!' : `${this.name(e.p)} รอดคนเดียว!`, 'gold'); });
    }
    this.landing = [];
  }
  /** ฉากจั่วเจอระเบิด: ระเบิดสั่นกลางจอ แล้วแก้ทันหรือบึ้ม */
  explode({ p, ok }) {
    const box = $('#bm-boom'), slow = !calm.matches && !document.hidden, T = slow ? 1250 : 200, who = this.name(p);
    box.innerHTML = `<div class="tick">${boomArt}</div>`;
    sfx('bell');
    for (const t of [250, 500, 700, 860, 990, 1100]) if (slow) this.later(t, () => sfx('tap'));
    this.later(T, () => {
      this.dying = null;
      const c = center($('#center').getBoundingClientRect());
      if (ok) { box.innerHTML = `<div class="safe">${pic('fix')}</div>`; sfx('chip'); burst(c.x, c.y, ['#149c68', '#c8ffe2', '#f2a916'], 28, 320); callout('แก้ทัน!', 'gold', `${who} รอดไปได้`); } else {
        box.innerHTML = `<div class="blast">${blast}</div>`;
        sfx('gun'); sfx('out');
        shake($('#felt'), 18);
        burst(c.x, c.y, FIRE, 70, 620);
        callout('บึ้ม!', 'red', p === this.v.you ? 'คุณระเบิดไปแล้ว ดูเพื่อนต่อได้เลย' : `${who} ออกจากเกม`);
        const r = this.seatRect(p);
        if (r && p !== this.v.you) burst(center(r).x, center(r).y, FIRE, 24, 300);
      }
      this.renderSeats(); this.renderMe(); this.renderTip(); this.renderTimer(Math.max(0, this.until - Date.now()));
      $('#status').innerHTML = this.statusText();
      this.later(900, () => { box.innerHTML = ''; });
    });
  }
}
