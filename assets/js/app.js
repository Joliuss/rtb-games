import { $, esc, icon, show, toast, modal, closeModal } from './ui.js';
import { cardSVG, BACK } from './clash/cards.js';
import clash from './clash/info.js';
import pokdeng from './pokdeng/info.js';
import wolf from './wolf/info.js';
import coup from './coup/info.js';
import { BOARDS } from './board/index.js';
import { boardInfo } from './board/info.js';
import { HostRoom, GuestRoom, savedHost, cleanCode, cleanName, MAX_MICS } from './room.js';
import { rulesOf } from './games.js';
import { netError } from './net.js';
import { onClaude, watchRooms } from './net-claude.js';
import { isHidden, toggleHide, showSwitch } from './peek.js';
import { local, session } from './store.js';
import { sfx, isMuted, toggleMute } from './sound.js';
import { voice, onVoice, syncVoice, setMic, holdMic, micOff, toggleDeaf, toggleQuiet, leaveVoice } from './voice.js';

// เพิ่มเกมใหม่: ใส่หน้าตาเกมที่นี่ และกติกาใน games.js
const GAMES = { clash, pokdeng, wolf, coup, ...Object.fromEntries(BOARDS.map(L => [L.id, boardInfo(L)])) };
if (onClaude()) for (const id in GAMES) if (!rulesOf(id).codec) delete GAMES[id]; // เว็บ Claude ส่งข้อมูลได้จำกัด เล่นได้เฉพาะเกมที่ย่อข้อมูลแล้ว

let room = null, lobby = null, G = clash, mode = 'classic', table = null;
const tables = {};
const nameInput = $('#name');
nameInput.value = local.get('rtb.name') || '';

// ---------- หน้าแรก ----------
$('#hero-cards').innerHTML = [{ c: 'g', k: '3' }, { c: 'y', k: 'skip' }, { c: 'w', k: 'wd10' }, { c: 'r', k: '8' }, { c: 'b', k: 'd2' }]
  .map((c, i) => `<div style="--i:${i - 2}">${cardSVG(c)}</div>`).join('');
const fan = art => `<span class="mini">${art.map((c, i) => `<i style="--i:${i - (art.length - 1) / 2}">${c}</i>`).join('')}</span>`;

// ชั้นเกม: เลือกหมวดและจำนวนคนได้
const CATS = { card: 'ไพ่และดวง', bluff: 'หลอกและจับโกหก', board: 'เกมกระดาน', quiz: 'ปริศนาและความจำ', tap: 'แตะและจังหวะ' };
const HEADS = [['', 'กี่คนก็ได้', 1, 99], ['1', 'คนเดียว', 1, 1], ['2', '2 คน', 2, 2], ['3', '3–6 คน', 3, 6], ['7', '7–12 คน', 7, 12], ['13', '13 คนขึ้นไป', 13, 30]];
const SOON = ['เกมปริศนา', 'เกมแตะไว'];
const pick = { cat: '', heads: '' };
const people = g => (g.min === g.max ? `${g.min} คน` : `${g.min}–${g.max} คน`);
const gameCard = g => `<button class="game ${g.id} ${g.board ? `board t-${g.tone}` : ''}" data-game="${g.id}">
  ${fan(g.art)}<span class="game-t"><b>${g.name}</b><span>${g.text}</span><small>${icon('people')}${people(g)}${g.best ? `<i>สนุกสุด ${g.best} คน</i>` : ''}</small></span></button>`;
function paintShelf() {
  const all = Object.values(GAMES), [, , lo, hi] = HEADS.find(h => h[0] === pick.heads);
  const fits = g => (hi === 1 ? g.solo !== false : g.max >= lo && g.min <= hi);
  const cats = Object.keys(CATS).filter(c => all.some(g => g.cat === c));
  const chip = (k, v, t, on) => `<button class="chip" data-${k}="${v}" aria-pressed="${on}">${t}</button>`;
  $('#cats').innerHTML = [['', 'ทุกหมวด'], ...cats.map(c => [c, CATS[c]])].map(([c, t]) => chip('cat', c, t, pick.cat === c)).join('');
  $('#heads').innerHTML = HEADS.map(h => chip('heads', h[0], h[1], pick.heads === h[0])).join('');
  const list = cats.filter(c => !pick.cat || pick.cat === c).map(c => [c, all.filter(g => g.cat === c && fits(g))]).filter(x => x[1].length);
  const soon = SOON.length ? `<div class="games"><div class="game soon">${fan([BACK, BACK, BACK])}<span class="game-t"><b>เกมใหม่กำลังมา</b><span>กำลังเพิ่มอยู่น้า รอติดตามเลย</span><small>เร็วๆ นี้ <i>${SOON.map(s => `<span>${s}</span>`).join(' ')}</i></small></span></div></div>` : '';
  $('#games').innerHTML = list.map(([c, gs], i) => `<section class="cat"><h3>${CATS[c]}</h3><div class="games ${c === 'board' ? c : ''}">${gs.map(gameCard).join('')}</div></section>`).join('') + (list.length ? soon : '')
    || '<p class="none">ยังไม่มีเกมในหมวดนี้สำหรับจำนวนคนที่เลือก ลองเปลี่ยนจำนวนคนดู</p>';
}
paintShelf();

/** เลือกเกม: เปลี่ยนชุดสี โลโก้ โหมด และโต๊ะให้เป็นของเกมนั้น */
function setGame(id) {
  G = GAMES[id] || clash;
  const saved = local.get('rtb.mode.' + G.id);
  mode = G.modes[saved] ? saved : Object.keys(G.modes)[0];
  document.body.dataset.game = G.id;
  document.body.dataset.cat = G.cat;
  document.body.dataset.tone = G.tone || '';
  document.body.dataset.mode = mode;
  document.querySelectorAll('.game-logo').forEach(el => { el.innerHTML = `RTB<i>${G.logo}</i>`; });
  $('#menu-modes').innerHTML = modeCards(mode);
}
function useTable() {
  const t = tables[G.id] ||= Object.assign(new G.Table(() => room), { onOver });
  if (table === t) return;
  table?.reset();
  table = t;
  table.mount();
  paintHide();
}
function goHome() {
  for (const k of ['game', 'cat', 'tone']) delete document.body.dataset[k];
  delete document.body.dataset.mode;
  show('home');
}

// ---------- วิธีเล่น ----------
const guide = (g, m) => `<div class="g-head">${fan(g.art)}<div><h1>วิธีเล่น ${g.name}</h1><p>${g.lead}</p></div></div>
  <ol class="g-steps">${g.steps.map(s => `<li><div class="g-pic">${s.pic.map((c, i) => `<i style="--i:${i - (s.pic.length - 1) / 2}">${c}</i>`).join('')}</div><div><h2>${s.h}</h2><p>${s.p}</p></div></li>`).join('')}</ol>
  <div class="g-more">${g.more(m)}</div>
  ${g.board ? '' : `<p class="g-peek">${icon('hide')}<span>ไพ่ในมือคว่ำไว้เสมอ กันคนข้างๆ มองจอ <b>กดค้างหรือลากที่ไพ่เพื่อแง้มดู</b> ปล่อยแล้วคว่ำกลับ ถ้าไม่มีใครมองจอ เปิดโชว์ตลอดไว้ได้เลย ไม่ต้องกดค้าง</span>${showSwitch()}</p>`}`;
/** เลือกเกมจากหน้าแรก: อ่านวิธีเล่นก่อน แล้วค่อยกดพร้อม */
function openGame(id) {
  setGame(id);
  $('#guide').innerHTML = guide(G);
  show('intro');
}
function rules() {
  modal(`<div class="guide">${guide(G, lobby?.mode)}</div><div class="row stick"><button class="btn gold" data-v="1">เข้าใจแล้ว</button></div>`, { cls: 'wide' });
}
/** คนที่เข้าห้องจากลิงก์: เห็นวิธีเล่นก่อนกดพร้อม */
let reading = false, waved = false;
async function askReady(again) {
  if (busy || reading || !room || room.isHost || (waved && !again)) return;
  const me = lobby?.members.find(m => m.id === lobby.you);
  if (!me || me.ready) return;
  reading = waved = true;
  const v = await modal(`<div class="guide">${guide(G, lobby.mode)}</div><div class="row stick"><button class="btn gold big" data-v="1">พร้อมเล่น</button></div>`, { cls: 'wide', lock: true });
  reading = false;
  if (v) room?.ready();
}

function needName() {
  const n = cleanName(nameInput.value);
  if (n) { local.set('rtb.name', n); nameInput.value = n; $('#name-err').textContent = ''; return n; }
  goHome();
  $('#name-err').textContent = 'ใส่ชื่อก่อนเข้าเล่น';
  nameInput.focus();
  return null;
}
nameInput.addEventListener('input', () => { $('#name-err').textContent = ''; local.set('rtb.name', nameInput.value); });
nameInput.addEventListener('keydown', e => { if (e.key === 'Enter' && needName()) { nameInput.blur(); enter(); } });

/** หลังใส่ชื่อ: ถ้ามาจากลิงก์ชวนให้เข้าห้องเลย ไม่งั้นพาไปเลือกเกม */
function enter() {
  const code = codeFromURL();
  if (code) join(code); else $('#games').scrollIntoView({ behavior: 'smooth', block: 'center' });
}
const codeFromURL = () => cleanCode(location.hash.match(/^#r-(\w{5})$/)?.[1]);
const setURL = code => { if (codeFromURL() !== code) location.replace(code ? '#r-' + code : '#'); };

// ---------- โหมด ----------
function modeCards(sel, disabled) {
  return Object.entries(G.modes).map(([k, m]) => `<button class="mode ${G.board ? '' : k}" role="radio" aria-checked="${k === sel}" data-mode-pick="${k}" ${disabled ? 'disabled' : ''}>
    ${fan(m.art)}
    <span class="mode-t"><b>${m.name}</b><span>${m.text}</span><span class="pts">${m.points.map(p => `<span>${p}</span>`).join('')}</span></span></button>`).join('');
}
function pickMode(m) {
  sfx('tap');
  if (document.body.dataset.screen === 'lobby') { if (room?.isHost) room.setMode(m); return; }
  mode = m;
  local.set('rtb.mode.' + G.id, m);
  document.body.dataset.mode = m;
  $('#menu-modes').innerHTML = modeCards(m);
  $(`#menu-modes [data-mode-pick="${m}"]`).focus({ preventScroll: true });
}

// ---------- เข้า / สร้างห้อง ----------
let busy = false;
async function connect(make, text) {
  if (busy) return;
  busy = true;
  modal(`<div class="loading"><div class="spin">${BACK}</div><h2>${text}</h2></div>`, { lock: true });
  let r;
  try {
    r = make();
    room = r;
    await r.open(true);
    closeModal();
  } catch (e) {
    closeModal();
    r?.leave(true);
    room = null;
    toast(netError(e), true);
    show('menu');
    return false;
  } finally { busy = false; }
  askReady();
  return true;
}
function create() {
  const n = needName();
  if (!n) return;
  connect(() => { return new HostRoom(n, onMsg, { game: G.id, mode }); }, 'กำลังเปิดห้อง…');
}
async function solo() {
  const n = needName();
  if (!n) return;
  room = new HostRoom(n, onMsg, { game: G.id, mode });
  await room.open(false);
  room.addBots(G.soloBots);
}
function join(code) {
  code = cleanCode(code);
  waved = false;
  if (code.length !== 5) { toast('รหัสห้องมี 5 ตัว', true); return; }
  const n = needName();
  if (!n) { setURL(code); toast(`ใส่ชื่อแล้วกด Enter หรือเลือกเกมเพื่อเข้าห้อง ${code}`); return; }
  session.set('rtb.joined', code);
  connect(() => new GuestRoom(code, n, onMsg), `กำลังเข้าห้อง ${code}…`);
}
function leaveNow() {
  leaveVoice();
  room?.leave();
  room = lobby = null;
  session.del('rtb.joined');
  setURL('');
  table?.reset();
  closeModal();
  document.body.dataset.mode = mode;
  delete document.body.dataset.colour;
  show('menu');
}
async function leave() {
  const warn = room?.isHost && room.online ? 'คุณเป็นเจ้าของห้อง ถ้าออก ห้องจะปิดและทุกคนจะหลุด' : 'ถ้าอยู่กลางรอบ บอทจะเล่นมือของคุณต่อ';
  const v = await modal(`<h2>ออกจากห้องไหม</h2><p>${warn}</p><div class="row"><button class="btn paper" data-v="">อยู่ต่อ</button><button class="btn red" data-v="1">ออกจากห้อง</button></div>`);
  if (v) leaveNow();
}

// ---------- ข้อความจากห้อง ----------
function onMsg(m) {
  switch (m.t) {
    case 'lobby':
      if (m.game !== G.id || !document.body.dataset.game) setGame(m.game);
      lobby = m;
      if (m.online) setURL(m.code);
      if (!m.inGame) {
        if (document.body.dataset.screen === 'table') { table.reset(); closeModal(); }
        show('lobby');
      }
      renderLobby();
      if (table?.v) { table.members = m.members; table.renderSeats(); }
      if (!m.inGame) holdMic('');
      syncVoice(room, m);
      askReady();
      break;
    case 'game':
      useTable();
      show('table');
      table.update(m.v, m.ev, m.left, lobby?.members);
      holdMic(G.hush?.(m.v));
      break;
    case 'chat': useTable(); table.chat?.(m); break;
    case 'emote': table?.showEmote(m.p, m.e); break;
    case 'toast': toast(m.text); break;
    case 'mic': micOff(m.why); break;
    case 'err': toast(m.text, true); break;
    case 'link': if (m.ok) toast('ต่อกลับเข้าห้องแล้ว'); else toast('เน็ตหลุด กำลังต่อกลับเข้าห้อง…', true); break;
    case 'bye': room = null; leaveNow(); toast(m.why, true); break;
  }
}

// ---------- ล็อบบี้ ----------
const inviteURL = () => (onClaude() && window.RTB_SHARE_URL || location.origin + location.pathname) + '#r-' + lobby.code;
function renderLobby() {
  const { members, host, you, opts } = lobby, isHost = room?.isHost;
  if (document.body.dataset.screen === 'lobby') document.body.dataset.mode = lobby.mode;
  $('#ticket').innerHTML = lobby.online
    ? `<small>รหัสห้อง</small><strong>${esc(lobby.code)}</strong><button class="btn gold sm" data-do="invite">${icon('link')}${onClaude() ? 'คัดลอกลิงก์ชวน' : 'ส่งลิงก์ชวนเพื่อน'}</button>${onClaude() ? '<span class="hint">เพื่อนต้องได้รับแชร์หน้านี้ก่อน กดปุ่มแชร์ที่มุมบน</span>' : '<button class="btn paper sm mic-btn" data-do="mic"></button>'}`
    : '<small>ห้องส่วนตัว</small><strong class="th">เล่นกับบอท</strong><span>เล่นคนเดียวได้แม้ไม่มีเน็ต</span>';
  $('#lobby-modes').innerHTML = modeCards(lobby.mode, !isHost);
  const seg = (k, label, list) => `<div class="opt"><span>${label}</span><div class="seg" role="group" aria-label="${label}">${list.map(([v, t]) => `<button data-opt="${k}" data-val="${v}" aria-pressed="${opts[k] === v}" ${isHost ? '' : 'disabled'}>${t}</button>`).join('')}</div></div>`;
  $('#lobby-opts').innerHTML = G.options(lobby.mode).map(([k, label, list]) => seg(k, label, list)).join('') + (G.lobby?.(lobby, isHost) || '');
  const cap = G.room || G.max;
  $('#count').textContent = `${members.length}/${cap}`;
  $('#bot-btns').innerHTML = isHost ? `<button class="btn paper sm" data-bots="1" ${members.length >= cap ? 'disabled' : ''}>เพิ่มบอท</button><button class="btn paper sm" data-bots="5" ${members.length >= cap ? 'disabled' : ''}>เพิ่ม 5</button>` : '';
  const ul = $('#people'), old = new Set([...ul.children].map(x => x.dataset.id));
  ul.innerHTML = members.map(m => `<li data-id="${m.id}" class="${old.has(m.id) ? '' : 'new'} ${m.online || m.bot ? '' : 'away'}">
    <span class="who"><i class="mic-tag">${icon('mic')}</i>${m.id === host ? icon('crown') : m.bot ? icon('bot') : ''}<b>${esc(m.name)}</b>${m.id === you ? '<em>คุณ</em>' : ''}</span>
    ${m.wins ? `<small>ชนะ ${m.wins}</small>` : ''}${m.bot || m.id === host ? '' : m.ready ? `<span class="rdy" title="พร้อมแล้ว">${icon('check')}</span>` : '<small class="soft">ยังไม่พร้อม</small>'}
    ${isHost && m.id !== you ? `<button class="x" data-kick="${m.id}" aria-label="นำ ${esc(m.name)} ออก">${icon('x')}</button>` : ''}</li>`).join('');
  const min = rulesOf(G.id).min(lobby.mode, opts), few = members.length < min, bad = !few && G.block?.(lobby), slow = members.filter(m => !m.ready && m.online).length, me = members.find(m => m.id === you);
  $('#lobby-cta').innerHTML = isHost
    ? `<button class="btn gold big" data-do="start" ${few || bad ? 'disabled' : ''}>${few ? `รอผู้เล่นอีก ${min - members.length} คน` : bad ? 'ตัวละครยังไม่ลงตัว' : `เริ่มเกม ${Math.min(members.length, G.max)} คน`}</button>${slow && !few ? `<small>อีก ${slow} คนยังอ่านวิธีเล่นอยู่</small>` : ''}`
    : lobby.playing ? '<p>รอบนี้เริ่มไปแล้ว รอรอบถัดไป</p>'
      : me?.ready ? `<p class="ok">${icon('check')}คุณพร้อมแล้ว รอเจ้าของห้องกดเริ่มเกม</p>` : '<button class="btn gold big" data-do="read">ดูวิธีเล่นแล้วกดพร้อม</button>';
}
async function start() {
  const slow = lobby.members.filter(m => !m.ready && m.online);
  if (slow.length && !lobby.inGame) {
    const v = await modal(`<h2>ยังมีคนไม่กดพร้อม</h2><p>${slow.slice(0, 5).map(m => esc(m.name)).join(', ')}${slow.length > 5 ? ` และอีก ${slow.length - 5} คน` : ''} ยังอ่านวิธีเล่นอยู่</p><div class="row"><button class="btn paper" data-v="">รอก่อน</button><button class="btn gold" data-v="1">เริ่มเลย</button></div>`);
    if (!v) return;
  }
  closeModal();
  room?.start();
}
async function invite() {
  const url = inviteURL(), text = `มาเล่น ${G.name} กัน รหัสห้อง ${lobby.code}`;
  if (!onClaude() && navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: 'RTB GAMES', text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(onClaude() ? `${text}\n${url}` : url); toast('คัดลอกลิงก์แล้ว ส่งให้เพื่อนได้เลย'); } catch { modal(`<h2>ลิงก์ชวนเพื่อน</h2><p class="url">${esc(url)}</p><div class="row"><button class="btn paper" data-v="1">ปิด</button></div>`); }
}

// ---------- จบรอบ ----------
async function onOver() {
  const { v } = table;
  if (!v || v.phase !== 'over') return;
  const wins = id => lobby?.members.find(m => m.id === id)?.wins || 0, x = G.result(v);
  if ((v.winners || [v.winner]).includes(v.you)) table.celebrate?.();
  const html = `<div class="win-card">${x.art}</div><h2>${x.title}</h2>
    <ol class="rank ${x.team ? 'team' : ''}">${x.rows.map(([id, name, what, win]) => `<li class="${id === v.you ? 'you' : ''} ${win ? 'win' : ''}"><b>${esc(name)}</b><span>${what}</span><small>ชนะ ${wins(id)}</small></li>`).join('')}</ol>
    ${room?.isHost ? '<div class="row"><button class="btn paper" data-v="lobby">กลับล็อบบี้</button><button class="btn gold" data-v="again">เล่นอีกรอบ</button></div>' : '<p>รอเจ้าของห้องเริ่มรอบใหม่</p><div class="row"><button class="btn paper" data-do="leave">ออกจากห้อง</button></div>'}`;
  const a = await modal(html, { cls: 'result', lock: true });
  if (a === 'again') room?.start();
  else if (a === 'lobby') room?.toLobby();
}

// ---------- ปุ่มทั้งหมด ----------
const DO = {
  home: goHome, create, solo, leave, invite, rules, start,
  intro: () => openGame(G.id),
  ready: () => show('menu'),
  read: () => askReady(true),
  mute: () => { paintMute(toggleMute()); },
  sound: () => (canTalk() ? soundSheet() : DO.mute()),
  mic: () => setMic(!voice.on),
  deaf: toggleDeaf,
  hushall: () => room.hushMic(),
  hide: () => { const on = toggleHide(); paintHide(); toast(on ? 'คว่ำไพ่แล้ว กดค้างเพื่อแง้มดู' : 'โชว์ไพ่ตลอดทุกเกม ระวังคนข้างๆ มองจอ'); if (table?.v) table.onHide?.(); },
};
function paintHide() {
  const b = $('.icon-btn[data-do=hide]'), on = isHidden();
  b.querySelector('use').setAttribute('href', on ? '#u-hide' : '#u-eye');
  b.setAttribute('aria-label', on ? 'เปิดไพ่ค้างไว้' : 'คว่ำไพ่กันคนมอง');
  document.querySelectorAll('.show-all').forEach(x => x.setAttribute('aria-checked', !on));
}
paintHide();
function paintMute(m = isMuted()) { document.querySelectorAll('.icon-btn:is([data-do=mute],[data-do=sound]) use').forEach(u => u.setAttribute('href', m ? '#u-mute' : '#u-sound')); paintVoice(); }

// ---------- คุยเสียง ----------
const canTalk = () => !!lobby?.online && !onClaude();
const others = () => lobby.members.filter(m => m.mic && m.id !== lobby.you);
function soundSheet() {
  modal(`<h2>เสียงในห้อง</h2><div id="voice"></div><div class="row"><button class="btn paper" data-v="">ปิด</button></div>`, { cls: 'sound' });
  paintVoice();
}
const micFace = () => (!voice.on ? ['mic-off', 'เปิดไมค์คุยกัน'] : voice.held ? ['mic-off', 'ไมค์พักอยู่'] : ['mic', 'ไมค์เปิดอยู่ แตะเพื่อปิด']);
/** วาดสถานะไมค์ทุกจุด; quick = เปลี่ยนแค่ใครกำลังพูด */
function paintVoice(quick) {
  const can = canTalk(), [pic, label] = micFace(), state = !voice.on ? 'off' : voice.held ? 'held' : 'on', you = lobby?.you;
  for (const b of document.querySelectorAll('[data-do=mic]')) {
    b.hidden = !can;
    b.classList.toggle('talk', state === 'on' && voice.talking(you));
    if (quick || !can) continue;
    b.dataset.mic = state;
    if (b.classList.contains('icon-btn')) { b.setAttribute('aria-label', label); b.querySelector('use').setAttribute('href', '#u-' + pic); } else b.innerHTML = icon(pic) + label;
  }
  const list = can ? lobby.members : [], seated = document.body.dataset.screen === 'table' && table?.v ? table.seats : new Map(), loose = [];
  for (const m of list) {
    const now = m.mic ? (voice.talking(m.id) ? 'talk' : 'on') : '';
    for (const el of [seated.get(m.id), $(`#people [data-id="${m.id}"]`), $(`#voice [data-id="${m.id}"]`)]) if (el && (el.dataset.mic || '') !== now) { if (now) el.dataset.mic = now; else delete el.dataset.mic; }
    if (now === 'talk' && m.id !== you && !seated.has(m.id)) loose.push(m.name);
  }
  const box = $('#talkers'), text = loose.slice(0, 3).join(', ') + (loose.length > 3 ? ` +${loose.length - 3}` : '');
  if (box.dataset.key !== text) { box.dataset.key = text; box.innerHTML = text ? icon('mic') + `<span>${esc(text)}</span>` : ''; }
  const sheet = $('#voice');
  if (quick || !sheet || !can) return;
  const sw = (act, on, t) => `<button class="sw" role="switch" data-do="${act}" aria-checked="${on}"><span>${t}</span><i></i></button>`;
  const ppl = others();
  sheet.innerHTML = `<button class="btn ${voice.on ? 'red' : 'gold'} big" data-do="mic">${icon(voice.on ? 'mic-off' : 'mic')}${voice.on ? 'ปิดไมค์' : 'เปิดไมค์'}</button>${voice.held ? `<p class="note">${esc(voice.held)}</p>` : ''}
    ${sw('deaf', !voice.deaf, 'ฟังเสียงเพื่อน')}${sw('mute', !isMuted(), 'เสียงเอฟเฟกต์ในเกม')}
    <h3>เปิดไมค์อยู่ ${ppl.length ? `${ppl.length} คน` : ''}</h3>
    ${ppl.length ? `<ul>${ppl.map(m => `<li data-id="${m.id}"><i class="mic-tag">${icon('mic')}</i><b>${esc(m.name)}</b><button class="btn paper sm" data-quiet="${m.id}">${voice.isQuiet(m.id) ? 'ฟังต่อ' : 'ไม่ฟัง'}</button>${room?.isHost ? `<button class="btn paper sm" data-hush="${m.id}">ปิดไมค์</button>` : ''}</li>`).join('')}</ul>${room?.isHost && ppl.length > 1 ? '<button class="btn paper sm" data-do="hushall">ปิดไมค์ทุกคน</button>' : ''}` : '<p class="note">ยังไม่มีเพื่อนเปิดไมค์</p>'}
    <p class="note">เปิดพร้อมกันได้ ${MAX_MICS} คน นั่งใกล้กันให้ใส่หูฟัง เสียงจะได้ไม่ก้อง</p>`;
  if (ppl.length || voice.on) paintVoice(true);
}
onVoice(paintVoice);
paintMute();
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  const d = b.dataset;
  if (b.classList.contains('btn')) sfx('tap');
  if (d.do) DO[d.do]();
  else if (d.game) { if (needName()) { if (codeFromURL() && !room) join(codeFromURL()); else openGame(d.game); } } else if (d.modePick) pickMode(d.modePick);
  else if (d.cat !== undefined || d.heads !== undefined) { Object.assign(pick, d.cat !== undefined ? { cat: d.cat } : { heads: d.heads }); sfx('tap'); paintShelf(); }
  else if (d.opt) room.setOpt(d.opt, JSON.parse(d.val));
  else if (d.lobby) G.onLobby(d.lobby, lobby, room);
  else if (d.quiet) toggleQuiet(d.quiet);
  else if (d.hush) room.hushMic(d.hush);
  else if (d.bots) room.addBots(+d.bots);
  else if (d.kick) room.kick(d.kick);
  else if (d.join) join(d.join);
});
document.querySelectorAll('form.join').forEach(f => {
  const i = f.querySelector('input');
  f.addEventListener('submit', e => { e.preventDefault(); join(i.value); });
  i.addEventListener('input', () => { i.value = cleanCode(i.value); });
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) document.title = 'RTB GAMES'; });
addEventListener('beforeunload', e => { if (room?.online && lobby?.playing) e.preventDefault(); });

// ---------- ห้องที่เปิดอยู่ (เฉพาะบนเว็บ Claude) ----------
if (onClaude()) {
  watchRooms(list => {
    $('#open-rooms').hidden = !list.length;
    $('#open-list').innerHTML = list.map(r => `<li><button data-join="${esc(cleanCode(r.code))}"><b>ห้องของ ${esc(cleanName(r.name) || 'เพื่อน')}</b><span>${(GAMES[r.game] || clash).name} ${(GAMES[r.game] || clash).modes[r.mode]?.name || ''} · ${Math.min(30, r.count)} คน${r.playing ? ' · กำลังเล่น' : ''}</span></button></li>`).join('');
  });
}

// ---------- กลับเข้าห้องหลังรีเฟรช ----------
(async function boot() {
  const saved = savedHost(), code = codeFromURL();
  if (saved && (!code || code === saved.data.code)) {
    if (!saved.online) { room = new HostRoom('', onMsg, { saved }); await room.open(false); return; }
    // รหัสเดิมอาจยังค้างที่ broker สักครู่หลังรีเฟรช
    modal(`<div class="loading"><div class="spin">${BACK}</div><h2>กำลังเปิดห้องเดิม…</h2></div>`, { lock: true });
    for (let i = 0; i < 8; i++) {
      const r = new HostRoom('', onMsg, { saved });
      room = r;
      try { await r.open(true, true); if (lobby?.playing || $('#modal .loading')) closeModal(); return; } catch (e) {
        if (e.type !== 'unavailable-id') break;
        await new Promise(ok => setTimeout(ok, 2500));
      }
    }
    room?.leave(); room = null;
    closeModal();
    toast('เปิดห้องเดิมไม่สำเร็จ สร้างห้องใหม่ได้เลย', true);
    setURL('');
    return;
  }
  if (code) {
    if (nameInput.value && session.get('rtb.joined') === code) join(code);
    else { nameInput.focus(); toast(`เพื่อนชวนเข้าห้อง ${code} ใส่ชื่อแล้วกดเลือกเกม`); }
  }
})();
