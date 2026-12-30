// หน้าตาของ RTB เศรษฐี บนชั้นเกม เมนู ล็อบบี้ และหน้าวิธีเล่น
import { esc } from '../ui.js';
import { RichTable } from './table.js';
import { svg, INK, PAPER } from '../party/art.js';
import { SPOTS, MAX, wealth } from './engine.js';
import { BANDS, HOUSE, TOWER, bill, cardArt, coin, die, face, icon, mini, token } from './art.js';

const raw = s => s.replace(/<\/?svg[^>]*>/g, ''), put = (x, y, k, s) => `<g transform="translate(${x} ${y}) scale(${k})">${raw(s)}</g>`;
const scene = body => `<svg class="bt" viewBox="0 0 150 100" aria-hidden="true">${body}</svg>`;
const tile = (i, x, y, k = 1, own = '', lv = 0) => { const s = SPOTS[i]; return `<g transform="translate(${x} ${y}) scale(${k})"><rect width="40" height="46" rx="6" fill="${PAPER}" stroke="${INK}" stroke-width="2"/>${s.t === 'land' ? `<path d="M1 11V7a6 6 0 0 1 6-6h26a6 6 0 0 1 6 6v4z" fill="${BANDS[s.g]}"/>` : ''}<g transform="translate(9 13) scale(.22)">${icon(i)}</g><path d="M1 36h38v3a6 6 0 0 1-6 6H7a6 6 0 0 1-6-6z" fill="${own || '#ecdcb8'}"/>${Array.from({ length: lv === 3 ? 1 : lv }, (_, n) => put(lv === 3 ? 13 : 7 + n * 14, -8, 0.15, lv === 3 ? TOWER : HOUSE)).join('')}</g>`; };
const board = mini();
const art = [board];
const winner = i => svg(`<g transform="translate(8 20) scale(.8)">${face(i)}</g><path d="M22 26l-6-22 18 12L50 0l16 16L84 4l-6 22z" fill="#f2a916" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`);
const MIN = { rush: [0.33, 0.012], turns: [0.05, 0.22] }; // นาทีต่อรอบโดยประมาณ: คงที่ + ต่อคน

export default {
  id: 'rich', name: 'RTB เศรษฐี', logo: 'เศรษฐี', cat: 'board', skin: 'rich', tone: 'forest', Table: RichTable, art,
  min: 2, max: MAX, best: '4–10', room: 30, soloBots: 5,
  text: 'ทอยเต๋า กว้านซื้อที่ทั่วไทย สร้างตึก เก็บค่าเช่าให้เพื่อนหมดตัว', lead: 'ทอยเต๋า กว้านซื้อที่ทั่วไทย สร้างตึก แล้วเก็บค่าเช่าให้เพื่อนหมดตัว เล่นพร้อมกันได้ถึง 10 คน',
  modes: {
    rush: { name: 'ทอยพร้อมกัน', text: 'ทุกคนทอยและตัดสินใจพร้อมกันทุกรอบ ไม่ต้องรอตา', points: ['เหมาะกับ 4–10 คน', 'ชนกันที่ช่องเดียว ต้องสู้ราคา'], art: [scene(put(20, 32, 0.4, die(5)) + put(64, 18, 0.4, die(6)) + put(84, 56, 0.36, die(3)) + put(4, 4, 0.26, token(0)) + put(116, 8, 0.26, token(1)) + put(42, 74, 0.24, token(2)) + put(122, 66, 0.26, token(3)))] },
    turns: { name: 'ผลัดกันทอย', text: 'เล่นทีละคนแบบดั้งเดิม', points: ['เหมาะกับ 2–5 คน', 'แต้มคู่ได้ทอยอีกครั้ง'], art: [scene(put(34, 30, 0.42, die(4)) + put(80, 34, 0.42, die(4)) + put(58, 0, 0.3, token(4)))] },
  },
  options: () => [
    ['rounds', 'เล่นกี่รอบ', [[10, '10'], [15, '15'], [20, '20'], [0, 'จนเหลือคนเดียว']]],
    ['timer', 'เวลาตัดสินใจ', [[10, '10 วิ'], [15, '15 วิ'], [25, '25 วิ']]],
    ['bot', 'ฝีมือบอท', [['easy', 'ง่าย'], ['mid', 'กลาง'], ['hard', 'ยาก']]],
  ],
  lobby(l) {
    const n = Math.min(MAX, Math.max(2, l.members.length)), [a, b] = MIN[l.mode] || MIN.rush, r = l.opts.rounds || (l.mode === 'rush' ? 28 + n * 1.5 : 18 + n * 2.5), m = Math.max(3, Math.round(r * (a + b * n)));
    return `<p class="bd-note">${n} คนใช้เวลาราว ${m}–${Math.ceil(m * 1.7)} นาที${l.mode === 'turns' && n > 5 ? ' ถ้าอยากให้ไวขึ้นเลือก "ทอยพร้อมกัน"' : ''}${l.members.length > MAX ? ` เล่นทีละ ${MAX} คน ที่เหลือดูสดแล้วผลัดกันลง` : ''}</p>`;
  },
  steps: [
    { h: 'ทอยเต๋าเดินรอบกระดาน', p: 'เริ่มด้วยเงิน 1,500 ผ่านจุดเริ่มต้นได้อีก 200', pic: [board] },
    { h: 'ตกที่ว่าง ซื้อได้เลย', p: 'จะซื้อที่เปล่าหรือซื้อพร้อมสร้างบ้านก็ได้ ถ้าหลายคนตกช่องเดียวกัน ใครให้ราคาสูงสุดได้ไป', pic: [scene(tile(16 + 1, 18, 34, 1.15) + tile(18, 72, 34, 1.15, '#e8432f', 2) + put(116, 12, 0.3, token(0)))] },
    { h: 'ตกที่คนอื่น จ่ายค่าเช่า', p: 'ยิ่งสร้างสูงค่าเช่ายิ่งแพง จ่ายแล้วจะขอซื้อต่อที่ 1.5 เท่าก็ได้ ยกเว้นตึกสูงที่ซื้อต่อไม่ได้', pic: [scene(tile(31, 14, 36, 1.15, '#2a68dc', 3) + put(72, 44, 0.3, bill) + put(84, 58, 0.3, bill) + put(114, 36, 0.32, token(0)))] },
    { h: 'ครบย่าน ค่าเช่าคูณ 2', p: 'ที่สีเดียวกันครบทุกช่องคือครบย่าน ส่วนท่ารถ รถไฟ ท่าเรือ สนามบิน ยิ่งถือหลายสายยิ่งแพง', pic: [scene(tile(25, 8, 34, 1, '#149c68', 1) + tile(26, 54, 34, 1, '#149c68', 2) + tile(28, 100, 34, 1, '#149c68'))] },
    { h: 'ลุ้นการ์ดโชคและกองกลาง', p: 'ภาษีกับค่าปรับเข้ากองกลาง ใครตกช่องเทศกาลได้ไปทั้งหมด ระวังช่องเรือแตก ติดเกาะ 2 ตา', pic: [scene(put(12, 20, 0.52, cardArt('lotto')) + put(74, 14, 0.36, coin) + put(100, 40, 0.42, cardArt('storm')))] },
    { h: 'รวยสุดเมื่อครบรอบคือผู้ชนะ', p: 'นับเงินสดรวมมูลค่าที่ดินและบ้าน หักหนี้ ค่าเช่าทุกที่แพงขึ้นเรื่อยๆ ยิ่งท้ายยิ่งเดือด', pic: [scene(put(44, 8, 0.62, winner(3)) + put(8, 52, 0.36, bill) + put(108, 52, 0.36, coin))] },
  ],
  more: () => `<h3>เงินไม่พอจ่าย</h3><p>เกมจะขายที่ดินคืนธนาคารให้เองที่ 60% ของมูลค่า โดยเลือกแปลงเล็กสุดที่พอจ่าย ถ้ายังไม่พอถือว่าล้มละลาย แบบจำกัดรอบจะได้กู้ 500 มาเล่นต่อแล้วหักหนี้ตอนจบ แบบ "จนเหลือคนเดียว" จะออกจากเกมเลย</p>
    <h3>ติดเกาะร้าง</h3><p>ติดได้ไม่เกิน 2 ตา ทอยได้แต้มคู่ออกทันที หรือจ่าย 100 เพื่อออกก่อนทอย</p>
    <h3>ทอยได้แต้มคู่</h3><p>โหมดทอยพร้อมกันได้โบนัส 50 โหมดผลัดกันทอยได้ทอยอีกครั้ง แต่ถ้าได้แต้มคู่ 3 ครั้งติดจะไปติดเกาะ</p>
    <h3>ค่าเช่าแพงขึ้น</h3><p>ทุก 5 รอบ ค่าเช่าทุกที่เพิ่ม 25% แบบจนเหลือคนเดียวเพิ่ม 50% ทุก 4 รอบ และเงินผ่านจุดเริ่มต้นจะลดลงเรื่อยๆ</p>
    <h3>ดูข้อมูลระหว่างเล่น</h3><p>แตะช่องไหนก็ได้เพื่อดูตารางค่าเช่า แตะชื่อเพื่อนเพื่อดูที่ดินทั้งหมดของคนนั้น คนที่เข้ามากลางเกมดูได้ทุกอย่างและได้ลงเล่นรอบหน้า</p>`,
  result(v) {
    const nets = v.players.map((p, i) => wealth(p, v.land, i)), order = v.players.map((_, i) => i).sort((a, b) => v.players[a].out - v.players[b].out || (v.players[a].place || 0) - (v.players[b].place || 0) || nets[b] - nets[a]), win = v.winners || [], w = v.players.findIndex(p => p.id === win[0]);
    return {
      art: winner(Math.max(0, w)), title: win.length > 1 ? 'รวยเท่ากัน' : win[0] === v.you ? 'คุณคือเศรษฐี!' : w < 0 ? 'ไม่มีใครเหลือ' : `${esc(v.players[w].name)} คือเศรษฐี`,
      rows: order.map(i => { const p = v.players[i]; return [p.id, p.name, p.out ? 'ล้มละลาย' : nets[i].toLocaleString('en'), win.includes(p.id)]; }),
    };
  },
};
