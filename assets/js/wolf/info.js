// หน้าตาของแวร์วูฟบนหน้าเลือกเกม ล็อบบี้ (รวมหน้าต่างเลือกตัวละคร) และหน้าวิธีเล่น
import { $, esc, modal } from '../ui.js';
import { BACK } from '../clash/cards.js';
import { sfx } from '../sound.js';
import { ROLES, TEAMS, MIN_PLAYERS, recommend, countRoles, balance, problem } from './roles.js';
import { roleSVG, roleFace } from './art.js';
import { WolfTable } from './table.js';

const c = r => roleSVG(r);
const keys = mode => Object.keys(ROLES).filter(r => r !== 'villager' && (mode !== 'classic' || ROLES[r].base));
const sorted = set => Object.keys(ROLES).filter(r => set[r]).map(r => [r, set[r]]);
const heads = l => l.members.length - (l.opts.mod ? 1 : 0);
const setOf = l => l.opts.roles || (heads(l) >= MIN_PLAYERS ? recommend(heads(l), l.mode) : {});
const full = (set, n) => ({ ...set, villager: Math.max(0, n - countRoles(set)) });

/** เข็มสมดุล เทียบกับชุดแนะนำของจำนวนคนเท่ากัน */
function meter(set, n, mode) {
  const bad = problem(set, n), d = bad ? 0 : balance(set, n) - balance(recommend(n, mode), n), x = Math.max(-1, Math.min(1, d / 14));
  const text = bad || (Math.abs(d) <= 3 ? 'สมดุลดี' : d > 0 ? 'หมู่บ้านได้เปรียบ' : 'หมาป่าได้เปรียบ');
  return `<div class="bal ${bad ? 'bad' : ''}"><span>${text}</span><div><i style="transform:translateX(${x * 50}%)"></i></div><small><span>หมาป่า</span><span>หมู่บ้าน</span></small></div>`;
}
const chips = (set, n) => sorted(full(set, n)).map(([r, k]) => `<li class="t-${ROLES[r].team}"><i>${roleFace(r)}</i>${ROLES[r].name}${k > 1 ? `<b>×${k}</b>` : ''}</li>`).join('');

/** หน้าต่างให้เจ้าของห้องเลือกว่าจะมีตัวละครอะไรบ้าง */
export async function pickRoles(lobby, room) {
  const n = Math.max(MIN_PLAYERS, heads(lobby)), { mode } = lobby;
  let set = { ...(lobby.opts.roles || recommend(n, mode)) }, auto = !lobby.opts.roles;
  const list = keys(mode), row = r => `<li class="t-${ROLES[r].team}" data-r="${r}"><i>${roleFace(r)}</i><p><b>${ROLES[r].name}</b><small>${ROLES[r].text}</small></p><span class="step"><button data-step="-1" aria-label="ลด${ROLES[r].name}">−</button><output></output><button data-step="1" aria-label="เพิ่ม${ROLES[r].name}">+</button></span></li>`;
  const done = modal(`<h2>เลือกตัวละคร</h2><div class="pick-top"><p>ผู้เล่น ${n} คน ที่เหลือเป็นชาวบ้าน <b id="vill"></b> คน</p><button class="btn paper sm" data-auto>จัดให้ตามจำนวนคน</button></div><div id="bal"></div>
    ${['w', 'v', 's'].map(t => { const l = list.filter(r => ROLES[r].team === t); return l.length ? `<h3>${TEAMS[t]}</h3><ul class="pick-roles">${l.map(row).join('')}</ul>` : ''; }).join('')}
    <div class="row stick"><button class="btn paper" data-v="">ยกเลิก</button><button class="btn gold" data-v="1">ใช้ชุดนี้</button></div>`, { cls: 'wide' });
  const box = $('#modal .sheet'), paint = () => {
    for (const li of box.querySelectorAll('[data-r]')) {
      const r = li.dataset.r, k = set[r] || 0;
      li.classList.toggle('on', k > 0);
      li.querySelector('output').textContent = k;
      li.querySelector('[data-step="-1"]').disabled = !k;
      li.querySelector('[data-step="1"]').disabled = k >= ROLES[r].max || countRoles(set) >= n;
    }
    $('#vill').textContent = Math.max(0, n - countRoles(set));
    $('#bal').innerHTML = meter(set, n, mode);
    box.querySelector('[data-v="1"]').disabled = !!problem(set, n);
    box.querySelector('[data-auto]').disabled = auto;
  };
  box.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.auto !== undefined) { set = recommend(n, mode); auto = true; } else if (b.dataset.step) {
      const r = b.closest('[data-r]').dataset.r, was = set[r] || 0;
      let k = was + +b.dataset.step;
      if (r === 'mason' && k === 1) k = was ? 0 : 2; // ต้องมีเป็นคู่
      if (k) set[r] = k; else delete set[r];
      auto = false;
      sfx('tap');
    } else return;
    paint();
  });
  paint();
  if (await done) room.setOpt('roles', auto ? null : set);
}

export default {
  id: 'wolf', name: 'RTB Werewolf', logo: 'WEREWOLF', Table: WolfTable, soloBots: 7,
  cat: 'bluff', min: MIN_PLAYERS, max: 30, best: '8–16',
  text: 'หมาป่าแฝงตัวในหมู่บ้าน คุยในแช⁠ท จับโกหก แล้วโหวตออก',
  art: [c('seer'), c('wolf'), c('jester')],
  modes: {
    extreme: { name: 'Extreme', text: '23 ตัวละคร มีจ่าฝูง ตัวตลก ฆาตกร คนเป่าปี่ และอีกเพียบ', points: ['หักมุมทุกคืน', 'เหมาะกับ 8 คนขึ้นไป'], art: [c('killer'), c('alpha'), c('piper')] },
    classic: { name: 'Classic', text: 'ตัวละครพื้นฐาน เข้าใจง่าย เหมาะกับรอบแรก', points: ['7 ตัวละคร', 'หมู่บ้านปะทะหมาป่า'], art: [c('doctor'), c('wolf'), c('witch')] },
  },
  /** ข้อความเมื่อพูดไมค์ไม่ได้ตอนนี้ */
  hush: v => {
    if (v.isMod || v.phase === 'over') return '';
    if (v.phase === 'night' || v.phase === 'witch') return 'กลางคืนต้องเงียบ ไมค์พักไว้จนเช้า';
    return !v.me ? 'ผู้ชมพูดไม่ได้จนจบรอบ' : !v.me.alive ? 'คุณตายแล้ว ไมค์พักไว้จนจบรอบ' : v.me.mute ? 'วันนี้คุณถูกปิดปาก ไมค์พักไว้' : '';
  },
  options: () => [
    ['mod', 'เจ้าของห้อง', [[false, 'ร่วมเล่น'], [true, 'เป็นกรรมการ']]],
    ['talk', 'เวลาคุยกัน', [[60, '1 นาที'], [120, '2 นาที'], [240, '4 นาที']]],
    ['night', 'เวลากลางคืน', [[30, '30 วิ'], [45, '45 วิ'], [75, '75 วิ']]],
    ['calm', 'คืนแรก', [[true, 'ยังไม่ล่า'], [false, 'ล่าเลย']]],
    ['open', 'ไพ่คนตาย', [[true, 'เปิดให้ดู'], [false, 'ปิดไว้']]],
  ],
  lobby(l, isHost) {
    const n = heads(l), set = setOf(l), bad = problem(set, n);
    return `<section class="cast"><div class="cast-h"><h2>ตัวละครรอบนี้</h2>${isHost ? '<button class="btn paper sm" data-lobby="roles">เลือกตัวละคร</button>' : ''}</div>
      <p>${l.opts.mod ? 'เจ้าของห้องเป็นกรรมการ เห็นทุกบทบาทแต่ไม่ได้เล่น · ' : ''}${l.opts.roles ? 'เจ้าของห้องเลือกเอง' : 'จัดให้อัตโนมัติตามจำนวนคน'}</p>
      ${bad ? `<p class="warn">${bad}</p>` : `<ul>${chips(set, n)}</ul>${meter(set, n, l.mode)}`}</section>`;
  },
  onLobby(what, l, room) { if (what === 'roles') pickRoles(l, room); },
  block: l => problem(setOf(l), heads(l)),

  lead: 'หมู่บ้านต้องหาหมาป่าให้เจอ ก่อนที่หมาป่าจะกินจนหมด',
  steps: [
    { h: 'ดูไพ่ของคุณ', p: 'ทุกคนได้ไพ่บทบาทคนละใบ ห้ามบอกใคร แตะเพื่อเปิดและปิด', pic: [BACK, c('seer')] },
    { h: 'กลางคืน', p: 'แตะชื่อเพื่อใช้พลังของคุณ หมาป่าเห็นกันเอง เลือกเหยื่อ และคุยกับฝูงได้ที่แท็บช่องลับในแช⁠ท คนอื่นไม่เห็น ชาวบ้านก็มีให้กดเหมือนกัน จะได้ดูไม่ออก', pic: [c('wolf'), c('doctor')] },
    { h: 'กลางวัน พิมพ์คุยกัน', p: 'ดูว่าใครตาย แล้วพิมพ์ในแช⁠ท ถามกัน จับพิรุธ จะโกหกว่าเป็นใครก็ได้', pic: [c('villager'), c('hunter')] },
    { h: 'โหวตออก 1 คน', p: 'คนที่ถูกโหวตมากสุดออกจากเกม ถ้าเสมอไม่มีใครออก แล้วเข้าสู่คืนต่อไป', pic: [c('jester'), BACK] },
  ],
  more: mode => `<h3>ใครชนะ</h3><p>หมู่บ้านชนะเมื่อหมาป่าหมด หมาป่าชนะเมื่อมีจำนวนเท่ากับคนที่เหลือ${mode === 'classic' ? '' : ' ส่วนตัวละครที่เล่นคนเดียวมีเงื่อนไขของตัวเอง'} คนที่ตายแล้วยังชนะไปกับฝั่งของตัวเองได้</p>
    ${['v', 'w', 's'].map(t => { const l = Object.keys(ROLES).filter(r => ROLES[r].team === t && (mode !== 'classic' || ROLES[r].base || r === 'villager')); return l.length ? `<h3>${TEAMS[t]}</h3><ul class="g-list roles">${l.map(r => `<li><span>${roleSVG(r)}</span><p><b>${ROLES[r].name}</b><br>${ROLES[r].text}</p></li>`).join('')}</ul>` : ''; }).join('')}
    <h3>ชุดแนะนำตามจำนวนคน</h3><ol class="g-rank sets">${[6, 8, 10, 12, 16, 20, 30].map(n => `<li><em>${n} คน</em><p>${sorted(full(recommend(n, mode || 'extreme'), n)).map(([r, k]) => ROLES[r].name + (k > 1 ? ` ×${k}` : '')).join(', ')}</p></li>`).join('')}</ol>
    <h3>กรรมการ</h3><p>เจ้าของห้องเลือกเป็นกรรมการได้ในล็อบบี้ จะเห็นทุกบทบาท พูดกับทุกคนได้ และกดข้ามช่วง เพิ่มเวลา หรือหยุดเวลาได้ แต่ไม่ได้ร่วมเล่น</p>
    <p class="g-note">กติกาแวร์วูฟมีหลายแบบ ที่นี่คือแบบของ RTB GAMES เช่น แม่มดใช้ยาทั้งสองขวดคืนเดียวกันได้ และคืนแรกหมาป่ายังไม่ล่า (ปรับได้)</p>`,

  result(v) {
    const T = { v: ['หมู่บ้านชนะ', 'villager'], w: ['หมาป่าชนะ', 'wolf'], jester: ['ตัวตลกชนะ!', 'jester'], killer: ['ฆาตกรชนะ', 'killer'], piper: ['คนเป่าปี่ชนะ', 'piper'], love: ['คู่รักชนะ', 'cupid'], none: ['ไม่มีใครรอดสักคน', 'elder'] }[v.win];
    const win = id => v.winners.includes(id);
    return {
      art: roleSVG(T[1]), title: T[0] + (win(v.you) ? ' คุณชนะด้วย' : ''), team: true,
      rows: [...v.players].sort((a, b) => win(b.id) - win(a.id) || b.alive - a.alive).map(p => [p.id, p.name, ROLES[p.role].name + (p.now ? ' → หมาป่า' : ''), win(p.id)]),
    };
  },
};
