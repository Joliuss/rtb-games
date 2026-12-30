// ภาพทั้งหมดของเกมปริศนาและเกมแตะไว วาดเองเป็น SVG (คืนค่าเป็นข้อความ ไม่แตะ DOM)
import { INK, PAPER, GOLD, TEAM, svg } from '../board/geo.js';
export { INK, PAPER, GOLD, TEAM, svg };

const R = '#e8432f', Y = '#f2a916', G = '#149c68', B = '#2a68dc', P = '#d65a9b', V = '#7b5bd6', C = '#38b6d0', W = '#fffaf0', N = '#8a5a2b', L = '#8fce4a';
const o = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
const f = (d, c) => `<path d="${d}" fill="${c}" ${o}/>`, l = d => `<path d="${d}" fill="none" ${o}/>`, c = (x, y, r, k) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${k}" ${o}/>`, dot = (x, y, r = 4, k = INK) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${k}"/>`;

/** ของชิ้นเล็กที่ใช้ร่วมกันทุกเกม: [ชื่อ, ภาพในกรอบ 100×100] */
export const THINGS = [
  ['ดาว', f('M50 9l12 27 29 3-22 20 7 29-26-15-26 15 7-29L9 39l29-3z', Y)],
  ['หัวใจ', f('M50 87C18 64 9 48 13 32c5-19 28-20 37-2 9-18 32-17 37 2 4 16-5 32-37 55z', R)],
  ['พระจันทร์', f('M62 12a40 40 0 1 0 26 54A34 34 0 0 1 62 12z', Y)],
  ['พระอาทิตย์', l('M50 6v12M50 82v12M6 50h12M82 50h12M19 19l8 8M73 73l8 8M81 19l-8 8M27 73l-8 8') + c(50, 50, 22, Y)],
  ['เมฆ', f('M26 76a18 18 0 0 1-2-36 25 25 0 0 1 48-6 21 21 0 0 1 4 42z', W)],
  ['หยดน้ำ', f('M50 9c16 24 27 36 27 52a27 27 0 0 1-54 0c0-16 11-28 27-52z', C) + '<path d="M37 60a14 14 0 0 0 10 15" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>'],
  ['ใบไม้', f('M16 84C10 40 34 12 86 14c4 50-22 76-60 62z', G) + l('M16 84C34 58 46 46 64 34')],
  ['ดอกไม้', [0, 72, 144, 216, 288].map(a => `<circle cx="50" cy="27" r="17" fill="${P}" ${o} transform="rotate(${a} 50 50)"/>`).join('') + c(50, 50, 13, Y)],
  ['ปลา', f('M10 50c16-28 46-30 62-8l18-16v48L72 58c-16 22-46 20-62-8z', C) + dot(30, 44, 5) + l('M46 34c8 10 8 22 0 32')],
  ['แมว', f('M18 84V18l20 16h24l20-16v66z', Y) + dot(37, 53, 5) + dot(63, 53, 5) + l('M44 66q6 6 12 0')],
  ['ผี', f('M20 88V46a30 30 0 0 1 60 0v42l-15-11-15 11-15-11z', W) + dot(40, 46, 6) + dot(62, 46, 6) + dot(51, 61, 5)],
  ['เห็ด', f('M36 56h28l6 32H30z', W) + f('M8 58C8 28 28 12 50 12s42 16 42 46z', R) + dot(34, 38, 7, W) + dot(62, 32, 6, W) + dot(72, 48, 5, W)],
  ['แอปเปิล', f('M50 32c-10-10-38-6-36 24 2 24 20 36 36 28 16 8 34-4 36-28 2-30-26-34-36-24z', R) + l('M50 32q0-14 8-22') + f('M56 20q10-14 24-10-6 14-24 10z', L)],
  ['กล้วย', f('M20 14l12-4c0 40 18 58 58 60l-2 12C40 92 12 60 20 14z', '#ffd43d')],
  ['เชอร์รี', l('M30 62Q36 30 62 12Q66 38 70 58') + c(28, 72, 18, R) + c(70, 70, 18, R) + f('M62 12q18-8 28 6-14 10-28-6z', G)],
  ['แตงโม', f('M8 34h84a42 42 0 0 1-84 0z', G) + `<path d="M17 36h66a33 33 0 0 1-66 0z" fill="${R}"/>` + dot(38, 48) + dot(52, 56) + dot(64, 46)],
  ['ไอศกรีม', f('M28 46h44L50 94z', '#e2a65a') + f('M22 48a28 28 0 0 1 56 0q-8 8-14 0-7 8-14 0-7 8-14 0-6 8-14 0z', P)],
  ['เรือ', f('M10 62h80L76 86H26z', N) + f('M48 10v44H16z', W) + f('M56 20v34h26z', R)],
  ['จรวด', f('M34 62L18 80l4-28zM66 62l16 18-4-28z', R) + f('M50 6c22 18 22 44 14 66H36C28 50 28 24 50 6z', W) + c(50, 38, 9, C) + f('M42 74h16l-8 20z', Y)],
  ['กุญแจ', f('M44 42l46 38-8 10-10-6-6 6-8-10-18-22z', Y) + c(30, 32, 22, Y) + c(28, 30, 7, INK)],
  ['ระฆัง', c(50, 84, 8, Y) + f('M14 76c12-10 10-26 12-40a24 24 0 0 1 48 0c2 14 0 30 12 40z', Y)],
  ['มงกุฎ', f('M12 80L8 30l22 18 20-32 20 32 22-18-4 50z', Y) + dot(50, 64, 6, R) + dot(28, 66, 5, B) + dot(72, 66, 5, B)],
  ['เพชร', f('M26 16h48l18 24-42 48L8 40z', C) + l('M8 40h84M36 40l14 46 14-46-14-24z')],
  ['ร่ม', l('M50 46v34a9 9 0 0 1-18 0') + f('M8 50a42 42 0 0 1 84 0q-10-10-21 0-10-10-21 0-11-10-21 0-11-10-21 0z', V) + l('M50 8v6')],
  ['ลูกโป่ง', l('M50 72q-8 10 0 22') + f('M50 70l-7 8h14z', B) + f('M50 8c20 0 29 16 29 30S64 72 50 72 21 52 21 38 30 8 50 8z', B) + '<path d="M36 30q3-10 12-11" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>'],
  ['เค้ก', f('M12 52h76v34H12z', P) + f('M12 52q0-14 38-14t38 14q-6 10-13 0-6 10-13 0-6 12-12 0-6 10-13 0-6 12-12 0-7 10-13 0z', W) + l('M50 36V22') + dot(50, 15, 6, Y)],
  ['นก', f('M14 54c0-24 20-38 40-34 14 2 20 12 20 22l16 8-16 6c-4 20-20 30-36 28S14 72 14 54z', L) + dot(58, 38, 5) + f('M26 52c10-6 22-4 28 6-8 12-24 10-28-6z', G)],
  ['ต้นไม้', f('M42 66h16v26H42z', N) + f('M50 8l30 36H66l18 26H16l18-26H20z', G)],
];
export const thing = (i, a = '') => svg(THINGS[i][1] + a);

/** ตัวประหลาด: สี ตา หมวก ปาก — ต่างกันทีละอย่างให้หายาก */
export const HUES = [R, Y, G, B, P, V, C, L];
const EYES = [
  '<circle cx="50" cy="48" r="15" fill="#fff" stroke="#14213a" stroke-width="4"/><circle cx="52" cy="50" r="6"/>',
  '<circle cx="37" cy="48" r="11" fill="#fff" stroke="#14213a" stroke-width="4"/><circle cx="63" cy="48" r="11" fill="#fff" stroke="#14213a" stroke-width="4"/><circle cx="39" cy="50" r="5"/><circle cx="65" cy="50" r="5"/>',
  '<path d="M28 50q9-11 18 0M54 50q9-11 18 0" fill="none" stroke="#14213a" stroke-width="5" stroke-linecap="round"/>',
  '<rect x="24" y="40" width="52" height="16" rx="7"/><path d="M32 46h10M58 46h10" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
];
const HATS = [
  '', f('M36 24L50 0l14 24z', W) + dot(50, 14, 3, R), f('M30 24V8l10 8 10-12 10 12 10-8v16z', Y), f('M50 18L30 8v20zM50 18l20-10v20z', R),
  l('M38 22Q34 6 24 6M62 22Q66 6 76 6') + dot(24, 7, 5) + dot(76, 7, 5), f('M26 26h48v-4H64V4H36v18H26z', INK),
];
const MOUTHS = ['<path d="M38 70q12 10 24 0" fill="none" stroke="#14213a" stroke-width="5" stroke-linecap="round"/>', '<path d="M36 66h28q-2 16-14 16T36 66z"/><path d="M42 67h7v6h-7z" fill="#fff"/>', '<circle cx="50" cy="72" r="6"/>', '<path d="M38 74q12-9 24 0" fill="none" stroke="#14213a" stroke-width="5" stroke-linecap="round"/>'];
export const CRIT = [HUES.length, EYES.length, HATS.length, MOUTHS.length];
export const critter = ([h, e, t, m]) => `<path d="M14 94V56a36 36 0 0 1 72 0v38l-12-8-12 8-12-8-12 8-12-8z" fill="${HUES[h] || h}" ${o}/><g fill="${INK}">${EYES[e]}${MOUTHS[m]}</g>${HATS[t]}`;

// ---------- ธงชาติ (วาดแบบเรียบง่ายในกรอบ 60×40) ----------
const wide = x => (Array.isArray(x) ? x[1] : 1);
const h = (...a) => { let y = 0; const t = a.reduce((n, x) => n + wide(x), 0); return a.map(x => { const [k, w = 1] = [].concat(x), s = 40 * w / t, r = `<rect y="${y.toFixed(2)}" width="60" height="${(s + 0.3).toFixed(2)}" fill="${k}"/>`; y += s; return r; }).join(''); };
const v = (...a) => { let x = 0; const t = a.reduce((n, q) => n + wide(q), 0); return a.map(q => { const [k, w = 1] = [].concat(q), s = 60 * w / t, r = `<rect x="${x.toFixed(2)}" width="${(s + 0.3).toFixed(2)}" height="40" fill="${k}"/>`; x += s; return r; }).join(''); };
const bg = k => `<rect width="60" height="40" fill="${k}"/>`, disc = (x, y, r, k) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${k}"/>`, pa = (d, k) => `<path d="${d}" fill="${k}"/>`;
export const star = (x, y, r, k, a = 0, extra = '') => { let d = ''; for (let i = 0; i < 10; i++) { const t = (a - 90 + i * 36) * Math.PI / 180, q = i % 2 ? r * 0.382 : r; d += `${i ? 'L' : 'M'}${(x + q * Math.cos(t)).toFixed(2)} ${(y + q * Math.sin(t)).toFixed(2)}`; } return `<path d="${d}z" fill="${k}" ${extra}/>`; };
const cross = (b, k, k2) => bg(b) + pa('M16 0h8v40h-8zM0 16h60v8H0z', k) + (k2 ? pa('M18 0h4v40h-4zM0 18h60v4H0z', k2) : '');
const moon = (x, y, r, k, b, dx = 0.25, s = 0.8) => disc(x, y, r, k) + disc(x + r * dx, y, r * s, b);
const rays = (x, y, r, n, k, w = 1.4) => Array.from({ length: n }, (_, i) => `<path d="M${x} ${y - r}l${w} ${r * 0.5}h${-2 * w}z" fill="${k}" transform="rotate(${i * 360 / n} ${x} ${y})"/>`).join('');
const jack = s => `<g transform="scale(${s})">${bg('#012169')}<path d="M0 0L60 40M60 0L0 40" stroke="#fff" stroke-width="8"/><path d="M0 0L30 20M60 40L30 20M60 0L30 20M0 40L30 20" stroke="#c8102e" stroke-width="3"/><path d="M30 0v40M0 20h60" stroke="#fff" stroke-width="13"/><path d="M30 0v40M0 20h60" stroke="#c8102e" stroke-width="7.6"/></g>`;
const tri = (w, k) => pa(`M0 0L${w} 20 0 40z`, k);
const K = '#111', w = '#fff';
/** [ชื่อ, ภาพ, กลุ่มหน้าตาคล้าย] */
export const FLAGS = [
  ['ไทย', h('#a51931', w, ['#2d2a4a', 2], w, '#a51931'), 'h'], ['ลาว', h('#ce1126', ['#002868', 2], '#ce1126') + disc(30, 20, 8, w), 'c'], ['เวียดนาม', bg('#da251d') + star(30, 20.5, 11, '#ff0'), 's'], ['เมียนมา', h('#fecb00', '#34b233', '#ea2839') + star(30, 21, 14, w), 's'],
  ['มาเลเซีย', h(...Array.from({ length: 14 }, (_, i) => (i % 2 ? w : '#cc0001'))) + pa('M0 0h30v23H0z', '#010066') + moon(12, 11.5, 7.5, '#fc0', '#010066', 0.3, 0.82) + star(20.5, 11.5, 5, '#fc0') + star(20.5, 11.5, 5, '#fc0', 36), 'u'],
  ['สิงคโปร์', h('#ef3340', w) + moon(11, 10, 7, w, '#ef3340', 0.35, 0.88) + [0, 1, 2, 3, 4].map(i => star(16 + 4 * Math.sin(i * 1.257), 10 - 4 * Math.cos(i * 1.257), 1.7, w)).join(''), 'h'],
  ['อินโดนีเซีย', h('#ce1126', w), 'h'], ['ฟิลิปปินส์', h('#0038a8', '#ce1126') + tri(34, w) + disc(11, 20, 4, '#fcd116') + rays(11, 20, 7.5, 8, '#fcd116', 1) + star(4, 5.5, 2, '#fcd116') + star(4, 34.5, 2, '#fcd116') + star(28, 20, 2, '#fcd116'), 't'],
  ['ญี่ปุ่น', bg(w) + disc(30, 20, 12, '#bc002d'), 'c'], ['จีน', bg('#de2910') + star(11, 11, 7, '#ffde00') + star(21, 4.5, 2.2, '#ffde00', 20) + star(25, 9, 2.2, '#ffde00', 40) + star(25, 15, 2.2, '#ffde00') + star(21, 19, 2.2, '#ffde00', 20), 's'],
  ['เกาหลีใต้', bg(w) + `<g transform="rotate(33.7 30 20)"><path d="M20 20a10 10 0 0 1 20 0z" fill="#cd2e3a"/><path d="M20 20a10 10 0 0 0 20 0z" fill="#0047a0"/>${disc(25, 20, 5, '#cd2e3a')}${disc(35, 20, 5, '#0047a0')}</g>` + [[-33.7, 0], [33.7, 0], [-33.7, 1], [33.7, 1]].map(([a, s], i) => `<g transform="rotate(${a} 30 20)"><path d="${[0, 1, 2].map(k => { const x = s ? 47 + k * 2.4 : 6 + k * 2.4, cut = [[0, 0, 0], [1, 0, 1], [0, 1, 0], [1, 1, 1]][[0, 3, 2, 1][i]][k]; return cut ? `M${x} 15v4.4M${x} 20.6v4.4` : `M${x} 15v10`; }).join('')}" stroke="${K}" stroke-width="1.7"/></g>`).join(''), 'c'],
  ['อินเดีย', h('#f93', w, '#138808') + `<circle cx="30" cy="20" r="5" fill="none" stroke="#008" stroke-width="1"/>` + Array.from({ length: 12 }, (_, i) => `<path d="M30 15.4v9.2" stroke="#008" stroke-width=".45" transform="rotate(${i * 15} 30 20)"/>`).join(''), 'h'],
  ['บังกลาเทศ', bg('#006a4e') + disc(27, 20, 12, '#f42a41'), 'c'], ['ปาเลา', bg('#4aadd6') + disc(27, 20, 11, '#ffde00'), 'c'], ['ปากีสถาน', v([w, 1], ['#01411c', 3]) + moon(37, 20, 10, w, '#01411c', 0.3, 0.85) + star(43, 14, 3.6, w, 20), 'm'],
  ['ตุรกี', bg('#e30a17') + moon(22, 20, 10, w, '#e30a17', 0.25, 0.8) + star(35, 20, 5, w, -18), 'm'], ['ตูนิเซีย', bg('#e70013') + disc(30, 20, 10, w) + moon(30, 20, 7, '#e70013', w, 0.25, 0.8) + star(33, 20, 3.8, '#e70013', -18), 'm'],
  ['ฝรั่งเศส', v('#0055a4', w, '#ef4135'), 'v'], ['อิตาลี', v('#009246', w, '#ce2b37'), 'v'], ['ไอร์แลนด์', v('#169b62', w, '#ff883e'), 'v'], ['เบลเยียม', v(K, '#fdda24', '#ef3340'), 'v'], ['โรมาเนีย', v('#002b7f', '#fcd116', '#ce1126'), 'v'], ['ไนจีเรีย', v('#008751', w, '#008751'), 'v'], ['มาลี', v('#14b53a', '#fcd116', '#ce1126'), 'v'], ['โกตดิวัวร์', v('#f77f00', w, '#009e60'), 'v'], ['เปรู', v('#d91023', w, '#d91023'), 'v'],
  ['เยอรมนี', h(K, '#d00', '#ffce00'), 'h'], ['เนเธอร์แลนด์', h('#ae1c28', w, '#21468b'), 'h'], ['รัสเซีย', h(w, '#0039a6', '#d52b1e'), 'h'], ['โปแลนด์', h(w, '#dc143c'), 'h'], ['ยูเครน', h('#0057b7', '#ffd700'), 'h'], ['ออสเตรีย', h('#ed2939', w, '#ed2939'), 'h'], ['ฮังการี', h('#ce2939', w, '#477050'), 'h'], ['บัลแกเรีย', h(w, '#00966e', '#d62612'), 'h'], ['เอสโตเนีย', h('#0072ce', K, w), 'h'], ['ลิทัวเนีย', h('#fdb913', '#006a44', '#c1272d'), 'h'], ['โคลอมเบีย', h(['#fcd116', 2], '#003893', '#ce1126'), 'h'], ['อาร์เมเนีย', h('#d90012', '#0033a0', '#f2a800'), 'h'], ['คอสตาริกา', h('#002b7f', w, ['#ce1126', 2], w, '#002b7f'), 'h'], ['สเปน', h('#aa151b', ['#f1bf00', 2], '#aa151b') + pa('M14 15h7v7a3.5 3.5 0 0 1-7 0z', '#aa151b') + pa('M14 12.5h7v2h-7z', '#c8a000'), 'h'],
  ['เดนมาร์ก', cross('#c8102e', w), 'x'], ['สวีเดน', cross('#006aa7', '#fecc00'), 'x'], ['ฟินแลนด์', cross(w, '#003580'), 'x'], ['นอร์เวย์', cross('#ba0c2f', w, '#00205b'), 'x'], ['ไอซ์แลนด์', cross('#02529c', w, '#dc1e35'), 'x'],
  ['สวิตเซอร์แลนด์', bg('#da291c') + pa('M26 8h8v8h8v8h-8v8h-8v-8h-8v-8h8z', w), 'x'], ['สหราชอาณาจักร', jack(1), 'u'], ['สหรัฐอเมริกา', h(...Array.from({ length: 13 }, (_, i) => (i % 2 ? w : '#b22234'))) + pa('M0 0h26v21.5H0z', '#3c3b6e') + Array.from({ length: 20 }, (_, i) => star(3 + (i % 5) * 5, 3.2 + Math.floor(i / 5) * 5, 1.5, w)).join(''), 'u'],
  ['ออสเตรเลีย', bg('#012169') + jack(0.5) + star(15, 30, 5, w) + star(45, 7, 2.8, w) + star(38, 17, 2.8, w) + star(52, 15, 2.8, w) + star(45, 33, 3, w) + star(48, 21, 1.6, w), 'u'],
  ['แคนาดา', v('#d80621', [w, 2], '#d80621') + pa('M30 7l2.4 4.6 3-1.4-1.2 7 3.4-3.4.8 2.2 4-.7-1.4 4 1.5 1-6.5 5.2.7 2.6-5.9-.9.2 5.8h-2l.2-5.8-5.9.9.7-2.6-6.5-5.2 1.5-1-1.4-4 4 .7.8-2.2 3.4 3.4-1.2-7 3 1.4z', '#d80621'), 'v'],
  ['บราซิล', bg('#009b3a') + pa('M30 4l25 16-25 16L5 20z', '#fedf00') + disc(30, 20, 8.5, '#002776') + '<path d="M22 18q9-2.5 16 4" fill="none" stroke="#fff" stroke-width="1.7"/>', 'c'], ['อาร์เจนตินา', h('#74acdf', w, '#74acdf') + disc(30, 20, 3, '#f6b40e') + rays(30, 20, 5.6, 16, '#f6b40e', 0.6), 'h'], ['ชิลี', h(w, '#d52b1e') + pa('M0 0h20v20H0z', '#0039a6') + star(10, 10.5, 5.5, w), 's'],
  ['คิวบา', h('#002a8f', w, '#002a8f', w, '#002a8f') + tri(32, '#cf142b') + star(10.5, 20, 6, w), 't'], ['สาธารณรัฐเช็ก', h(w, '#d7141a') + tri(30, '#11457e'), 't'], ['บาฮามาส', h('#00778b', '#ffc72c', '#00778b') + tri(27, K), 't'],
  ['จาเมกา', bg('#009b3a') + pa('M0 5l22.5 15L0 35zM60 5L37.5 20 60 35z', K) + '<path d="M0 0l60 40M60 0L0 40" stroke="#fed100" stroke-width="6"/>', 't'], ['กรีซ', h(...Array.from({ length: 9 }, (_, i) => (i % 2 ? w : '#0d5eaf'))) + pa('M0 0h22.2v22.2H0z', '#0d5eaf') + pa('M8.9 0h4.4v22.2H8.9zM0 8.9h22.2v4.4H0z', w), 'x'],
  ['กานา', h('#ce1126', '#fcd116', '#006b3f') + star(30, 20.6, 6.6, K), 's'], ['เซเนกัล', v('#00853f', '#fdef42', '#e31b23') + star(30, 20.5, 6, '#00853f'), 's'], ['แคเมอรูน', v('#007a5e', '#ce1126', '#fcd116') + star(30, 20.5, 6, '#fcd116'), 's'], ['โซมาเลีย', bg('#4189dd') + star(30, 20.6, 10, w), 's'],
  ['โมร็อกโก', bg('#c1272d') + `<path d="M30 9.5l6.6 19.6-17-12.2h20.8l-17 12.2z" fill="none" stroke="#006233" stroke-width="1.8" stroke-linejoin="round"/>`, 's'],
  ['สหรัฐอาหรับเอมิเรตส์', h('#00732f', w, K) + pa('M0 0h15v40H0z', '#f00'), 'h'], ['คูเวต', h('#007a3d', w, '#ce1126') + pa('M0 0l15 13.4v13.2L0 40z', K), 't'], ['กาตาร์', bg('#8a1538') + pa('M0 0h18' + Array.from({ length: 9 }, (_, i) => `l6 2.22l-6 2.22`).join('') + 'H0z', w), 'v'], ['อิสราเอล', bg(w) + pa('M0 5h60v6H0zM0 29h60v6H0z', '#0038b8') + '<path d="M30 12.5l6.5 11.2h-13zM30 27.5l6.5-11.2h-13z" fill="none" stroke="#0038b8" stroke-width="1.5"/>', 'h'],
];
export const flag = i => `<svg viewBox="0 0 60 40" class="fl" aria-hidden="true">${FLAGS[i][1]}</svg>`;

// ---------- ฉากสำหรับเลื่อนภาพและจิ๊กซอว์ (กรอบ 120×120) ----------
const hill = (d, k) => `<path d="${d}" fill="${k}"/>`, at = (x, y, s, b) => `<g transform="translate(${x} ${y}) scale(${s})">${b}</g>`;
const T = i => THINGS[i][1];
export const SCENES = [
  ['ทะเลเย็น', `<rect width="120" height="120" fill="#ffb45e"/><rect width="120" height="34" fill="#f2733f"/>${disc(80, 58, 22, '#fff0a8')}<path d="M0 62h120v58H0z" fill="#1f7f9e"/><path d="M62 66h36M56 74h48M64 82h32M70 90h20" stroke="#ffe08a" stroke-width="4" stroke-linecap="round"/>${at(8, 44, 0.42, T(17))}${hill('M0 98q30-14 60 2t60-4v24H0z', '#e9c982')}${at(80, 90, 0.26, T(8))}${at(12, 96, 0.22, T(0))}${at(10, 6, 0.34, T(4))}`],
  ['ภูเขา', `<rect width="120" height="120" fill="#8ed3ea"/>${at(82, 4, 0.34, T(3))}${hill('M0 80L34 24l30 44 22-30 34 48v34H0z', '#5b77a8')}${hill('M34 24l13 19-7-2-6 6-6-6-6 1zM86 38l11 15-6-1-5 5-5-5-4 1z', w)}${hill('M0 84q34-20 64-4t56-4v44H0z', '#4fae5b')}${hill('M0 104q40-14 120 0v16H0z', '#2f8a48')}${at(6, 62, 0.36, T(27))}${at(28, 70, 0.3, T(27))}${at(84, 66, 0.4, T(27))}${at(54, 84, 0.26, T(9))}${at(12, 6, 0.4, T(4))}`],
  ['เมืองกลางคืน', `<rect width="120" height="120" fill="#1b2559"/>${at(80, 6, 0.32, T(2))}${[[12, 14], [34, 24], [56, 10], [70, 34], [22, 40]].map(([x, y]) => star(x, y, 3, '#ffe9a0')).join('')}${[[0, 56, 22, '#39478f'], [20, 40, 24, '#5263b8'], [42, 62, 20, '#39478f'], [60, 48, 26, '#6a4fb3'], [84, 66, 18, '#39478f'], [100, 52, 22, '#5263b8']].map(([x, y, s, k]) => `<path d="M${x} ${y}h${s}v70h-${s}z" fill="${k}"/>` + Array.from({ length: 8 }, (_, i) => `<path d="M${x + 4 + (i % 2) * (s / 2 - 1)} ${y + 6 + Math.floor(i / 2) * 11}h${s / 2 - 6}v6h-${s / 2 - 6}z" fill="${(i * 7 + x) % 3 ? '#ffd05c' : '#27336f'}"/>`).join('')).join('')}<path d="M0 106h120v14H0z" fill="#101636"/><path d="M6 113h12M30 113h12M54 113h12M78 113h12M102 113h12" stroke="#ffd05c" stroke-width="2.5"/>`],
  ['อวกาศ', `<rect width="120" height="120" fill="#221a4d"/>${[[10, 12], [40, 8], [66, 18], [106, 30], [14, 60], [54, 104], [98, 98], [30, 90]].map(([x, y], i) => star(x, y, 2 + i % 3, '#fff3bf')).join('')}${disc(92, 34, 18, '#e2703a')}<path d="M70 42q24 8 46-18" fill="none" stroke="#ffd98a" stroke-width="5" stroke-linecap="round"/>${disc(22, 96, 26, '#3aa38c')}${disc(14, 88, 6, '#2a7c6b')}${disc(30, 104, 8, '#2a7c6b')}${`<g transform="rotate(38 58 58)">${at(34, 30, 0.52, T(18))}</g>`}${at(78, 74, 0.34, T(10))}`],
  ['ใต้น้ำ', `<rect width="120" height="120" fill="#1f8fb8"/><path d="M0 0h120v26q-30 12-60 0T0 26z" fill="#4fc0dc"/>${hill('M0 98q40-16 120 0v22H0z', '#e8c77c')}<path d="M16 104q-10-20 0-36t-2-28M28 106q10-16 0-30t4-22M104 104q-10-20 0-36t-2-30" fill="none" stroke="#178a55" stroke-width="7" stroke-linecap="round"/>${at(42, 32, 0.46, T(8))}${`<g transform="translate(100 62) scale(-.34 .34)">${T(8)}</g>`}${disc(40, 30, 3, '#d8f6ff')}${disc(34, 20, 4, '#d8f6ff')}${disc(92, 54, 3, '#d8f6ff')}${at(52, 86, 0.28, T(22))}${at(80, 92, 0.24, T(0))}`],
  ['สวนผลไม้', `<rect width="120" height="120" fill="#bfe8f5"/>${at(8, 6, 0.36, T(3))}${at(66, 8, 0.42, T(4))}${hill('M0 66q60-24 120 0v54H0z', '#7cc653')}${hill('M0 92q60-18 120 0v28H0z', '#4c9c3c')}${at(4, 40, 0.44, T(27))}${at(76, 42, 0.46, T(27))}${at(46, 52, 0.32, T(12))}${at(10, 86, 0.3, T(15))}${at(44, 88, 0.28, T(11))}${at(78, 86, 0.3, T(14))}`],
];
export const scene = (i, box = '0 0 120 120') => `<svg viewBox="${box}" aria-hidden="true">${SCENES[i][1]}</svg>`;
