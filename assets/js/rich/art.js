// ภาพทั้งหมดของ RTB เศรษฐี วาดเองเป็น SVG (คืนค่าเป็นข้อความ ไม่แตะ DOM)
import { INK, PAPER, svg, critter } from '../party/art.js';
import { SPOTS, SIZE } from './engine.js';

export const COLOURS = ['#e8432f', '#2a68dc', '#149c68', '#f2a916', '#8a5bd6', '#d65a9b', '#1f9fb5', '#c96a2b', '#7da32a', '#5b6b86']; // สีประจำตัว 10 คน
export const BANDS = ['#a9713c', '#4fb3d9', '#e079b0', '#f08a2c', '#df4334', '#f0c326', '#2f9e5b', '#3b57c4']; // สีของ 8 ย่าน
const FACES = [[1, 2, 0], [0, 3, 1], [1, 0, 1], [2, 1, 0], [0, 4, 0], [1, 1, 2], [2, 5, 0], [1, 4, 1], [0, 0, 1], [3, 5, 0]]; // ตา หมวก ปาก ต่างกันทุกคน แยกออกแม้ตาบอดสี
export const face = i => critter([COLOURS[i % 10], ...FACES[i % 10]]);
export const token = i => svg(face(i));

const o = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
const f = (d, k) => `<path d="${d}" fill="${k}" ${o}/>`, l = (d, k = INK, w = 5) => `<path d="${d}" fill="none" stroke="${k}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`, c = (x, y, r, k) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${k}" ${o}/>`, dot = (x, y, r = 4, k = INK) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${k}"/>`;
const R = '#e8432f', Y = '#f2a916', G = '#2f9e5b', B = '#2a68dc', C = '#4fb3d9', W = '#fffaf0', N = '#a9713c', P = '#e079b0', S = '#f4d58c';
const palm = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${f('M-4 0q6-24 0-44h8q8 22 4 44z', N)}${f('M0-44q-26-14-34 8 18-10 34-4zM0-44q26-14 34 8-18-10-34-4zM0-46q-8-22-26-18 14 4 24 18zM0-46q8-22 26-18-14 4-24 18z', G)}</g>`;
const wave = y => l(`M8 ${y}q10-9 21 0t21 0 21 0 21 0`, C, 7);

/** ไอคอนของแต่ละช่อง เรียงตรงกับ SPOTS */
const ART = [
  f('M24 92V12h8v80z', N) + f('M32 14h52L70 32l14 18H32z', R) + l('M12 92h40'),
  f('M16 44h68v44H16z', W) + f('M8 44l10-28h64l10 28z', R) + f('M29 16h14l-3 28H26zM57 16h14l3 28H60z', W) + f('M26 60h48v28H26z', S),
  f('M6 62h88q-8 24-26 24H32Q14 86 6 62z', N) + c(34, 50, 11, Y) + c(55, 48, 12, G) + c(74, 52, 9, R) + l('M20 62V22M8 26q12-14 24 0'),
  '', '',
  f('M20 86V56q0-20 20-22l22-2q-2-18 14-18t14 14q-2 12-16 12-2 30-18 34v12H44V74h-8v12z', G) + dot(76, 26, 4) + l('M36 34l4-8 6 6 6-8 5 8'),
  f('M50 86C20 84 10 66 10 52q14 0 22 10Q30 38 50 18q20 20 18 44 8-10 22-10 0 14-10 24T50 86z', P) + l('M50 86Q34 64 50 30q16 34 0 56'),
  f('M20 86V22l18 14h24l18-14v64z', '#8a9ab8') + dot(38, 54, 5) + dot(62, 54, 5) + l('M44 66q6 7 12 0M10 58h12M10 68h12M78 58h12M78 68h12', INK, 4),
  f('M6 78q44-24 88 0v10H6z', S) + palm(52, 74, 1) + wave(92),
  f('M20 88h60v-10H20zM28 78h44L62 58H38z', W) + f('M38 58q-2-14 12-18 14 4 12 18zM45 40h10L50 8z', Y),
  f('M26 88q-8-28 10-38h28q18 10 10 38z', N) + c(50, 36, 24, N) + c(24, 34, 9, N) + c(76, 34, 9, N) + f('M34 38q0-12 16-10 16-2 16 10 0 18-16 18T34 38z', S) + dot(43, 38) + dot(57, 38) + l('M44 48q6 5 12 0', INK, 4),
  f('M22 10h56v78l-9-7-9 7-10-7-10 7-9-7-9 7z', W) + l('M34 28h32M34 42h32M34 56h18') + c(66, 62, 12, R) + l('M61 67l10-10', W, 4),
  l('M6 72h88', INK, 9) + f('M8 66q14-34 28 0zM36 66q14-34 28 0zM64 66q14-34 28 0z', C) + l('M22 72v18M50 72v18M78 72v18', INK, 7) + wave(94),
  '',
  f('M4 84l30-52 20 32 12-18 30 38z', G) + f('M34 32l-12 21 12-4 10 6z', W) + f('M20 76q0-9 10-8 4-9 14-4 10-4 12 6 8 0 8 8H22z', W),
  f('M16 86V56q0-24 30-24h14q26 0 26 24v30H70V70H36v16z', '#8a9ab8') + f('M60 34q28-6 28 18v22q0 10-8 10v-8q0-10-10-10-14-2-14-16z', '#a9b6cf') + dot(76, 50) + l('M16 56q-8 4-6 14'),
  l('M50 60v32M22 50l-6 40M78 50l6 40', INK, 4) + [[50, 32, R], [22, 34, Y], [78, 34, C]].map(([x, y, k]) => l([0, 45, 90, 135].map(a => { const r = a * Math.PI / 180, q = x === 50 ? 22 : 15; return `M${(x - q * Math.cos(r)).toFixed(1)} ${(y - q * Math.sin(r)).toFixed(1)}L${(x + q * Math.cos(r)).toFixed(1)} ${(y + q * Math.sin(r)).toFixed(1)}`; }).join(''), k, 6) + dot(x, y, 5, W)).join(''),
  f('M4 88q46-18 92 0z', S) + l('M58 84L46 34', INK, 6) + f('M10 48Q18 12 50 14t38 24q-10-8-18 1-10-8-20 3-10-6-20 5-10-6-20 1z', R) + f('M34 45q-4-22 14-31 12 8 22 25-10-8-20 3-8-4-16 3z', W),
  f('M50 20l8 8 12-4 2 12 12 4-4 12 8 10-10 8v12l-13 1-7 9-8-6-8 6-7-9-13-1V70l-10-8 8-10-4-12 12-4 2-12 12 4z', '#b5a43a') + l('M50 20V8M40 42l4 6M58 40l4 6M48 58l4 6M34 60l4 5M64 58l4 6', INK, 4),
  '',
  wave(66) + f('M26 70q24-24 60-6v10H20z', S) + palm(46, 62, 0.95) + palm(70, 64, 0.62) + wave(82) + wave(95),
  '',
  f('M28 32q22-26 44 0l-6 42H34z', '#ffb84d') + f('M34 74h32v9H34z', N) + l('M50 88v8') + dot(50, 56, 9, W) + dot(50, 57, 5, R),
  f('M14 44h56v22q0 22-28 22T14 66z', W) + l('M70 50q20-2 18 12t-20 12') + f('M22 44q20 10 40 0v6q-20 10-40 0z', G) + l('M32 32q-6-8 0-16M50 32q-6-8 0-16', '#8a9ab8', 4),
  f('M10 52l70 14q-6 22-24 22H34Q14 80 10 52z', N) + f('M44 58l10-48 6 1-9 48z', S) + f('M57 14l24 28-30 6z', W) + l('M34 58l8 12-8 8', INK, 4) + wave(94),
  f('M12 88V60h16V46h12v14h20V46h12v14h16v28z', S) + f('M34 46V28h32v18z', S) + l('M50 28V8') + f('M50 8h20l-6 7 6 7H50z', R) + f('M42 88V74q8-10 16 0v14z', N),
  c(46, 58, 32, '#8a5a2b') + f('M20 48q26 16 52 0-4-22-26-22T20 48z', W) + dot(46, 40, 5, C) + l('M60 36L82 8', R, 7),
  '',
  f('M4 88V58Q14 18 56 18q30 2 34 28-14-12-26-4-10 8 0 18 8 8 28 6v22z', C) + l('M18 62q6-26 34-28', W, 6),
  '',
  l('M50 4v14') + f('M34 18h32v8H34z', Y) + f('M50 26c26 0 34 10 34 22s-8 22-34 22-34-10-34-22 8-22 34-22z', R) + l('M50 26v44M34 28q-8 20 0 40M66 28q8 20 0 40', Y, 4) + f('M36 70h28v7H36z', Y) + l('M50 78v16M42 78v10M58 78v10', R, 4),
  f('M18 36h64l6 54H12z', P) + l('M34 46V30q0-16 16-16t16 16v16') + f('M50 56l5 9 10 2-7 7 1 10-9-4-9 4 1-10-7-7 10-2z', W),
];
const LUCK = f('M14 44h72v44H14z', P) + f('M8 30h84v16H8z', R) + f('M43 30h14v58H43z', Y) + f('M50 30Q30 8 22 18t28 12zM50 30Q70 8 78 18T50 30z', Y);
const HOPS = {
  ท่ารถ: f('M10 22h80v52H10z', Y) + f('M18 30h18v18H18zM42 30h18v18H42zM66 30h16v18H66z', C) + c(28, 76, 10, W) + c(72, 76, 10, W) + l('M10 60h80'),
  รถไฟ: f('M12 20h46v50H12z', R) + f('M58 38h30v32H58z', B) + f('M20 30h28v18H20z', C) + f('M72 22h10v16H72z', INK) + c(26, 76, 11, W) + c(52, 76, 11, W) + c(77, 78, 9, W),
  ท่าเรือ: f('M8 58h84L78 86H22z', B) + f('M26 36h46v22H26z', W) + f('M46 16h12v20H46z', R) + dot(38, 47, 5, C) + dot(52, 47, 5, C) + wave(94),
  สนามบิน: `<g transform="rotate(45 50 50)">${f('M43 20q7-20 14 0v18l34 20v10L57 58v18l12 10v8l-19-6-19 6v-8l12-10V58L9 68V58l34-20z', W)}${dot(50, 22, 4, C)}</g>`,
};
export const icon = i => ART[i] || HOPS[SPOTS[i].name] || LUCK;
export const spot = i => svg(icon(i));
/** บ้าน 1–2 ชั้น และตึก (ชั้น 3) */
export const HOUSE = svg(f('M14 48v42h72V48z', W) + f('M4 52L50 10l46 42z', R) + f('M40 90V66h20v24z', N));
export const TOWER = svg(f('M20 94V20L50 4l30 16v74z', Y) + f('M32 32h12v12H32zM56 32h12v12H56zM32 54h12v12H32zM56 54h12v12H56z', W) + f('M42 94V76h16v18z', INK));
const PIP = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
export const die = n => svg(`<rect x="5" y="5" width="90" height="90" rx="22" fill="${PAPER}" stroke="${INK}" stroke-width="5"/>${PIP[n].map(k => `<circle cx="${25 + (k % 3) * 25}" cy="${25 + Math.floor(k / 3) * 25}" r="${n === 1 ? 13 : 9}" fill="${n === 1 || n === 4 ? '#e8432f' : INK}"/>`).join('')}`);
export const coin = svg(c(50, 50, 40, Y) + `<circle cx="50" cy="50" r="28" fill="none" stroke="#a86e00" stroke-width="5"/>` + l('M42 34v32M42 36h10q8 0 8 7t-8 7H42h12q8 0 8 8t-8 8H42M50 28v44', INK, 5));
export const bill = `<svg viewBox="0 0 100 56" aria-hidden="true"><rect x="3" y="3" width="94" height="50" rx="7" fill="#7fc99a" stroke="${INK}" stroke-width="5"/><circle cx="50" cy="28" r="14" fill="${PAPER}" stroke="#2f7d57" stroke-width="4"/><path d="M14 16v24M86 16v24" stroke="#2f7d57" stroke-width="4" stroke-linecap="round"/></svg>`;
const CARD_ART = {
  lotto: f('M8 28h84v46H8z', Y) + l('M20 40h18M20 52h26M20 64h14') + c(68, 51, 14, W) + l('M63 51l4 5 7-9', G, 5), viral: f('M28 6h44v88H28z', INK) + f('M34 16h32v60H34z', C) + f('M44 34l16 12-16 12z', W), bday: f('M12 52h76v36H12z', P) + f('M12 52q38-20 76 0-6 12-13 2-6 10-13 0-6 10-12 0-6 10-13 0-6 10-12 0-7 10-13-2z', W) + l('M50 40V22') + dot(50, 15, 6, Y),
  treat: c(50, 58, 34, '#8a9ab8') + c(50, 58, 22, R) + l('M40 52l8 8M54 50l6 10M46 66h8', W, 5) + l('M30 18q-6-8 0-14M50 18q-6-8 0-14M70 18q-6-8 0-14', '#8a9ab8', 4), fine: f('M20 8h52v84H20z', W) + l('M30 24h32M30 38h32M30 52h18') + c(66, 70, 18, R) + l('M66 60v11M66 79v1', W, 6), fix: f('M14 50v40h72V50z', W) + f('M4 54L50 12l46 42z', N) + l('M36 60l10 8-8 8 12 10', INK, 5) + f('M72 40c8 12 12 16 12 22a12 12 0 0 1-24 0c0-6 4-10 12-22z', C),
  home: HOUSE.slice(HOUSE.indexOf('>') + 1, -6), isle: ART[8], fwd: c(24, 72, 16, INK) + c(76, 72, 16, INK) + dot(24, 72, 6, W) + dot(76, 72, 6, W) + f('M20 60l14-22h26l10-16h10l-4 14 10 24-26 6H40z', '#f08a2c'), back: f('M14 32h72v50H14z', N) + f('M58 48h32v18H58z', S) + dot(68, 57, 5) + l('M14 44h72', INK, 4),
  shield: f('M50 6l36 12v28c0 26-16 40-36 48C30 86 14 72 14 46V18z', G) + l('M32 48l13 14 24-28', W, 9), build: l('M26 92V14h52M26 34L46 14M64 14v22', Y, 8) + f('M50 40h28v22H50z', N) + l('M10 92h36'), robin: f('M50 86C18 62 10 48 14 32c5-18 28-18 36-2 8-16 31-16 36 2 4 16-4 30-36 54z', R) + `<g transform="translate(30 26) scale(.4)">${c(50, 50, 40, Y)}</g>`,
  storm: f('M24 56a18 18 0 0 1 0-36 26 26 0 0 1 50-4 20 20 0 0 1 2 40z', '#8a9ab8') + f('M52 48L36 74h14l-6 22 24-30H54l8-18z', Y), fly: HOPS.สนามบิน,
};
export const cardArt = k => svg(CARD_ART[k]);

// ---------- ผังกระดาน ----------
/** วงรอบ cols×rows ช่อง (รวม 32 ช่อง) เริ่มมุมล่างขวา เดินไปทางซ้าย: คืน [คอลัมน์, แถว] ของแต่ละช่อง */
export function ring(cols) {
  const rows = SIZE / 2 + 2 - cols, at = [];
  for (let x = cols - 1; x > 0; x--) at.push([x, rows - 1]);
  for (let y = rows - 1; y > 0; y--) at.push([0, y]);
  for (let x = 0; x < cols - 1; x++) at.push([x, 0]);
  for (let y = 0; y < rows - 1; y++) at.push([cols - 1, y]);
  return { cols, rows, at };
}
/** ภาพกระดานย่อบนชั้นเกมและหน้าวิธีเล่น */
export function mini(show = []) {
  const { at } = ring(11), z = 13, x0 = 3.5, y0 = 5;
  const owned = { 1: 0, 2: 0, 9: 1, 10: 1, 17: 2, 18: 2, 20: 2, 26: 3, 31: 1 };
  return `<svg class="bt" viewBox="0 0 150 100" aria-hidden="true">${at.map(([cx, cy], i) => {
    const s = SPOTS[i], x = x0 + cx * z, y = y0 + cy * z, own = owned[i];
    return `<g transform="translate(${x} ${y})"><rect width="12" height="12" rx="2.2" fill="${s.t === 'land' || s.t === 'hop' ? PAPER : '#ffd98a'}"/>${s.t === 'land' ? `<rect width="12" height="3.4" rx="1.6" fill="${BANDS[s.g]}"/>` : `<g transform="translate(1.5 1.5) scale(.09)">${icon(i)}</g>`}${own !== undefined ? `<rect y="8.4" width="12" height="3.6" rx="1.6" fill="${COLOURS[own]}"/><g transform="translate(3.4 3.2) scale(.052)">${HOUSE.replace(/<\/?svg[^>]*>/g, '')}</g>` : ''}</g>`;
  }).join('')}<g transform="translate(38 28) scale(.36)">${die(5).replace(/<\/?svg[^>]*>/g, '')}</g><g transform="translate(77 34) rotate(12) scale(.36)">${die(2).replace(/<\/?svg[^>]*>/g, '')}</g>${(show.length ? show : [[4, 0], [12, 1], [22, 2]]).map(([i, k]) => `<g transform="translate(${x0 + at[i][0] * z - 2} ${y0 + at[i][1] * z - 5}) scale(.16)">${face(k)}</g>`).join('')}</svg>`;
}
