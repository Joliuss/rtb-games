// หน้าตาของ RTB บันไดงู บนชั้นเกม เมนู ล็อบบี้ และหน้าวิธีเล่น
import { esc } from '../ui.js';
import { SnakeTable } from './table.js';
import { svg, INK } from '../party/art.js';
import { CARDS, GAIN, GOAL, MAX } from './engine.js';
import { SIGNS, at, cardPic, crop, die, face, mark, stand } from './art.js';

const raw = s => s.replace(/<\/?svg[^>]*>/g, ''), put = (x, y, k, s) => `<g transform="translate(${x} ${y}) scale(${k})">${raw(s)}</g>`;
const scene = body => `<svg class="bt" viewBox="0 0 150 100" aria-hidden="true">${body}</svg>`;
const MAP = { 44: 'quiz', 46: 'gift', 57: 'quiz', 20: 'quiz', 13: 'gift', 9: 'quiz', 37: 'quiz', 74: 'gift' };
const view = (x, y, w, men) => crop(0, MAP, x, y, w, w / 1.5, men.map(([n, i]) => stand(n, face(i))).join(''));
const main = [view(0.1, 4.05, 6.6, [[57, 1], [42, 0], [36, 3]])];
const winner = i => svg(`<g transform="translate(8 20) scale(.8)">${face(i)}</g><path d="M22 26l-6-22 18 12L50 0l16 16L84 4l-6 22z" fill="#f2a916" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`);
/** นาทีโดยประมาณจากการจำลอง: [คงที่, ต่อคน] */
const TIME = { all: [4, 0.15], turn: [3.4, 0.95], classic: [3.6, 0.95], two: [2.8, 0.72] };

export default {
  id: 'snakes', name: 'RTB บันไดงู', logo: 'บันไดงู', cat: 'board', skin: 'snake', tone: 'forest', Table: SnakeTable, art: main,
  min: 2, max: MAX, best: '3–10', room: 30, soloBots: 5,
  text: 'ทอยพร้อมกันทั้งวง ตอบคำถาม แกล้งเพื่อน หนีงูไปให้ถึงประตูเมืองเมฆ', lead: 'ทอยเต๋าขึ้นบันไดหนีงู ระหว่างทางมีคำถาม พัซเซิล กล่องของขวัญ และการดวล เล่นพร้อมกันได้ถึง 10 คน',
  modes: {
    party: { name: 'ผจญภัย', text: 'ทุกคนทอยพร้อมกัน มีคำถาม การ์ดแกล้งกัน และดวล', points: ['ไม่ต้องรอตา 10 คนก็จบราว 6 นาที', 'ตอบคำถามพร้อมกันทั้งวง'], art: main },
    classic: { name: 'ต้นตำรับ', text: 'ผลัดกันทอย มีแค่บันไดกับงู', points: ['ได้ 6 ทอยอีกครั้ง', 'ต้องถึง 100 พอดี'], art: [view(4.5, 0.2, 5.8, [[73, 2], [97, 4]])] },
  },
  options: mode => (mode === 'classic' ? [['dice', 'ใช้เต๋า', [[1, 'ลูกเดียว'], [2, 'สองลูก']]]] : [
    ['flow', 'ทอยแบบ', [['all', 'พร้อมกัน'], ['turn', 'ผลัดกัน']]],
    ['topic', 'คำถาม', [['mix', 'ผสมทุกแบบ'], ['know', 'ความรู้'], ['puzzle', 'พัซเซิล']]],
    ['timer', 'เวลาตอบ', [[10, '10 วิ'], [15, '15 วิ'], [25, '25 วิ']]],
    ['bot', 'บอทตอบ', [['easy', 'มั่วบ้าง'], ['mid', 'พอได้'], ['hard', 'เก่ง']]],
  ]),
  lobby(l) {
    const n = Math.min(MAX, Math.max(2, l.members.length)), classic = l.mode === 'classic', [a, b] = TIME[classic ? (l.opts.dice === 2 ? 'two' : 'classic') : l.opts.flow === 'turn' ? 'turn' : 'all'], m = a + b * n;
    return `<p class="bd-note">${n} คนใช้เวลาราว ${Math.max(2, Math.round(m * 0.6))}–${Math.ceil(m * 1.35)} นาที${n > 5 && (classic || l.opts.flow === 'turn') ? ` ${classic ? 'ถ้าไม่อยากรอตานาน เลือกโหมดผจญภัย' : 'ถ้าอยากให้ไวขึ้นเลือกทอยพร้อมกัน'}` : ''}${l.members.length > MAX ? ` เล่นทีละ ${MAX} คน ที่เหลือดูสดแล้วผลัดกันลง` : ''}</p>`;
  },
  steps: [
    { h: 'ทอยเต๋า แล้วเดินตามแต้ม', p: 'หยุดที่ตีนบันไดได้ขึ้นลัด หยุดที่หัวงูต้องไหลลงไปที่หาง', pic: [view(0.1, 6.2, 5.4, [[22, 1], [39, 0]])] },
    { h: 'ตกช่องคำถาม ลุ้นเดินต่อ', p: `ทุกคนได้ตอบข้อเดียวกัน คนที่ตกช่องนี้ตอบถูกเดินหน้า ${GAIN.right} ผิดถอย ${GAIN.wrong} คนอื่นตอบถูกได้เดินฟรี ${GAIN.bystand} ช่อง ใครไวสุดได้เพิ่มอีก ${GAIN.fast}`, pic: [scene(put(44, 16, 0.62, mark) + put(6, 56, 0.34, svg(face(0))) + put(110, 56, 0.34, svg(face(1))))] },
    { h: 'เปิดกล่อง เก็บการ์ดไว้แกล้งเพื่อน', p: 'ถือได้ 2 ใบ แตะการ์ดก่อนทอยเพื่อใช้ เช่น ตะขอดึงเพื่อนถอย 5 ช่อง หรือสลับที่กับคนข้างหน้า', pic: [scene(put(8, 26, 0.44, cardPic('hook')) + put(54, 14, 0.44, cardPic('gold')) + put(98, 30, 0.44, cardPic('swap')))] },
    { h: 'ยืนช่องเดียวกัน ต้องดวล', p: `ออกค้อน กระดาษ กรรไกรพร้อมกัน คนแพ้ถอย ${GAIN.duel} ช่อง สิบช่องแรกยังไม่มีดวล`, pic: [scene(put(8, 40, 0.42, svg(face(0))) + put(100, 40, 0.42, svg(face(2))) + put(36, 6, 0.36, SIGNS[0][1]) + put(78, 6, 0.36, SIGNS[2][1]))] },
    { h: 'ถึงประตูแล้ว ตอบถูกจึงชนะ', p: `เดินเกิน 100 ได้ ไม่ต้องพอดี แต่ต้องตอบคำถามหน้าประตูให้ถูก ตอบผิดถอย ${GAIN.gate} ช่องแล้วลองใหม่`, pic: [view(0.1, 0.15, 4.2, [[100, 3], [98, 1]])] },
  ],
  more: (mode = 'party') => `${mode === 'classic' ? '' : `<h3>การ์ดในกล่อง</h3><ul class="sn-list">${Object.entries(CARDS).map(([k, [n, t]]) => `<li>${cardPic(k)}<span><b>${n}</b> ${t}</span></li>`).join('')}</ul><p>คนรั้งท้ายมีลุ้นได้ตะขอกับสลับที่มากกว่าคนนำ ถ้าถือครบ 2 ใบแล้วเปิดกล่องอีก ใบเก่าสุดจะหายไป</p>`}
    <h3>โหมดต้นตำรับ</h3><p>ผลัดกันทอยทีละคน ไม่มีคำถาม การ์ด หรือดวล ได้ 6 ทอยอีกครั้ง (ถ้าใช้สองลูกต้องได้แต้มคู่) และต้องถึง 100 พอดี ถ้าแต้มเกินจะเดินถอยกลับ</p>
    <h3>กระดานเปลี่ยนทุกเกม</h3><p>งูกับบันไดมี 3 แบบ ส่วนช่องคำถามกับกล่องสุ่มวางใหม่ทุกครั้ง</p>
    <h3>เล่นกันหลายคน</h3><p>ลงเล่นพร้อมกันได้ 2–${MAX} คน ห้องละไม่เกิน 30 คน คนที่เกินได้ดูสดแล้วผลัดกันลง คนที่เข้ามากลางเกมดูได้ทุกอย่างและได้เล่นรอบหน้า</p>`,
  result(v) {
    const w = v.players.findIndex(p => p.id === v.winner), order = v.players.map((_, i) => i).sort((a, b) => (b === w) - (a === w) || v.players[b].pos - v.players[a].pos), best = Math.max(...v.players.map(p => p.ok));
    return {
      art: winner(Math.max(0, w)), title: v.winner === v.you ? 'คุณเข้าเส้นชัย!' : `${esc(v.players[w]?.name ?? '')} เข้าเส้นชัย`,
      rows: order.map(i => { const p = v.players[i]; return [p.id, p.name, `${i === w ? 'เข้าเส้นชัย' : p.pos === GOAL ? 'ถึงประตู' : `ช่อง ${p.pos}`}${v.mode === 'party' && best ? ` · ตอบถูก ${p.ok}` : ''}`, i === w]; }),
    };
  },
};
