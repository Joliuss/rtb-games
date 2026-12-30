// โต๊ะแวร์วูฟ: ฉากกลางวันกลางคืน กระดานผู้เล่น ไพ่บทบาทที่คว่ำไว้ และแชท
import { $, esc, icon, modal, closeModal } from '../ui.js';
import { Table, AV, initial } from '../table.js';
import { BACK } from '../clash/cards.js';
import { cover, peekable, isHidden, showSwitch } from '../peek.js';
import { ROLES, TEAMS, WOLVES, sorted } from './roles.js';
import { roleSVG, roleFace } from './art.js';
import { SKY } from './sky.js';
import { callout, confetti, burst, center, shake, calm } from '../fx.js';
import { sfx } from '../sound.js';
import { emojiPanel, onlyEmoji } from '../emoji.js';

const WOLF = roleFace('wolf'), isPack = r => WOLVES.includes(r);
const TIME = { reveal: 'dusk', night: 'night', witch: 'night', dawn: 'day', day: 'day', vote: 'dusk', verdict: 'dusk', shoot: 'dusk', bang: 'dusk', over: 'day' };
const HOW = { vote: 'ถูกโหวตออก', shot: 'ถูกนายพรานยิง', love: 'ตรอมใจตามคนรัก', bite: 'ถูกหมาป่ากัด', stab: 'ถูกฆาตกรแทง', poison: 'โดนยาพิษ' };
const clock = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const small = matchMedia('(max-width: 899px) and (min-height: 561px)');

export class WolfTable extends Table {
  centerHTML = `<div id="sky">${SKY}</div><div id="phase"><b></b><span></span></div><div id="news"></div>`;
  dockHTML = `<div id="wf"><button id="wf-card" aria-label="ไพ่บทบาทของคุณ แตะเพื่อเปิดดู กดค้างเพื่อแง้ม"></button><div id="wf-text"></div><div id="wf-acts"></div><div id="wf-cast" role="group" aria-label="โรลในตานี้"></div></div>
    <div id="wf-tip" role="tooltip" hidden></div>
    <section id="chat" aria-label="แชท"><div class="tabs" role="tablist"><button role="tab" data-tab="day">วงสนทนา<i></i></button><button role="tab" data-tab="sec"><span class="pub">ช่องลับ</span><span class="own"></span><i></i></button>${showSwitch()}</div>
    <div id="pack"></div>
    <div id="log" tabindex="0"><ol></ol><p class="veil">กดค้างเพื่ออ่าน</p></div>
    <div id="emo" aria-label="เลือกอีโมจิ" hidden></div>
    <form id="say"><input maxlength="160" autocomplete="off" enterkeyhint="send" aria-label="พิมพ์ข้อความ"><button type="button" class="emo-btn" aria-label="อีโมจิ" aria-expanded="false" aria-controls="emo">${icon('smile')}</button><button class="btn gold sm" aria-label="ส่ง">${icon('send')}</button></form></section>`;
  picks = [];
  star = false;
  heal = false;
  lines = [];
  tab = 'day';
  unread = 0;
  secret = 0;
  lastSay = 0;

  bind() {
    const t = $('#table'), all = on => { const l = $('#log'), end = l.scrollHeight - l.scrollTop - l.clientHeight < 8; t.classList.toggle('peeking', on); if (end) this.toEnd(); };
    $('#seats').onclick = e => { const b = e.target.closest('[data-p]'); if (b) this.tapSeat(b.dataset.p); };
    $('#wf-acts').onclick = e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) this.press(b.dataset.a); };
    $('#wf-card').onclick = () => this.openCard();
    peekable($('#wf-card'), { hold: 1.1, on: all });
    peekable($('#log'), { on: all });
    $('.tabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (b) { this.tab = b.dataset.tab; this.renderChat(); } };
    this.bindCast();
    const f = $('#say'), i = f.firstElementChild;
    f.onsubmit = e => { e.preventDefault(); const text = i.value.trim(); if (!text) return; i.value = ''; this.emoji.close(); this.speak(text); };
    const typing = () => { if (small.matches && (this.emoji.open || document.activeElement === i)) document.body.dataset.typing = '1'; else delete document.body.dataset.typing; this.fit(); this.toEnd(); };
    this.emoji = emojiPanel($('.emo-btn'), $('#emo'), i, typing);
    i.onfocus = typing;
    i.onblur = () => setTimeout(typing);
    this.watch ||= (visualViewport?.addEventListener('resize', () => this.fit()), true);
    this.tick ||= setInterval(() => this.paintClock(), 500);
  }
  /** คีย์บอร์ดมือถือบางรุ่นทับหน้าเว็บ จึงย่อโต๊ะให้พอดีส่วนที่เห็น */
  fit() {
    const vv = visualViewport, t = $('#table'), cut = document.body.dataset.typing && vv && vv.height < innerHeight - 80;
    t.style.height = cut ? vv.height + 'px' : '';
    t.style.top = cut ? vv.offsetTop + 'px' : '';
    t.style.bottom = cut ? 'auto' : '';
    if (cut) this.toEnd();
  }
  reset() {
    super.reset();
    this.emoji?.close();
    Object.assign(this, { picks: [], star: false, heal: false, lines: [], tab: 'day', unread: 0, secret: 0, builtFor: '', endAt: 0 });
    delete document.body.dataset.time;
    delete document.body.dataset.typing;
    this.tip();
    for (const id of ['wf-card', 'wf-text', 'wf-acts', 'wf-cast', 'news']) if ($('#' + id)) { $('#' + id).innerHTML = ''; delete $('#' + id).dataset.key; }
  }
  onHide() { this.render(); this.renderChat(); }
  showEmote() {}
  name(id) { return id === '?' ? 'หมาป่าตัวหนึ่ง' : this.v.players.find(p => p.id === id)?.name ?? this.members?.find(m => m.id === id)?.name ?? ''; }
  seatRect(id) { return this.seats.get(id)?.querySelector('.av').getBoundingClientRect(); }

  update(v, events, left, members) {
    if (events.some(e => e.t === 'start')) { this.reset(); closeModal(); }
    const prev = this.v, first = !prev, moved = first || prev.seq !== v.seq;
    this.v = v;
    this.members = members;
    this.endAt = left ? Date.now() + left : 0;
    document.body.dataset.mode = v.mode;
    document.body.dataset.time = TIME[v.phase];
    $('#table').dataset.phase = v.phase;
    const key = v.players.map(p => p.id).join();
    if (this.builtFor !== key) { this.builtFor = key; this.buildCast(); this.buildSeats(); this.layout(); }
    if (moved) {
      this.picks = v.me?.pick?.to || [];
      this.star = this.heal = false;
      this.fake = false;
      if (!(this.tab === 'sec' && v.me?.alive && $('#say input').value.trim())) this.tab = (v.phase === 'night' || v.phase === 'witch') && v.me?.alive ? 'sec' : 'day';
      if ($('#modal').classList.contains('role')) closeModal();
      this.renderNews(first);
    }
    this.render();
    this.renderChat();
    if (moved) this.play(prev, first);
    if (v.phase === 'over') { if (!$('#modal').classList.contains('result')) { clearTimeout(this.resultT); this.resultT = setTimeout(() => this.onOver?.(), first ? 300 : 3200); } } else if (v.phase === 'reveal' && moved && v.me && !v.me.ok) this.openCard();
  }

  // ---------- แถบโรลในตานี้: บอกแค่ว่ามีอะไรบ้าง ไม่บอกว่าใครเป็น ----------
  buildCast() {
    const by = { w: 0, v: 1, s: 2 }, list = sorted(this.v.deck).sort((a, b) => by[ROLES[a[0]].team] - by[ROLES[b[0]].team]);
    $('#wf-cast').innerHTML = `<span>โรลในตานี้</span>${list.map(([r, k]) => `<button class="t-${ROLES[r].team}" data-r="${r}" aria-label="${ROLES[r].name} ${k} คน" aria-describedby="wf-tip"><i>${roleFace(r)}</i><em>${ROLES[r].name}</em>${k > 1 ? `<b>×${k}</b>` : ''}</button>`).join('')}`;
    $('#wf-cast').scrollLeft = 0;
  }
  bindCast() {
    const c = $('#wf-cast'), at = e => e.target.closest('[data-r]');
    let touch = false;
    c.onpointerdown = e => { touch = e.pointerType !== 'mouse'; };
    c.onpointerover = e => { if (e.pointerType === 'mouse') this.tip(at(e)); };
    c.onpointerleave = e => { if (e.pointerType === 'mouse') this.tip(); };
    c.onclick = e => { const b = at(e); if (b) this.tip(touch && this.tipOn === b ? null : b); };
    c.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) this.tip(at(e)); });
    c.addEventListener('focusout', () => this.tip());
    c.onscroll = () => { if (this.tipOn && document.activeElement !== this.tipOn) this.tip(); };
    if (this.tipBound) return;
    this.tipBound = true;
    addEventListener('pointerdown', e => { if (this.tipOn && !e.target.closest?.('#wf-cast')) this.tip(); }, true);
    addEventListener('keydown', e => { if (e.key === 'Escape') this.tip(); });
    addEventListener('resize', () => this.tip());
  }
  /** คำอธิบายโรลเหนือปุ่ม b (ไม่ส่งมา = ปิด) */
  tip(b) {
    const t = $('#wf-tip');
    this.tipOn = b || null;
    if (!t) return;
    t.hidden = !b;
    if (!b) return;
    const r = ROLES[b.dataset.r], k = this.v.deck[b.dataset.r], q = b.getBoundingClientRect();
    t.innerHTML = `<i>${roleSVG(b.dataset.r)}</i><div><b>${r.name}</b><small class="t-${r.team}">${TEAMS[r.team]} · ตานี้มี ${k} คน</small><p>${r.text}</p></div>`;
    const w = t.offsetWidth, x = Math.max(8, Math.min(innerWidth - w - 8, q.left + q.width / 2 - w / 2));
    t.style.left = x + 'px';
    t.style.bottom = innerHeight - q.top + 11 + 'px';
    t.style.setProperty('--at', Math.max(18, Math.min(w - 18, q.left + q.width / 2 - x)) + 'px');
  }
  /** ชื่อไม่พอสองแถว เหลือแต่รูป */
  fitCast() {
    const c = $('#wf-cast');
    c.classList.remove('tiny');
    if (getComputedStyle(c).flexWrap === 'wrap' && c.offsetHeight > 96) c.classList.add('tiny');
  }

  // ---------- กระดานผู้เล่น ----------
  buildSeats() {
    const { players, you } = this.v, box = $('#seats');
    box.innerHTML = '';
    this.seats.clear();
    players.forEach((p, i) => {
      const el = document.createElement('button');
      el.className = 'seat' + (p.id === you ? ' self' : '');
      el.dataset.p = p.id;
      el.innerHTML = `<span class="av" style="--h:${AV[i % AV.length]}"><span>${esc(initial(p.name))}</span><b class="n" hidden></b><i class="fang">${WOLF}</i></span><span class="nm">${esc(p.name)}</span><span class="sub"></span><span class="sub secret"></span>`;
      box.append(el);
      this.seats.set(p.id, el);
    });
  }
  /** เลือกจำนวนคอลัมน์ที่ทำให้ป้ายชื่อใหญ่ที่สุดโดยยังเห็นครบทุกคน */
  layout() {
    this.fitCast();
    const felt = $('#felt'), n = this.v.players.length, W = felt.clientWidth - 16, H = felt.clientHeight - $('#phase').offsetHeight - 22, gap = 6;
    felt.classList.remove('ring');
    felt.dataset.crowd = n > 20 ? 'xl' : n > 12 ? 'l' : 'm';
    let best = [0, 1], waste = 0;
    for (let c = 1; c <= n; c++) {
      const w = Math.min(132, (W - gap * (c - 1)) / c), rows = Math.ceil(n / c), h = w * 0.5 + 44;
      const empty = rows * c - n;
      if (rows * (h + gap) <= H && (w > best[0] || (w === best[0] && empty <= waste))) { best = [w, c]; waste = empty; }
    }
    if (best[0] < 54) { const c = Math.max(4, Math.floor(W / 64)); best = [(W - gap * (c - 1)) / c, c]; }
    $('#seats').style.setProperty('--tw', Math.floor(best[0]) + 'px');
    $('#seats').style.setProperty('--cols', best[1]);
  }
  /** คนที่แตะเลือกได้ตอนนี้ */
  pool() {
    const { v } = this, me = v.me;
    if (!me) return [];
    if (v.phase === 'shoot') return v.shooter === v.you ? v.players.filter(p => p.alive).map(p => p.id) : [];
    if (!me.alive) return [];
    if (v.phase === 'night') return v.ask.pool;
    if (v.phase === 'witch') return v.players.filter(p => p.alive && p.id !== v.you).map(p => p.id);
    if (v.phase === 'vote') return v.players.filter(p => p.alive && p.id !== v.you).map(p => p.id);
    return [];
  }
  /** กรรมการและคนดูเห็นทุกบทบาทและทุกช่องแชท */
  get sees() { return !!(this.v?.isMod || this.v?.watch); }
  secretTags(p) {
    const { v } = this, me = v.me, out = [];
    if (p.role && p.alive && !this.publicRole(p) && p.id !== v.you) out.push(ROLES[p.role].name);
    if (me) for (const x of me.info) if (x.to[0] === p.id && x.k === 'see') out.push(x.r ? 'ส่องแล้ว: หมาป่า' : 'ส่องแล้ว: ไม่ใช่'); else if (x.to[0] === p.id && x.k === 'sniff' && x.r) out.push('หมอดู');
    if (p.love) out.push(this.sees ? 'มีคู่รัก' : 'คู่รักของคุณ');
    if (p.charm) out.push('ถูกสะกด');
    const aim = v.players.filter(x => x.pick?.to?.includes(p.id) && ['bite', 'stab', 'guard', 'see', 'hush', 'charm'].includes(x.pick.k)).length;
    if (aim) out.push(this.sees ? `ถูกเลือก ${aim}` : `ฝูงเล็ง ${aim}`);
    return out.join(' · ');
  }
  publicRole(p) { const { v } = this; return v.phase === 'over' || (!p.alive && v.opts.open) || (p.alive && p.role === 'prince' && !this.sees && p.id !== v.you); }
  renderSeats() {
    const { v } = this, pool = new Set(this.pool()), votes = {};
    for (const p of v.players) if (p.vote) votes[p.vote] = (votes[p.vote] || 0) + 1;
    for (const p of v.players) {
      const el = this.seats.get(p.id), open = p.role && this.publicRole(p);
      const pub = p.vote ? `→ ${esc(this.name(p.vote))}` : p.vote === '' ? 'ไม่โหวต' : open ? ROLES[p.role].name + (p.now ? ' → หมาป่า' : '') : p.mute ? 'ถูกปิดปาก' : !p.alive ? 'ตายแล้ว' : p.id === v.you ? 'คุณ' : '';
      const sec = v.phase === 'over' ? '' : this.secretTags(p), n = votes[p.id] || 0;
      const picked = v.phase === 'vote' ? v.me?.vote === p.id : this.picks.includes(p.id);
      const key = [p.alive, open && p.role, pub, sec, n, picked, pool.has(p.id), this.isAway(p.id), v.winners.includes(p.id)].join('|');
      if (el.dataset.key === key) continue;
      el.dataset.key = key;
      el.classList.toggle('dead', !p.alive);
      el.classList.toggle('mate', this.isMate(p));
      el.classList.toggle('pick', picked);
      el.classList.toggle('can', pool.has(p.id));
      el.classList.toggle('away', this.isAway(p.id));
      el.classList.toggle('won', v.phase === 'over' && v.winners.includes(p.id));
      el.setAttribute('aria-pressed', picked);
      const f = el.querySelector('.av>span'), face = open ? roleFace(p.role) : esc(initial(p.name));
      if (f.dataset.f !== (open ? p.role : '')) { f.dataset.f = open ? p.role : ''; f.innerHTML = face; }
      const [a, b] = el.querySelectorAll('.sub'), badge = el.querySelector('.n');
      a.innerHTML = pub; b.textContent = sec;
      if (badge.textContent !== String(n || '')) { badge.textContent = n || ''; if (n && !calm.matches) badge.animate([{ scale: 1.7 }, { scale: 1 }], 260); }
      badge.hidden = !n;
    }
  }
  /** เพื่อนร่วมฝูงของหมาป่า (host ส่งบทบาทมาให้เฉพาะคนในฝูง) */
  isMate(p) { const { v } = this; return isPack(v.me?.role) && v.phase !== 'over' && p.id !== v.you && isPack(p.role) && !this.publicRole(p); }
  tapSeat(id) {
    const { v } = this;
    if (!this.pool().includes(id)) return;
    sfx('tap');
    if (v.phase === 'vote') { this.send({ type: 'vote', to: v.me.vote === id ? null : id }); return; }
    const max = v.phase === 'night' ? v.ask.n : 1;
    this.picks = this.picks.includes(id) ? this.picks.filter(x => x !== id) : [...this.picks, id].slice(-max);
    this.touched = true;
    this.render();
  }

  // ---------- แถบล่าง: ไพ่ หน้าที่ ปุ่ม ----------
  render() {
    this.renderSeats();
    this.renderDock();
    this.paintClock();
    const { v } = this, dead = v.me && !v.me.alive;
    const say = { reveal: `รอทุกคนดูไพ่ <b>${v.ready}/${v.live}</b>`, night: `เลือกแล้ว <b>${v.ready}/${v.live}</b> คน`, witch: 'ใกล้รุ่งสางแล้ว', dawn: 'ฟ้าสางแล้ว', day: `พร้อมโหวต <b>${v.ready}/${v.live}</b> คน`, vote: `โหวตแล้ว <b>${v.ready}/${v.live}</b> คน`, verdict: 'ผลโหวต', shoot: `นายพราน <b>${esc(this.name(v.shooter))}</b> กำลังเล็ง`, bang: 'เสียงปืนดังขึ้น', over: 'จบเกม' }[v.phase];
    const s = $('#status'), h = (dead && v.phase !== 'over' ? 'คุณตายแล้ว · ' : '') + say;
    if (s.innerHTML !== h) s.innerHTML = h;
    const [b, sub] = $('#phase').children, title = { reveal: v.me ? 'ดูไพ่ของคุณ' : 'ทุกคนกำลังดูไพ่', night: `คืนที่ ${v.day}`, witch: `คืนที่ ${v.day}`, dawn: `เช้าวันที่ ${v.day}`, day: `วันที่ ${v.day} คุยกัน`, vote: 'โหวตหาหมาป่า', verdict: 'ผลโหวต', shoot: 'นัดสุดท้าย', bang: 'นัดสุดท้าย', over: 'จบเกม' }[v.phase];
    if (b.textContent !== title) b.textContent = title;
    this.clockEl = sub;
  }
  paintClock() {
    const { v } = this;
    if (!v || !this.clockEl) return;
    const left = this.endAt - Date.now(), text = v.phase === 'over' ? '' : this.endAt ? clock(left) : 'หยุดเวลา';
    if (this.clockEl.textContent !== text) this.clockEl.textContent = text;
    this.clockEl.classList.toggle('hot', !!this.endAt && left < 10500 && ['day', 'vote', 'night'].includes(v.phase));
  }
  infoText(x) {
    const n = i => `<b>${esc(this.name(x.to[i]))}</b>`;
    return { see: () => `${n(0)} ${x.r ? 'เป็นหมาป่า' : 'ไม่ใช่หมาป่า'}`, sniff: () => `${n(0)} ${x.r ? 'คือหมอดู' : 'ไม่ใช่หมอดู'}`, match: () => `${n(0)} กับ ${n(1)} ${x.r ? 'อยู่ฝั่งเดียวกัน' : 'อยู่คนละฝั่ง'}`, turned: () => 'คุณกลายเป็นหมาป่าแล้ว' }[x.k]();
  }
  /** ข้อความหน้าที่: บรรทัดแรกทุกคนเห็นเหมือนกัน บรรทัดสองเป็นความลับ เห็นตอนแง้มไพ่ */
  duty() {
    const { v } = this, me = v.me;
    if (this.sees) return [v.isMod ? 'คุณเป็นกรรมการ' : 'โหมดคนดู รอบหน้าได้เล่น', v.night ? this.modNight() : isHidden() ? 'กดค้างที่รูปตาเพื่อดูบทบาททุกคน' : 'คุณเห็นบทบาทของทุกคน', !v.night];
    if (!me) return ['โหมดคนดู', 'รอบหน้าได้เล่น', true];
    if (v.phase === 'over') return [v.winners.includes(v.you) ? 'คุณชนะ' : 'คุณแพ้', ''];
    if (v.phase === 'shoot') return v.shooter === v.you ? ['คุณเป็นนายพราน ยิงใครไปด้วย', ''] : ['รอนายพรานยิง', ''];
    if (!me.alive) return ['คุณตายแล้ว', 'คุยกับคนตายด้วยกันได้ในแชท', true];
    const now = me.info.filter(x => x.d === v.day && x.k !== 'turned').map(x => this.infoText(x)).join('<br>');
    switch (v.phase) {
      case 'reveal': return ['แตะไพ่เพื่อเปิดดูบทบาท', ''];
      case 'night': return [v.me.pick ? 'เลือกแล้ว รอคนอื่น' : 'แตะชื่อเพื่อเลือก แล้วกดยืนยัน', now || v.ask.text + (v.ask.turn ? ' กดรูปดาวเพื่อเปลี่ยนเหยื่อเป็นหมาป่า' : '')];
      case 'witch': return ['ขวดเขียวชุบ ขวดม่วงวางยา', v.brew ? this.brewText() : me.role === 'witch' ? 'คืนนี้คุณไม่มียาเหลือแล้ว แกล้งกดได้' : 'มีผลเฉพาะแม่มด คนอื่นแกล้งกดได้'];
      case 'dawn': return ['เปิดไพ่ดูอีกครั้ง', v.deck.cursed || v.deck.alpha || v.deck.cupid ? 'บทบาทหรือคู่รักของคุณอาจเปลี่ยน' : ''];
      case 'day': return [me.mute ? 'คุณถูกปิดปากวันนี้' : 'พิมพ์คุยกันในแชท ใครน่าสงสัย', now];
      case 'vote': return ['แตะชื่อคนที่คุณสงสัย', me.love ? `ถ้า ${esc(this.name(me.love))} ตาย คุณตายด้วย` : ''];
      default: return ['', ''];
    }
  }
  brewText() {
    const b = this.v.brew, prey = b.prey.map(id => `<b>${esc(this.name(id))}</b>`).join(' กับ ');
    return `${prey ? `${prey} ถูกกัดคืนนี้` : b.heal ? 'คืนนี้ไม่มีใครถูกกัด' : 'ยาชุบหมดแล้ว'} · ${b.poison ? 'แตะชื่อแล้วกดขวดม่วงเพื่อวางยา' : 'ยาพิษหมดแล้ว'}`;
  }
  modNight() {
    const { prey, heal, poison, turn } = this.v.night, n = id => `<b>${esc(this.name(id))}</b>`;
    return `${prey.length ? `ฝูงเลือก ${prey.map(n).join(' กับ ')}${turn ? ' (เปลี่ยนเป็นหมาป่า)' : ''}` : 'ฝูงไม่ได้ล่า'}${heal ? ` · แม่มดชุบ ${n(heal)}` : ''}${poison ? ` · วางยา ${n(poison)}` : ''}`;
  }
  renderDock() {
    const { v } = this, me = v.me, card = $('#wf-card'), ck = me ? me.role : 'none';
    if (card.dataset.key !== ck) { card.dataset.key = ck; card.innerHTML = me ? `<span class="pk">${roleSVG(me.role)}${cover()}</span>` : `<span class="eye">${icon('eye')}</span>`; }
    const [a, x, plain] = this.duty(), who = me?.alive && v.phase !== 'over' && v.phase !== 'reveal' ? `<b>${ROLES[me.role].name}</b>` : '', b = [who, x].filter(Boolean).join(' · ');
    const t = `<p>${a}</p>${b ? `<p class="${plain ? 'plain' : 'secret'}">${b}</p>` : ''}${me && !plain ? '<p class="peek-tip">กดค้างที่ไพ่เพื่อแง้มดู</p>' : ''}`;
    if ($('#wf-text').dataset.key !== t) { $('#wf-text').dataset.key = t; $('#wf-text').innerHTML = t; }
    const h = this.buttons(), box = $('#wf-acts');
    if (box.dataset.key !== h) { box.dataset.key = h; box.innerHTML = h; }
  }
  buttons() {
    const { v } = this, me = v.me, btn = (a, t, c = 'gold', off) => `<button class="btn ${c} sm" data-a="${a}" ${off ? 'disabled' : ''}>${t}</button>`;
    if (v.phase === 'over') return '';
    if (v.isMod) return btn('next', 'ไปช่วงต่อไป') + btn('more', '+30 วิ', 'paper') + btn('pause', this.endAt ? 'หยุดเวลา' : 'เดินต่อ', 'paper');
    if (v.phase === 'shoot' && v.shooter === v.you) return btn('noshoot', 'ไม่ยิง', 'paper') + btn('shoot', 'ยิง', 'red', !this.picks.length);
    if (!me?.alive) return '';
    if (v.phase === 'reveal') return btn('ok', me.ok ? 'รอคนอื่น' : 'พร้อมแล้ว', me.ok ? 'paper' : 'gold', me.ok);
    if (v.phase === 'day') return btn('ok', me.ok ? 'ขอคุยต่อ' : 'พร้อมโหวต', me.ok ? 'paper' : 'gold');
    if (v.phase === 'vote') return btn('skip', 'ไม่โหวตใคร', me.vote === '' ? 'gold' : 'paper');
    if (v.phase === 'night') {
      const same = me.pick && !this.touched;
      return (v.deck.alpha ? `<button class="tool" data-a="star" aria-pressed="${this.star || !!me.pick?.turn}" aria-label="พลังพิเศษของจ่าฝูง">${icon('star')}</button>` : '') + btn('pass', 'ข้าม', 'paper', same) + btn('act', same ? 'เลือกแล้ว' : 'ยืนยัน', 'gold', same || !this.picks.length);
    }
    if (v.phase === 'witch') {
      const done = v.brew ? v.brew.ok : this.fake;
      return `<button class="tool heal" data-a="heal" aria-pressed="${this.heal}" aria-label="ยาชุบ" ${done ? 'disabled' : ''}>${icon('flask')}</button><button class="tool poison" data-a="poison" aria-pressed="${this.star}" aria-label="ยาพิษ" ${done ? 'disabled' : ''}>${icon('flask')}</button>` + btn('brew', done ? 'เสร็จแล้ว' : 'ยืนยัน', 'gold', done);
    }
    return '';
  }
  press(a) {
    const { v } = this, me = v.me;
    if (a === 'ok') this.send({ type: 'ok' });
    else if (a === 'next' || a === 'more' || a === 'pause') this.send({ type: 'mod', do: a });
    else if (a === 'skip') this.send({ type: 'vote', to: null });
    else if (a === 'shoot' || a === 'noshoot') this.send({ type: 'shoot', to: a === 'shoot' ? this.picks[0] : null });
    else if (a === 'star') { this.star = !this.star; this.touched = true; this.render(); } else if (a === 'heal') { this.heal = !this.heal; this.render(); } else if (a === 'poison') {
      if (!this.star && !this.picks.length) return shake($('#seats'), 5);
      this.star = !this.star; this.render();
    } else if (a === 'brew') {
      if (v.brew) this.send({ type: 'brew', heal: this.heal && v.brew.prey.length ? (!this.star && v.brew.prey.includes(this.picks[0]) ? this.picks[0] : v.brew.prey[0]) : null, poison: this.star && v.brew.poison ? this.picks[0] || null : null });
      this.fake = true;
      this.render();
    } else if (a === 'act' || a === 'pass') {
      const n = Math.min(v.ask.n, v.ask.pool.length), to = a === 'pass' ? [] : this.picks;
      if (to.length && to.length !== n) { shake($('#seats'), 5); callout(`เลือก ${n} คน`); return; }
      if (me.pick?.to.length && ['see', 'sniff', 'match'].includes(v.ask.k)) { this.picks = me.pick.to; this.touched = false; this.render(); return; } // รู้ผลไปแล้ว เปลี่ยนไม่ได้
      this.send({ type: 'act', to, turn: this.star });
      this.picks = to;
      this.touched = false;
      sfx('tap');
    }
  }

  // ---------- ไพ่บทบาทใบใหญ่ ----------
  async openCard() {
    const { v } = this, me = v.me;
    if (!me) return;
    const r = ROLES[me.role], mates = v.players.filter(p => p.role && p.id !== v.you && p.alive && !this.publicRole(p));
    const notes = [
      me.was !== me.role && `เดิมคุณคือ${ROLES[me.was].name}`,
      mates.length && `${me.role === 'mason' ? 'พี่น้องของคุณ' : me.role === 'minion' ? 'หมาป่าที่คุณรับใช้' : 'พวกเดียวกัน'}: ${mates.map(p => `<b>${esc(p.name)}</b>`).join(', ')}`,
      isPack(me.role) && `คุยกับฝูงได้ตลอดเกมที่แท็บ <b>ช่องลับ</b> ในแชท คนอื่นไม่เห็น`,
      me.love && `คู่รักของคุณคือ <b>${esc(this.name(me.love))}</b> ถ้าคนหนึ่งตาย อีกคนตายตาม`,
      me.charm && 'คุณถูกคนเป่าปี่สะกดแล้ว',
      ...me.info.map(x => `คืนที่ ${x.d}: ${this.infoText(x)}`),
    ].filter(Boolean);
    const done = modal(`<div class="role-box"><button class="role-big pk" aria-label="แตะเพื่อเปิดหรือปิดไพ่">${roleSVG(me.role)}${cover(BACK)}</button>
      <p class="how">แตะไพ่เพื่อเปิดหรือปิด กดค้างเพื่อแง้มดู</p>
      <div class="secret"><p><b>${r.name}</b> ${TEAMS[r.team]}</p><p>${r.text}</p>${notes.length ? `<ul>${notes.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}</div></div>
      <div class="row"><button class="btn gold" data-v="1">${v.phase === 'reveal' && !me.ok ? 'จำได้แล้ว พร้อมเล่น' : 'คว่ำไพ่แล้วปิด'}</button></div>`, { cls: 'role' });
    const box = $('.role-box'), big = $('.role-big');
    if (!isHidden()) box.classList.add('open');
    peekable(big, { hold: 1.2, on: on => box.classList.toggle('peeking', on) });
    big.onclick = () => {
      sfx('play');
      const flip = () => box.classList.toggle('open');
      if (!isHidden()) return;
      if (calm.matches) return flip();
      big.animate([{ transform: 'none' }, { transform: 'rotateY(90deg) scale(1.06)' }], { duration: 150, easing: 'ease-in' }).finished.then(() => { flip(); big.animate([{ transform: 'rotateY(-90deg) scale(1.06)' }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.3,1.5,.5,1)' }); }, flip);
    };
    if (await done && this.v?.phase === 'reveal' && !this.v.me.ok) this.send({ type: 'ok' });
  }

  // ---------- ข่าวตอนเช้าและผลโหวต ----------
  renderNews(first) {
    const { v } = this, box = $('#news'), dead = v.deaths.map(id => this.player(id));
    let head = '', art = [];
    const show = p => `<figure><div>${p.role && this.publicRole(p) ? roleSVG(p.role) : BACK}</div><figcaption><b>${esc(p.name)}</b><span>${HOW[p.how] || 'เสียชีวิต'}</span></figcaption></figure>`;
    if (v.phase === 'dawn') { head = dead.length ? (dead.length > 1 ? `เช้านี้พบศพ ${dead.length} คน` : 'เช้านี้มีคนตาย') : 'คืนนี้ไม่มีใครตาย'; art = dead.map(show); }
    if (v.phase === 'verdict') {
      const { who, spared, tie } = v.lynch, w = who && this.player(who);
      head = spared ? `${esc(w.name)} คือเจ้าชาย! รอดไปครั้งนี้` : who ? 'หมู่บ้านตัดสินแล้ว' : tie ? 'คะแนนเสมอ ไม่มีใครถูกโหวตออก' : 'ไม่มีใครถูกโหวตออก';
      art = spared ? [`<figure><div>${roleSVG('prince')}</div></figure>`] : dead.map(show);
    }
    if (v.phase === 'bang') { head = v.shot?.to ? `นายพราน ${esc(this.name(v.shot.by))} ยิง ${esc(this.name(v.shot.to))}` : `นายพราน ${esc(this.name(v.shot?.by))} ไม่ยิงใคร`; art = dead.map(show); }
    box.innerHTML = head ? `<h2>${head}</h2>${art.length ? `<div class="row-c n${Math.min(4, art.length)}">${art.join('')}</div>` : ''}` : '';
    box.classList.toggle('late', !first && v.phase === 'dawn');
  }

  // ---------- แชท ----------
  chat(m) {
    const seen = new Set(this.lines.map(x => x.i));
    const fresh = m.all ? m.list : m.list.filter(x => !seen.has(x.i));
    if (m.all) { this.lines = [...m.list]; this.unread = 0; } else this.lines.push(...fresh);
    if (this.lines.length > 260) this.lines.splice(0, 60);
    if (!this.v) return;
    if (!m.all) for (const x of fresh) if (!x.sys && x.p !== this.v.you) { if (this.isSec(x)) { if (this.tab !== 'sec') this.secret++; } else if (this.tab !== 'day') this.unread++; sfx('msg'); }
    this.renderChat();
  }
  /** คนตาย (และทุกคนตอนจบเกม) เห็นแชทคนตายรวมอยู่ในวงสนทนา คนเป็นที่คุยกับคนตายได้ยังแยกแท็บกันพลาด */
  isSec(x) { const v = this.v, ghost = v && (v.phase === 'over' || (v.me && !v.me.alive)); return x.ch !== 'day' && x.ch !== 'mod' && !(x.ch === 'dead' && ghost); }
  speak(text) {
    const { v } = this, alive = v.me?.alive && v.phase !== 'over', sec = !!alive && (this.tab === 'sec' || v.phase === 'night' || v.phase === 'witch'), wait = Math.max(0, this.lastSay + 560 - Date.now());
    this.lastSay = Date.now() + wait;
    setTimeout(() => this.room()?.send({ type: 'say', text, sec }), wait); // ผูกช่องไว้ตั้งแต่ตอนกดส่ง ข้อความลับที่ส่งคาบเกี่ยวฟ้าสางจะไม่หลุดเข้าวงใหญ่
    if (this.tab !== (sec ? 'sec' : 'day')) { this.tab = sec ? 'sec' : 'day'; this.renderChat(); }
  }
  toEnd() { const l = $('#log'); requestAnimationFrame(() => { l.scrollTop = l.scrollHeight; }); }
  renderChat() {
    const { v } = this, me = v.me, night = v.phase === 'night' || v.phase === 'witch', sec = this.tab === 'sec', log = $('#log'), ol = log.firstElementChild;
    if (sec) this.secret = 0; else this.unread = 0;
    document.querySelectorAll('.tabs [role=tab]').forEach(b => { const on = b.dataset.tab === this.tab; b.setAttribute('aria-selected', on); });
    $('[data-tab=day] i').textContent = this.unread || '';
    $('[data-tab=sec] i').textContent = this.secret || '';
    const pack = isPack(me?.role) && v.phase !== 'over', mates = v.players.filter(p => this.isMate(p)), bar = $('#pack'), own = pack ? 'แชทฝูง' : v.phase === 'over' ? 'แชทลับ' : me?.role === 'medium' && night ? 'คุยกับคนตาย' : 'โน้ตลับ';
    $('[data-tab=sec] .own').textContent = own;
    const who = pack && sec ? `<i>${WOLF}</i><p>${mates.length ? `ฝูงของคุณ ${mates.map(p => `<b class="${p.alive ? '' : 'gone'}">${esc(p.name)}</b>`).join(' ')}` : 'คุณเป็นหมาป่าตัวเดียว ไม่มีเพื่อนร่วมฝูง'}</p>` : '';
    if (bar.innerHTML !== who) bar.innerHTML = who;
    const ghost = me && !me.alive && v.phase !== 'over', mask = ghost && !v.opts.open || this.sees;
    $('[data-tab=sec]').hidden = this.sees || ghost && !this.lines.some(x => this.isSec(x)); // กรรมการและคนดูเห็นรวมกันในวงสนทนา
    $('#chat').classList.toggle('sec', sec && !(ghost && v.opts.open));
    $('#chat').classList.toggle('mask', !!mask); // ยังต้องปิดความลับ: บังเฉพาะข้อความของคนตายและฝูง
    log.toggleAttribute('data-nopeek', !sec && !mask); // แชตสาธารณะกดค้างเพื่อเลื่อนอ่านได้ ความลับไม่โผล่
    const list = this.lines.filter(x => this.isSec(x) === sec || this.sees), key = this.tab + list.length + (list.at(-1)?.i || '') + v.phase;
    if (ol.dataset.key !== key) {
      const stick = log.scrollHeight - log.scrollTop - log.clientHeight < 60 || ol.dataset.tab !== this.tab, last = +ol.dataset.last || 0;
      const TAG = { wolf: 'ฝูง', dead: 'คนตาย', note: 'โน้ต', mod: 'กรรมการ' };
      const hue = id => AV[Math.max(0, v.players.findIndex(p => p.id === id)) % AV.length];
      ol.innerHTML = list.map(x => (x.sys ? `<li class="sys ${x.i > last ? 'in' : ''}">${esc(x.text)}</li>` : `<li class="${x.p === v.you ? 'me' : ''} ${x.ch} ${x.i > last ? 'in' : ''} ${onlyEmoji(x.text) ? 'big' : ''}"><b style="--h:${hue(x.p)}">${esc(x.p === v.you ? 'คุณ' : this.name(x.p))}${x.p !== v.you && this.real(x.p) ? `<i>${esc(this.real(x.p))}</i>` : ''}${TAG[x.ch] ? `<em>${TAG[x.ch]}</em>` : ''}</b><span>${esc(x.text)}</span></li>`)).join('') || `<li class="sys">${!sec ? 'ยังไม่มีใครพิมพ์' : !pack ? 'ที่นี่มีแค่คุณเห็น จดไว้กันลืมได้' : `คุยกับฝูงได้ที่นี่ ทั้งกลางวันและกลางคืน คนอื่นไม่เห็น${v.deck.girl ? ' แต่ตอนกลางคืนเด็กแอบฟังอ่านได้ โดยไม่รู้ว่าใครพิมพ์' : ''}`}</li>`;
      Object.assign(ol.dataset, { key, tab: this.tab, last: list.at(-1)?.i || last });
      if (stick) this.toEnd();
    }
    const i = $('#say input'), off = (!v.isMod && !me && v.phase !== 'over') || (me?.alive && me.mute && !night && !sec && v.phase !== 'over');
    i.disabled = off;
    document.querySelectorAll('#say button').forEach(b => { b.disabled = off; });
    if (off) this.emoji.close();
    i.placeholder = !me && !v.isMod && v.phase !== 'over' ? 'คนดูพิมพ์ได้หลังจบรอบ' : off ? 'วันนี้คุณพิมพ์ไม่ได้' : v.isMod ? 'พูดกับทุกคนในฐานะกรรมการ' : v.phase === 'over' ? 'พิมพ์คุยกัน' : !me.alive ? 'คุยกัน เห็นเฉพาะคนตาย' : !night && !sec ? 'พิมพ์คุยกับทุกคน' : isHidden() ? 'พิมพ์ข้อความลับ' : pack ? 'คุยกับฝูง คนอื่นไม่เห็น' : me.role === 'medium' && night ? 'คุยกับคนตาย' : 'จดไว้ดูเอง คนอื่นไม่เห็น';
  }

  // ---------- ฉากและเสียง ----------
  play(prev, first) {
    const { v } = this, me = v.me;
    if (first) return;
    this.touched = false;
    if (v.phase === 'night') { callout(`คืนที่ ${v.day}`, '', v.day === 1 && v.opts.calm ? 'คืนแรกยังไม่มีการล่า' : 'หมู่บ้านดับไฟ หมาป่าออกล่า'); sfx('howl'); }
    if (v.phase === 'witch') sfx('owl');
    if (v.phase === 'dawn') { sfx('rooster'); if (v.deaths.length) setTimeout(() => sfx('out'), 1500); }
    if (v.phase === 'day') sfx('turn');
    if (v.phase === 'vote') { callout('ได้เวลาโหวต', 'red'); sfx('bell'); }
    if (v.phase === 'verdict') sfx(v.lynch.who ? 'hit' : 'skip');
    if (v.phase === 'bang' && v.shot?.to) { sfx('gun'); shake($('#felt'), 10); }
    if (v.phase === 'verdict' && v.lynch.who && !v.lynch.spared) shake($('#felt'), 7);
    for (const id of v.deaths) { const r = this.seatRect(id); if (r) { const c = center(r); setTimeout(() => burst(c.x, c.y, ['#8f96a8', '#c9ced6', '#5d6475'], 18, 190), v.phase === 'dawn' ? 1500 : 200); } }
    if (v.phase === 'over') { const T = { v: ['หมู่บ้านชนะ', 'gold'], w: ['หมาป่าชนะ', 'red'], jester: ['ตัวตลกชนะ', 'gold'], killer: ['ฆาตกรชนะ', 'red'], piper: ['คนเป่าปี่ชนะ', 'gold'], love: ['คู่รักชนะ', 'red'], none: ['ไม่มีใครรอด', ''] }[v.win]; callout(...T); sfx(v.win === 'w' ? 'howl' : 'bell'); }
    const myTurn = me?.alive && ['night', 'vote'].includes(v.phase) || v.shooter === v.you && v.you;
    if (myTurn) { if (document.hidden) document.title = 'ถึงตาคุณแล้ว! · RTB GAMES'; if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(40); }
  }
  celebrate() { sfx('win'); confetti(['#f2a916', '#fff6e0', '#e8432f', '#8fd3ff']); }
}
