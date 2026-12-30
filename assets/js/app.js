import { $, esc, icon, show, toast, modal, closeModal } from './ui.js';
import { cardSVG, BACK } from './clash/cards.js';
import clash from './clash/info.js';
import pokdeng from './pokdeng/info.js';
import wolf from './wolf/info.js';
import coup from './coup/info.js';
import rich from './rich/info.js';
import boom from './boom/info.js';
import snakes from './snake/info.js';
import { BOARDS } from './board/index.js';
import { boardInfo } from './board/info.js';
import { PARTY } from './party/index.js';
import { partyInfo } from './party/info.js';
import { HostRoom, GuestRoom, savedHost, cleanCode, cleanName, MAX_MICS } from './room.js';
import { rulesOf } from './games.js';
import { netError } from './net.js';
import { onClaude, watchRooms } from './net-claude.js';
import { isHidden, toggleHide, showSwitch } from './peek.js';
import { local, session } from './store.js';
import { sfx, isMuted, toggleMute } from './sound.js';
import { records, clearRecords, makeRecord, remember, when, tally } from './history.js';
import { watchUpdate, reloadNow, justUpdated } from './update.js';
import { poster, savePoster } from './poster.js';
import { voice, onVoice, syncVoice, setMic, holdMic, micOff, toggleDeaf, toggleQuiet, leaveVoice } from './voice.js';

// เพิ่มเกมใหม่: ใส่หน้าตาเกมที่นี่ และกติกาใน games.js
const GAMES = { clash, pokdeng, wolf, coup, boom, rich, snakes, ...Object.fromEntries(BOARDS.map(L => [L.id, boardInfo(L)])), ...Object.fromEntries(PARTY.map(P => [P.id, partyInfo(P)])) };
if (onClaude()) for (const id in GAMES) if (!rulesOf(id).codec) delete GAMES[id]; // เว็บ Claude ส่งข้อมูลได้จำกัด เล่นได้เฉพาะเกมที่ย่อข้อมูลแล้ว

let room = null, lobby = null, G = clash, mode = 'classic', table = null;
const tables = {};
const nameInput = $('#name');
nameInput.value = local.get('rtb.name') || '';
const realInput = $('#real'), realName = () => cleanName(realInput.value);
realInput.value = local.get('rtb.real') || '';
const realOf = m => (m?.real && m.real !== m.name ? m.real : '');
const realTag = m => (realOf(m) ? `<span class="real">${esc(realOf(m))}</span>` : '');

// ---------- หน้าแรก ----------
$('#hero-cards').innerHTML = [{ c: 'g', k: '3' }, { c: 'y', k: 'skip' }, { c: 'w', k: 'wd10' }, { c: 'r', k: '8' }, { c: 'b', k: 'd2' }]
  .map((c, i) => `<div style="--i:${i - 2}">${cardSVG(c)}</div>`).join('');
const fan = art => `<span class="mini">${art.map((c, i) => `<i style="--i:${i - (art.length - 1) / 2}">${c}</i>`).join('')}</span>`;

// ชั้นเกม: เลือกหมวดและจำนวนคนได้
const CATS = { card: 'ไพ่และดวง', bluff: 'หลอกและจับโกหก', board: 'เกมกระดาน', quiz: 'ปริศนาและความจำ', tap: 'แตะและจังหวะ' };
const HEADS = [['', 'กี่คนก็ได้', 1, 99], ['1', 'คนเดียว', 1, 1], ['2', '2 คน', 2, 2], ['3', '3–5 คน', 3, 5], ['6', '6–10 คน', 10, 6], ['11', '11 คนขึ้นไป', 11, 30]]; // [คีย์, ป้าย, เกมต้องรับได้อย่างน้อย, เกมต้องเริ่มได้ที่ไม่เกิน]
const SOON = ['เกมไพ่และเต๋า', 'เกมกระดานอีกชุด'];
const pick = { cat: '', heads: '' };
const people = g => (g.min === g.max ? `${g.min} คน` : `${g.min}–${g.max} คน`);
/** here = จำนวนคนในห้อง เมื่อเปิดชั้นเกมจากล็อบบี้ */
const gameNote = (g, here) => (!here ? g.best && `สนุกสุด ${g.best} คน` : g.id === G.id ? 'เปิดอยู่ตอนนี้' : here < g.min ? `ขาดอีก ${g.min - here} คน` : here > g.max ? `ผลัดกันเล่นทีละ ${g.max} คน` : 'ครบคนแล้ว');
const gameCard = (g, here) => `<button class="game ${g.id} ${g.tone ? `board t-${g.tone}` : ''}" data-game="${g.id}" ${here && g.id === G.id ? 'disabled' : ''}>
  ${fan(g.art)}<span class="game-t"><b>${g.name}</b><span>${g.text}</span><small>${icon('people')}${people(g)}${gameNote(g, here) ? `<i>${gameNote(g, here)}</i>` : ''}</small></span></button>`;
/** เกมที่แนะนำต่อจากนี้: รับคนในห้องได้ครบ ช่วงที่สนุกสุดตรงกับจำนวนคน และคนละแนวกัน ทุกเครื่องได้ชุดเดียวกัน */
function nextUp(n, seed) {
  const mix = s => { let h = seed * 2654435761 >>> 0; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h / 4294967296; };
  const score = g => { const [lo, hi = lo] = (g.best || `${g.min}–${g.max}`).split('–').map(Number); return (n >= lo && n <= hi ? 2 : 0) + (n >= 5 && lo >= 3 ? 0.5 : 0) + mix(g.id); };
  const list = Object.values(GAMES).filter(g => g.id !== G.id && n >= g.min && n <= g.max).map(g => [g, score(g)]).sort((a, b) => b[1] - a[1]).map(x => x[0]), out = [];
  for (const g of list) if (!out.some(x => x.cat === g.cat)) out.push(g);
  return [...new Set([...out, ...list])].slice(0, 3);
}
let shelfHere = 0; // เปิดชั้นเกมอยู่ในล็อบบี้ที่มีกี่คน (0 = หน้าแรก)
function paintShelf(here = 0) {
  const at = here ? '#modal .pick-' : '#';
  const all = Object.values(GAMES), [, , lo, hi] = HEADS.find(h => h[0] === pick.heads);
  const fits = g => (hi === 1 ? g.solo !== false : g.max >= lo && g.min <= hi);
  const cats = Object.keys(CATS).filter(c => all.some(g => g.cat === c));
  const chip = (k, v, t, on) => `<button class="chip" data-${k}="${v}" aria-pressed="${on}">${t}</button>`;
  $(at + 'cats').innerHTML = [['', 'ทุกหมวด'], ...cats.map(c => [c, CATS[c]])].map(([c, t]) => chip('cat', c, t, pick.cat === c)).join('');
  $(at + 'heads').innerHTML = HEADS.map(h => chip('heads', h[0], h[1], pick.heads === h[0])).join('');
  const list = cats.filter(c => !pick.cat || pick.cat === c).map(c => [c, all.filter(g => g.cat === c && fits(g))]).filter(x => x[1].length);
  const soon = SOON.length && !here ? `<div class="games"><div class="game soon">${fan([BACK, BACK, BACK])}<span class="game-t"><b>เกมใหม่กำลังมา</b><span>กำลังเพิ่มอยู่น้า รอติดตามเลย</span><small>เร็วๆ นี้ <i>${SOON.map(s => `<span>${s}</span>`).join(' ')}</i></small></span></div></div>` : '';
  $(at + 'games').innerHTML = list.map(([c, gs], i) => `<section class="cat"><h3>${CATS[c]}</h3><div class="games ${gs[0].tone ? 'board' : ''}">${gs.map(g => gameCard(g, here)).join('')}</div></section>`).join('') + (list.length ? soon : '')
    || '<p class="none">ยังไม่มีเกมในหมวดนี้สำหรับจำนวนคนที่เลือก ลองเปลี่ยนจำนวนคนดู</p>';
}
paintShelf();

/** เลือกเกม: เปลี่ยนชุดสี โลโก้ โหมด และโต๊ะให้เป็นของเกมนั้น */
function setGame(id) {
  G = GAMES[id] || clash;
  const saved = local.get('rtb.mode.' + G.id);
  mode = G.modes[saved] ? saved : Object.keys(G.modes)[0];
  document.body.dataset.game = G.id;
  document.body.dataset.cat = G.skin || G.cat;
  if (G.tone) document.body.dataset.tone = G.tone; else delete document.body.dataset.tone;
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
  ${g.tone ? '' : `<p class="g-peek">${icon('hide')}<span>ไพ่ในมือคว่ำไว้เสมอ กันคนข้างๆ มองจอ <b>กดค้างหรือลากที่ไพ่เพื่อแง้มดู</b> ปล่อยแล้วคว่ำกลับ ถ้าไม่มีใครมองจอ เปิดโชว์ตลอดไว้ได้เลย ไม่ต้องกดค้าง</span>${showSwitch()}</p>`}`;
/** เลือกเกมจากหน้าแรก: อ่านวิธีเล่นก่อน แล้วค่อยกดพร้อม */
function openGame(id) {
  setGame(id);
  $('#guide').innerHTML = guide(G);
  show('intro');
}
function rules() {
  local.set('rtb.help.' + G.id, 9);
  tipOff();
  modal(`<div class="guide">${guide(G, lobby?.mode)}</div><div class="row stick">${document.body.dataset.screen === 'table' ? `<button class="btn paper" data-do="history">${icon('trophy')}ประวัติ</button>` : ''}<button class="btn gold" data-v="1">เข้าใจแล้ว</button></div>`, { cls: 'wide' });
}
/** คนที่เข้าห้องจากลิงก์: เห็นวิธีเล่นก่อนกดพร้อม */
let reading = false, waved = false;
async function askReady(again) {
  if (busy || reading || !room || room.isHost || (waved && !again)) return;
  const g = G.id;
  const me = lobby?.members.find(m => m.id === lobby.you);
  if (!me || me.ready) return;
  reading = waved = true;
  const late = lobby.playing && !G.tone; // เข้ามาตอนเล่นกันอยู่: ได้ดูก่อน รอบหน้าลงเล่น
  const v = await modal(`<div class="guide">${late ? `<p class="late-note">${icon('eye')}<span><b>เกมเริ่มไปแล้ว คุณเข้าไปเป็นคนดูก่อน</b> เห็นได้ทุกอย่าง แต่กดอะไรในเกมไม่ได้ ${lobby.members.length > G.max ? 'แล้วผลัดกันลงเล่นรอบถัดไป' : 'รอบหน้าได้เล่นเลย'}</span></p>` : ''}${guide(G, lobby.mode)}</div><div class="row stick"><button class="btn gold big" data-v="1">${late ? 'เข้าไปดูเกม' : 'พร้อมเล่น'}</button></div>`, { cls: 'wide', lock: true });
  if (g !== G.id) return; // เจ้าของห้องเปลี่ยนเกมระหว่างอ่าน หน้าต่างของเกมใหม่ขึ้นแทนแล้ว
  reading = false;
  if (v) room?.ready(g);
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
realInput.addEventListener('input', () => local.set('rtb.real', realInput.value));
for (const i of [nameInput, realInput]) i.addEventListener('keydown', e => { if (e.key === 'Enter' && needName()) { i.blur(); enter(); } });

/** หลังใส่ชื่อ: ถ้ามาจากลิงก์ชวนให้เข้าห้องเลย ไม่งั้นพาไปเลือกเกม */
function enter() {
  const code = codeFromURL();
  if (code) join(code); else $('#games').scrollIntoView({ behavior: 'smooth', block: 'center' });
}
const codeFromURL = () => cleanCode(location.hash.match(/^#r-(\w{5})$/)?.[1]);
const setURL = code => { if (codeFromURL() !== code) location.replace(code ? '#r-' + code : '#'); };

// ---------- โหมด ----------
function modeCards(sel, disabled) {
  return Object.entries(G.modes).map(([k, m]) => `<button class="mode ${G.tone ? '' : k}" role="radio" aria-checked="${k === sel}" data-mode-pick="${k}" ${disabled ? 'disabled' : ''}>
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
  connect(() => { return new HostRoom(n, onMsg, { game: G.id, mode, real: realName() }); }, 'กำลังเปิดห้อง…');
}
async function solo() {
  const n = needName();
  if (!n) return;
  room = new HostRoom(n, onMsg, { game: G.id, mode, real: realName() });
  await room.open(false);
  room.addBots(G.soloBots);
}
function join(code, back = false) {
  code = cleanCode(code);
  waved = false;
  if (code.length !== 5) { toast('รหัสห้องมี 5 ตัว', true); return; }
  const n = needName();
  if (!n) { setURL(code); toast(`ใส่ชื่อแล้วกด Enter หรือเลือกเกมเพื่อเข้าห้อง ${code}`); return; }
  session.set('rtb.joined', code);
  connect(() => Object.assign(new GuestRoom(code, n, onMsg, realName()), { patient: back }), back ? 'กำลังกลับเข้าห้องเดิม…' : `กำลังเข้าห้อง ${code}…`);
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
/** ย้ายไปอีกห้อง: ต่อห้องใหม่ให้ติดก่อนค่อยออกจากห้องนี้ ถ้าเข้าไม่ได้ก็ยังอยู่ที่เดิม */
async function hop(make, text) {
  if (busy) return;
  busy = true;
  const wait = [], old = room;
  let on = m => { wait.push(m); got(); }, got = () => {}, r;
  modal(`<div class="loading"><div class="spin">${BACK}</div><h2>${text}</h2></div>`, { lock: true });
  try {
    r = make(m => on(m));
    await r.open(true);
    const first = () => wait.find(m => m.t === 'lobby' || m.t === 'bye');
    if (!first()) await new Promise((ok, no) => { got = () => first() && ok(); setTimeout(() => no({ type: 'timeout' }), 9000); });
    if (first().t === 'bye') throw { bye: first().why };
  } catch (e) {
    r?.leave(true);
    closeModal();
    toast(`${e.bye || netError(e)}${room ? ' ยังอยู่ห้องเดิม' : ''}`, true);
    return;
  } finally { busy = false; }
  leaveVoice();
  if (room === old) old?.leave();
  table?.reset();
  closeModal();
  room = r; lobby = null; waved = reading = false;
  if (r.isHost) session.del('rtb.joined'); else session.set('rtb.joined', r.code);
  on = onMsg;
  wait.forEach(onMsg);
}
async function hopSheet() {
  const host = room?.isHost && room.online, more = host && lobby.members.some(m => !m.bot && m.id !== lobby.you);
  const done = modal(`<h2>ย้ายห้อง</h2><p>ใส่รหัสห้องที่จะไป ถ้าเข้าไม่ได้ คุณจะยังอยู่ห้องเดิม</p>${more ? '<p class="warn">คุณเป็นเจ้าของห้อง ถ้าย้ายไป ห้องนี้จะปิดและเพื่อนทุกคนจะหลุด</p>' : ''}
    <form class="join"><label class="sr" for="hop-code">รหัสห้อง</label><div><input id="hop-code" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC23" enterkeyhint="go"><button class="btn gold">เข้าห้อง</button></div></form>
    <div class="row">${host ? '' : '<button class="btn paper" data-v="new">สร้างห้องใหม่</button>'}<button class="btn paper" data-v="">อยู่ที่เดิม</button></div>`, { cls: 'hop' });
  const i = $('#hop-code');
  i.addEventListener('input', () => { i.value = cleanCode(i.value); });
  i.form.addEventListener('submit', e => {
    e.preventDefault();
    const c = cleanCode(i.value);
    if (c.length !== 5) toast('รหัสห้องมี 5 ตัว', true); else if (c === lobby?.code) toast('คุณอยู่ห้องนี้อยู่แล้ว', true); else closeModal('go' + c);
  });
  i.focus();
  const v = await done, n = cleanName(nameInput.value) || 'ผู้เล่น';
  if (v === 'new') hop(on => new HostRoom(n, on, { game: G.id, mode: lobby?.mode, real: realName() }), 'กำลังเปิดห้อง…');
  else if (v) hop(on => new GuestRoom(v.slice(2), n, on, realName()), `กำลังย้ายไปห้อง ${v.slice(2)}…`);
}
/** เปลี่ยนเกมโดยทุกคนอยู่ห้องเดิม (เจ้าของห้องเท่านั้น) */
async function swapGame() {
  const id = await chooseGame();
  if (id) room?.setGame?.(id, local.get('rtb.mode.' + id));
}
async function chooseGame() {
  shelfHere = lobby.members.length;
  pick.cat = pick.heads = '';
  const done = modal(`<h2>เปลี่ยนเกม</h2><p>ทุกคนอยู่ห้องเดิม ไม่ต้องส่งลิงก์ใหม่</p><div class="chips-row pick-cats" role="group" aria-label="หมวดเกม"></div><div class="chips-row small pick-heads" role="group" aria-label="จำนวนคน"></div><div class="pick-games"></div>
    <div class="row stick"><button class="btn paper" data-v="">ไม่เปลี่ยน</button></div>`, { cls: 'wide pick' });
  paintShelf(shelfHere);
  const id = await done;
  shelfHere = 0;
  pick.cat = pick.heads = '';
  return id;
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
      if (m.game !== G.id || !document.body.dataset.game) {
        const swap = !!lobby;
        setGame(m.game);
        if (swap) {
          toast(`เปลี่ยนเป็น ${G.name}`);
          if (reading) closeModal();
          reading = false;
          waved = $('#modal').open; // เปิดหน้าต่างอื่นค้างอยู่ ไม่แทรก มีปุ่มดูวิธีเล่นรออยู่ด้านล่าง
          if (document.body.dataset.screen === 'lobby') setTimeout(pointHelp, 900);
        }
      }
      lobby = m;
      paintNext();
      if (m.online) setURL(m.code);
      if (!m.inGame) {
        if (document.body.dataset.screen === 'table') { table.reset(); closeModal(); }
        if (document.body.dataset.screen !== 'lobby') { show('lobby'); setTimeout(pointHelp, 900); }
      }
      renderLobby();
      if (table?.v) { table.members = m.members; table.renderSeats(); table.tagReal(); }
      if (!m.inGame) holdMic('');
      syncVoice(room, m);
      askReady();
      break;
    case 'game':
      useTable();
      if (document.body.dataset.screen !== 'table') { show('table'); setTimeout(pointHelp, 1200); }
      table.update(m.v, m.ev, m.left, lobby?.members);
      try { logGame(m.v); } catch (e) { console.error(e); } // จดประวัติพลาดต้องไม่ทำให้เกมหยุด
      table.tagReal();
      holdMic(G.hush?.(m.v) || (m.v.watch ? 'คนดูพูดไม่ได้จนจบรอบ' : ''));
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
  $('#lobby').classList.toggle('guest', !isHost);
  if (document.body.dataset.screen === 'lobby') document.body.dataset.mode = lobby.mode;
  $('#ticket').innerHTML = lobby.online
    ? `<small>รหัสห้อง</small><strong>${esc(lobby.code)}</strong><button class="btn gold sm" data-do="invite">${icon('link')}${onClaude() ? 'คัดลอกลิงก์ชวน' : 'ส่งลิงก์ชวนเพื่อน'}</button>${onClaude() ? '<span class="hint">เพื่อนต้องได้รับแชร์หน้านี้ก่อน กดปุ่มแชร์ที่มุมบน</span>' : '<button class="btn paper sm mic-btn" data-do="mic"></button>'}`
    : '<small>ห้องส่วนตัว</small><strong class="th">เล่นกับบอท</strong><span>เล่นคนเดียวได้แม้ไม่มีเน็ต</span>';
  $('#lobby-go').innerHTML = `${isHost ? `<button data-do="swap">${icon('cards')}เปลี่ยนเกม</button>` : ''}<button data-do="hop">${icon('door')}ย้ายห้อง</button>`;
  $('#lobby-modes').innerHTML = modeCards(lobby.mode, !isHost);
  const seg = (k, label, list) => `<div class="opt"><span>${label}</span><div class="seg" role="group" aria-label="${label}">${list.map(([v, t]) => `<button data-opt="${k}" data-val="${v}" aria-pressed="${opts[k] === v}" ${isHost ? '' : 'disabled'}>${t}</button>`).join('')}</div></div>`;
  $('#lobby-opts').innerHTML = G.options(lobby.mode).map(([k, label, list]) => seg(k, label, list)).join('') + (G.lobby?.(lobby, isHost) || '');
  const cap = G.room || G.max;
  $('#count').textContent = `${members.length}/${cap}`;
  $('#bot-btns').innerHTML = isHost ? `<button class="btn paper sm" data-bots="1" ${members.length >= cap ? 'disabled' : ''}>เพิ่มบอท</button><button class="btn paper sm" data-bots="5" ${members.length >= cap ? 'disabled' : ''}>เพิ่ม 5</button>` : '';
  const ul = $('#people'), old = new Set([...ul.children].map(x => x.dataset.id));
  ul.innerHTML = members.map(m => `<li data-id="${m.id}" class="${m.id === you ? 'self' : ''} ${old.has(m.id) ? '' : 'new'} ${m.online || m.bot ? '' : 'away'}">
    <span class="who"><i class="mic-tag">${icon('mic')}</i>${m.id === host ? icon('crown') : m.bot ? icon('bot') : ''}<span class="names"><b>${esc(m.name)}</b>${realTag(m)}</span>${m.id === you ? '<em>คุณ</em>' : ''}</span>
    ${m.wins ? `<small>ชนะ ${m.wins}</small>` : ''}${m.bot || m.id === host ? '' : m.ready ? `<span class="rdy" title="พร้อมแล้ว">${icon('check')}</span>` : '<small class="soft">ยังไม่พร้อม</small>'}
    ${m.id === you && !lobby.inGame ? `<button class="btn ${m.real ? 'paper' : 'gold'} sm" data-do="rename">${m.real ? 'แก้ชื่อ' : 'ใส่ชื่อจริง'}</button>` : ''}
    ${isHost && m.id !== you ? `<button class="x" data-kick="${m.id}" aria-label="นำ ${esc(m.name)} ออก">${icon('x')}</button>` : ''}</li>`).join('');
  const min = rulesOf(G.id).min(lobby.mode, opts), few = members.length < min, bad = !few && G.block?.(lobby), slow = members.filter(m => !m.ready && m.online).length, me = members.find(m => m.id === you);
  $('#lobby-cta').innerHTML = isHost
    ? `<button class="btn gold big" data-do="start" ${few || bad ? 'disabled' : ''}>${few ? `รอผู้เล่นอีก ${min - members.length} คน` : bad ? 'ตัวละครยังไม่ลงตัว' : `เริ่มเกม ${Math.min(members.length, G.max)} คน`}</button>${slow && !few ? `<small>อีก ${slow} คนยังอ่านวิธีเล่นอยู่</small>` : ''}`
    : lobby.playing ? '<p>รอบนี้เริ่มไปแล้ว รอรอบถัดไป</p>'
      : me?.ready ? `<p class="ok">${icon('check')}คุณพร้อมแล้ว รอเจ้าของห้องกดเริ่มเกม</p>` : '<button class="btn gold big" data-do="read">ดูวิธีเล่นแล้วกดพร้อม</button>';
}
async function rename() {
  const me = lobby?.members.find(m => m.id === lobby.you);
  if (!me) return;
  const done = modal(`<h2>ชื่อของคุณในห้องนี้</h2><form class="names-form"><label class="field">ชื่อในเกม (aka)<input id="ed-name" maxlength="14" autocomplete="off" value="${esc(me.name)}" enterkeyhint="next"></label>
    <label class="field">ชื่อจริง<input id="ed-real" maxlength="14" autocomplete="off" value="${esc(me.real || '')}" placeholder="ให้เพื่อนรู้ว่าใคร" enterkeyhint="done"></label></form>
    <p class="note">ทุกคนจะเห็นทั้งสองชื่อคู่กัน ในรายชื่อและบนโต๊ะเกม</p><div class="row"><button class="btn paper" data-v="">ยกเลิก</button><button class="btn gold" data-v="1">บันทึก</button></div>`, { cls: 'sound' });
  const [a, r] = ['#ed-name', '#ed-real'].map(s => $(s));
  a.form.addEventListener('submit', e => e.preventDefault());
  a.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); r.focus(); } });
  r.addEventListener('keydown', e => { if (e.key === 'Enter') closeModal('1'); });
  (me.real ? a : r).focus();
  if (!await done) return;
  const real = cleanName(r.value), name = cleanName(a.value) || real;
  if (!name) return toast('ใส่ชื่ออย่างน้อยหนึ่งช่อง', true);
  nameInput.value = name; realInput.value = real;
  local.set('rtb.name', name); local.set('rtb.real', real);
  room?.rename(name, real);
}
/** ป้ายชี้ปุ่มวิธีเล่น ขึ้นตอนเข้าหน้าห้องและตอนเริ่มเกม จนกว่าจะเคยกดปุ่มของเกมนี้ หรือเห็นป้ายครบ 4 ครั้ง */
let tipOff = () => {};
function pointHelp() {
  tipOff();
  const seen = 'rtb.help.' + G.id, n = +local.get(seen) || 0, btn = $(`#${document.body.dataset.screen} .help[data-do=rules]`);
  if (!btn || n >= 4 || (rulesOf(G.id).party && document.body.dataset.screen === 'table')) return; // เกมปริศนา: ป้ายจะทับโจทย์ ชี้ในล็อบบี้พอ
  if ($('#modal').open) { const w = setTimeout(pointHelp, 700); tipOff = () => { clearTimeout(w); tipOff = () => {}; }; return; } // รอหน้าต่างที่เปิดอยู่ปิดก่อน
  local.set(seen, n + 1);
  const el = document.createElement('button'), place = () => { const r = btn.getBoundingClientRect(); el.style.top = r.bottom + 6 + 'px'; el.style.right = Math.max(8, innerWidth - r.right - 26) + 'px'; el.style.setProperty('--tip', Math.max(14, innerWidth - r.left - r.width / 2 - parseFloat(el.style.right) - 9) + 'px'); };
  el.className = 'help-tip'; el.dataset.do = 'rules'; el.textContent = 'ดูวิธีเล่นได้ตรงนี้';
  place();
  document.body.append(el);
  btn.classList.add('pointed');
  const tap = () => { if (Date.now() - born > 2500) tipOff(); }, born = Date.now();
  addEventListener('resize', place);
  addEventListener('pointerup', tap);
  const t = setTimeout(() => tipOff(), 9000);
  tipOff = () => { clearTimeout(t); removeEventListener('resize', place); removeEventListener('pointerup', tap); btn.classList.remove('pointed'); el.remove(); tipOff = () => {}; };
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
let last = null, live = false; // last = {v, r บันทึก, seen เวลาที่หน้าสรุปขึ้น}
/** จดผลทันทีที่เกมจบ และเมื่อรอบใหม่เริ่มก่อนได้ดูหน้าสรุป ให้มีปุ่มกลับไปดูได้ */
function logGame(v) {
  if (v.phase !== 'over') {
    const missed = last && (last.r.win ? Date.now() - (last.seen || Date.now()) < 6e4 : !last.seen || Date.now() - last.seen < 2500);
    if (last && missed) lastPill(last.r);
    last = null; live = true;
    return;
  }
  if (last) { last.v = v; return; }
  last = { v, r: remember(makeRecord(G, { mode: lobby?.mode, ...v }, G.result(v), lobby?.members), live) };
  live = false;
}
function lastPill(r) {
  $('.last-pill')?.remove();
  const b = document.createElement('button');
  b.className = 'last-pill'; b.innerHTML = `${icon('trophy')}<span>${r.win ? 'คุณชนะรอบที่แล้ว!' : 'ผลรอบที่แล้ว'} <u>ดูรูป</u></span>`;
  b.onclick = () => { b.remove(); photo(r); };
  document.body.append(b);
  setTimeout(() => b.remove(), 12000);
}
async function drawShot(r) {
  const box = $('#modal .shot');
  if (!box) return null;
  const c = await poster(r, GAMES[r.g]?.cat);
  const img = new Image();
  img.alt = `${r.win ? 'คุณชนะ' : 'ผู้ชนะ'} ${r.head} เกม ${r.n}`;
  img.src = c.toDataURL('image/png');
  if (box.isConnected) box.replaceChildren(img);
  return c;
}
async function photo(r) {
  if (!r) return;
  const wait = modal(`<div class="shot big"></div><p class="note">กดเซฟ หรือกดค้างที่รูปก็ได้</p><div class="row stick"><button class="btn paper" data-v="">กลับ</button><button class="btn gold" id="save-shot">${icon('save')}เซฟรูป</button></div>`, { cls: 'photo' });
  const c = drawShot(r);
  $('#save-shot').onclick = async () => { const k = await c; if (k && await savePoster(k, r)) toast('เก็บรูปแล้ว'); };
  await wait;
}
async function history(only = false) {
  const all = records(), l = only ? all.filter(r => r.win) : all, s = tally(all);
  const a = await modal(`<h2>ประวัติการเล่น</h2>${all.length ? `<div class="tally"><p><b>${s.played}</b>เล่น</p><p><b>${s.won}</b>ชนะ</p>${s.top ? `<p class="top"><b>${esc(s.top)}</b>ชนะบ่อยสุด</p>` : ''}</div>
    <div class="row slim"><button class="chip" data-v="all" aria-pressed="${!only}">ทั้งหมด</button><button class="chip" data-v="won" aria-pressed="${only}">ที่คุณชนะ</button></div>
    <ol class="log">${l.map(r => `<li><button data-v="r${all.indexOf(r)}" class="${r.win ? 'win' : ''}">${icon(r.win ? 'crown' : 'flag')}<span><b>${esc(r.n)}</b><small>${r.win ? 'คุณชนะ' + (r.head === r.rows.find(k => k[4])?.[0] ? '' : ' · ' + esc(r.head)) : esc(r.head) + (r.rows.filter(k => k[3]).length === 1 ? ' ชนะ' : '')}</small></span><time>${when(r.t)}</time></button></li>`).join('') || '<li class="none">ยังไม่มีรอบที่ชนะ รอบหน้าเอาใหม่</li>'}</ol>` : '<p>ยังไม่มีประวัติ เล่นจบสักรอบแล้วกลับมาดูได้เลย</p>'}
    <p class="note">เก็บไว้ในเครื่องนี้เท่านั้น ล่าสุด 80 รอบ</p><div class="row stick">${all.length ? '<button class="btn paper" data-v="clear">ล้างประวัติ</button>' : ''}<button class="btn gold" data-v="">ปิด</button></div>`, { cls: 'history' });
  if (a === 'all' || a === 'won') return history(a === 'won');
  if (a?.[0] === 'r') { await photo(all[+a.slice(1)]); return history(only); }
  if (a === 'clear') { if (await modal('<h2>ล้างประวัติทั้งหมด?</h2><p>ลบแล้วเอากลับมาไม่ได้</p><div class="row"><button class="btn paper" data-v="">ไม่ลบ</button><button class="btn red" data-v="1">ลบเลย</button></div>')) clearRecords(); return history(); }
}
/** ท้ายหน้าสรุป: เล่นเกมเดิมต่อ หรือเลือกเกมที่เหมาะกับคนในห้องตอนนี้ (เพื่อนโหวตได้ เจ้าของห้องเป็นคนเริ่ม) */
function paintNext() {
  const box = $('#next');
  if (!box || !lobby) return;
  const { members, you } = lobby, host = room?.isHost, n = members.length, inside = new Set(table?.v?.players.map(p => p.id)), fresh = members.filter(m => !inside.has(m.id)), mine = members.find(m => m.id === you)?.want;
  const base = nextUp(n, members.reduce((s, m) => s + m.wins, 1)), voted = [...new Set(members.map(m => m.want).filter(w => GAMES[w] && w !== G.id && !base.some(g => g.id === w)))].map(w => GAMES[w]);
  const card = g => { const who = members.filter(m => m.want === g.id); return `<button class="nx ${g.tone ? `t-${g.tone}` : ''}" data-next="${g.id}" ${host ? '' : `aria-pressed="${mine === g.id}"`}><span class="mini">${g.art.map((c, i) => `<i style="--i:${i - (g.art.length - 1) / 2}">${c}</i>`).join('')}</span><b>${g.id === G.id ? 'เกมเดิม' : g.name}</b><small>${g.id === G.id ? g.name : `${people(g)}`}</small>${who.length ? `<em title="${esc(who.map(m => m.name).join(', '))}">${who.length}</em>` : ''}</button>`; };
  const html = `<h3>เล่นอะไรต่อดี <small>${host ? 'แตะเพื่อเลือก' : 'แตะเพื่อโหวต'}</small></h3>${fresh.length ? `<p>${fresh.slice(0, 3).map(m => `<b>${esc(m.name)}</b>`).join(', ')}${fresh.length > 3 ? ` และอีก ${fresh.length - 3} คน` : ''} ได้ลงเล่นรอบหน้าด้วย รวมเป็น ${n} คน</p>` : ''}<div class="nxs">${[G, ...base, ...voted].map(card).join('')}</div>`;
  if (box.dataset.key !== html) { box.dataset.key = html; box.innerHTML = html; }
}
async function onOver() {
  const { v } = table;
  if (!v || v.phase !== 'over') return;
  const rec = last?.v === v ? last.r : null, iWon = !!rec?.win;
  if (last) last.seen = Date.now();
  const wins = id => lobby?.members.find(m => m.id === id)?.wins || 0, x = G.result(v);
  if (iWon && last.party !== v) { last.party = v; table.celebrate?.(); }
  const html = `${iWon ? '<div class="shot"></div><h2 class="sr">' : `<div class="win-card">${x.art}</div><h2>`}${x.title}</h2>
    <div class="row slim"><button class="btn paper sm" data-v="photo">${icon('save')}เก็บรูปผู้ชนะ</button><button class="btn paper sm" data-v="history">${icon('trophy')}ประวัติ</button></div>
    <ol class="rank ${x.team ? 'team' : ''}">${x.rows.map(([id, name, what, win]) => `<li class="${id === v.you ? 'you' : ''} ${win ? 'win' : ''}"><b>${esc(name)}${realTag(lobby?.members.find(m => m.id === id))}</b><span>${what}</span><small>ชนะ ${wins(id)}</small></li>`).join('')}</ol>
    <section id="next"></section>
    ${room?.isHost ? '<div class="row stick"><button class="btn paper" data-v="lobby">ล็อบบี้</button><button class="btn paper" data-v="other">เกมอื่น</button><button class="btn gold" data-v="again">เล่นอีกรอบ</button></div>' : '<div class="row stick"><p>รอเจ้าของห้องเริ่มเกมต่อไป</p><button class="btn paper" data-do="leave">ออกจากห้อง</button></div>'}`;
  const wait = modal(html, { cls: 'result', lock: true });
  paintNext();
  if (iWon) drawShot(rec);
  const a = await wait;
  if (a === 'photo' || a === 'history') { await (a === 'photo' ? photo(rec) : history()); return onOver(); } // ดูเสร็จกลับมาหน้าสรุปเดิม
  if (a === 'again') room?.start();
  else if (a === 'lobby') room?.toLobby();
  else if (a === 'other' || a?.startsWith('go:')) {
    const id = a === 'other' ? await chooseGame() : a.slice(3);
    if (!id) return onOver();
    if (!room?.isHost || room.playing) return;
    room.toLobby();
    room.setGame(id, local.get('rtb.mode.' + id));
  }
}

// ---------- ปุ่มทั้งหมด ----------
const DO = {
  home: goHome, create, solo, rename, history: () => history(), leave, invite, rules, start,
  intro: () => openGame(G.id),
  ready: () => show('menu'),
  read: () => askReady(true),
  swap: swapGame,
  hop: hopSheet,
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
    ${ppl.length ? `<ul>${ppl.map(m => `<li data-id="${m.id}"><i class="mic-tag">${icon('mic')}</i><b>${esc(m.name)}${realTag(m)}</b><button class="btn paper sm" data-quiet="${m.id}">${voice.isQuiet(m.id) ? 'ฟังต่อ' : 'ไม่ฟัง'}</button>${room?.isHost ? `<button class="btn paper sm" data-hush="${m.id}">ปิดไมค์</button>` : ''}</li>`).join('')}</ul>${room?.isHost && ppl.length > 1 ? '<button class="btn paper sm" data-do="hushall">ปิดไมค์ทุกคน</button>' : ''}` : '<p class="note">ยังไม่มีเพื่อนเปิดไมค์</p>'}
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
  else if (d.game && shelfHere) closeModal(d.game);
  else if (d.next) { sfx('tap'); if (room?.isHost) closeModal(d.next === G.id ? 'again' : 'go:' + d.next); else room?.want?.(d.next); }
  else if (d.game) { if (needName()) { if (codeFromURL() && !room) join(codeFromURL()); else openGame(d.game); } } else if (d.modePick) pickMode(d.modePick);
  else if (d.cat !== undefined || d.heads !== undefined) { Object.assign(pick, d.cat !== undefined ? { cat: d.cat } : { heads: d.heads }); sfx('tap'); paintShelf(shelfHere); }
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
  if (justUpdated()) toast('อัปเดตเว็บเป็นรุ่นล่าสุดแล้ว');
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
    if (nameInput.value && session.get('rtb.joined') === code) join(code, true);
    else { nameInput.focus(); toast(`เพื่อนชวนเข้าห้อง ${code} ใส่ชื่อแล้วกดเลือกเกม`); }
  }
})();

// ---------- เว็บมีรุ่นใหม่ ----------
if (!onClaude()) watchUpdate(() => {
  const scr = document.body.dataset.screen, box = $('#modal'), at = document.activeElement;
  if (busy || at?.matches?.('input') && at.value) return 'wait';
  if (scr === 'table') { // กำลังเล่นไม่แตะ รอจบรอบและได้ดูหน้าสรุปก่อน แล้วกลับมาหน้าสรุปเดิม
    if (table?.v?.phase !== 'over' || !box.open || !box.classList.contains('result') || !last?.seen || Date.now() - last.seen < 8000) return 'wait';
  } else if (box.open) return 'wait';
  return voice.on ? 'ask' : 'go';
}, () => {
  const b = document.createElement('button');
  b.className = 'last-pill'; b.innerHTML = '<span>เว็บมีรุ่นใหม่ <u>แตะเพื่ออัปเดต</u></span>';
  b.onclick = reloadNow;
  document.body.append(b);
});
window.RTB_READY = true;
