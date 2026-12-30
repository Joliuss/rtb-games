// โต๊ะป๊อกเด้ง: ลงชิป ลุ้นไพ่ เปิดไพ่เทียบเจ้ามือ
import { $, esc, icon, closeModal } from '../ui.js';
import { Table } from '../table.js';
import { BACK, INK } from '../clash/cards.js';
import { cover, peekable, isHidden, showSwitch } from '../peek.js';
import { read, MIN_BET, MAX_BET, HOUSE } from './engine.js';
import { cardSVG, cardName, miniCard, chipSVG, chipFly } from './cards.js';
import { fly, burst, confetti, callout, floatText, shake, center, calm } from '../fx.js';
import { sfx } from '../sound.js';

const GOLDS = ['#f2a916', '#fff6e0', '#e8432f', '#ffd36b'];
export const num = n => n.toLocaleString('en-US').replace('-', '−');
const signed = n => (n > 0 ? '+' : '') + num(n);

const KIND = { tong: 'ตอง', sflush: 'สเตรทฟลัช', straight: 'เรียง', yellow: 'สามเหลือง' };
/** ชื่อไพ่ในมือ เช่น ป๊อก 9 สองเด้ง */
export function label(cards) {
  const r = read(cards), t = r.kind === 'pok' ? `ป๊อก ${r.pts}` : KIND[r.kind] || `${r.pts} แต้ม`;
  return { text: t, short: r.kind === 'pok' ? `ป๊อก${r.pts}` : r.kind === 'point' ? String(r.pts) : { tong: 'ตอง', sflush: 'สฟ', straight: 'เรียง', yellow: 'เหลือง' }[r.kind], deng: r.deng, kind: r.kind, pts: r.pts };
}
const tag = l => `<b>${l.text}</b>${l.deng > 1 ? `<em>${l.deng} เด้ง</em>` : ''}`;
const STEP = [0, 750, 1500]; // จังหวะเปิดไพ่: เจ้ามือ, ทุกขา, จ่ายชิป

export class PokTable extends Table {
  centerHTML = `<div id="shoe">${BACK}</div><div id="dealer"><div class="dl-who"></div><div class="dl-cards"></div><div class="dl-tag"></div></div><div id="round"></div>`;
  dockHTML = `<div id="me"></div><div id="pd"><div id="pd-main"></div><div id="pd-acts"></div></div>`;
  ringMin = 330;
  follows = true;
  stage = 3;
  draft = null;
  mine = [];
  timers = [];
  shown = {};

  bind() {
    $('#dock').onclick = null;
    $('#pd').addEventListener('click', e => this.click(e));
    $('#me').addEventListener('click', e => { if (e.target.closest('[data-a=emote]')) this.askEmote(); });
    peekable($('#pd-main'), { hold: 1.05, on: on => this.lift(on) });
  }
  reset() {
    super.reset();
    this.timers.forEach(clearTimeout);
    this.timers = [];
    this.stage = 3;
    this.draft = null;
    this.mine = [];
    this.shown = {};
    this.builtFor = '';
    for (const id of ['me', 'pd-main', 'pd-acts', 'round']) $('#' + id).innerHTML = '';
  }
  at(ms, fn) { this.timers.push(setTimeout(() => this.v && fn(), ms)); }
  myRect() { return $('#pd-main').getBoundingClientRect(); }
  seatList() { return super.seatList().filter(p => p.id !== this.v.dealer); }
  seatHTML(p, hue) { return super.seatHTML(p, hue).replace('<b class="n"></b></div>', '<b class="n"></b></div><div class="mc"></div>').replace('<i class="tm"><i></i></i>', '<div class="bt"></div>'); }
  get me() { return this.v.you && this.player(this.v.you); }
  get dealing() { return this.v.dealer === this.v.you; }
  get acting() { // ถึงคิวเราตัดสินใจ
    const { v, me } = this;
    if (!me) return false;
    return v.phase === 'dealer' ? this.dealing : (v.phase === 'bet' || v.phase === 'draw') && !this.dealing && !me.done;
  }

  update(v, events, left, members) {
    if (events.some(e => e.t === 'start')) { this.reset(); closeModal(); }
    const prev = this.v, first = !prev, moved = first || prev.seq !== v.seq;
    this.v = v;
    this.members = members;
    document.body.dataset.mode = v.mode;
    const key = v.dealer + '|' + v.players.map(p => p.id).join();
    if (this.builtFor !== key) { this.builtFor = key; this.buildSeats(); this.shown = {}; this.layout(); }
    if (moved) {
      this.timers.forEach(clearTimeout);
      this.timers = [];
      this.stage = 3;
      if (v.phase === 'show' && !first && !document.hidden) {
        this.stage = 0;
        STEP.forEach((ms, i) => this.at(ms + 30, () => { this.stage = i + 1; this.render(); this.reveal(i + 1); }));
      }
    }
    this.render(first);
    if (moved || first) this.runTimer($('#me .tm i'), v.phase === 'over' || v.phase === 'deal' ? 0 : left, v.phase === 'show' ? 0 : v.opts.timer * 1000);
    this.play(events, prev, first);
    if (v.phase === 'over' && !$('#modal').classList.contains('result')) this.resultT = setTimeout(() => this.onOver?.(), first ? 100 : 500);
  }

  // ---------- วาด ----------
  render(first) {
    this.renderSeats();
    this.renderDealer();
    this.renderMe();
    this.renderHand(first);
    this.renderActs();
    $('#status').innerHTML = this.statusText();
    const { v } = this;
    $('#round').innerHTML = `<small>ตาที่</small><b>${v.round}</b><small>จาก ${v.opts.rounds}</small>`;
  }
  /** ไพ่ที่ควรเห็นตอนนี้ ตามจังหวะเปิดไพ่ */
  openCards(p) {
    if (this.v.watch && (this.seeAll || !p.open)) return this.seeAll ? p.cards : null;
    if (this.v.phase === 'show' && this.stage < (p.id === this.v.dealer ? 1 : 2) && !(p.id === this.v.you && !isHidden())) return this.wasOpen(p) ? p.cards : null;
    return p.cards;
  }
  wasOpen(p) { return p.cards?.length === 2 && read(p.cards).kind === 'pok' && read(this.v.players.find(x => x.id === this.v.dealer).cards || []).kind !== 'pok'; }
  get settled() { return this.v.phase === 'over' || (this.v.phase === 'show' && this.stage >= 3); }
  chipsOf(p) { return p.chips - (this.v.phase === 'show' && this.stage < 3 ? p.delta : 0); }

  renderSeats() {
    const { v } = this;
    for (const p of v.players) {
      const el = this.seats.get(p.id);
      if (!el) continue;
      const cards = this.openCards(p), l = cards?.length ? label(cards) : null, done = p.done && (v.phase === 'bet' || v.phase === 'draw');
      el.classList.toggle('ready', done && !l);
      el.classList.toggle('away', this.isAway(p.id));
      el.classList.toggle('eyed', this.eyed?.id === p.id);
      el.classList.toggle('win', this.settled && p.delta > 0);
      el.classList.toggle('lose', this.settled && p.delta < 0);
      el.classList.toggle('pok', l?.kind === 'pok');
      const n = el.querySelector('.n');
      n.innerHTML = l ? l.short : done ? icon('check') : '';
      n.hidden = !l && !done;
      this.fillMini(el.querySelector('.mc'), p, cards);
      const bt = this.settled ? signed(p.delta) : p.bet ? num(p.bet) : num(p.chips);
      const box = el.querySelector('.bt'), cls = 'bt ' + (this.settled ? (p.delta > 0 ? 'up' : p.delta < 0 ? 'down' : '') : p.bet ? 'on' : '');
      if (box.textContent !== bt) box.textContent = this.settled && !p.delta ? 'เสมอ' : bt;
      if (box.className !== cls) box.className = cls;
      el.title = `${p.name} · ${num(this.chipsOf(p))} ชิป${p.bet ? ` · ลง ${num(p.bet)}` : ''}`;
    }
  }
  /** ไพ่จิ๋ว: พลิกเฉพาะใบที่เปลี่ยน */
  fillMini(box, p, cards) {
    const want = Array.from({ length: p.n }, (_, i) => cards?.[i] || 'x'), had = this.shown[p.id] || [];
    if (want.join() === had.join()) return;
    this.shown[p.id] = want;
    while (box.children.length > want.length) box.lastChild.remove();
    want.forEach((c, i) => {
      if (had[i] === c && box.children[i]) return;
      const el = document.createElement('span');
      el.innerHTML = miniCard(c === 'x' ? null : c);
      if (box.children[i]) { box.children[i].replaceWith(el); if (!calm.matches && !document.hidden) el.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 240, delay: i * 70, easing: 'ease-out', fill: 'backwards' }); } else {
        box.append(el);
        if (!document.hidden) this.dealTo(el, box.closest('.seat') ? [...this.seats.keys()].indexOf(p.id) + 1 : 0, i);
      }
    });
  }
  /** ไพ่ใหม่บินจากกอง; ที่ปลายทางค่อยโผล่ */
  dealTo(el, seat, i) {
    if (calm.matches) return;
    const from = $('#shoe').getBoundingClientRect(), to = el.getBoundingClientRect(), n = this.seats.size + 1, two = this.v.phase === 'deal';
    if (!to.width) return;
    const step = Math.min(90, 900 / n), delay = two ? (i * n + seat) * step * 0.9 : 0;
    const dx = center(from).x - center(to).x, dy = center(from).y - center(to).y;
    el.animate([{ transform: `translate(${dx}px,${dy}px) rotate(-160deg) scale(1.5)`, opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: 'none', opacity: 1 }], { duration: 380, delay, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' });
  }

  renderDealer() {
    const { v } = this, d = this.player(v.dealer), box = $('#dealer'), mine = this.dealing;
    const cards = this.openCards(d), l = cards?.length ? label(cards) : null;
    const who = `${icon(d.id === HOUSE ? 'bot' : 'crown')}<b>${mine ? 'คุณเป็นเจ้ามือ' : d.id === HOUSE ? esc(d.name) : `เจ้ามือ ${esc(d.name)}`}</b>${d.id === HOUSE ? '' : `<span>${num(this.chipsOf(d))}</span>`}`;
    const w = box.querySelector('.dl-who');
    if (w.dataset.key !== who) { w.dataset.key = who; w.innerHTML = who; }
    box.classList.toggle('on', v.phase === 'dealer');
    const row = box.querySelector('.dl-cards'), want = Array.from({ length: d.n }, (_, i) => cards?.[i] || 'x'), had = this.shown.dealer || [];
    if (want.join() !== had.join()) {
      this.shown.dealer = want;
      while (row.children.length > want.length) row.lastChild.remove();
      want.forEach((c, i) => {
        if (had[i] === c && row.children[i]) return;
        const el = document.createElement('span');
        el.innerHTML = c === 'x' ? BACK : cardSVG(c);
        if (c !== 'x') { el.setAttribute('role', 'img'); el.setAttribute('aria-label', 'ไพ่เจ้ามือ ' + cardName(c)); }
        if (row.children[i]) { row.children[i].replaceWith(el); if (!calm.matches && !document.hidden) el.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 300, delay: i * 130, easing: 'ease-out', fill: 'backwards' }); } else { row.append(el); if (!document.hidden) this.dealTo(el, 0, i); }
      });
    }
    const t = box.querySelector('.dl-tag'), text = l ? tag(l) : v.phase === 'dealer' ? (mine ? 'ตาคุณตัดสินใจ' : 'กำลังตัดสินใจ') : '';
    if (t.innerHTML !== text) t.innerHTML = text;
    t.classList.toggle('hot', !!l && l.kind !== 'point');
  }

  renderMe() {
    const { v, me } = this, box = $('#me');
    if (!me) {
      const e = this.eyed, key = 'watch' + [e?.id, this.pinned];
      if (box.dataset.key === key) return;
      const bar = box.querySelector('.tm');
      box.dataset.key = key;
      box.innerHTML = this.watchBar(e && `ไพ่ของ <b>${esc(e.name)}</b> · แตะชื่อเพื่อดูคนอื่น`, 'ตาหน้าได้เล่น');
      box.append(bar || Object.assign(document.createElement('i'), { className: 'tm', innerHTML: '<i></i>' }));
      return;
    }
    const chips = this.chipsOf(me), key = [me.name, chips, me.bet, this.dealing, this.acting].join();
    if (box.dataset.key === key && box.firstChild) return;
    const bar = box.querySelector('.tm');
    box.dataset.key = key;
    box.innerHTML = `<div class="me-tag ${this.acting ? 'on' : ''}"><b>${esc(me.name)}</b><span class="${chips < 0 ? 'hot' : ''}">${num(chips)} ชิป</span></div>
      <div class="acts">${me.bet ? `<span class="my-bet">${chipSVG(0)}<span>ลง <b>${num(me.bet)}</b></span></span>` : ''}${showSwitch()}<button class="icon-btn" data-a="emote" aria-label="ส่งข้อความด่วน">${icon('smile')}</button></div>`;
    box.append(bar || Object.assign(document.createElement('i'), { className: 'tm', innerHTML: '<i></i>' }));
  }

  renderHand(first) {
    const { v, me } = this, box = $('#pd-main');
    if (!me) return this.renderEyed(box);
    if (v.phase === 'bet') {
      if (this.mine.length || box.dataset.view !== 'bet' + this.dealing + me.done) {
        this.mine = [];
        box.dataset.view = 'bet' + this.dealing + me.done;
        this.draft ??= v.last || 50;
        box.innerHTML = this.dealing ? `<div class="wait">${icon('crown')}<p>ตานี้คุณเป็นเจ้ามือ<br><small>ชนะก็กินรวบ แพ้ก็จ่ายทุกขา</small></p></div>`
          : me.done ? `<div class="wait"><span class="stack">${chipSVG(me.bet >= 500 ? 500 : me.bet >= 100 ? 100 : me.bet >= 50 ? 50 : 10)}</span><p>ลงแล้ว <b>${num(me.bet)}</b> ชิป<br><small>รอคนอื่นลงให้ครบ</small></p></div>`
            : `<div class="chips" data-nopeek role="group" aria-label="เพิ่มเดิมพัน">${[10, 50, 100, 500].map(n => `<button data-chip="${n}" aria-label="เพิ่ม ${n} ชิป">${chipSVG(n)}</button>`).join('')}</div>`;
      }
      return;
    }
    if (!v.hand.length) { this.mine = []; box.dataset.view = 'none'; box.innerHTML = '<div class="wait"><p>คุณได้ลงเล่นตาหน้า</p></div>'; return; }
    if (box.dataset.view !== 'cards') { box.dataset.view = 'cards'; box.innerHTML = '<div class="mine"></div><p class="my-tag secret"></p><p class="peek-tip">กดค้างที่ไพ่เพื่อแง้มดู</p>'; this.mine = []; }
    const row = box.querySelector('.mine'), open = (v.phase === 'show' && this.stage >= 2) || v.phase === 'over' || (me.cards && v.phase !== 'show');
    v.hand.forEach((c, i) => {
      if (this.mine[i]) return;
      const el = document.createElement('div');
      el.className = 'pk my';
      el.innerHTML = cardSVG(c) + cover();
      el.setAttribute('role', 'img');
      el.setAttribute('aria-label', cardName(c));
      row.append(el);
      this.mine[i] = el;
      if (first || document.hidden || calm.matches) return;
      const at = this.v.phase === 'deal' ? (i * (this.seats.size + 1)) * Math.min(90, 900 / (this.seats.size + 1)) * 0.9 : 0;
      const from = $('#shoe').getBoundingClientRect(), to = el.getBoundingClientRect();
      el.animate([{ transform: `translate(${center(from).x - center(to).x}px,${center(from).y - center(to).y}px) rotate(-150deg) scale(.7)`, opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: 'none', opacity: 1 }], { duration: 430, delay: at, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' });
      setTimeout(() => sfx('draw'), at);
      // ไม่ได้ซ่อนไพ่: ใบแรกพลิกเร็ว ใบต่อไปค่อยๆ แง้มให้ลุ้น
      if (!isHidden()) { el.classList.add('squeeze'); el.style.setProperty('--sq', `${i ? 1500 : 500}ms`); el.style.setProperty('--sd', `${at + 420 + (i === 1 ? 350 : 0)}ms`); el.addEventListener('animationend', e => { if (e.animationName === 'squeeze') el.classList.remove('squeeze'); }); }
    });
    row.classList.toggle('open', !!open);
    const l = label(v.hand), t = box.querySelector('.my-tag');
    t.innerHTML = tag(l);
    t.classList.toggle('hot', l.kind !== 'point' || l.deng > 1);
    t.classList.toggle('late', v.phase === 'deal' && !first);
    box.classList.toggle('open', !!open);
  }

  /** คนดู: ไพ่ใบใหญ่ของคนที่ดูอยู่ */
  renderEyed(box) {
    const { v } = this, e = this.eyed, cards = e?.cards || [], key = 'eyed' + [e?.id, e?.open, cards, v.phase === 'bet' && e?.bet];
    if (box.dataset.view === key) return;
    box.dataset.view = key;
    box.classList.toggle('open', !!e?.open);
    box.innerHTML = cards.length ? `<div class="mine ${e.open ? 'open' : ''}">${cards.map(c => `<div class="pk my" role="img" aria-label="${cardName(c)}">${cardSVG(c)}${cover()}</div>`).join('')}</div><p class="my-tag secret">${tag(label(cards))}</p><p class="peek-tip">กดค้างที่ไพ่เพื่อแง้มดูทุกคน</p>`
      : e ? `<div class="wait"><p>${e.bet ? `<b>${esc(e.name)}</b> ลง ${num(e.bet)} ชิป` : `รอ <b>${esc(e.name)}</b> ลงเดิมพัน`}<br><small>${v.round >= v.opts.rounds ? 'รอบหน้าได้เล่น' : 'ตาหน้าคุณได้ลงเล่นด้วย'}</small></p></div>` : '';
  }
  onHide() { if (this.v.watch) this.render(); }

  renderActs() {
    const { v, me } = this, box = $('#pd-acts');
    let h = '';
    if (!me) h = '';
    else if (v.phase === 'bet' && this.acting) h = `<button class="btn paper sm" data-a="clear" ${this.draft ? '' : 'disabled'}>ล้าง</button><button class="btn gold" data-a="bet" ${this.draft >= MIN_BET ? '' : 'disabled'}>${this.draft ? `ลง ${num(this.draft)} ชิป` : 'แตะชิปเพื่อลง'}</button>`;
    else if (this.acting) h = '<button class="btn paper" data-a="stay">พอแล้ว</button><button class="btn gold" data-a="draw">จั่วอีกใบ</button>';
    else if (v.phase === 'show' && this.stage >= 3) {
      const d = me.delta, t = d > 0 ? `ได้ ${num(d)}` : d < 0 ? `เสีย ${num(-d)}` : this.dealing ? 'เท่าทุน' : 'เสมอ';
      h = `<p class="res ${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${t}</p><button class="btn ${me.done ? 'paper' : 'gold'}" data-a="next" ${me.done ? 'disabled' : ''}>${me.done ? 'รอคนอื่น' : v.round >= v.opts.rounds ? 'ดูผลรวม' : 'ตาต่อไป'}</button>`;
    } else if (v.phase === 'draw' || v.phase === 'dealer') h = `<p>${me.cards && !this.dealing ? 'ป๊อก! รอเปิดไพ่เทียบกัน' : v.phase === 'draw' ? (this.dealing ? 'รอทุกขาตัดสินใจ' : me.n > 2 ? 'จั่วแล้ว รอคนอื่น' : 'พอแล้ว รอคนอื่น') : 'รอเจ้ามือ'}</p>`;
    if (box.dataset.key !== h) { box.dataset.key = h; box.innerHTML = h; }
  }
  statusText() {
    const { v, me } = this, left = v.players.filter(p => p.id !== v.dealer && !p.done).length;
    if (v.phase === 'over') return 'ครบทุกตาแล้ว';
    if (v.phase === 'bet') return this.acting ? '<b>ลงเดิมพัน</b> แตะชิปเพื่อเพิ่ม' : `รออีก <b>${left}</b> คนลงเดิมพัน`;
    if (v.phase === 'deal') return 'แจกไพ่';
    if (v.phase === 'draw') return this.acting ? '<b>ตาคุณ</b> จั่วอีกใบ หรือพอแล้ว' : `รออีก <b>${left}</b> คนตัดสินใจ`;
    if (v.phase === 'dealer') return this.dealing ? '<b>ตาเจ้ามือ</b> จั่วอีกใบ หรือพอแล้ว' : 'เจ้ามือกำลังตัดสินใจ';
    return this.stage < 1 ? 'เปิดไพ่!' : me && this.stage >= 3 ? 'ดูผล แล้วกดไปต่อ' : 'เปิดไพ่!';
  }

  // ---------- คำสั่ง ----------
  click(e) {
    const c = e.target.closest('[data-chip]'), a = e.target.closest('[data-a]')?.dataset.a;
    if (c) {
      const add = +c.dataset.chip;
      if (this.draft + add > MAX_BET) { if (this.draft < MAX_BET && add < 500) this.draft = MAX_BET; else if (add === 500) this.draft = MAX_BET; shake($('#pd-acts'), 5); } else this.draft += add;
      sfx('chip');
      const r = c.getBoundingClientRect(), b = $('#pd-acts .gold')?.getBoundingClientRect();
      if (b) fly(`<div class="chip-fly">${chipSVG(add)}</div>`, r, { left: center(b).x - 16, top: center(b).y - 24, width: 32, height: 48 }, { ms: 260, spin: 90 });
      this.renderActs();
      return;
    }
    if (!a) return;
    if (a === 'clear') { this.draft = 0; this.renderActs(); } else if (a === 'bet') { this.send({ type: 'bet', n: this.draft }); sfx('chip'); } else if (a === 'next') this.send({ type: 'next' }); else this.send({ type: a });
  }

  // ---------- แอนิเมชัน ----------
  play(events, prev, first) {
    const { v, me } = this;
    if (events.some(e => e.t === 'start')) { callout('ป๊อกเด้ง', 'gold', `${v.opts.rounds} ตา คนละ 1,000 ชิป`); sfx('shout'); }
    if (first) return;
    const moved = prev.seq !== v.seq;
    if (events.some(e => e.t === 'draw')) sfx('draw');
    if (moved && v.phase === 'bet') { sfx('turn'); if (this.dealing) callout('คุณเป็นเจ้ามือ', 'gold', 'ตานี้รอเปิดไพ่ทีหลังสุด'); }
    if (moved && v.phase === 'draw') {
      const poks = v.players.filter(p => (p.open ?? p.cards) && p.id !== v.dealer);
      if (poks.length) { sfx('shout'); const l = label(poks[0].cards); callout(poks.length > 1 ? 'ป๊อก!' : l.text + '!', 'gold', poks.slice(0, 3).map(p => this.name(p.id)).join(', ') + (poks.length > 3 ? ` และอีก ${poks.length - 3} คน` : '')); }
      if (this.acting) sfx('turn');
    }
    if (moved && this.acting) {
      if (document.hidden) document.title = 'ถึงตาคุณแล้ว! · RTB GAMES';
      if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(40);
    }
    if (me && prev.phase === 'bet' && v.phase === 'bet') for (const p of v.players) if (p.done && !prev.players.find(x => x.id === p.id)?.done && p.id !== v.you) { sfx('chip'); break; }
  }
  reveal(stage) {
    const { v, me } = this, d = this.player(v.dealer);
    if (stage === 1) { sfx('play'); const l = label(d.cards); if (l.kind === 'pok') { callout(l.text + '!', 'red', this.dealing ? 'คุณเปิดป๊อก' : 'เจ้ามือเปิดป๊อก'); sfx('hit'); shake($('#felt'), 9); } }
    if (stage === 2) sfx('rev');
    if (stage !== 3) return;
    const hub = $('#dealer .dl-cards').getBoundingClientRect(), dot = r => ({ left: center(r).x - 14, top: center(r).y - 21, width: 28, height: 42 });
    let i = 0;
    for (const p of v.players) {
      if (p.id === v.dealer || !p.delta) continue;
      const at = p.id === v.you ? $('#me').getBoundingClientRect() : this.seatRect(p.id);
      if (!at) continue;
      const many = Math.min(p.id === v.you ? 6 : 2, 1 + Math.floor(Math.abs(p.delta) / 100));
      for (let k = 0; k < many; k++) fly(chipFly, dot(p.delta > 0 ? hub : at), dot(p.delta > 0 ? at : hub), { delay: i * 25 + k * 60, ms: 460, spin: 180 });
      i++;
    }
    if (!me) return;
    const x = me.delta;
    if (x) floatText($('#me').getBoundingClientRect(), signed(x), x > 0 ? '' : 'red');
    if (x > 0) { sfx('win'); const c = center($('#me').getBoundingClientRect()); burst(c.x, c.y, GOLDS, 26, 380); const l = label(me.cards); if (x >= 300 || l.deng > 2) callout(signed(x), 'gold', `${l.text} ${l.deng > 1 ? l.deng + ' เด้ง' : ''}`); } else sfx(x < 0 ? 'lose' : 'tap');
  }
  celebrate() { sfx('win'); confetti([...GOLDS, INK]); }
}
