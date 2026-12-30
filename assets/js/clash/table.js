// โต๊ะเกม: วาดสถานะจาก view และเล่นแอนิเมชันจาก event
import { $, esc, icon, modal, closeModal } from '../ui.js';
import { HandTable } from '../hand.js';
import { peekable, isHidden, showSwitch } from '../peek.js';
import { cardSVG, cardName, BACK, SUIT, PAPER } from './cards.js';
import { fly, burst, confetti, callout, floatText, shake, center } from '../fx.js';
import { sfx } from '../sound.js';

const ORDER = { r: 0, y: 1, g: 2, b: 3, w: 4 };
const HUES = Object.values(SUIT).map(s => s.hex);
const CENTER = `<div id="orbit" aria-hidden="true"><svg viewBox="0 0 200 200"><g fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"><path d="M100 10a90 90 0 0 1 64 27M190 100a90 90 0 0 1-27 64M100 190a90 90 0 0 1-64-27M10 100a90 90 0 0 1 27-64"/></g><g fill="currentColor"><path d="m173 46-20 1 18-20ZM154 173l-1-20 20 18ZM27 154l20-1-18 20ZM46 27l1 20-20-18Z"/></g></svg></div>
  <button id="deck" aria-label="จั่วการ์ด">${BACK}<span id="deck-n"></span></button><div id="pile"></div><div id="pending"></div><div id="colour-tag"></div>`;

export class ClashTable extends HandTable {
  centerHTML = CENTER;
  dockHTML = `<div id="me"></div><div id="hand" role="group" aria-label="การ์ดในมือ"></div><p class="peek-tip">กดค้างที่การ์ดเพื่อแง้มดู</p>`;

  face(c) { return cardSVG(c); }
  label(c) { return cardName(c); }
  order(a, b) { return ORDER[a.c] - ORDER[b.c] || (a.k < b.k ? -1 : a.k > b.k ? 1 : 0); }
  state({ id }) { const ok = this.v.playable.includes(id); return { ok, no: this.mine && !ok, drawn: this.v.drawnId === id }; }

  bind() {
    $('#deck').onclick = () => this.draw();
    $('#hand').addEventListener('click', e => { const b = e.target.closest('.card'); if (b) this.tap(+b.dataset.id, e); });
    $('#me').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) this.command(b.dataset.a); });
    peekable($('#hand'), { hold: 1.05 });
  }

  reset() {
    super.reset();
    for (const id of ['hand', 'pile', 'me', 'pending']) $('#' + id).innerHTML = '';
    delete $('#me').dataset.key;
  }

  // ---------- ข้อมูลเข้า ----------
  update(v, events, leftMs, members) {
    if (events.some(e => e.t === 'start') || (this.v && this.v.players.length !== v.players.length)) { this.reset(); closeModal(); }
    const prev = this.v;
    const first = !prev;
    const was = this.snapshot();
    this.v = v;
    this.members = members;
    document.body.dataset.mode = v.mode;
    document.body.dataset.colour = v.color;
    if (first) this.buildSeats();
    if (!prev || prev.turn !== v.turn || prev.phase !== v.phase || prev.seq !== v.seq) {
      this.picked = null;
      if ($('#modal').open && $('#modal').classList.contains('choice')) closeModal();
    }

    const played = events.find(e => e.t === 'play');
    this.renderSeats();
    this.renderCenter(played);
    this.renderHand(first);
    this.renderMe(leftMs);
    this.renderTimer(leftMs);
    if (first) { this.layout(); }
    this.play(events, was, prev);

    if (v.phase === 'roulette' && v.turn === v.you && (!prev || prev.phase !== 'roulette')) setTimeout(() => this.askRoulette(), 700);
    if (v.turn === v.you && v.phase !== 'over' && (!prev || prev.turn !== v.turn)) {
      sfx('turn');
      if (document.hidden) document.title = 'ถึงตาคุณแล้ว! · RTB GAMES';
      if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(40);
    }
    if (v.phase === 'over' && !$('#modal').classList.contains('result')) this.resultT = setTimeout(() => this.onOver?.(), first ? 100 : 1700);
  }

  onPin() { this.renderSeats(); this.renderHand(); this.renderMe(); }
  get mine() { return this.v.turn === this.v.you && this.v.phase !== 'over'; }

  // ---------- ที่นั่ง ----------
  renderSeats() {
    const { v } = this;
    for (const p of v.players) {
      const el = this.seats.get(p.id);
      if (!el) continue;
      el.classList.toggle('on', v.turn === p.id && v.phase !== 'over');
      el.classList.toggle('out', p.out);
      el.classList.toggle('one', p.n === 1 && !p.out);
      el.classList.toggle('danger', v.mode === 'nomercy' && p.n >= 19);
      el.classList.toggle('away', this.isAway(p.id));
      el.classList.toggle('eyed', this.eyed?.id === p.id);
      el.querySelector('.n').textContent = p.out ? '×' : p.n;
      el.title = `${p.name} · ${p.out ? 'ตกรอบ' : p.n + ' ใบ'}`;
    }
    const on = this.seats.get(v.turn), box = $('#seats');
    if (on && box.scrollHeight > box.clientHeight + 4) box.scrollTo({ top: on.offsetTop - box.clientHeight / 2, behavior: 'smooth' });
  }
  // ---------- กลางโต๊ะ ----------
  renderCenter(played) {
    const { v } = this, pile = $('#pile'), keep = new Set();
    v.top.forEach((c, i) => {
      keep.add(String(c.id));
      let el = pile.querySelector(`[data-id="${c.id}"]`);
      if (!el) {
        el = document.createElement('div');
        el.dataset.id = c.id;
        el.className = 'pcard';
        el.style.setProperty('--r', ((c.id * 47) % 29) - 14 + 'deg');
        el.innerHTML = cardSVG(c);
        pile.append(el);
      }
      el.style.zIndex = i;
      if (i === v.top.length - 1) { el.setAttribute('role', 'img'); el.setAttribute('aria-label', 'การ์ดกลางโต๊ะ ' + cardName(c)); }
    });
    for (const el of [...pile.children]) if (!keep.has(el.dataset.id)) el.remove();
    $('#center').classList.toggle('ccw', v.dir < 0);
    $('#deck-n').textContent = v.deck;
    $('#deck').disabled = !(this.mine && v.phase === 'play');
    $('#deck').classList.toggle('hint', this.mine && v.phase === 'play' && !v.playable.length);
    const pend = $('#pending');
    if (v.pending) {
      if (pend.textContent !== '+' + v.pending.n) { pend.textContent = '+' + v.pending.n; pend.classList.remove('pop'); void pend.offsetWidth; pend.classList.add('pop'); }
    } else { pend.textContent = ''; pend.classList.remove('pop'); }
    const s = SUIT[v.color];
    $('#colour-tag').innerHTML = `<svg aria-hidden="true"><use href="#s-${v.color}"/></svg>สี${s.name}`;
    $('#status').innerHTML = this.statusText();
    if (played) this.landing = pile.querySelector(`[data-id="${played.card.id}"]`);
  }
  statusText() {
    const { v } = this;
    if (v.phase === 'over') return 'จบรอบแล้ว';
    if (!v.you) return `ตาของ <b>${esc(this.name(v.turn))}</b>`;
    if (this.player(v.you).out) return `คุณตกรอบแล้ว · ตาของ <b>${esc(this.name(v.turn))}</b>`;
    if (!this.mine) return `ตาของ <b>${esc(this.name(v.turn))}</b>`;
    if (v.phase === 'roulette') return '<b>ตาคุณ</b> เลือกสีของรูเล็ต';
    if (v.pending) return v.playable.length ? `<b>ตาคุณ</b> ซ้อนต่อ หรือรับ +${v.pending.n}` : `<b>ตาคุณ</b> ไม่มีใบซ้อน ต้องรับ +${v.pending.n}`;
    if (v.phase === 'drawn') return v.mode === 'nomercy' ? '<b>ตาคุณ</b> ต้องลงใบที่จั่วได้' : '<b>ตาคุณ</b> ลงใบที่จั่วได้ หรือผ่าน';
    return v.playable.length ? '<b>ตาคุณ</b> เลือกการ์ดลงได้เลย' : '<b>ตาคุณ</b> ไม่มีใบที่ลงได้ จั่วการ์ด';
  }

  // ---------- มือของเรา ----------
  renderMe() {
    const { v } = this, me = v.you && this.player(v.you);
    const box = $('#me');
    if (!me) {
      const e = this.eyed, key = 'watch' + [e?.id, e?.n, e?.out, this.pinned];
      if (box.dataset.key !== key) { box.dataset.key = key; box.innerHTML = this.watchBar(e && `${e.out ? `<b>${esc(e.name)}</b> ตกรอบแล้ว` : `มือของ <b>${esc(e.name)}</b> ${e.n} ใบ`} · แตะชื่อเพื่อดูคนอื่น`); }
      return;
    }
    const act = this.mine && v.phase === 'play', b = [];
    if (act) b.push(`<button class="btn sm ${v.pending ? 'red' : 'paper'}" data-a="draw">${v.pending ? `รับ +${v.pending.n}` : 'จั่วการ์ด'}</button>`);
    if (this.mine && v.phase === 'drawn' && v.mode === 'classic') b.push('<button class="btn sm paper" data-a="pass">ผ่าน</button>');
    if (this.mine && v.phase === 'roulette') b.push('<button class="btn sm gold" data-a="roulette">เลือกสี</button>');
    const need = !me.out && !me.shouted && (me.n === 1 || (me.n === 2 && this.mine));
    if (need) b.push(`<button class="btn sm shout ${v.vuln === v.you ? 'hot' : ''}" data-a="shout">RTB!</button>`);
    if (v.vuln && v.vuln !== v.you && !me.out) b.push(`<button class="btn sm red catch" data-a="catch">จับ ${esc(this.name(v.vuln))}!</button>`);
    const warn = v.mode === 'nomercy' && !me.out ? `<small class="${me.n >= 19 ? 'hot' : ''}">/25</small>` : '';
    const key = b.join('') + me.n + me.out + this.mine;
    if (box.dataset.key === key && box.firstChild) return;
    box.dataset.key = key;
    box.innerHTML = `<div class="me-tag ${this.mine ? 'on' : ''}"><b>${esc(me.name)}</b><span>${me.out ? 'ตกรอบ' : `${me.n}${warn} ใบ`}</span></div><div class="acts">${b.join('')}${showSwitch()}<button class="icon-btn" data-a="emote" aria-label="ส่งข้อความด่วน">${icon('smile')}</button></div><i class="tm"><i></i></i>`;
  }
  renderTimer(left) {
    const { v } = this, mine = v.turn === v.you;
    this.runTimer(mine ? $('#me .tm i') : this.seats.get(v.turn)?.querySelector('.tm i'), v.phase === 'over' ? 0 : left, mine ? v.opts.timer * 1000 : 0);
  }

  // ---------- คำสั่ง ----------
  async tap(id, e) {
    const { v } = this;
    if (!this.mine) return;
    if (!v.playable.includes(id)) {
      this.cards.get(id)?.firstChild.animate([0, -5, 5, -3, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 220 });
      return;
    }
    // จอสัมผัส: แตะแรกยกการ์ด แตะซ้ำลงการ์ด กันกดผิด
    const touch = e.pointerType ? e.pointerType !== 'mouse' : !this.finePointer.matches;
    if (touch && e.detail !== 0 && this.picked !== id) { this.picked = id; sfx('tap'); this.layoutHand(); return; }
    const card = v.hand.find(c => c.id === id), a = { type: 'play', id }, seq = v.seq;
    if (card.c === 'w' && card.k !== 'roul') { a.color = await this.askColour('เปลี่ยนเป็นสีไหน'); if (!a.color) return; }
    if (v.mode === 'nomercy' && card.k === '7' && v.hand.length > 1) { a.target = await this.askTarget(); if (!a.target) return; }
    if (this.v?.seq === seq) this.send(a);
  }
  draw() { if (this.mine && this.v.phase === 'play') this.send({ type: 'draw' }); }
  async command(a) {
    if (a === 'unpin') return this.pin(this.pinned);
    if (a === 'draw') return this.draw();
    if (a === 'roulette') return this.askRoulette();
    if (a === 'emote') return this.askEmote();
    this.send({ type: a });
  }
  askColour(title) {
    const mine = {};
    for (const c of this.v.hand) mine[c.c] = (mine[c.c] || 0) + 1;
    return modal(`<h2>${title}</h2><div class="colours">${Object.entries(SUIT).map(([k, s]) => `<button data-v="${k}" style="--c:${s.hex}"><svg aria-hidden="true"><use href="#s-${k}"/></svg><b>${s.name}</b>${isHidden() ? '' : `<small>มี ${mine[k] || 0} ใบ</small>`}</button>`).join('')}</div>`, { cls: 'choice' });
  }
  askTarget() {
    const list = this.v.players.filter(p => p.id !== this.v.you && !p.out).sort((a, b) => a.n - b.n);
    return modal(`<h2>สลับมือกับใคร</h2><div class="targets">${list.map(p => `<button data-v="${p.id}"><b>${esc(p.name)}</b><span>${p.n} ใบ</span></button>`).join('')}</div>`, { cls: 'choice' });
  }
  async askRoulette() {
    if (!this.v || !this.mine || this.v.phase !== 'roulette' || $('#modal').open) return;
    const color = await this.askColour('รูเล็ตสี! จั่วจนกว่าจะเจอสีที่เลือก');
    if (color && this.mine && this.v.phase === 'roulette') this.send({ type: 'roulette', color });
  }

  // ---------- แอนิเมชันจาก event ----------
  play(events, was, prev) {
    const { v } = this;
    let wait = 0;
    for (const e of events) {
      const later = fn => setTimeout(() => this.v && fn(), wait);
      const isMe = e.p === v.you;
      if (e.t === 'start') { callout(v.mode === 'nomercy' ? 'NO MERCY' : 'เริ่มเกม', v.mode === 'nomercy' ? 'red' : 'gold', `${v.players.length} คน`); sfx('shout'); } else if (e.t === 'play') {
        const land = this.landing, to = $('#pile').getBoundingClientRect();
        const from = isMe ? was.cards.get(e.card.id) : was.seats.get(e.p);
        const rot = parseFloat(land?.style.getPropertyValue('--r')) || 0;
        if (land) land.style.visibility = 'hidden';
        const small = from && !isMe ? { left: center(from).x - 14, top: center(from).y - 21, width: 28, height: 42 } : from;
        fly(cardSVG(e.card), small, to, { endRot: rot, spin: isMe ? 0 : -70, ms: 340 }).then(() => {
          if (land) land.style.visibility = '';
          sfx('play');
          const c = center(to), hue = e.card.c === 'w' ? HUES : [SUIT[e.card.c].hex, PAPER];
          burst(c.x, c.y, hue, e.card.c === 'w' ? 26 : 12, e.card.c === 'w' ? 380 : 220);
        });
        if (e.extra) setTimeout(() => this.v && callout('ทิ้งทั้งสี', 'gold', `${this.name(e.p)} ทิ้งเพิ่มอีก ${e.extra} ใบ`), 380);
        wait = 340;
      } else if (e.t === 'draw') {
        later(() => {
          sfx('draw');
          if (e.n > 1) sfx('hit');
          if (!isMe) {
            const to = this.smallAt(e.p), from = $('#deck').getBoundingClientRect();
            for (let i = 0; i < Math.min(e.n, 6); i++) fly(BACK, from, to, { delay: i * 60, ms: 360 });
          }
          floatText(isMe ? $('#me').getBoundingClientRect() : this.seatRect(e.p), '+' + e.n, e.n > 1 ? 'red' : '');
          if (e.n >= 4) { shake($('#felt'), Math.min(16, 4 + e.n)); if (isMe) callout('+' + e.n, 'red', 'เข้ามือคุณเต็มๆ'); }
        });
      } else if (e.t === 'stack') later(() => { shake($('#felt'), Math.min(14, 2 + e.n / 2)); sfx('hit'); callout('+' + e.n, 'red', `${this.name(v.turn)} ต้องรับหรือซ้อนต่อ`); });
      else if (e.t === 'skip') later(() => { sfx('skip'); callout('ข้าม!', '', this.name(e.p)); });
      else if (e.t === 'skipall') later(() => { sfx('skip'); callout('ข้ามทุกคน!', 'gold', `${this.name(e.p)} เล่นต่อ`); });
      else if (e.t === 'rev') later(() => { sfx('rev'); callout('กลับทิศ', ''); });
      else if (e.t === 'roulette') later(() => { sfx('rev'); callout('รูเล็ตสี', 'gold', `${this.name(e.p)} เลือกสี`); });
      else if (e.t === 'swap') later(() => {
        sfx('rev');
        callout('สลับมือ', 'gold', `${this.name(e.p)} กับ ${this.name(e.target)}`);
        const a = this.smallAt(e.p), b = this.smallAt(e.target);
        for (let i = 0; i < 3; i++) { fly(BACK, a, b, { delay: i * 60, ms: 480 }); fly(BACK, b, a, { delay: i * 60, ms: 480 }); }
      });
      else if (e.t === 'rotate') later(() => {
        sfx('rev');
        callout('ส่งต่อมือ', 'gold', 'ทุกคนส่งการ์ดให้คนถัดไป');
        const live = v.players.filter(p => !p.out);
        live.forEach((p, i) => fly(BACK, this.smallAt(p.id), this.smallAt(live[(i + v.dir + live.length) % live.length].id), { ms: 520 }));
      });
      else if (e.t === 'shout') { sfx('shout'); callout('RTB!', 'gold', `${this.name(e.p)} เหลือใบเดียว`); const r = this.seatRect(e.p); if (r) burst(center(r).x, center(r).y, HUES, 22); } else if (e.t === 'catch') { callout('จับได้!', 'red', `${this.name(e.target)} ลืมตะโกน RTB โดน +2`); } else if (e.t === 'out') later(() => { sfx('out'); callout('ตกรอบ', 'red', `${this.name(e.p)} ถือครบ 25 ใบ`); const r = this.seatRect(e.p); if (r) burst(center(r).x, center(r).y, ['#111', '#e8432f'], 30, 380); });
      else if (e.t === 'win') later(() => { sfx('win'); confetti(HUES); callout(isMe ? 'คุณชนะ!' : `${this.name(e.p)} ชนะ!`, 'gold'); });
    }
    this.landing = null;
    if (prev && !events.length && prev.vuln !== v.vuln) this.renderMe();
  }
}
