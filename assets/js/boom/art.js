// ภาพทั้งหมดของแมวบึ้ม วาดเองเป็น SVG: หัวแมวหนึ่งแบบ เปลี่ยนสี ลาย ตา ปาก และของประกอบ (คืนค่าเป็นข้อความ ไม่แตะ DOM)
import { INK, PAPER } from '../board/geo.js';
import { KINDS } from './engine.js';

const R = '#e8432f', Y = '#f2a916', G = '#149c68', B = '#2a68dc', P = '#e66fa8', V = '#7b5bd6', W = '#fffaf0', C = '#58c4dd';
const o = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
const f = (d, c) => `<path d="${d}" fill="${c}" ${o}/>`, l = (d, c = INK, w = 4) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`, c = (x, y, r, k) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${k}" ${o}/>`, dot = (x, y, r = 4, k = INK) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${k}"/>`;
const g = (t, s) => `<g transform="${t}">${s}</g>`;

const HEAD = 'M50 25c5 0 9 .6 13 1.8L79 11c3-2 6-.6 6 3l1 25c4 6 6 13 6 20 0 21-18 33-42 33S8 80 8 59c0-7 2-14 6-20l1-25c0-3.6 3-5 6-3l16 15.800C41 25.6 45 25 50 25z';
const EYE = {
  dot: dot(34, 54, 5.5) + dot(66, 54, 5.5) + dot(36, 52, 1.8, '#fff') + dot(68, 52, 1.8, '#fff'),
  big: c(33, 53, 11, '#fff') + c(67, 53, 11, '#fff') + dot(35, 55, 5) + dot(65, 55, 5),
  beg: `<circle cx="33" cy="54" r="12.5" fill="${INK}"/><circle cx="67" cy="54" r="12.5" fill="${INK}"/>` + dot(37, 49, 4.5, '#fff') + dot(71, 49, 4.5, '#fff') + dot(29, 59, 2.5, '#fff') + dot(63, 59, 2.5, '#fff'),
  mad: l('M22 43l19 8M78 43l-19 8', INK, 5) + dot(34, 57, 5.5) + dot(66, 57, 5.5),
  nap: l('M24 55q9 7 18 0M58 55q9 7 18 0', INK, 5),
  joy: l('M24 57q9-11 18 0M58 57q9-11 18 0', INK, 5),
  dizzy: l('M34 54a3 3 0 0 1 5 2 6 6 0 0 1-11 1 9 9 0 0 1 14-9M66 54a3 3 0 0 1 5 2 6 6 0 0 1-11 1 9 9 0 0 1 14-9', INK, 3),
  cool: `<path d="M18 46h64l-3 10q-3 9-13 9t-13-9l-1-3h-4l-1 3q-3 9-13 9t-13-9z" fill="${INK}"/>` + l('M27 51l7 7M63 51l7 7', '#fff', 3),
  wide: c(33, 52, 12, '#fff') + c(67, 52, 12, '#fff') + dot(33, 52, 3) + dot(67, 52, 3),
  star: ['33', '67'].map(x => `<path transform="translate(${x} 53)" d="M0-13l4 8 9 1-6 6 1 9-8-4-8 4 1-9-6-6 9-1z" fill="${Y}" ${o}/>`).join(''),
  dead: l('M26 47l14 13M40 47L26 60M60 47l14 13M74 47L60 60', INK, 5),
};
const MOUTH = {
  w: l('M42 70q4 6 8 0 4 6 8 0'), grin: `<path d="M34 68h32q-2 17-16 17T34 68z" fill="${INK}"/><path d="M41 69h7v5h-7zM52 69h7v5h-7z" fill="#fff"/>`, oh: `<ellipse cx="50" cy="75" rx="7" ry="9" fill="${INK}"/>`,
  sad: l('M41 76q9-8 18 0'), yell: `<path d="M35 69q15-6 30 0l-3 14q-12 6-24 0z" fill="${INK}"/><path d="M42 80q8-7 16 0-8 4-16 0z" fill="${R}"/>`, lick: l('M40 69q10 7 20 0') + f('M51 73q8-1 7 6-4 5-8 0z', P),
};
const PAT = {
  none: () => '', tabby: k => l('M50 27v12M39 29l2 9M61 29l-2 9M10 60l9 2M10 70l9-1M90 60l-9 2M90 70l-9-1', k, 5),
  cow: k => `<path d="M15 14c0-3.6 3-5 6-3l16 15.800C41 25.6 45 25 50 25q-2 22-20 24-12 1-17-8z" fill="${k}"/><path d="M92 62q-14-3-18 10-2 9 5 12 12-8 13-22z" fill="${k}"/>`,
  mask: k => `<path d="M50 40q-9 22-30 26 2 22 30 24 28-2 30-24-21-4-30-26z" fill="${k}"/>`,
  sock: k => `<path d="M85 14c0-3.6-3-5-6-3L63 26.800q-8 10 4 18 12 5 20-5z" fill="${k}"/>`,
  rainbow: () => [R, Y, G, B, V].map((k, i) => `<path d="M${22 + i * 12} 24v68" stroke="${k}" stroke-width="13"/>`).join(''),
};
/** หัวแมวในกรอบ 100×100 (#u-cat คือเส้นรอบหัว อยู่ใน index.html) */
export function cat({ fur = Y, pat = 'none', ink = INK, eye = 'dot', mouth = 'w', ear = P, wear = '' } = {}) {
  return `<path d="${HEAD}" fill="${fur}"/><g clip-path="url(#u-cat)">${PAT[pat](ink)}</g><path d="M22 20l1 14 9-6zM78 20l-1 14-9-6z" fill="${ear}"/><path d="${HEAD}" fill="none" ${o} stroke-width="5"/>`
    + `<path d="M46 62h8l-4 5z" fill="${INK}"/>${EYE[eye]}${MOUTH[mouth]}${l('M4 62l12 2M5 74l11-2M96 62l-12 2M95 74l-11-2', INK, 2.5)}${wear}`;
}
const BOMB = () => f('M66 25Q76 4 92 14', 'none') + `<path d="M92 14l7-8M94 16l9 1M90 12l-1-9" stroke="${Y}" stroke-width="5" stroke-linecap="round"/>` + c(50, 60, 37, INK) + f('M20 38L18 14l20 13zM80 38l2-24-20 13z', INK) + `<path d="M24 56a26 26 0 0 1 14-21" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"/>` + `<circle cx="36" cy="58" r="9" fill="#ffd36b"/><circle cx="64" cy="58" r="9" fill="#ffd36b"/><path d="M36 51v14M64 51v14" stroke="${INK}" stroke-width="4"/>` + l('M25 44l17 7M75 44l-17 7', R, 5) + `<path d="M36 75h28l-4 9-5-5-5 6-5-6-5 5z" fill="#fff"/>`;
const paw = k => f('M30 66c-8-14 2-24 20-24s28 10 20 24c6 14-4 22-20 22s-26-8-20-22z', k) + f('M18 46a8 10 0 1 1 1 0zM38 34a8 11 0 1 1 1 0zM61 34a8 11 0 1 1 1 0zM81 46a8 10 0 1 1 1 0z', k) + `<ellipse cx="50" cy="68" rx="13" ry="10" fill="${P}"/>`;
const chev = (x, k) => f(`M${x} 30l20 20-20 20h14l20-20-20-20z`, k);
const mini = (x, y, a, k = PAPER) => `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-11" y="-16" width="22" height="32" rx="4" fill="${k}" ${o} stroke-width="3"/><path d="M-5-2l-1-6 4 3h4l4-3-1 6q0 6-5 6t-5-6z" fill="${INK}"/></g>`;

/** ชนิด → [สีพื้น, สีลาย, ภาพในกรอบ 100×100] */
const FACE = {
  bomb: ['#8f1d14', '#ff8a3c', () => BOMB()],
  fix: [G, '#c8ffe2', () => g('translate(4 12) scale(.88)', cat({ fur: W, pat: 'sock', ink: Y, eye: 'joy', mouth: 'grin', wear: f('M14 34a36 30 0 0 1 72 0l8 4H6z', Y) + f('M43 4h14v28H43z', '#ffd36b') })) + g('translate(64 50) rotate(28)', f('M8 30L2 48q-2 8 6 8 4 0 6-8l4-14 4 14q2 8 6 8 8 0 6-8l-6-18z', R) + f('M8 32L6 14q6-8 9-10l3 14 3-14q3 2 9 10l-2 18-10-6z', '#b9c4d6'))],
  hit: ['#f06a1f', '#ffe08a', () => g('translate(-2 14) scale(.82)', cat({ fur: '#6d7787', pat: 'tabby', ink: '#434c5c', eye: 'mad', mouth: 'yell' })) + g('translate(56 2) scale(.52) rotate(12)', f('M10 40c0-22 14-34 38-34 26 0 40 12 40 34 0 20-10 34-26 38l-2 18H26l-2-20C14 70 10 56 10 40z', R) + f('M10 44c-10-2-12 18 2 26 10 6 20 0 18-10', R) + f('M24 80h38v16H24z', W)) + l('M50 14l-8-10M44 24l-12-4M88 58l8 8', INK, 4)],
  aim: ['#b3203c', '#ff9db0', () => g('translate(10 12) scale(.8)', cat({ fur: '#f4d9a8', pat: 'mask', ink: '#7a4d2b', eye: 'wide', mouth: 'oh', ear: '#7a4d2b' })) + `<g fill="none" stroke="${INK}" stroke-width="11"><circle cx="50" cy="54" r="38"/><path d="M50 2v26M50 80v22M-2 54h26M76 54h26"/></g><g fill="none" stroke="${R}" stroke-width="5"><circle cx="50" cy="54" r="38"/><path d="M50 4v24M50 80v20M0 54h24M76 54h24"/></g>`],
  skip: [B, '#bcd6ff', () => l('M2 40h14M0 54h12M4 68h14', W, 5) + g('translate(20 8) scale(.8) rotate(6)', f('M14 60Q-12 74 -14 96q24-2 44-12z', R) + cat({ fur: '#ffe3b3', pat: 'mask', ink: '#fffaf0', eye: 'joy', mouth: 'grin' })) + f('M30 92q24-22 52-6l2-9 10 18-20 4 4-7q-22-10-40 6z', Y)],
  leap: ['#1b3f94', '#ffd36b', () => chev(-6, '#5a8bee') + chev(56, '#5a8bee') + g('translate(12 14) scale(.78)', cat({ fur: Y, pat: 'tabby', ink: '#b9640c', eye: 'star', mouth: 'grin', wear: f('M14 38q36-16 72 0l-2-10q-34-14-68 0z', R) }))],
  rev: ['#d99400', '#fff1c2', () => g('translate(16 16) scale(.68)', cat({ fur: '#cfd6e2', pat: 'tabby', ink: '#8d98ab', eye: 'dizzy', mouth: 'w' })) + f('M10 40Q18 8 52 6l-2-8 20 14-18 14-1-8Q28 20 22 42z', G) + f('M90 62q-8 32-42 34l2 8-20-14 18-14 1 8q23-2 29-24z', G)],
  low: ['#7d4a22', '#ffd9a0', () => g('translate(50 44) rotate(180) scale(.72) translate(-50 -50)', cat({ fur: '#f6efe2', pat: 'cow', ink: '#3a3f4e', eye: 'big', mouth: 'lick' })) + mini(24, 84, 0, '#ffd36b') + mini(50, 88, 0, W) + mini(76, 84, 0, '#ffd36b') + f('M44 66h12v10h8L50 90 36 76h8z', R)],
  beg: ['#d9548f', '#ffd6e8', () => g('translate(7 2) scale(.86)', cat({ fur: '#f6b25c', pat: 'tabby', ink: '#c9721c', eye: 'beg', mouth: 'sad' })) + g('translate(20 70) scale(.3)', paw('#f6b25c')) + g('translate(50 70) scale(.3)', paw('#f6b25c')) + `<path d="M84 22c-9-7-12-12-10-17 2-4 7-4 10 1 3-5 8-5 10-1 2 5-1 10-10 17z" fill="${R}" ${o} stroke-width="3"/>`],
  mix: [V, '#e3d5ff', () => mini(12, 26, -28) + mini(88, 26, 26) + mini(10, 78, 24, '#ffd36b') + mini(90, 78, -22, '#ffd36b') + g('translate(14 16) scale(.72)', cat({ fur: '#fffaf0', pat: 'cow', ink: '#c9b6f5', eye: 'dizzy', mouth: 'oh' }))],
  see: ['#4b2f96', '#9fe7ff', () => g('translate(11 -4) scale(.78)', cat({ fur: '#cbb6f2', pat: 'tabby', ink: '#8a6bd0', eye: 'joy', mouth: 'w', wear: f('M10 36q40-26 80 0l-4-14Q50-2 14 22z', V) + c(50, 20, 6, C) })) + f('M28 98h44l-6-12H34z', Y) + c(50, 72, 21, C) + `<path d="M37 70q4-11 14-12" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M50 66l2 5 5 1-4 4 1 5-4-3-5 3 1-5-4-4 6-1z" fill="#fff"/>`],
  sort: ['#0f7f86', '#b8fff4', () => g('translate(13 -2) scale(.74)', cat({ fur: '#eef1f7', pat: 'sock', ink: '#9aa5bb', eye: 'cool', mouth: 'w' })) + mini(22, 82, -8, '#ffd36b') + mini(50, 80, 0, W) + mini(78, 82, 8, '#ffd36b') + f('M31 62l8-8v5h22v-5l8 8-8 8v-5H39v5z', R)],
  no: [INK, R, () => g('translate(9 -2) scale(.82)', cat({ fur: '#f2f4f8', pat: 'cow', ink: '#e8832f', eye: 'mad', mouth: 'yell' })) + `<g transform="rotate(-9 50 84)"><rect x="6" y="68" width="88" height="31" rx="8" fill="${R}" ${o}/><text x="50" y="92" text-anchor="middle" font-family="Mitr" font-weight="700" font-size="25" fill="#fff">ไม่!</text></g>`],
  c1: ['#ffb84d', '#fff3d6', () => cat({ fur: '#f58a1f', pat: 'tabby', ink: '#b9540c', eye: 'nap', mouth: 'lick' })],
  c2: ['#8fd3a8', '#effff4', () => cat({ fur: W, pat: 'cow', ink: '#2b3143', eye: 'wide', mouth: 'w' })],
  c3: ['#b9a5ef', '#f3edff', () => cat({ fur: '#2b3143', eye: 'cool', mouth: 'w', wear: l('M40 71q10 6 20 0', '#8b95ad') })],
  c4: ['#f59ac0', '#ffeaf3', () => cat({ fur: '#fffdf8', eye: 'beg', mouth: 'w', wear: f('M66 18l-16-8v20zM66 18l16-8v20z', R) + c(66, 20, 5, Y) })],
  c5: ['#8ec5f2', '#eaf6ff', () => cat({ fur: '#b7a58c', pat: 'mask', ink: '#f4ead8', eye: 'joy', mouth: 'grin' })],
  wild: ['#23293a', '#fff', () => cat({ fur: W, pat: 'rainbow', eye: 'star', mouth: 'grin' })],
};
/** รูปลอยๆ ไม่มีกรอบไพ่ ใช้ในปุ่ม ประกาศ และหน้าวิธีเล่น */
export const pic = k => `<svg viewBox="-4 -6 108 112" aria-hidden="true">${FACE[k][2]()}</svg>`;
export const tint = k => FACE[k][0];

const cache = new Map();
/** การ์ดเต็มใบ 100×150 */
export function cardSVG(k) {
  if (!cache.has(k)) {
    const [bg, ray, art] = FACE[k], name = KINDS[k][0], light = isLight(bg) ? INK : PAPER, size = name.length > 9 ? 12.5 : 15;
    cache.set(k, `<svg viewBox="0 0 100 150" aria-hidden="true"><rect width="100" height="150" rx="12" fill="${PAPER}"/><rect x="5" y="5" width="90" height="140" rx="8" fill="${bg}"/><g clip-path="url(#cp)"><use href="#rays" color="${ray}" opacity=".2"/></g>
      <g transform="translate(13 31) scale(.74)">${art()}</g>
      <text x="11" y="21" font-family="Mitr" font-weight="600" font-size="${size}" fill="${light}">${name}</text>
      <path d="M5 118h90v19a8 8 0 0 1-8 8H13a8 8 0 0 1-8-8z" fill="${INK}"/><g transform="translate(50 131.5)">${mark(k)}</g></svg>`);
  }
  return cache.get(k);
}
const isLight = h => { const [r, gg, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return r * 0.3 + gg * 0.59 + b * 0.11 > 150; };
/** ข้อความสั้นท้ายไพ่ บอกผลโดยไม่ต้องจำ */
const TAG = { bomb: 'บึ้ม!', fix: 'รอดตาย', hit: 'ถัดไปเล่น 2 ตา', aim: 'เลือกคนเล่น 2 ตา', skip: 'ไม่ต้องจั่ว', leap: 'จบทุกตาที่ค้าง', rev: 'กลับทิศ ไม่ต้องจั่ว', low: 'จั่วจากใต้กอง', beg: 'ขอไพ่ 1 ใบ', mix: 'สับกองจั่ว', see: 'ดู 3 ใบบน', sort: 'ดูและเรียง 3 ใบ', no: 'ยกเลิกใบล่าสุด', wild: 'แทนแมวตัวไหนก็ได้' };
const mark = k => `<text text-anchor="middle" y="4" font-family="Mitr" font-weight="500" font-size="10.5" fill="${PAPER}">${TAG[k] || 'จับคู่ขโมยไพ่'}</text>`;

export const BACK = `<svg viewBox="0 0 100 150" aria-hidden="true"><rect width="100" height="150" rx="12" fill="${PAPER}"/><rect x="5" y="5" width="90" height="140" rx="8" fill="#a3281b"/><g clip-path="url(#cp)"><use href="#rays" color="#ffb84d" opacity=".34"/></g><circle cx="50" cy="66" r="35" fill="#7d1b11"/><g transform="translate(15 28) scale(.7)">${paw("#ffb84d")}</g><text x="50" y="126" text-anchor="middle" font-family="Bowlby" font-size="11.5" fill="${PAPER}">RTB GAMES</text><text x="50" y="138.5" text-anchor="middle" class="micro">CARD</text></svg>`;
/** ระเบิดเดี่ยวและดอกไม้ไฟสำหรับฉากบึ้ม */
export const boomArt = `<svg viewBox="-4 -6 112 112" aria-hidden="true">${BOMB()}</svg>`;
export const blast = `<svg viewBox="0 0 200 200" aria-hidden="true"><path d="M100 4l18 46 38-30-10 48 50-6-38 34 40 24-50 4 18 48-42-28-10 52-22-46-38 34 8-50-50 6 36-34L6 98l48-10-22-44 46 20z" fill="${R}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M100 46l10 26 24-14-8 26 30 2-24 18 20 18-28 2 6 28-24-16-10 26-12-26-24 14 6-26-28-2 24-18-22-16 30-2-6-28 26 14z" fill="${Y}"/><circle cx="100" cy="100" r="22" fill="#fff"/></svg>`;
