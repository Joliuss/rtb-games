// โต๊ะที่เกมปริศนาและเกมแตะไวทุกเกมใช้ร่วมกัน: นับถอยหลัง โจทย์ เฉลย และอันดับคะแนน
import { $, esc, icon, closeModal } from '../ui.js';
import { burst, center, confetti, calm, floatText } from '../fx.js';
import { sfx, note } from '../sound.js';
import { Table, AV } from '../table.js';

const TICK = 280, SPARK = ['#f2a916', '#ffd36b', '#fff6e0'], TEAMS = ['#e8432f', '#2a68dc'];
const wobble = el => calm.matches || el.animate([0, -7, 6, -4, 2, 0].map(x => ({ translate: `${x}px 0` })), { duration: 260 });
/** อันดับ: คะแนนเท่ากันได้อันดับเดียวกัน */
export const rankOf = (players, id) => { const me = players.find(p => p.id === id); return me ? 1 + players.filter(p => p.score > me.score).length : 0; };

export const partyTable = P => class extends Table {
  centerHTML = '<div id="pt"><div id="pt-box"></div></div>';
  dockHTML = `<div id="me">${P.dock || ''}<i class="tm"><i></i></i><b id="pt-rank"></b><div class="me-tag" id="pt-say" aria-live="polite"></div><div class="acts"><button class="icon-btn" data-b="emote" aria-label="ส่งข้อความด่วน">${icon('smile')}</button></div></div>`;
  ui = null;
  c = null;

  bind() {
    $('#dock').addEventListener('click', e => { if (e.target.closest('[data-b=emote]')) this.askEmote(); });
    const input = $('#pt-in');
    if (!input) return;
    input.onfocus = input.onblur = () => setTimeout(() => this.fitKeys(document.activeElement === input));
    this.watch ||= (visualViewport?.addEventListener('resize', () => $('#pt-in') && this.fitKeys(document.activeElement === $('#pt-in'))), true);
  }
  reset() {
    this.shut();
    super.reset();
    this.fitKeys(false);
    if ($('#pt-box')) $('#pt-box').innerHTML = '';
    this.order = '';
  }

  // ---------- รับสถานะใหม่ ----------
  update(v, events, left, members) {
    if (events.some(e => e.t === 'start')) { this.reset(); closeModal(); }
    const old = this.v, fresh = !old || old.seq !== v.seq;
    if (v.q === undefined) { if (fresh) return; v.q = old.q; v.key = old.key; } // ข่าวสั้นระหว่างรอบไม่แนบโจทย์มาซ้ำ
    this.v = v;
    this.members = members || this.members;
    document.body.dataset.mode = v.mode;
    if (this.seats.size !== v.players.length || v.players.some(p => !this.seats.has(p.id))) this.buildSeats();
    if (fresh) {
      if (v.phase === 'ready') this.ready(v, left);
      else if (v.phase === 'play') { this.open(v, left); if (old) sfx('turn'); }
      else { if (this.c?.round !== v.round) this.open(v, 0); this.reveal(v, !!old && old.phase !== v.phase && v.phase === 'show'); }
      this.runTimer($('#me .tm i'), v.phase === 'play' && !P.noBar ? left : 0, v.time);
    } else this.ui?.got?.(v);
    if (v.me?.done && this.c?.live) this.c.live = false;
    this.renderSeats();
    this.status();
    clearTimeout(this.resultT);
    if (v.phase === 'over') this.resultT = setTimeout(() => this.onOver(), old ? 700 : 400);
  }

  // ---------- เวที ----------
  /** ก่อนเริ่มรอบ: บอกว่าต้องทำอะไร แล้วนับถอยหลัง */
  ready(v, left) {
    this.shut();
    $('#pt-box').className = '';
    $('#pt-box').innerHTML = `<div class="pt-ready"><span>${v.rounds > 1 ? `รอบที่ ${v.round} จาก ${v.rounds}` : esc(P.modes[v.mode].name)}</span><h2>${P.tip}</h2><b></b></div>`;
    const b = $('#pt-box b'), long = left > 2000, step = long ? 1000 : 480;
    const go = n => { if (!n) return; b.textContent = n; if (!calm.matches) b.animate([{ transform: 'scale(1.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'ease-out' }); sfx('tap'); };
    this.count = [];
    for (let n = 3; n; n--) if (left - n * step > -200) this.count.push(setTimeout(go, Math.max(0, left - n * step), n));
  }
  /** วางโจทย์; เล่นได้เมื่อยังไม่ได้ตอบและยังไม่หมดเวลา */
  open(v, left) {
    this.shut();
    const box = $('#pt-box'), t0 = performance.now() - (v.time - left), off = [];
    const c = this.c = { round: v.round, live: v.phase === 'play' && !!v.me && !v.me.done && left > 0, off };
    const on = (el, type, fn) => { const f = e => { if (c.live) fn(e); }; el.addEventListener(type, f); off.push(() => el.removeEventListener(type, f)); };
    const elapsed = () => performance.now() - t0;
    let n = 0, wait = 0;
    box.innerHTML = '';
    box.className = c.live ? '' : 'done';
    this.fit();
    this.ui = P.ui({
      box, q: v.q, mode: v.mode, elapsed, sfx, note, v: () => this.v, left: () => v.time - elapsed(),
      on: (type, fn) => on(box, type, fn),
      key: fn => on(document, 'keydown', e => { if (!$('dialog[open]') && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName) && !e.ctrlKey && !e.metaKey && !e.altKey) fn(e); }),
      send: a => { if (!c.live) return; clearTimeout(wait); wait = 0; this.send({ type: 'ans', v: a, t: Math.round(elapsed()) }); },
      tick: k => { n = k; wait ||= setTimeout(() => { wait = 0; if (c.live) this.send({ type: 'tick', v: n, t: Math.round(elapsed()) }); }, TICK); },
      bad: (el = box, s = 'skip') => { wobble(el); sfx(s); },
      pop: (el, text, tone) => floatText(el.getBoundingClientRect(), text, tone),
    });
    this.fit();
    const end = setTimeout(() => { if (c.live) { this.ui.end?.(); c.live = false; } }, Math.max(0, left));
    off.push(() => { clearTimeout(end); clearTimeout(wait); });
  }
  shut() {
    this.count?.forEach(clearTimeout);
    this.ui?.off?.();
    this.c?.off.forEach(f => f());
    this.ui = this.c = null;
  }
  reveal(v, now) {
    this.c.live = false;
    $('#pt-box').classList.add('done');
    this.ui?.show?.(v);
    const { me } = v;
    if (!now || !me) return;
    if (!me.gain) { sfx('lose'); return; }
    sfx(me.gain >= 850 ? 'shout' : 'chip');
    const r = $('#pt-rank').getBoundingClientRect(), at = center(r);
    floatText(r, `+${me.gain}`, 'gain');
    if (me.gain >= 850) burst(at.x, at.y, SPARK, 22, 300);
  }
  celebrate() { sfx('win'); confetti(SPARK); }

  // ---------- อันดับ ----------
  seatList() { return [...this.v.players].sort((a, b) => b.score - a.score); }
  seatHTML(p, hue) { return `<b class="pos"></b><div class="av" style="--h:${hue}"><span>${esc([...p.name.replace(/^[เแโใไ]+/, '')][0] || '?')}</span><i class="tick">${icon('check')}</i></div><div class="nm">${esc(p.name)}</div><small class="how"></small><b class="pts"></b><i class="bar"><i></i></i>`; }
  seatRect(id) { return (id === this.v.you ? $('#pt-rank') : this.seats.get(id)?.querySelector('.av'))?.getBoundingClientRect(); }
  renderSeats() {
    const { v } = this, list = this.seatList(), open = v.phase === 'show' || v.phase === 'over', order = list.map(p => p.id).join();
    for (const p of v.players) {
      const el = this.seats.get(p.id), q = s => el.querySelector(s), pct = P.unit === '%', live = P.live && v.phase === 'play' && p.n > 0;
      el.className = `seat pt-p ${p.id === v.you ? 'me' : ''} ${p.done && v.phase === 'play' ? 'did' : ''} ${this.isAway(p.id) ? 'away' : ''} ${open ? (p.gain ? 'got' : 'nil') : ''} ${v.phase === 'over' && v.winners?.includes(p.id) ? 'won' : ''}`;
      q('.av').style.setProperty('--h', P.teams && p.team !== undefined ? TEAMS[p.team] : AV[v.players.indexOf(p) % AV.length]);
      q('.pos').textContent = rankOf(v.players, p.id);
      const pts = q('.pts');
      if (pts.textContent !== String(p.score)) { pts.textContent = p.score; if (p.gain && !calm.matches) pts.animate([{ scale: 1.5, color: '#f2a916' }, { scale: 1 }], 420); }
      q('.how').textContent = open ? (p.gain ? `+${p.gain}` : 'ไม่ได้แต้ม') : live ? (pct ? `${p.n}%` : P.say?.(p.n, v.q, v.mode) ?? p.n) : p.done ? 'ตอบแล้ว' : '';
      q('.bar i').style.transform = `scaleX(${live && pct ? p.n / 100 : 0})`;
    }
    if (order === this.order) return;
    const box = $('#seats'), was = this.order && !calm.matches && new Map([...this.seats].map(([id, el]) => [id, el.getBoundingClientRect()]));
    this.order = order;
    for (const p of list) box.append(this.seats.get(p.id));
    box.scrollTo(0, 0);
    if (was) for (const [id, el] of this.seats) { const a = was.get(id), b = el.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top; if (dx || dy) el.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
  }
  status() {
    const { v } = this, { me } = v, rest = v.players.filter(p => !p.done).length, my = this.player(v.you), say = (a, b = '', tone = '') => { $('#pt-say').innerHTML = `<b class="${tone}">${a}</b>${b ? `<span>${b}</span>` : ''}`; };
    $('#status').innerHTML = `${v.rounds > 1 ? `รอบ <b>${v.round}</b>/${v.rounds} ` : ''}${esc(P.modes[v.mode].name)}`;
    $('#pt-rank').innerHTML = my ? `<small>ที่</small>${rankOf(v.players, v.you)}` : '';
    if (!my) return say('กำลังดูอยู่', v.phase === 'over' ? '' : 'รอบหน้าได้ลงเล่นด้วย');
    const pts = `${my.score.toLocaleString('en')} แต้ม`;
    if (v.phase === 'ready') return say(pts, P.tip);
    if (v.phase === 'play') return me.done ? say('ส่งแล้ว', rest ? `รออีก ${rest} คน` : '', 'good') : say(pts, P.tip);
    const how = P.say && me.t ? P.say(me.n, v.q, v.mode) : P.unit === '%' ? `ทำได้ ${me.n}%` : me.ok && me.t ? `ใน ${(me.t / 1000).toFixed(1)} วิ` : '';
    if (me.gain) say(`+${me.gain}`, [P.judge ? 'ถูกต้อง' : '', how].filter(Boolean).join(' '), 'good');
    else say(P.judge && me.done ? 'พลาดไปนิด' : 'รอบนี้ไม่ได้แต้ม', P.judge && !me.done ? 'หมดเวลา' : how, 'hot');
  }

  // ---------- จัดวาง ----------
  layout() {
    const felt = $('#felt'), W = felt.clientWidth, H = felt.clientHeight;
    felt.classList.toggle('cols', W >= 720 || W > H * 1.7);
    felt.classList.toggle('low', H < 360);
    felt.dataset.crowd = this.seats.size > 10 ? 'l' : 's';
    this.fit();
  }
  fit() {
    const pt = $('#pt');
    if (!pt) return;
    const { clientWidth: w, clientHeight: h } = pt;
    pt.style.setProperty('--pw', w + 'px');
    pt.style.setProperty('--ph', h + 'px');
    pt.classList.toggle('flat', w > h * 1.45);
    pt.classList.toggle('land', w > h);
    // กันพลาด: จอขนาดแปลกที่โจทย์ยังสูงเกินพื้นที่ ย่อทั้งชุดให้พอดี
    const box = $('#pt-box'), kids = [...box.children].filter(e => getComputedStyle(e).position !== 'absolute');
    box.style.scale = '';
    if (!kids.length) return;
    const top = Math.min(...kids.map(e => e.offsetTop)), end = Math.max(...kids.map(e => e.offsetTop + e.offsetHeight)), left = Math.min(...kids.map(e => e.offsetLeft)), right = Math.max(...kids.map(e => e.offsetLeft + e.offsetWidth)), k = Math.min(1, (h - 8) / (end - top), (w - 8) / (right - left));
    if (k < 0.99) box.style.scale = k;
  }
};
