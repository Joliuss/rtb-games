// โต๊ะที่เกมกระดานทุกเกมใช้ร่วมกัน: วางกระดานให้พอดีจอ ขยับตัวหมากตามเหตุการณ์ และรับการแตะ
import { $, esc, icon, modal, closeModal } from '../ui.js';
import { burst, callout, center, confetti, calm, shake, floatText } from '../fx.js';
import { sfx } from '../sound.js';
import { Table, initial } from '../table.js';
import { showSwitch } from '../peek.js';
import { keyOf, copy } from './core.js';
import { TEAM, DARK, INK, PAPER, die, range } from './geo.js';

const FIRE = ['#ff7a3c', '#ffd36b', '#e8432f'], WATER = ['#e6f3ff', '#7fb4e6'];
export const colourOf = (L, i) => { const c = (L.colors || [0, 1, 2, 3, 4, 5])[i]; return typeof c === 'number' ? TEAM[c] : c; };
const lightInk = c => (c === TEAM[2] || c === '#fffaf0' ? INK : '#fff');
const wait = ms => new Promise(ok => setTimeout(ok, ms));

export const boardTable = L => class extends Table {
  centerHTML = '<div id="bd" tabindex="0" role="group" aria-label="กระดาน ใช้ลูกศรเลื่อน กด Enter เพื่อเลือก"><div id="bd-g"></div><div id="bd-u"></div><div id="bd-p"></div><div id="bd-o"></div><div id="bd-m"></div></div>';
  dockHTML = '<div id="me"><i class="tm"><i></i></i><div class="me-tag" id="bd-say"></div><div id="bd-hand"></div><div class="acts" id="bd-acts"></div></div>';
  els = new Map();
  run = 0;
  moves = [];

  bind() {
    const bd = $('#bd'), off = e => e.pointerType !== 'mouse';
    let touch = false;
    bd.addEventListener('pointerdown', e => { touch = off(e); });
    bd.addEventListener('click', e => { if (this.v) this.tap(...this.unit(e), touch); });
    bd.addEventListener('pointermove', e => { if (this.v && !off(e)) this.aim(this.near(...this.unit(e), this.targets())); });
    bd.addEventListener('pointerleave', () => { if (this.v && !this.sure) this.aim(null); });
    bd.addEventListener('keydown', e => this.key(e));
    $('#dock').addEventListener('click', e => {
      const b = e.target.closest('[data-b]');
      if (!b || !this.v || b.disabled) return;
      const [k, x] = b.dataset.b.split(':');
      if (k === 'hand') this.select(this.sel === x ? null : x);
      else if (k === 'act') this.go(this.moves.filter(m => m.a === x));
      else if (k === 'sure') this.go(this.at(this.sure));
      else if (k === 'quit') this.quit();
      else if (k === 'emote') this.askEmote();
    });
  }
  reset() {
    super.reset();
    this.run++;
    this.els.clear();
    this.B = null;
    this.moves = [];
    for (const id of ['g', 'u', 'p', 'o', 'm']) { const el = $('#bd-' + id); if (el) el.innerHTML = ''; }
  }

  // ---------- รับสถานะใหม่ ----------
  update(v, events, left, members) {
    if (events.some(e => e.t === 'start')) { this.reset(); closeModal(); }
    const old = this.v, moved = !old || old.seq !== v.seq;
    if (this.busy && old && moved) this.paint(old); // ตาใหม่มาก่อนอนิเมชันจบ ข้ามไปสภาพล่าสุดก่อน
    this.v = v;
    this.members = members || this.members;
    document.body.dataset.mode = v.mode;
    if (!this.B) this.build();
    if (moved) { this.sel = this.sure = this.hot = null; }
    this.renderSeats();
    this.status();
    this.run++;
    if (moved && old && events.length && !document.hidden) this.animate(old, v, events); else { this.paint(v); this.settle(!old); }
    const i = v.players.findIndex(p => p.id === v.turn);
    this.runTimer([this.seats.get(v.turn)?.querySelector('.tm i'), v.turn === v.you && $('#me .tm i')], v.phase === 'play' && i >= 0 ? left : 0, v.opts.timer * 1000);
    clearTimeout(this.resultT);
    if (v.phase === 'over') this.resultT = setTimeout(() => this.onOver(), old ? 1900 : 500);
  }
  build() {
    const { v } = this;
    this.quarter = this.land = null;
    this.turned = !!L.flip && v.me === 1; // ผู้เล่นคนที่สองเห็นฝั่งตัวเองอยู่ล่าง
    $('#bd').classList.toggle('turned', this.turned);
    this.draw(false);
    this.buildSeats();
    this.layout();
  }

  /** วาดพื้นกระดาน; land = แบบจอแนวนอน (เฉพาะเกมที่มีสองกระดาน) */
  draw(land) {
    this.land = land;
    this.B = L.board(this.v.mode, this.v.players.length, land, this.v.me < 0 && this.v.players.map(p => esc(p.name)));
    const box = s => (s ? `<svg viewBox="0 0 ${this.B.w} ${this.B.h}" aria-hidden="true">${s}</svg>` : '');
    $('#bd-g').innerHTML = box(this.B.svg);
    $('#bd-o').innerHTML = box(this.B.over);
  }

  // ---------- ที่นั่ง ----------
  seatList() { const { players, me } = this.v; return me < 0 ? players : [...players.slice(me + 1), ...players.slice(0, me + 1)]; }
  buildSeats() {
    const { players, you } = this.v, list = this.seatList(), half = Math.floor(list.length / 2), box = $('#seats');
    box.innerHTML = '<div class="side l"></div><div class="side r"></div>';
    this.seats.clear();
    list.forEach((p, k) => {
      const i = players.indexOf(p), c = colourOf(L, i), el = document.createElement('div');
      el.className = 'seat ps' + (p.id === you ? ' mine' : '');
      el.innerHTML = `<div class="av" style="--h:${c};color:${lightInk(c)}"><span>${esc(initial(p.name))}</span></div><div class="ps-t"><b class="nm">${p.id === you ? 'คุณ' : esc(p.name)}</b><small></small></div><span class="ps-d"></span><b class="ps-n"></b><div class="ps-h"></div><i class="tm"><i></i></i>`;
      box.children[k < half ? 0 : 1].append(el);
      this.seats.set(p.id, el);
    });
    $('#felt').dataset.n = list.length;
  }
  renderSeats() {
    const { v } = this;
    if (!this.B) return;
    v.players.forEach((p, i) => {
      const el = this.seats.get(p.id);
      if (!el) return;
      el.classList.toggle('on', v.phase === 'play' && v.turn === p.id);
      el.classList.toggle('away', this.isAway(p.id));
      el.classList.toggle('won', v.phase === 'over' && v.winner === p.id);
      const n = L.score?.(v.s, i), role = L.who?.[i] || (this.isAway(p.id) ? 'บอทเล่นแทน' : ''), put = (q, h) => { const x = el.querySelector(q); if (x.dataset.h !== String(h)) { x.dataset.h = h; x.innerHTML = h; } };
      put('small', role);
      put('.ps-n', n === undefined || n === '' ? '' : `${L.scoreName ? `<small>${L.scoreName}</small>` : ''}${n}`);
      if (!this.busy) put('.ps-d', L.dice && v.lastBy === i && L.dice(v.s) ? L.dice(v.s).map(die).join('') : '');
      put('.ps-h', L.hand && !L.scoreName ? L.hand(v.s, i).filter(h => h.n).map(h => `<span>${h.svg}${h.n > 1 ? `<b>${h.n}</b>` : ''}</span>`).join('') : '');
    });
  }
  status() {
    const { v } = this, w = v.players.find(p => p.id === v.winner);
    $('#status').innerHTML = v.phase === 'over' ? (w ? `<b>${w.id === v.you ? 'คุณชนะ!' : `${esc(w.name)} ชนะ`}</b>` : '<b>เสมอ</b>') + (v.s.end?.why ? ` ${esc(v.s.end.why)}` : '')
      : v.turn === v.you ? '<b>ตาของคุณ</b>' : `ตาของ <b>${esc(this.name(v.turn))}</b>`;
  }

  // ---------- จัดขนาด ----------
  layout() {
    if (!this.B) return;
    const felt = $('#felt'), W = felt.clientWidth, H = felt.clientHeight, turn = !!L.quarter && H > W * 1.2, bd = $('#bd'); // กระดานยาวหมุนตั้งบนจอแนวตั้ง
    const land = !!L.sides && W > H * 1.25, again = turn !== this.quarter || land !== this.land;
    if (land !== this.land) this.draw(land);
    this.quarter = turn;
    bd.classList.toggle('quarter', turn);
    const { w, h } = turn ? { w: this.B.h, h: this.B.w } : this.B;
    bd.style.setProperty('--bw', w);
    bd.style.setProperty('--bh', h);
    felt.classList.toggle('wide', W > 700 && W - 2 * 190 > Math.min(H * w / h, W) * 0.8 || (H < 330 && W > 520));
    const c = $('#center'), u = Math.max(8, Math.min((c.clientWidth - 12) / w, (c.clientHeight - 12) / h, 138));
    felt.style.setProperty('--in', Math.max(0, (c.clientWidth - w * u) / 2 - 26).toFixed(0) + 'px'); // ป้ายชื่อขยับมาชิดกระดาน
    if (!again && Math.abs(u - (this.u || 0)) < 0.05) return;
    this.u = u;
    bd.classList.add('still');
    bd.style.setProperty('--u', u.toFixed(2) + 'px');
    if (again && this.els.size) { this.paint(this.v); this.hints(); }
    requestAnimationFrame(() => requestAnimationFrame(() => bd.classList.remove('still')));
  }
  /** จุดบนจอของช่องหนึ่ง คิดการหันกระดานให้แล้ว: [x, y, กว้าง, สูง] */
  spot(id) {
    const s = this.B.spots[id];
    if (!s) return s;
    const [x, y, w = 1, h = 1] = this.turned ? [this.B.w - s[0], this.B.h - s[1], s[2], s[3]] : s;
    return this.quarter ? [this.B.h - y, x, h, w] : [x, y, w, h];
  }
  unit(e) { const r = $('#bd').getBoundingClientRect(); return [(e.clientX - r.left) / this.u, (e.clientY - r.top) / this.u]; }
  rectOf(id) { const s = this.spot(id), r = $('#bd').getBoundingClientRect(), u = this.u; return s && { left: r.left + (s[0] - 0.5) * u, top: r.top + (s[1] - 0.5) * u, width: u, height: u }; }

  // ---------- ตัวหมาก ----------
  place(el, p) {
    const s = this.spot(p.at), f = this.turned ? -1 : 1, [w, h] = [p.size || 1].flat().length > 1 ? p.size : [p.size, p.size];
    for (const [k, x] of [['x', s[0] + f * (p.dx || 0)], ['y', s[1] + f * (p.dy || 0)], ['w', w], ['h', h]]) el.style.setProperty('--' + k, +x.toFixed(3));
  }
  face(el, p) {
    el.look = p.look;
    el.firstChild.innerHTML = p.svg;
    if (Array.isArray(p.size)) el.firstChild.firstElementChild?.setAttribute('preserveAspectRatio', 'none');
  }
  /** ทำให้กระดานตรงกับสถานะ: ตัวเดิมเลื่อน ตัวใหม่เด้งเข้า ตัวที่หายจางออก */
  paint(v, how = {}) {
    if (v.watch && !this.seeAll) v = { ...v, s: L.hide(copy(v.s), -1) }; // คนดูที่คว่ำไว้กันมองจอ
    const box = $('#bd-p'), list = L.pieces(v.s, v.me, v.mode), keep = new Set(), side = this.turned ? 1 : 0, line = v.s.end?.line;
    box.querySelectorAll('.ghost').forEach(x => x.remove());
    list.forEach((p, i) => {
      const key = p.id ?? 'at' + p.at;
      let el = this.els.get(key);
      keep.add(key);
      if (el && how.fresh === p.at && p.look !== el.look && !p.id) { this.gone(el); el = null; } // ถ้วยใบใหม่ครอบใบเดิม
      const born = !el;
      if (born) { el = document.createElement('div'); el.innerHTML = '<i></i>'; box.append(el); this.els.set(key, el); el.style.transition = 'none'; }
      if (el.look !== p.look) {
        const d = how.flips?.get(p.at);
        if (d !== undefined && !born && !calm.matches) {
          const face = el.firstChild, spin = (a, z, delay) => face.animate([{ transform: `scaleX(${a})` }, { transform: `scaleX(${z}) translateY(${z ? 0 : -14}%)` }], { duration: 130, delay, fill: 'both', easing: z ? 'ease-out' : 'ease-in' });
          el.look = p.look;
          spin(1, 0, d).finished.then(() => { if (el.look === p.look) this.face(el, p); spin(0, 1, 0).finished.then(() => face.getAnimations().forEach(a => a.cancel())); }).catch(() => {});
        } else this.face(el, p);
      }
      el.className = `bp ${p.cls || ''} ${line ? (line.includes(p.at) ? 'win' : 'lose') : ''} ${L.turns && p.own !== side ? 'over' : ''}`;
      if (line) el.style.setProperty('--d', Math.max(0, line.indexOf(p.at)) * 90 + 'ms');
      el.style.zIndex = i;
      if (p.n !== undefined) { let b = el.querySelector('b'); if (!b) { b = document.createElement('b'); el.append(b); } b.textContent = p.n; }
      this.place(el, p);
      if (born) {
        el.offsetWidth;
        el.style.transition = '';
        if (how.fresh !== undefined && !calm.matches) {
          const drop = how.drop && p.at === how.fresh;
          el.firstChild.animate(drop ? [{ transform: `translateY(${-how.drop * 100 / p.size}%)`, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: 'none', offset: 0.62, easing: 'ease-out' }, { transform: 'translateY(-16%)', offset: 0.78, easing: 'ease-in' }, { transform: 'none' }] : [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: 0.6 }, { transform: 'none' }], { duration: drop ? 260 + how.drop * 55 : 260 });
        }
      }
    });
    for (const [k, el] of this.els) if (!keep.has(k)) { this.els.delete(k); this.gone(el); }
    this.under(v);
  }
  onHide() { if (this.v.watch && !this.busy) this.paint(this.v); }
  gone(el) { el.classList.add('gone'); setTimeout(() => el.remove(), 320); }

  /** เล่นเหตุการณ์ตามลำดับ แล้วจบที่สภาพจริง */
  async animate(old, v, evs) {
    const my = this.run, live = () => my === this.run && this.v === v;
    this.busy = true;
    this.hints();
    const { els } = this, get = id => els.get('at' + id), lift = [];
    for (const e of evs) {
      if (e.t === 'dice') { await this.roll(e.v, e.p); if (!live()) return; }
      if (e.t === 'move' && e.path) { await this.walk(e); if (!live()) return; }
      if (e.t === 'sow') {
        const t = { ...v, s: copy(old.s) };
        t.s.b[e.f] = 0;
        this.paint(t);
        for (const i of e.path) { await wait(120); if (!live()) return; t.s.b[i]++; this.paint(t); this.bump('w' + i); sfx('chip'); }
        await wait(160);
        if (!live()) return;
      }
      if (e.t === 'take') for (const i of e.at) { const el = get(i); if (el) { els.delete('at' + i); this.gone(el); } }
      if (e.t === 'move' && !e.path && get(e.f)) { lift.push([get(e.f), e.to]); els.delete('at' + e.f); }
    }
    for (const [el, to] of lift) { const cover = get(to); if (cover) setTimeout(() => cover.remove(), 260); els.set('at' + to, el); el.classList.add('up'); }
    const put = evs.find(e => e.t === 'place'), flips = new Map();
    for (const e of evs) if (e.t === 'flip') for (const i of e.at) { const a = this.spot(put.at), b = this.spot(i); flips.set(i, 60 + Math.hypot(a[0] - b[0], a[1] - b[1]) * 70); }
    this.busy = false;
    this.paint(v, { fresh: put ? put.at : null, drop: put?.drop, flips });
    this.renderSeats();
    this.effects(v, evs);
    this.settle();
  }
  effects(v, evs) {
    const seen = id => (L.seen ? L.seen(id, evs[0].p, Math.max(0, v.me)) : id), at = id => { const r = this.rectOf(id); return r && center(r); }, kinds = new Set(evs.map(e => e.t));
    for (const e of evs) {
      const pts = (e.t === 'take' ? e.at : ['splash', 'boom'].includes(e.t) ? [seen(e.at)] : []).slice(0, 8).map(at).filter(Boolean);
      for (const p of pts) e.t === 'splash' ? burst(p.x, p.y, WATER, 9, 150) : e.t === 'boom' ? burst(p.x, p.y, FIRE, 22, 280) : burst(p.x, p.y, [colourOf(L, 1 - e.p) || PAPER, PAPER], pts.length > 3 ? 6 : 12, 200);
      if (e.t === 'boom') shake($('#bd'), 7);
      if (e.t === 'gain') { const r = this.seats.get(v.players[e.p]?.id)?.getBoundingClientRect(); if (r) floatText(r, '+' + e.n, 'gold'); }
      if (e.t === 'say') { callout(e.text, e.tone || '', e.sub || ''); sfx(e.tone === 'red' ? 'hit' : 'shout'); }
    }
    if (kinds.has('boom') || kinds.has('take') || kinds.has('hit')) sfx('hit'); else if (kinds.has('flip')) sfx('rev'); else if (kinds.has('splash')) sfx('skip'); else if (kinds.has('place') || kinds.has('move')) sfx('play');
    if (v.phase === 'over') setTimeout(() => sfx(v.winner === v.you ? 'win' : v.me < 0 || !v.winner ? 'out' : 'lose'), 500);
    else if (v.turn === v.you && evs[0]?.p !== v.me) setTimeout(() => this.v === v && sfx('turn'), 220);
  }
  bump(key) { const el = this.els.get(key)?.firstChild; if (el && !calm.matches) el.animate([{ transform: 'none' }, { transform: 'translateY(-9%) scale(1.06)' }, { transform: 'none' }], { duration: 170 }); }
  /** เดินทีละช่องแบบกระโดด หรือไหลตามงู/บันได */
  async walk({ id, path, slide }) {
    const el = this.els.get(id);
    if (!el) return;
    const { u } = this, w = +el.style.getPropertyValue('--w'), h = +el.style.getPropertyValue('--h'), to = (x, y) => `translate(${((x - w / 2) * u).toFixed(1)}px,${((y - h / 2) * u).toFixed(1)}px)`;
    let [px, py] = [+el.style.getPropertyValue('--x'), +el.style.getPropertyValue('--y')];
    const frames = [{ transform: to(px, py) }], pts = path.map(p => this.spot(p));
    for (const [x, y] of pts) { if (!slide) frames.push({ transform: to((px + x) / 2, Math.min(py, y) - 0.34) }); frames.push({ transform: to(x, y) }); px = x; py = y; }
    el.classList.add('fly-up');
    if (!calm.matches) {
      const ms = slide ? 560 : path.length * 125, a = el.animate(frames, { duration: ms, easing: slide ? 'ease-in-out' : 'linear' });
      const ticks = slide ? [] : path.map((_, i) => setTimeout(() => sfx('chip'), (i + 1) * 125 - 20));
      if (slide) sfx(pts.at(-1)[1] < frames.length ? 'draw' : 'skip');
      el.style.transition = 'none';
      el.style.setProperty('--x', px); el.style.setProperty('--y', py);
      await a.finished.catch(() => ticks.forEach(clearTimeout));
      el.style.transition = '';
    }
    el.classList.remove('fly-up');
  }
  async roll(v, p) {
    sfx('draw');
    const el = document.createElement('div');
    el.className = 'bd-dice';
    el.style.setProperty('--h', colourOf(L, p));
    $('#bd').append(el);
    const my = this.run;
    if (!calm.matches) for (let i = 0; i < 7; i++) { el.innerHTML = v.map(() => `<i style="--r:${Math.floor(Math.random() * 60 - 30)}deg">${die(1 + Math.floor(Math.random() * 6))}</i>`).join(''); await wait(62); if (my !== this.run) { el.remove(); return; } }
    el.innerHTML = v.map(n => `<i class="set">${die(n)}</i>`).join('');
    sfx('play');
    await wait(340);
    el.classList.add('out');
    setTimeout(() => el.remove(), 250);
  }
  celebrate() { confetti(['#e8432f', '#f2a916', '#149c68', '#2a68dc', '#fff6e0']); }

  // ---------- ตาของเรา ----------
  settle() {
    const { v } = this;
    this.busy = false;
    this.moves = v.phase === 'play' && v.turn === v.you ? L.moves(v.s) : [];
    const from = new Set(this.moves.map(m => m.f));
    if (from.size === 1 && this.moves[0].f !== undefined) this.sel = this.moves[0].f; // มีตัวให้เดินตัวเดียว เลือกให้เลย
    this.hints();
  }
  targets() { return this.busy ? [] : [...new Set(this.moves.filter(m => (m.f ?? null) === this.sel && m.t !== undefined).map(m => m.t))]; }
  sources() { return this.busy ? [] : [...new Set(this.moves.map(m => m.f))].filter(f => f !== undefined && f !== this.sel && this.B.spots[f]); }
  at(t) { return this.moves.filter(m => (m.f ?? null) === this.sel && m.t === t); }
  /** จุดที่เดินได้ซึ่งใกล้ตำแหน่งที่แตะที่สุด */
  near(x, y, ids, reach = 0.34) {
    let best = null, low = Infinity;
    for (const id of ids) {
      const [cx, cy, w, h] = this.spot(id), out = Math.hypot(Math.max(0, Math.abs(x - cx) - w / 2), Math.max(0, Math.abs(y - cy) - h / 2)), d = out * 10 + Math.hypot(x - cx, y - cy) * 0.1;
      if (out <= reach && d < low) { low = d; best = id; }
    }
    return best;
  }
  tap(x, y, touch) {
    if (!this.moves.length || this.busy) return;
    const t = this.targets(), s = this.sources(), id = this.near(x, y, [...t, ...s]);
    if (id === null) { if (this.sure) { this.sure = null; this.aim(null); this.dock(); } else if (typeof this.sel === 'number' && s.length) this.select(null); return; }
    if (!t.includes(id)) { this.select(id); return; }
    const m = this.at(id)[0], ask = L.confirm?.(this.v.s, m) || (t.length > 20 && this.u < 34 && 'วางตรงนี้');
    if (touch && ask && this.sure !== id) { // นิ้วบังช่องเล็ก: แตะครั้งแรกแค่เล็ง
      this.sure = id;
      this.sureText = ask;
      sfx('tap');
      this.aim(id);
      this.dock();
      return;
    }
    this.go(this.at(id));
  }
  select(f) { this.sel = f; this.sure = this.hot = null; if (f !== null) sfx('tap'); this.hints(); }
  async go(list) {
    if (!list.length || this.busy) return;
    let m = list[0];
    if (list.length > 1) {
      const { v } = this, i = await modal(`<h2>${L.ask.title}</h2><div class="bd-ask">${list.map((x, k) => { const o = L.ask.of(x, v.me); return `<button data-v="${k}">${o.svg}<b>${o.name}</b></button>`; }).join('')}</div>`);
      if (i === null || this.v !== v) return;
      m = list[+i];
    }
    const { seq } = this.v;
    this.busy = true;
    this.hints(m.t);
    this.send({ type: 'mv', m });
    setTimeout(() => { if (this.v?.seq === seq && this.busy) this.settle(); }, 2500); // เผื่อเน็ตสะดุด
  }
  async quit() {
    const { v } = this;
    if (await modal('<h2>ยอมแพ้ตานี้ไหม</h2><p>อีกฝ่ายจะชนะทันที</p><div class="row"><button class="btn paper" data-v="">เล่นต่อ</button><button class="btn red" data-v="1">ยอมแพ้</button></div>') && this.v?.phase === 'play' && this.v.me === v.me) this.send({ type: 'quit' });
  }
  key(e) {
    const D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], ids = [...this.targets(), ...this.sources()];
    if (!this.v || !ids.length) return;
    if (D) {
      e.preventDefault();
      if (!ids.includes(this.hot)) { this.aim(ids[0]); return; }
      const [x, y] = this.spot(this.hot), rate = id => { const [a, b] = this.spot(id), go = (a - x) * D[0] + (b - y) * D[1], side = Math.abs((a - x) * D[1]) + Math.abs((b - y) * D[0]); return go < 0.2 ? Infinity : go + side * 2.5; };
      const best = ids.map(id => [rate(id), id]).sort((p, q) => p[0] - q[0])[0];
      if (best[0] < Infinity) this.aim(best[1]);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (this.targets().includes(this.hot)) this.go(this.at(this.hot)); else if (ids.includes(this.hot)) this.select(this.hot);
    } else if (e.key === 'Escape') this.select(null);
  }

  // ---------- ตัวช่วยบนกระดาน ----------
  mark(cls, id, body = '') { const s = this.spot(id); return s ? `<i class="hm ${cls}" style="--x:${s[0]};--y:${s[1]};--w:${s[2]};--h:${s[3]}">${body}</i>` : ''; }
  under(v) {
    const { last, lastBy } = v, seen = id => (L.seen && id !== undefined ? L.seen(id, lastBy, Math.max(0, v.me)) : id);
    const zone = v.phase === 'play' && v.turn === v.you && L.zones ? L.zones(v.s).map(z => `<i class="zone" style="--x:${(this.turned ? this.B.w - z.x - z.w : z.x) + z.w / 2};--y:${(this.turned ? this.B.h - z.y - z.h : z.y) + z.h / 2};--w:${z.w};--h:${z.h}"></i>`).join('') : '';
    const flat = id => { const s = this.B.spots[id]; return s && (s[3] || 1) <= 1.2; };
    $('#bd-u').innerHTML = zone + (last && !L.dice && !L.noLast ? [seen(last.f), seen(last.t)].filter(id => id !== undefined && flat(id)).map(id => this.mark('was', id)).join('') : '');
  }
  hints(sent) {
    const { v } = this, t = this.targets(), s = this.sources(), full = new Set(L.pieces(v.s, v.me, v.mode).filter(p => !String(p.id ?? '').startsWith('big')).map(p => p.at));
    const few = t.length <= (this.sel === null ? 24 : 70) && !L.zones, tall = id => (this.B.spots[id][3] || 1) > 3;
    $('#bd-m').innerHTML = s.filter(() => this.sel === null || s.length < 20).map(id => this.mark(this.sel === null ? 'src' : 'src low', id)).join('')
      + (this.sel !== null && this.B.spots[this.sel] ? this.mark('sel', this.sel) : '')
      + (few ? t.filter(id => !tall(id)).map(id => this.mark(full.has(id) ? 'hit' : 'dot', id)).join('') : '')
      + (sent !== undefined ? this.mark('sent', sent) : '');
    $('#bd').classList.toggle('my', !!this.moves.length && !this.busy);
    this.hot = undefined;
    this.aim(this.sure ?? null);
    this.dock();
  }
  /** ภาพเงาของสิ่งที่จะเกิดถ้าเลือกจุดนี้ */
  aim(id) {
    if (id === this.hot) return;
    this.hot = id;
    $('#bd-p').querySelectorAll('.ghost').forEach(x => x.remove());
    $('#bd-m').querySelectorAll('.hot').forEach(x => x.remove());
    for (const el of this.els.values()) el.classList.remove('mark');
    const m = id !== null && this.at(id)[0];
    if (id === null) return;
    $('#bd-m').insertAdjacentHTML('beforeend', this.mark('hot' + ((this.B.spots[id][3] || 1) > 3 ? ' tall' : ''), id));
    if (!m) return;
    if (L.span) { for (const i of L.span(this.v.s, m)) this.els.get('at' + i)?.classList.add('mark'); return; }
    let p = null;
    if (L.mark) p = { ...L.mark(this.v.s, m), at: id }; else {
      const s = copy(this.v.s), put = (L.play(s, m) || []).find(e => e.t === 'place');
      if (put) p = L.pieces(s, this.v.me, this.v.mode).find(x => x.at === put.at);
    }
    if (!p) return;
    const el = document.createElement('div');
    el.className = `bp ghost ${this.sure ? 'sure' : ''}`;
    el.innerHTML = '<i></i>';
    this.face(el, p);
    this.place(el, p);
    $('#bd-p').append(el);
  }
  dock() {
    const { v } = this, mine = v.phase === 'play' && v.turn === v.you, pair = v.players.length === 2, me = v.me;
    const hand = me >= 0 && L.hand ? L.hand(v.s, me) : [], can = new Set(this.moves.map(m => m.f));
    const held = hand.some(h => h.f === this.sel);
    const say = v.phase === 'over' ? ['จบเกม', '']
      : me < 0 ? ['โหมดคนดู', 'คนรอนานสุดได้ลงรอบหน้า ผู้ชนะอยู่ต่อ']
        : mine ? ['ตาของคุณ', L.say?.(v.s, true) || (this.sure ? 'แตะซ้ำที่เดิมหรือกดปุ่มเพื่อยืนยัน' : held ? 'แตะช่องที่จะวาง' : typeof this.sel === 'number' ? 'แตะช่องที่สว่าง' : L.tap)]
          : ['รอสักครู่', `${esc(this.name(v.turn))} กำลังคิด`];
    $('#bd-say').className = 'me-tag' + (mine ? ' on' : '');
    $('#bd-say').innerHTML = `<b>${say[0]}</b><span>${say[1]}</span>`;
    $('#me').classList.toggle('has-hand', hand.length > 0);
    $('#bd-hand').innerHTML = hand.map(h => `<button class="bh" data-b="hand:${h.f}" aria-pressed="${this.sel === h.f}" aria-label="${h.label || 'ชิ้นในมือ'} เหลือ ${h.n}" ${can.has(h.f) && !this.busy ? '' : 'disabled'}>${h.svg}<b>${h.n}</b></button>`).join('');
    const acts = this.busy ? [] : [...new Set(this.moves.filter(m => m.a).map(m => m.a))];
    $('#bd-acts').innerHTML = (this.sure ? `<button class="btn gold sm" data-b="sure">${this.sureText}</button>` : '')
      + acts.map((a, i) => `<button class="btn ${i ? 'paper' : 'gold'} ${acts.length > 1 ? 'sm' : ''} act-${a}" data-b="act:${a}">${L.acts[a]}</button>`).join('')
      + (!this.sure && me >= 0 && pair && v.phase === 'play' && !acts.length ? `<button class="icon-btn" data-b="quit" aria-label="ยอมแพ้">${icon('flag')}</button>` : '')
      + (v.watch ? showSwitch() : this.sure ? '' : `<button class="icon-btn" data-b="emote" aria-label="ส่งข้อความด่วน">${icon('smile')}</button>`);
  }
};
