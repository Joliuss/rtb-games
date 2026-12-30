// โต๊ะเกมที่ทุกเกมใช้ร่วมกัน: ที่นั่งรอบวง แถบเวลา ข้อความด่วน
import { $, esc, icon, modal } from './ui.js';
import { isHidden, showSwitch } from './peek.js';
import { floatText, center } from './fx.js';

export const EMOTES = ['ฮ่าๆๆ', 'โหดจัด!', 'ใจเย็นนน', 'สู้ๆ', 'แกล้งกันนี่', 'GG', '😂', '😱', '😭', '😡', '👏', '❤️'];
const WORDS = 6; // ลำดับที่ 6 เป็นต้นไปคืออีโมจิ
export const AV = ['#e8432f', '#f2a916', '#149c68', '#2a68dc', '#d65a9b', '#7b5bd6', '#1f9fb5', '#c96a2b'];

// ตัวย่อชื่อ: ข้ามสระหน้าในภาษาไทย (เ แ โ ใ ไ)
export const initial = n => [...n.replace(/^[เแโใไ]+/, '')][0] || n[0] || '?';

export class Table {
  v = null;
  seats = new Map();
  centerHTML = '';
  dockHTML = '';

  constructor(getRoom) {
    this.room = getRoom;
    this.finePointer = matchMedia('(hover: hover) and (pointer: fine)');
    new ResizeObserver(() => this.v && this.layout()).observe($('#felt'));
    new ResizeObserver(() => this.v && this.layoutHand()).observe($('#dock'));
  }

  /** วางชิ้นส่วนของเกมนี้ลงบนโต๊ะ */
  mount() {
    $('#felt').className = '';
    $('#center').className = '';
    $('#center').innerHTML = this.centerHTML;
    $('#dock').innerHTML = this.dockHTML;
    const box = $('#seats');
    box.onclick = null;
    this.bind();
    const own = box.onclick;
    box.onclick = e => { if (this.v?.watch) this.pin(e.target.closest('.seat')?.dataset.p); else own?.call(box, e); };
    box.onkeydown = e => { if (this.v?.watch && (e.key === 'Enter' || e.key === ' ') && e.target.matches('.seat')) { e.preventDefault(); this.pin(e.target.dataset.p); } };
  }
  bind() {}
  layoutHand() {}

  reset() {
    this.v = this.pinned = null;
    this.lifted = false;
    this.seats.clear();
    for (const id of ['seats', 'callouts']) $('#' + id).innerHTML = '';
    clearTimeout(this.resultT);
  }

  /** ชื่อจริงใต้ชื่อในเกม จะได้รู้ว่าใครเป็นใคร */
  real(id) { const m = this.members?.find(x => x.id === id); return m?.real && m.real !== m.name ? m.real : ''; }
  tagReal() {
    for (const [id, el] of this.seats) {
      const nm = el.querySelector('.nm'), r = this.real(id);
      if (nm && (nm.dataset.real || '') !== r) { if (r) nm.dataset.real = r; else delete nm.dataset.real; }
    }
  }
  name(id) { return id === this.v.you ? 'คุณ' : this.v.players.find(p => p.id === id)?.name ?? ''; }
  player(id) { return this.v.players.find(p => p.id === id); }
  /** คีย์บอร์ดมือถือบางรุ่นทับหน้าเว็บ จึงย่อโต๊ะให้พอดีส่วนที่เห็น */
  fitKeys(typing) {
    const vv = visualViewport, t = $('#table'), cut = !!typing && !!vv && vv.height < innerHeight - 80;
    t.style.height = cut ? vv.height + 'px' : '';
    t.style.top = cut ? vv.offsetTop + 'px' : '';
    t.style.bottom = cut ? 'auto' : '';
    return cut;
  }
  myRect() { return $('#dock').getBoundingClientRect(); }
  seatRect(id) {
    if (id === this.v.you) return this.myRect();
    return this.seats.get(id)?.querySelector('.av').getBoundingClientRect();
  }
  smallAt(id) { // กรอบเท่าการ์ดจิ๋วกลางที่นั่ง
    const r = this.seatRect(id);
    if (!r) return null;
    const c = center(r), w = id === this.v.you ? 64 : 26;
    return { left: c.x - w / 2, top: c.y - w * 0.75, width: w, height: w * 1.5 };
  }

  // ---------- โหมดคนดู (คนที่เข้าห้องมาตอนเล่นไปแล้ว) ----------
  follows = false; // เกมนี้ให้คนดูแตะชื่อเพื่อดูมือทีละคน
  /** เปิดไพ่ลับของทุกคนตอนนี้ได้ไหม: คนดูเห็นหมด แต่ยังคว่ำไว้ตามโหมดกันมองจอ */
  get seeAll() { return !!this.v?.watch && (!isHidden() || !!this.lifted); }
  /** คนที่คนดูกำลังดูมืออยู่: คนที่แตะเลือก ไม่งั้นตามคนที่ถึงตา */
  get eyed() { const { v } = this; return v.watch ? this.player(this.pinned) || this.player(v.turn) || v.players.find(p => p.id !== v.dealer) : null; }
  pin(id) {
    if (!this.follows || !id) return;
    this.pinned = this.pinned === id ? null : id;
    this.onPin();
  }
  onPin() { this.render(); }
  lift(on) { if (this.v?.watch && this.lifted !== on) { this.lifted = on; this.onPin(); } }
  /** แถบล่างของคนดู */
  watchBar(what, next = 'รอบหน้าได้เล่น') {
    return `<div class="me-tag watch"><b>${icon('eye')}โหมดคนดู</b><span>${what || next}</span></div>`
      + (this.v.watch ? `<div class="acts">${this.pinned && this.v.turn ? '<button class="btn paper sm" data-a="unpin">ตามตาเล่น</button>' : ''}${showSwitch()}</div>` : '');
  }

  // ---------- ที่นั่ง ----------
  /** คนอื่นเรียงตามลำดับการเล่น เริ่มจากคนถัดจากเรา */
  seatList() {
    const { players, you } = this.v, i = Math.max(0, players.findIndex(p => p.id === you));
    return you ? [...players.slice(i + 1), ...players.slice(0, i)] : players;
  }
  seatHTML(p, hue) { return `<div class="av" style="--h:${hue}"><span>${esc(initial(p.name))}</span><b class="n"></b></div><div class="nm">${esc(p.name)}</div><i class="tm"><i></i></i>`; }
  buildSeats() {
    const { players } = this.v, box = $('#seats');
    box.innerHTML = '';
    this.seats.clear();
    for (const p of this.seatList()) {
      const el = document.createElement('div');
      el.className = 'seat';
      el.innerHTML = this.seatHTML(p, AV[players.indexOf(p) % AV.length]);
      el.dataset.p = p.id;
      if (this.v.watch && this.follows) { el.setAttribute('role', 'button'); el.tabIndex = 0; }
      box.append(el);
      this.seats.set(p.id, el);
    }
  }
  isAway(id) { const m = this.members?.find(x => x.id === id); return !m || (!m.bot && !m.online); }
  layout() {
    const felt = $('#felt'), W = felt.clientWidth, H = felt.clientHeight, list = [...this.seats.values()], n = list.length;
    const ring = W >= 860 && H >= (this.ringMin || 400);
    felt.classList.toggle('ring', ring);
    felt.dataset.crowd = n > 20 ? 'xl' : n > 10 ? 'l' : n > 5 ? 'm' : 's';
    if (!ring) { for (const el of list) el.style.transform = ''; this.layoutHand(); return; }
    // วางตามวงรีด้วยระยะห่างเท่ากันจริง (วัดความยาวเส้นโค้ง)
    const size = n > 20 ? 58 : n > 10 ? 72 : 88;
    const rx = Math.min(W / 2 - size * 0.7, 640), ry = H / 2 - size * 0.62;
    const gap = n <= 3 ? 78 : n <= 8 ? 52 : 30;
    const pts = [];
    let len = 0, px, py;
    for (let d = 90 + gap; d <= 450 - gap; d += 0.5) {
      const a = d * Math.PI / 180, x = rx * Math.cos(a), y = ry * Math.sin(a);
      if (pts.length) len += Math.hypot(x - px, y - py);
      pts.push([x, y, len]); px = x; py = y;
    }
    list.forEach((el, i) => {
      const want = n === 1 ? len / 2 : len * i / (n - 1);
      const [x, y] = pts.find(p => p[2] >= want - 0.01) || pts.at(-1);
      el.style.transform = `translate(${W / 2 + x}px,${H / 2 + y}px) translate(-50%,-50%)`;
    });
    this.layoutHand();
  }

  // ---------- เวลา ----------
  runTimer(bar, left, total) {
    document.querySelectorAll('#table .tm i').forEach(i => i.getAnimations().forEach(a => a.cancel()));
    if (left) for (const b of [bar].flat().filter(Boolean)) b.animate([{ transform: `scaleX(${left / Math.max(left, total)})` }, { transform: 'scaleX(0)' }], { duration: left, fill: 'forwards' });
  }

  // ---------- ข้อความ ----------
  /** แนบเลขตาที่เห็นอยู่ เพื่อให้ host ทิ้งคำสั่งที่มาช้าหรือซ้ำ */
  send(a) { this.room()?.send({ ...a, s: this.v.seq }); }
  async askEmote() {
    const i = await modal(`<h2>ส่งข้อความด่วน</h2><div class="emotes">${EMOTES.map((t, k) => `<button class="${k < WORDS ? 'btn paper' : 'emoji'}" data-v="${k}">${t}</button>`).join('')}</div>`);
    if (i != null) this.room()?.emote(+i);
  }
  showEmote(pid, i) {
    if (!this.v || !EMOTES[i]) return;
    const r = pid === this.v.you ? $('#me').getBoundingClientRect() : this.seatRect(pid);
    if (r) floatText(r, EMOTES[i], i < WORDS ? 'say' : 'say emoji');
  }
}
