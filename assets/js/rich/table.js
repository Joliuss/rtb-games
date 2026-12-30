// โต๊ะ RTB เศรษฐี: กระดานรอบวง ตัวเดินของทุกคน และเล่าเหตุการณ์ตามเวลาที่ห้องกำหนด (at) ทุกเครื่องจึงเห็นพร้อมกัน
import { $, esc, icon, modal, closeModal } from '../ui.js';
import { burst, callout, calm, center, confetti, floatText, fly, shake } from '../fx.js';
import { sfx, note } from '../sound.js';
import { Table } from '../table.js';
import { SPOTS, CARDS, BAIL, LOAN, RENT, SIZE, boom, full, isPlace, mates, picks, priceOf, rent, takeCost, upCost, wealth, worth } from './engine.js';
import { BANDS, COLOURS, HOUSE, TOWER, bill, cardArt, coin, die, ring, spot, token } from './art.js';

const money = n => n.toLocaleString('en'), GOLD = ['#f2a916', '#ffd36b', '#fff6e0'];
const TAGS = { go: 'ผ่านจุดนี้รับ 200', luck: 'เปิดการ์ดโชค', isle: 'แวะเที่ยว ไม่เสียเงิน', tax: 'จ่าย 10% ของเงินสด', fest: 'รับเงินกองกลางทั้งหมด', sink: 'ไปติดเกาะร้าง 2 ตา' };
const LEVELS = ['ที่ดินเปล่า', 'บ้าน 1 หลัง', 'บ้าน 2 หลัง', 'ตึกสูง'];

export class RichTable extends Table {
  centerHTML = '<div id="rb"><div id="rb-mid"><p id="rb-pot"></p><div id="rb-stage"></div><ol id="rb-log" aria-live="polite"></ol></div><div id="rb-men"></div></div>';
  dockHTML = `<div id="me"><i class="tm"><i></i></i><span id="rb-me"></span><div class="me-tag" id="rb-say" aria-live="polite"></div><div class="acts" id="rb-acts"></div></div>`;
  vis = null; // สิ่งที่จอแสดงอยู่ตอนนี้ ตามหลังสถานะจริงระหว่างเล่าเหตุการณ์
  jobs = [];
  busy = false;

  bind() {
    $('#rb').addEventListener('click', e => {
      const b = e.target.closest('[data-pick]');
      if (b) return this.pick(+b.dataset.pick);
      const c = e.target.closest('.rc');
      if (c) this.deed(+c.dataset.i);
    });
    $('#seats').onclick = e => { const s = e.target.closest('.seat'); if (s) this.lands(s.dataset.p); };
    $('#seats').onkeydown = e => { if (e.key === 'Enter') $('#seats').onclick(e); };
    $('#dock').addEventListener('click', e => {
      const b = e.target.closest('[data-b]')?.dataset.b;
      if (b === 'emote') this.askEmote(); else if (b === 'roll' || b === 'bail') this.roll(b);
    });
    this.keys ||= (document.addEventListener('keydown', e => {
      if (e.code !== 'Space' || !$('#rb') || document.body.dataset.screen !== 'table' || $('dialog[open]') || e.target.closest?.('button,input,textarea')) return;
      const b = $('#rb-acts [data-b=roll]');
      if (b) { e.preventDefault(); this.roll('roll'); }
    }), true);
  }
  reset() {
    this.stop();
    super.reset();
    this.vis = this.men = null;
    this.sent = '';
    if ($('#rb-log')) for (const s of ['#rb-log', '#rb-stage', '#rb-men', '#rb-pot']) $(s).innerHTML = '';
    document.querySelectorAll('.rc').forEach(e => e.remove());
  }
  onPin() {}
  pin() {} // กระดานเปิดหมด คนดูแตะชื่อเพื่อดูที่ดินได้เหมือนกัน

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
    if (first) { this.build(); this.snap(v); } else if (tale.length && old && v.seq !== old.seq + 1) this.snap(v);
    if (old?.seq !== v.seq) this.sent = '';
    if (tale.length && !first) this.tell(tale); else if (!this.busy) { this.snap(v); this.rest(); } // เผื่อเน็ตหลุดแล้วพลาดเหตุการณ์ไปบางช่วง
    this.renderSeats();
    this.myDice(old);
  }
  /** วางตัวเลข ที่ดิน และตัวเดินให้ตรงกับสถานะนั้นทันที */
  snap(v) {
    this.vis = { cash: v.players.map(p => p.cash), pos: v.players.map(p => p.pos), stuck: v.players.map(p => p.stuck), shield: v.players.map(p => p.shield), debt: v.players.map(p => p.debt), out: v.players.map(p => p.out), land: v.land.map(c => c && { ...c }), pot: v.pot };
    for (let i = 0; i < SIZE; i++) this.paintSpot(i);
    this.spread();
    this.paintPot();
  }
  stop() { this.jobs.forEach(clearTimeout); this.jobs = []; this.busy = false; }
  /** เล่าเหตุการณ์ตามเวลา แล้วค่อยเปิดปุ่มให้กด */
  tell(list) {
    const { v } = this, t0 = performance.now();
    this.busy = true;
    this.clearStage();
    this.renderDock();
    this.runTimer($('#me .tm i'), 0);
    if (document.hidden) { this.stop(); this.snap(v); return this.rest(); }
    for (const e of list) this.jobs.push(setTimeout(() => { this.now(e); this.renderSeats(); }, Math.max(0, e.at - (performance.now() - t0))));
    this.jobs.push(setTimeout(() => { this.stop(); this.snap(this.v); this.rest(); this.renderSeats(); }, v.hold));
  }
  /** ถึงช่วงให้คนตัดสินใจ */
  rest() {
    const { v } = this;
    if (v.phase === 'over') { clearTimeout(this.resultT); this.resultT = setTimeout(() => this.onOver?.(), 600); }
    const left = this.endAt - performance.now(), on = v.phase !== 'over' && left > 0;
    this.runTimer($('#me .tm i'), on ? left : 0, v.opts.timer * 1000);
    this.stage();
    this.renderDock();
  }

  // ---------- เล่าทีละเหตุการณ์ ----------
  who(i) { const p = this.v.players[i]; return p.id === this.v.you ? 'คุณ' : `<b style="--h:${COLOURS[i]}">${esc(p.name)}</b>`; }
  say(html, tone = '') {
    const box = $('#rb-log');
    if (box.firstElementChild?.innerHTML === html) return;
    const li = document.createElement('li');
    li.className = tone;
    li.innerHTML = html;
    box.prepend(li);
    while (box.children.length > 6) box.lastChild.remove();
  }
  money(i, n, why = '') {
    const { vis } = this;
    vis.cash[i] += n;
    floatText(this.manRect(i), `${n > 0 ? '+' : '−'}${money(Math.abs(n))}${why}`, n > 0 ? 'rich up' : 'rich down');
  }
  bills(from, to, n) {
    if (!from || !to) return;
    const mini = r => { const c = center(r); return { left: c.x - 15, top: c.y - 22, width: 30, height: 45 }; };
    for (let k = 0; k < Math.min(4, 1 + Math.floor(n / 120)); k++) fly(bill, mini(from), mini(to), { delay: k * 70, ms: 420, spin: k * 12 - 12 });
  }
  now(e) {
    const { v, vis } = this, i = e.p, me = i === v.me, W = i !== undefined ? this.who(i) : '';
    switch (e.t) {
      case 'dice':
        if (e.cash) { vis.cash = [...e.cash]; vis.pot = e.pot; }
        this.rolled = Object.fromEntries(e.list.map(([k, a, b]) => [k, [a, b]]));
        if (v.mode === 'turns' || !this.shownMine) { const mine = this.rolled[v.me], [k] = e.list[0]; if (v.mode === 'turns') this.dice(e.list[0].slice(1), this.who(k)); else if (mine) this.dice(mine, 'คุณ'); }
        this.shownMine = false;
        sfx('draw');
        break;
      case 'go': {
        const own = e.list.find(m => m.p === v.me) || (e.list.length === 1 && e.list[0]);
        for (const m of e.list) { vis.stuck[m.p] = 0; this.men[m.p].classList.remove('stuck'); this.walk(m, e.ms); }
        if (own) own.path.forEach((_, k) => this.jobs.push(setTimeout(() => note(k), k * e.ms)));
        else sfx('play');
        break;
      }
      case 'fly': this.hop(i, e.to); if (e.bonus) this.jobs.push(setTimeout(() => this.money(i, e.bonus), 700)); this.say(e.isle ? `${W} ไปติดเกาะร้าง` : `${W} ไป${SPOTS[e.to].name}`, e.isle ? 'bad' : ''); if (e.isle) { vis.stuck[i] = 2; sfx('lose'); } else sfx('skip'); break;
      case 'pay': {
        const pot = e.to === 'pot', what = e.why === 'rent' ? `ค่าเช่า${SPOTS[e.i].name}` : e.why === 'tax' ? 'ภาษี' : '';
        this.bills(this.manRect(i), pot ? $('#rb-pot').getBoundingClientRect() : this.manRect(e.to), e.n);
        this.money(i, -e.n);
        if (pot) { vis.pot += e.n; this.paintPot(true); } else { vis.cash[e.to] += e.n; setTimeout(() => floatText(this.manRect(e.to), `+${money(e.n)}`, 'rich up'), 260); }
        this.say(`${W} จ่าย${what} <u>${money(e.n)}</u>${pot ? ' เข้ากองกลาง' : ` ให้${this.who(e.to)}`}`, me ? 'bad' : e.to === v.me ? 'good' : '');
        if (e.i !== undefined) this.flash(e.i);
        sfx(me ? 'hit' : 'chip');
        if (e.n >= 400) { shake($('#rb'), me ? 9 : 5); if (me || e.to === v.me) callout(me ? `−${money(e.n)}` : `+${money(e.n)}`, me ? 'red' : 'gold', what); }
        break;
      }
      case 'gain':
        if (e.why === 'fest') { vis.pot = 0; this.paintPot(); this.bills($('#rb-pot').getBoundingClientRect(), this.manRect(i), e.n); const r = this.manRect(i); if (r) { const c = center(r); burst(c.x, c.y, GOLD, 24, 300); } }
        this.money(i, e.n);
        this.say(`${W} ได้ <u>${money(e.n)}</u>${{ go: ' จากจุดเริ่มต้น', fest: ' จากกองกลางที่เทศกาล', twin: ' โบนัสทอยได้แต้มคู่' }[e.why] || ''}`, me ? 'good' : '');
        sfx('chip');
        break;
      case 'sell': vis.land[e.i] = null; this.paintSpot(e.i, true); this.money(i, e.n); this.say(`${W} เงินไม่พอ ขาย${SPOTS[e.i].name}คืนได้ <u>${money(e.n)}</u>`, me ? 'bad' : ''); sfx('out'); break;
      case 'bust':
        if (e.loan) { vis.debt[i] += e.loan; vis.cash[i] = e.loan; } else { vis.out[i] = true; this.men[i].classList.add('gone'); }
        callout('ล้มละลาย!', 'red', e.loan ? `${me ? 'คุณ' : v.players[i].name} กู้ ${e.loan} มาเล่นต่อ` : `${me ? 'คุณ' : v.players[i].name} ออกจากเกม`);
        this.say(e.loan ? `${W} ล้มละลาย กู้ <u>${e.loan}</u> มาเล่นต่อ หนี้จะหักตอนจบ` : `${W} ล้มละลาย ออกจากเกม`, 'bad');
        shake($('#rb'), 8); sfx('gun');
        break;
      case 'card': this.card(e.c, W); sfx('peek'); break;
      case 'all': {
        const n = v.players.length;
        for (let k = 0; k < n; k++) if (k !== i && !vis.out[k]) { const x = e.each > 0 ? Math.min(e.each, vis.cash[k]) : e.each; vis.cash[k] -= x; if (x) this.bills(this.manRect(e.each > 0 ? k : i), this.manRect(e.each > 0 ? i : k), 1); }
        this.money(i, e.n);
        this.say(e.n >= 0 ? `ทุกคนให้${W} รวม <u>${money(e.n)}</u>` : `${W} เลี้ยงทุกคน <u>${money(-e.n)}</u>`, me ? (e.n > 0 ? 'good' : 'bad') : '');
        sfx('chip');
        break;
      }
      case 'free': vis.shield[i]--; this.say(`${W} ใช้บัตรพักฟรีที่${SPOTS[e.i].name} ไม่ต้องจ่าย <u>${money(e.n)}</u>`, me ? 'good' : ''); floatText(this.manRect(i), 'พักฟรี!', 'rich up'); sfx('rev'); break;
      case 'got': vis.shield[i]++; this.say(`${W} เก็บบัตรพักฟรีไว้ใช้`, me ? 'good' : ''); break;
      case 'nil': if (e.why) this.say(`${i === undefined ? '' : W + ' '}${esc(e.why)}`); break;
      case 'stay': vis.stuck[i] = e.left; this.say(`${W} ยังติดเกาะ${e.left ? ` อีก ${e.left} ตา` : ' ตาหน้าออกได้แล้ว'}`, me ? 'bad' : ''); break;
      case 'freed': vis.stuck[i] = 0; this.say(`${W} ทอยได้แต้มคู่ ออกจากเกาะแล้ว`, me ? 'good' : ''); break;
      case 'up': case 'down': {
        if (e.n) this.money(i, -e.n);
        if (vis.land[e.i]) vis.land[e.i].l = e.l;
        this.paintSpot(e.i, true);
        this.say(e.t === 'up' ? `${W} สร้าง${LEVELS[e.l]}ที่${SPOTS[e.i].name}` : `พายุพัดตึกของ${W} ที่${SPOTS[e.i].name}พัง`, me ? (e.t === 'up' ? 'good' : 'bad') : '');
        if (e.t === 'up') { this.dust(e.i, GOLD); sfx(e.l === 3 ? 'shout' : 'play'); if (e.l === 3 && me) callout('ตึกสูง!', 'gold', SPOTS[e.i].name); } else { shake($('#rb'), 7); sfx('hit'); }
        break;
      }
      case 'take': vis.land[e.i] = { o: i, l: vis.land[e.i]?.l || 0 }; vis.cash[e.from] += e.n; this.bills(this.manRect(i), this.manRect(e.from), e.n); this.money(i, -e.n); this.paintSpot(e.i, true); this.dust(e.i, [COLOURS[i], '#fff']); this.say(`${W} ซื้อ${SPOTS[e.i].name}ต่อจาก${this.who(e.from)} <u>${money(e.n)}</u>`, me ? 'good' : e.from === v.me ? 'bad' : ''); if (e.from === v.me || me) callout(me ? 'ยึดมาแล้ว!' : 'โดนซื้อต่อ!', me ? 'gold' : 'red', `${SPOTS[e.i].name} ${money(e.n)}`); sfx('rev'); break;
      case 'buy': vis.land[e.i] = { o: i, l: e.l || 0 }; this.money(i, -e.n); this.paintSpot(e.i, true); this.dust(e.i, [COLOURS[i], '#fff']); this.say(`${W} ${e.vs ? `ชนะประมูล${SPOTS[e.i].name}` : `ซื้อ${SPOTS[e.i].name}`}${e.l ? ` พร้อม${LEVELS[e.l]}` : ''} <u>${money(e.n)}</u>`, me ? 'good' : ''); sfx('play'); if (full(vis.land, e.i)) setTimeout(() => { this.say(`${W} ${SPOTS[e.i].t === 'hop' ? 'คุมการเดินทางครบทุกสาย' : 'ครองครบย่าน ค่าเช่าคูณ 2'}`, me ? 'good' : ''); for (const k of mates(e.i)) this.flash(k); }, 350); break;
      case 'again': this.say(`${W} ทอยได้แต้มคู่ ได้ทอยอีกครั้ง`); break;
      case 'boom': callout(`ค่าเช่า ×${e.x}`, 'red', 'เศรษฐกิจคึกคัก ทุกที่แพงขึ้น'); this.say(`ค่าเช่าทุกที่แพงขึ้นเป็น ×${e.x}`, 'bad'); sfx('bell'); break;
      case 'end': break;
    }
  }
  /** กดทอยแล้วเห็นแต้มของตัวเองทันที ไม่ต้องรอคนอื่น */
  myDice(old) {
    const { v } = this, d = v.players[v.me]?.dice, had = old?.seq === v.seq && old?.players[v.me]?.dice;
    if (v.phase !== 'roll' || !d || had || this.busy) return;
    this.shownMine = true;
    this.dice(d, 'คุณ');
    sfx('draw');
    this.renderDock();
  }

  // ---------- กลางกระดาน ----------
  clearStage() { const s = $('#rb-stage'); s.innerHTML = ''; s.className = ''; }
  dice([a, b], who) {
    const s = $('#rb-stage');
    s.className = 'dice';
    s.innerHTML = `<div class="rd"><i>${die(a)}</i><i>${die(b)}</i></div><p>${who}ทอยได้ <u>${a + b}</u>${a === b ? ' <em>แต้มคู่!</em>' : ''}</p>`;
    if (calm.matches) return;
    s.querySelectorAll('i').forEach((el, k) => {
      const end = [a, b][k];
      let n = 0;
      const spin = setInterval(() => { if (++n > 5 || !el.isConnected) { clearInterval(spin); el.innerHTML = die(end); return; } el.innerHTML = die(1 + Math.floor(Math.random() * 6)); }, 75);
      el.animate([{ transform: `translate(${k ? 90 : -90}px,-70px) rotate(${k ? 420 : -380}deg) scale(.6)`, opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: `translate(${k ? -6 : 6}px,6px) rotate(${k ? -10 : 12}deg) scale(1.08)`, offset: 0.8 }, { transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.2,.7,.3,1)' });
    });
    s.querySelector('p').animate([{ opacity: 0 }, { opacity: 0, offset: 0.8 }, { opacity: 1 }], 640);
  }
  card(k, who) {
    const s = $('#rb-stage'), [name, text] = CARDS[k];
    s.className = 'card-in';
    s.innerHTML = `<div class="lk">${cardArt(k)}<span><small>${who} เปิดการ์ดโชค</small><b>${name}</b><em>${text}</em></span></div>`;
    this.say(`${who} เปิดได้ "${name}"`);
  }
  /** ช่วงตัดสินใจ: โฉนดพร้อมปุ่มซื้อ หรือบอกว่ากำลังรอใคร */
  stage() {
    const { v } = this, s = $('#rb-stage'), a = v.ask;
    if (v.phase === 'pick' && a && this.sent !== v.seq + 'pick') {
      const c = SPOTS[a.i], me = v.players[v.me], n = picks(a), hop = c.t === 'hop', set = mates(a.i), mine = set.filter(k => v.land[k]?.o === v.me).length;
      const label = k => (a.k === 'take' ? 'ซื้อต่อ' : a.vs ? ['ราคาปกติ', 'เพิ่ม 25%', 'เพิ่ม 50%', 'ทุ่ม 2 เท่า'][k] : a.k === 'up' ? LEVELS[a.l + k + 1] : ['ที่เปล่า', '+บ้าน 1', '+บ้าน 2'][hop ? 3 : k] || 'ซื้อ');
      const lead = a.k === 'take' ? `ซื้อต่อจาก${this.who(a.o)} ที่ 1.5 เท่า` : a.vs ? `${a.vs} คนอยากได้ ใครให้มากสุดได้ไป` : a.k === 'up' ? 'ที่ของคุณ สร้างเพิ่มไหม' : hop ? 'ยิ่งมีหลายสาย ค่าเช่ายิ่งแพง' : mine === set.length - 1 ? 'ซื้อแล้วครบย่าน ค่าเช่าคูณ 2' : 'ยังไม่มีเจ้าของ';
      s.className = 'ask';
      s.innerHTML = `<div class="dd" style="--g:${hop ? '#7ea8b8' : BANDS[c.g]}"><header>${spot(a.i)}<span><b>${c.name}</b><small>${lead}</small></span></header>${this.rents(a.i, v.land, v.me)}
        <div class="bids n${n}">${Array.from({ length: n }, (_, k) => { const p = priceOf(a, k); return `<button class="btn ${k ? 'paper' : 'gold'} sm" data-pick="${k}" ${me.cash < p ? 'disabled' : ''}><small>${label(k)}</small>${money(p)}</button>`; }).join('')}<button class="btn nope sm" data-pick="-1">ไม่เอา</button></div></div>`;
      return;
    }
    if (v.phase === 'roll' && v.players[v.me]?.dice) return; // ยังโชว์แต้มที่เพิ่งทอย
    const now = v.players.filter(p => p.wait);
    s.className = 'wait';
    if (v.phase === 'over' || !now.length) { s.innerHTML = ''; return; }
    const mine = now.some(p => p.id === v.you), one = now.length === 1 && !mine;
    s.innerHTML = `<div class="wt"><span>${now.slice(0, 10).map(p => `<i>${token(v.players.indexOf(p))}</i>`).join('')}</span><p>${v.phase === 'roll' ? (mine ? (v.mode === 'turns' ? 'ตาคุณแล้ว' : now.length > 1 ? 'ทุกคนทอยพร้อมกันเลย' : 'เหลือคุณคนเดียว ทอยเลย') : one ? `รอ${this.who(v.players.indexOf(now[0]))}ทอย` : `รออีก ${now.length} คนทอย`) : one ? `${this.who(v.players.indexOf(now[0]))} กำลังตัดสินใจ` : `${now.length} คนกำลังตัดสินใจ`}</p></div>`;
  }
  /** ตารางค่าเช่า: ถ้าเป็นของคนนี้จะเก็บได้เท่าไรในแต่ละชั้น */
  rents(i, land, owner) {
    const x = boom(this.v.round, this.v.opts), own = land[i], s = SPOTS[i];
    if (s.t === 'hop') { const have = mates(i).filter(k => k !== i && land[k]?.o === owner).length; return `<table><tr>${[1, 2, 3, 4].map(n => `<td class="${have + 1 === n ? 'on' : ''}"><small>${n} สาย</small>${money(Math.round(50 * 2 ** (n - 1) * x / 5) * 5)}</td>`).join('')}</tr></table>`; }
    const l2 = land.slice(); l2[i] = { o: owner, l: 0 };
    return `<table><tr>${RENT.map((_, l) => `<td class="${own && own.l === l ? 'on' : ''}"><small>${['ที่เปล่า', 'บ้าน 1', 'บ้าน 2', 'ตึก'][l]}</small>${money(rent(l2, i, x, l))}</td>`).join('')}</tr></table>`;
  }
  paintPot(bump) {
    const p = $('#rb-pot');
    p.innerHTML = `${coin}<span>กองกลาง</span><b>${money(this.vis.pot)}</b>`;
    if (bump && !calm.matches) p.animate([{ scale: 1.18 }, { scale: 1 }], 300);
  }

  // ---------- ช่องบนกระดาน ----------
  build() {
    const mid = $('#rb-mid');
    document.querySelectorAll('.rc').forEach(e => e.remove());
    this.cells = SPOTS.map((s, i) => {
      const b = document.createElement('button');
      b.className = `rc ${s.t}`;
      b.dataset.i = i;
      if (s.t === 'land') b.style.setProperty('--g', BANDS[s.g]);
      b.innerHTML = `${s.t === 'land' ? '<i class="bd"></i>' : ''}<span class="ic">${spot(i)}</span><b>${s.name}</b>${isPlace(i) ? '<small></small>' : ''}`;
      mid.before(b);
      return b;
    });
    $('#rb-men').innerHTML = this.v.players.map((p, i) => `<i class="mn ${i === this.v.me ? 'me' : ''}" style="--h:${COLOURS[i]}">${token(i)}</i>`).join('');
    this.men = [...$('#rb-men').children];
    this.layout();
  }
  paintSpot(i, pop) {
    if (!isPlace(i)) return;
    const c = this.vis.land[i], el = this.cells[i], s = SPOTS[i], key = c ? `${c.o}.${c.l}` : '';
    const x = boom(this.v.round, this.v.opts), tag = c ? money(rent(this.vis.land, i, x)) : money(s.price);
    el.lastElementChild.textContent = tag;
    el.classList.toggle('set', !!c && full(this.vis.land, i));
    if (el.dataset.own === key) return;
    el.dataset.own = key;
    el.classList.toggle('own', !!c);
    el.style.setProperty('--h', c ? COLOURS[c.o] : '');
    const bd = el.querySelector('.bd');
    if (bd) bd.innerHTML = !c?.l ? '' : c.l === 3 ? `<i class="tw">${TOWER}</i>` : `<i>${HOUSE}</i>`.repeat(c.l);
    el.setAttribute('aria-label', `${s.name} ${c ? `ของ ${this.v.players[c.o].name} ${s.t === 'land' ? LEVELS[c.l] : ''} ค่าเช่า ${tag}` : `ราคา ${tag}`}`);
    if (pop && !calm.matches) el.animate([{ scale: 1.22, zIndex: 3 }, { scale: 0.96 }, { scale: 1 }], { duration: 420, easing: 'cubic-bezier(.3,1.6,.5,1)' });
  }
  flash(i) { if (!calm.matches) this.cells[i].animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.5)', scale: 1.1 }, { filter: 'brightness(1)' }], 520); }
  dust(i, colours) { const c = center(this.cells[i].getBoundingClientRect()); burst(c.x, c.y, colours, 14, 200); }

  // ---------- ตัวเดิน ----------
  xy(i) { const c = this.cells[i]; return [c.offsetLeft + c.offsetWidth / 2, c.offsetTop + c.offsetHeight * 0.38]; }
  /** หลายคนยืนช่องเดียวกัน: เรียงเป็นแถวไม่ให้บังกันมิด ตัวเราอยู่หน้าสุด */
  spread(slow) {
    const { vis, v } = this, by = new Map();
    vis.pos.forEach((at, i) => { if (!vis.out[i]) (by.get(at) || by.set(at, []).get(at)).push(i); });
    this.slot = [];
    for (const [at, list] of by) {
      const n = list.length, cols = n < 3 ? n : n < 7 ? Math.ceil(n / 2) : 4, rows = Math.ceil(n / cols), w = this.cw * 0.86, h = this.ch * 0.62, [x, y] = this.xy(at);
      list.sort((a, b) => (a === v.me) - (b === v.me)).forEach((i, k) => {
        const r = Math.floor(k / cols), inRow = Math.min(cols, n - r * cols), gx = Math.min(this.tk * 0.86, (w - this.tk) / Math.max(1, cols - 1)), gy = Math.min(this.tk * 0.62, h / rows);
        this.slot[i] = [x + (k % cols - (inRow - 1) / 2) * gx, y + (r - (rows - 1) / 2) * gy];
        this.men[i].style.zIndex = i === v.me ? 40 : 10 + k;
      });
    }
    this.men.forEach((el, i) => { el.classList.toggle('gone', vis.out[i]); el.classList.toggle('stuck', !!vis.stuck[i]); if (this.slot[i]) { el.style.transition = slow && !calm.matches ? 'transform .28s cubic-bezier(.2,.8,.2,1)' : 'none'; el.style.transform = `translate(${this.slot[i][0]}px,${this.slot[i][1]}px) translate(-50%,-62%)`; } });
  }
  at(x, y, more = '') { return `translate(${x}px,${y}px) translate(-50%,-62%) ${more}`; }
  walk({ p, path, bonus }, ms) {
    const el = this.men[p], from = this.slot[p] || this.xy(this.vis.pos[p]), jump = Math.min(18, this.ch * 0.26), frames = [{ transform: this.at(...from) }];
    let [px, py] = from;
    path.forEach((c, k) => {
      const [x, y] = this.xy(c);
      frames.push({ transform: this.at((px + x) / 2, (py + y) / 2 - jump, 'scale(1.06,.98)'), offset: (k + 0.5) / path.length }, { transform: this.at(x, y, 'scale(1.05,.94)'), offset: (k + 1) / path.length });
      [px, py] = [x, y];
    });
    this.vis.pos[p] = path.at(-1);
    el.style.zIndex = p === this.v.me ? 60 : 50;
    const end = () => this.spread(true);
    if (bonus) this.jobs.push(setTimeout(() => this.money(p, bonus), (path.indexOf(0) + 1) * ms));
    if (calm.matches) { this.jobs.push(setTimeout(end, path.length * ms)); return; }
    const a = el.animate(frames, { duration: path.length * ms, fill: 'forwards' });
    a.finished.then(() => { if (this.vis) end(); a.cancel(); }, () => {});
  }
  hop(p, to) {
    const el = this.men[p], a = this.slot[p] || this.xy(this.vis.pos[p]), b = this.xy(to);
    this.vis.pos[p] = to;
    el.style.zIndex = 60;
    if (calm.matches) return this.spread();
    const go = el.animate([{ transform: this.at(...a) }, { transform: this.at((a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 40, 'scale(1.7) rotate(18deg)') }, { transform: this.at(...b) }], { duration: 720, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'forwards' });
    go.finished.then(() => { if (this.vis) this.spread(); go.cancel(); }, () => {});
  }
  manRect(i) { return this.men?.[i]?.getBoundingClientRect(); }

  // ---------- ปุ่ม ----------
  roll(type) {
    const { v } = this;
    if (this.busy || this.sent || !v.players[v.me]?.wait || v.phase !== 'roll') return;
    this.sent = v.seq + 'roll';
    this.send({ type });
    this.renderDock();
  }
  pick(k) {
    const { v } = this;
    if (this.busy || this.sent || !v.ask) return;
    this.sent = v.seq + 'pick';
    sfx(k < 0 ? 'tap' : 'chip');
    this.send(k < 0 ? { type: 'pick', yes: false } : { type: 'pick', yes: true, bid: k });
    if (!this.busy) this.stage(); // ห้องที่เราเป็นเจ้าของตอบทันที อาจเริ่มเล่าเหตุการณ์ไปแล้ว
    this.renderDock();
  }
  renderDock() {
    const { v } = this, me = v.players[v.me], say = $('#rb-say'), acts = $('#rb-acts');
    $('#me').classList.toggle('watching', !me);
    if (!me) { $('#rb-me').innerHTML = ''; say.outerHTML = `<div class="me-tag watch" id="rb-say"><b>${icon('eye')}โหมดคนดู</b><span>รอบหน้าได้เล่น แตะชื่อเพื่อดูที่ดินของใครก็ได้</span></div>`; acts.innerHTML = ''; return; }
    if ($('#rb-me').dataset.k !== String(v.me)) { $('#rb-me').dataset.k = v.me; $('#rb-me').innerHTML = token(v.me); }
    this.paintCash();
    const smile = `<button class="icon-btn" data-b="emote" aria-label="ส่งข้อความด่วน">${icon('smile')}</button>`, go = !this.busy && !this.sent && me.wait && v.phase === 'roll';
    const h = smile + (go ? `${me.stuck && me.cash >= BAIL ? `<button class="btn paper sm" data-b="bail">จ่าย ${BAIL} ออกเกาะ</button>` : ''}<button class="btn gold" data-b="roll">${me.stuck ? 'ลุ้นแต้มคู่' : 'ทอยเต๋า'}</button>` : '');
    if (acts.dataset.k !== h) { acts.dataset.k = h; acts.innerHTML = h; }
    if (go && this.rang !== v.seq) { this.rang = v.seq; if (v.mode === 'turns') sfx('turn'); }
    if (document.hidden && go) document.title = 'ถึงตาคุณแล้ว!';
  }
  paintCash() {
    const { v, vis } = this, me = v.players[v.me];
    if (!me || !vis) return;
    const all = this.net(v.me), rank = 1 + v.players.filter((_, i) => i !== v.me && !vis.out[i] && this.net(i) > all).length, el = $('#rb-say');
    const h = vis.out[v.me] ? '<b>ล้มละลายแล้ว</b><span>ดูเพื่อนเล่นต่อได้เลย</span>' : `<b><span class="cash">${money(vis.cash[v.me])}</span></b><span>ที่ ${rank}<i> · ทรัพย์สิน ${money(all)}</i>${vis.debt[v.me] ? `<i class="hot"> · หนี้ ${money(vis.debt[v.me])}</i>` : ''}${vis.shield[v.me] ? ' · มีบัตรพักฟรี' : ''}</span>`;
    if (el.dataset.k === h) return;
    const was = +el.dataset.cash || 0, now = vis.cash[v.me];
    el.dataset.k = h; el.dataset.cash = now; el.innerHTML = h;
    if (was && was !== now && !calm.matches) el.querySelector('.cash')?.animate([{ color: now > was ? '#7fe0b4' : '#ff8b7a', scale: 1.18 }, { scale: 1 }], 480);
  }
  net(i) { const { vis } = this; return wealth({ cash: vis.cash[i], debt: vis.debt[i] }, vis.land, i); }

  // ---------- รายชื่อ ----------
  seatList() { return this.v.players; }
  seatHTML(p) { const i = this.v.players.indexOf(p); return `<div class="av" style="--h:${COLOURS[i]}">${token(i)}<i class="crown">${icon('crown')}</i></div><div class="nm">${esc(p.name)}</div><b class="pts"></b><span class="st"></span>`; }
  buildSeats() { super.buildSeats(); for (const el of this.seats.values()) { el.setAttribute('role', 'button'); el.tabIndex = 0; } }
  seatRect(id) { return this.seats.get(id)?.querySelector('.av').getBoundingClientRect(); }
  renderSeats() {
    if (!this.vis) return;
    const { v, vis } = this, nets = v.players.map((_, i) => (vis.out[i] ? -1e9 : this.net(i))), top = Math.max(...nets), lead = nets.filter(n => n === top).length === 1;
    v.players.forEach((p, i) => {
      const el = this.seats.get(p.id), q = s => el.querySelector(s), ready = !this.busy && p.wait, d = !this.busy && v.phase === 'roll' ? p.dice : this.busy ? this.rolled?.[i] : null, cash = vis.out[i] ? 'ล้มละลาย' : vis.cash[i] >= 1e4 ? `${Math.floor(vis.cash[i] / 100) / 10}k` : money(vis.cash[i]);
      el.className = `seat rp ${p.id === v.you ? 'me' : ''} ${ready ? 'on' : ''} ${vis.out[i] ? 'out' : ''} ${this.isAway(p.id) ? 'away' : ''} ${lead && nets[i] === top ? 'top' : ''} ${v.phase === 'over' && !this.busy && v.winners?.includes(p.id) ? 'won' : ''}`;
      if (q('.pts').textContent !== cash) { const was = +el.dataset.cash || 0, up = vis.cash[i] > was; el.dataset.cash = vis.cash[i]; q('.pts').textContent = cash; if (was && !calm.matches) q('.pts').animate([{ color: up ? '#7fe0b4' : '#ff8b7a', scale: 1.25 }, { scale: 1 }], 450); }
      const st = vis.out[i] ? '' : d ? `<i class="dd2">${d[0] + d[1]}</i>` : vis.stuck[i] ? 'ติดเกาะ' : `ที่ดิน ${vis.land.filter(c => c?.o === i).length}`;
      if (q('.st').dataset.k !== st) { q('.st').dataset.k = st; q('.st').innerHTML = st; }
    });
    this.paintCash();
    const x = boom(v.round, v.opts);
    $('#status').innerHTML = `รอบ <b>${v.round}</b>${v.opts.rounds ? `/${v.opts.rounds}` : ''}${x > 1 ? ` ค่าเช่า <b>×${x}</b>` : ''}`;
  }
  celebrate() { sfx('win'); confetti([COLOURS[this.v.me] || '#f2a916', ...GOLD]); }

  // ---------- ดูรายละเอียด ----------
  deed(i) {
    const s = SPOTS[i], c = this.vis.land[i], { v } = this;
    if (!isPlace(i)) return modal(`<div class="deed-x"><span>${spot(i)}</span><h2>${s.name}</h2><p>${s.t === 'tax' ? 'จ่ายภาษี 10% ของเงินสด อย่างน้อย 30 สูงสุด 200 เงินเข้ากองกลาง' : s.t === 'fest' ? `รับเงินกองกลางทั้งหมด ตอนนี้มี ${money(this.vis.pot)}` : s.t === 'sink' ? 'เรือแตก ถูกพาไปติดเกาะร้าง 2 ตา ทอยได้แต้มคู่หรือจ่าย 100 เพื่อออกก่อน' : TAGS[s.t]}</p></div><div class="row"><button class="btn gold" data-v="">ปิด</button></div>`, { cls: 'rich' });
    const set = mates(i), own = c ? c.o : v.me < 0 ? 0 : v.me;
    modal(`<div class="deed-x" style="--g:${s.t === 'land' ? BANDS[s.g] : '#7ea8b8'}"><span>${spot(i)}</span><h2>${s.name}</h2><p>${c ? `ของ${this.who(c.o)} ${s.t === 'land' ? LEVELS[c.l] : ''} ค่าเช่าตอนนี้ <u>${money(rent(this.vis.land, i, boom(v.round, v.opts)))}</u>` : `ยังไม่มีเจ้าของ ราคา <u>${money(s.price)}</u>`}</p>${this.rents(i, this.vis.land, own)}
      <p class="note">${s.t === 'land' ? `สร้างชั้นละ ${money(upCost(i))} ` : ''}${c && c.l < 3 ? `ซื้อต่อได้ที่ ${money(takeCost(this.vis.land, i))}` : c ? 'ตึกสูงซื้อต่อไม่ได้' : ''}</p>
      <div class="set-x">${set.map(k => `<span class="${this.vis.land[k] ? 'own' : ''}" style="--h:${this.vis.land[k] ? COLOURS[this.vis.land[k].o] : ''}">${SPOTS[k].name}</span>`).join('')}</div><p class="note">${s.t === 'land' ? 'ใครถือครบทั้งย่าน ค่าเช่าจะคูณ 2' : 'ยิ่งถือหลายสาย ค่าเช่ายิ่งแพง'}</p></div><div class="row"><button class="btn gold" data-v="">ปิด</button></div>`, { cls: 'rich' });
  }
  lands(id) {
    const { v, vis } = this, i = v.players.findIndex(p => p.id === id), own = vis.land.flatMap((c, k) => (c?.o === i ? [k] : [])), x = boom(v.round, v.opts);
    if (i < 0) return;
    modal(`<div class="deed-x"><span>${token(i)}</span><h2>${esc(v.players[i].name)}</h2><p>เงินสด <u>${money(vis.cash[i])}</u> ทรัพย์สินรวม <u>${money(this.net(i))}</u></p>
      ${own.length ? `<ul>${own.sort((a, b) => a - b).map(k => `<li style="--g:${SPOTS[k].t === 'land' ? BANDS[SPOTS[k].g] : '#7ea8b8'}">${spot(k)}<b>${SPOTS[k].name}</b><span>${SPOTS[k].t === 'land' ? LEVELS[vis.land[k].l] : ''}</span><em>ค่าเช่า ${money(rent(vis.land, k, x))}</em></li>`).join('')}</ul>` : '<p class="note">ยังไม่มีที่ดิน</p>'}</div><div class="row stick"><button class="btn gold" data-v="">ปิด</button></div>`, { cls: 'rich' });
  }

  // ---------- จัดวาง ----------
  layout() {
    const felt = $('#felt'), W = felt.clientWidth, H = felt.clientHeight, cols = W >= 760 || W > H * 1.5;
    felt.classList.toggle('cols', cols);
    felt.classList.toggle('low', H < 380);
    felt.dataset.crowd = this.seats.size > 5 ? 'l' : 's';
    $('#seats').style.setProperty('--sc', this.seats.size > 5 ? Math.ceil(this.seats.size / 2) : this.seats.size || 1);
    const rb = $('#rb'), box = $('#center');
    if (!rb || !this.cells) return;
    const w = box.clientWidth - 12, h = box.clientHeight - 10;
    let best = null;
    for (let c = 7; c <= 11; c++) { // เลือกจำนวนช่องต่อด้านที่ทำให้ช่องใหญ่ที่สุด
      const r = 18 - c, a = Math.min(w / c, (h / r) * 1.55), b = Math.min(h / r, (w / c) * 1.35), size = Math.min(a, b * 1.1);
      if (!best || size > best.size) best = { size, c, r, a: Math.floor(a), b: Math.floor(b) };
    }
    this.cw = best.a; this.ch = best.b;
    this.tk = Math.max(21, Math.min(54, Math.min(best.a, best.b) * 0.56));
    const st = rb.style, { at } = ring(best.c);
    st.gridTemplate = `repeat(${best.r},${best.b}px) / repeat(${best.c},${best.a}px)`;
    st.setProperty('--cw', best.a + 'px'); st.setProperty('--ch', best.b + 'px'); st.setProperty('--tk', this.tk + 'px'); st.setProperty('--u', Math.min(best.a, best.b * 1.15) + 'px');
    at.forEach(([x, y], i) => { this.cells[i].style.gridArea = `${y + 1}/${x + 1}`; });
    const mid = $('#rb-mid'), mw = (best.c - 2) * best.a, mh = (best.r - 2) * best.b;
    mid.style.gridArea = `2/2/${best.r}/${best.c}`;
    mid.className = `${mw > mh * 1.35 ? 'wide' : ''} ${mh < 260 ? 'short' : ''} ${mw < 330 ? 'slim' : ''} ${mh > 380 ? (mw > 420 ? 'roomy' : 'tall') : ''}`;
    rb.classList.toggle('tiny', best.a < 62 || best.b < 48);
    rb.classList.toggle('flat', best.b < 46);
    if (this.vis) this.spread();
  }
}
