// ภาพทั้งหมดของ RTB บันไดงู วาดเองเป็น SVG (คืนค่าเป็นข้อความ ไม่แตะ DOM) พิกัดกระดานหน่วยละ 1 ช่อง
import { INK, PAPER, THINGS, svg } from '../party/art.js';
import { LAYOUTS, GOAL, cellOf, clear } from './engine.js';
export { COLOURS, face, token, die } from '../rich/art.js';

export const PAD = 0.26, LANE = 0.94, W = 10 + PAD * 2, H = W + LANE; // LANE = ลานออกตัวใต้กระดาน
const f = n => +n.toFixed(2), range = n => Array.from({ length: n }, (_, i) => i);
export const at = n => { const [x, y] = cellOf(n); return [x + PAD, y + PAD]; };

/** ห้าดินแดนไล่จากล่างขึ้นบน: [ชื่อ, สีช่อง, สีช่องสลับ, สีร่อง, ของตกแต่ง] */
const flame = `<path d="M50 6c4 22 30 30 30 56a30 30 0 0 1-60 0c0-16 10-22 14-36 8 6 10 12 10 18 6-10 8-22 6-38z" fill="#e8432f" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M50 50c4 10 12 14 12 24a12 12 0 0 1-24 0c0-10 8-14 12-24z" fill="#f2a916"/>`;
export const ZONES = [
  ['ป่าใหญ่', '#d3ebb9', '#bfe0a0', '#8fbf6b', [27, 11, 6]],
  ['ชายหาด', '#ffeab8', '#fddb93', '#d8ab55', [3, 23, 17]],
  ['ทะเลลึก', '#cbeaf5', '#abdcee', '#6fb3cc', [8, 5, 8]],
  ['ภูเขาไฟ', '#ffd5c2', '#f9bda5', '#d68468', [flame, 20, flame]],
  ['เมืองเมฆ', '#e4daf9', '#d2c4f3', '#9f8bd0', [4, 0, 24]],
];
const SKIN = [['#149c68', '#8be0b4'], ['#d65a9b', '#ffc0df'], ['#7b5bd6', '#cdbcff'], ['#e2702a', '#ffd08a'], ['#1f8fb5', '#9fe3f5'], ['#c23b2c', '#ffb3a3'], ['#5f8f1f', '#d3ec8a'], ['#2f58c9', '#aac4ff']];

/** แนวสันหลังงู จากหัวไปหาง */
export function spine(a, z, n = 34) {
  const [x1, y1] = at(a), [x2, y2] = at(z), dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, waves = Math.max(1, Math.round(L / 2.1)), s = a % 2 ? 1 : -1;
  return range(n + 1).map(i => { const t = i / n, o = Math.sin(t * Math.PI * 2 * waves) * 0.3 * s * Math.min(1, t * 5, (1 - t) * 5); return [x1 + dx * t + nx * o, y1 + dy * t + ny * o]; });
}
function snake(a, z, k) {
  const p = spine(a, z), n = p.length - 1, [c, c2] = SKIN[k % SKIN.length], L = [], R = [];
  const wide = t => (t < 0.08 ? 0.12 : t < 0.55 ? 0.12 + 0.045 * Math.sin((t - 0.08) / 0.47 * Math.PI) : 0.12 * (1 - (t - 0.55) / 0.45) + 0.018);
  p.forEach(([x, y], i) => { const [ax, ay] = p[Math.max(0, i - 1)], [bx, by] = p[Math.min(n, i + 1)], l = Math.hypot(bx - ax, by - ay) || 1, w = wide(i / n), ox = -(by - ay) / l * w, oy = (bx - ax) / l * w; L.push(`${f(x + ox)} ${f(y + oy)}`); R.unshift(`${f(x - ox)} ${f(y - oy)}`); });
  const d = `M${[...L, ...R].join('L')}z`, spots = range(Math.floor(n / 3)).map(i => i * 3 + 3).filter(i => i < n * 0.9).map(i => `<circle cx="${f(p[i][0])}" cy="${f(p[i][1])}" r="${f(wide(i / n) * 0.52)}"/>`).join('');
  const deg = f(Math.atan2(p[0][1] - p[2][1], p[0][0] - p[2][0]) * 180 / Math.PI);
  return `<path d="${d}" transform="translate(.05 .09)" fill="${INK}" fill-opacity=".22"/><path d="${d}" fill="${c}" stroke="${INK}" stroke-width=".07" stroke-linejoin="round"/><g fill="${c2}">${spots}</g>
    <g transform="translate(${f(p[0][0])} ${f(p[0][1])}) rotate(${deg})"><path d="M.2 0h.2l.09-.06M.4 0l.09.06" stroke="#e8432f" stroke-width=".045" fill="none" stroke-linecap="round"/><ellipse rx=".3" ry=".24" fill="${c}" stroke="${INK}" stroke-width=".07"/><g fill="#fff" stroke="${INK}" stroke-width=".035"><circle cx=".05" cy="-.13" r=".1"/><circle cx=".05" cy=".13" r=".1"/></g><g fill="${INK}"><circle cx=".09" cy="-.13" r=".05"/><circle cx=".09" cy=".13" r=".05"/><circle cx=".22" cy="-.05" r=".018"/><circle cx=".22" cy=".05" r=".018"/></g></g>`;
}
function ladder(a, z, k) {
  const [x1, y1] = at(a), [x2, y2] = at(z), dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), nx = -dy / L * 0.19, ny = dx / L * 0.19, over = 0.16 / L, [c, c2] = [['#c07a34', '#eab36d'], ['#d9930f', '#ffd36b'], ['#b5563c', '#f0a083']][k % 3];
  const q = (t, s) => `${f(x1 + dx * t + nx * s)} ${f(y1 + dy * t + ny * s)}`, n = Math.max(3, Math.round(L / 0.42)), rails = `M${q(-over, 1)}L${q(1 + over, 1)}M${q(-over, -1)}L${q(1 + over, -1)}`, rungs = range(n).map(i => `M${q((i + 0.5) / n, 1)}L${q((i + 0.5) / n, -1)}`).join('');
  return `<g fill="none" stroke-linecap="round"><path d="${rails}${rungs}" transform="translate(.05 .09)" stroke="${INK}" stroke-opacity=".2" stroke-width=".13"/><path d="${rungs}" stroke="${INK}" stroke-width=".15"/><path d="${rungs}" stroke="${c2}" stroke-width=".085"/><path d="${rails}" stroke="${INK}" stroke-width=".17"/><path d="${rails}" stroke="${c}" stroke-width=".1"/></g>`;
}
const o5 = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
const GIFT = `<path d="M14 46h72v44H14z" fill="#d65a9b" ${o5}/><path d="M8 32h84v16H8z" fill="#ef7fb6" ${o5}/><path d="M43 32h14v58H43z" fill="#f2a916" ${o5}/><path d="M50 32Q28 6 20 18t30 14zM50 32Q72 6 80 18T50 32z" fill="#f2a916" ${o5}/>`;
const CASTLE = `<path d="M10 92V36h14V24h12v12h28V24h12v12h14v56z" fill="${PAPER}" ${o5}/><path d="M36 36V18h28v18z" fill="${PAPER}" ${o5}/><path d="M50 18V3" ${o5}/><path d="M50 3h22l-7 6 7 6H50z" fill="#e8432f" ${o5}/><path d="M38 92V70q12-16 24 0v22z" fill="#8a5a2b" ${o5}/><path d="M20 54h10M70 54h10" ${o5}/>`;
export const gift = svg(GIFT), castle = svg(CASTLE);
export const mark = `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="#f2a916" ${o5}/><path d="M36 38q0-16 15-16t15 14q0 9-10 14-6 3-6 11" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><circle cx="50" cy="78" r="7" fill="${INK}"/></svg>`;
const inner = s => s.replace(/<\/?svg[^>]*>/g, ''), put = (x, y, k, s, more = '') => `<g transform="translate(${f(x)} ${f(y)}) scale(${k})" ${more}>${s}</g>`;

/** กระดานทั้งใบ; map = ช่องพิเศษของเกมนี้ */
export function board(b, map = {}) {
  const jumps = Object.entries(LAYOUTS[b]).map(([a, z]) => [+a, z]), busy = new Set(jumps.flat());
  let tiles = '', nums = '', deco = '';
  for (let z = 0; z < 5; z++) tiles += `<rect x="${PAD}" y="${f(PAD + 8 - z * 2)}" width="10" height="2.01" fill="${ZONES[z][3]}"/>`;
  for (let n = 1; n <= GOAL; n++) {
    const [x, y] = at(n), r = Math.floor((n - 1) / 10), z = ZONES[Math.floor(r / 2)], t = map[n], odd = (r + Math.round(x)) % 2;
    tiles += `<rect x="${f(x - 0.475)}" y="${f(y - 0.475)}" width=".95" height=".95" rx=".13" fill="${n === GOAL ? '#ffd36b' : t === 'quiz' ? '#f6b52c' : t === 'gift' ? '#ffc4de' : z[1 + odd]}"/>`;
    if (t === 'quiz') deco += put(x - 0.33, y - 0.27, 0.0068, inner(mark)); else if (t === 'gift') deco += put(x - 0.31, y - 0.27, 0.0064, GIFT); else if (n === GOAL) deco += put(x - 0.36, y - 0.3, 0.0076, CASTLE);
    else if (!busy.has(n) && (n * 7 + b * 3) % 5 < 2 && clear(b, n)) { const d = z[4][n % 3]; deco += put(x - 0.2, y - 0.16, 0.0052, typeof d === 'string' ? d : THINGS[d][1], 'opacity=".34"'); }
    nums += `<text x="${f(x - 0.41)}" y="${f(y - 0.2)}">${n}</text>`;
  }
  const ups = jumps.filter(([a, z]) => z > a).map(([a, z], i) => ladder(a, z, i)).join(''), downs = jumps.filter(([a, z]) => z < a).map(([a, z], i) => snake(a, z, i)).join('');
  return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><rect width="${W}" height="${H}" rx=".42" fill="${INK}"/><rect x=".09" y=".09" width="${f(W - 0.18)}" height="${f(H - 0.18)}" rx=".35" fill="none" stroke="#f2a916" stroke-width=".05"/>
    <rect x="${PAD}" y="${f(PAD + 10.06)}" width="10" height="${f(LANE - 0.06)}" rx=".16" fill="#2f6b45"/>${tiles}${deco}${ups}${downs}<g font-family="Mitr,sans-serif" font-size=".25" font-weight="600" fill="${INK}" stroke="#fff" stroke-opacity=".85" stroke-width=".07" stroke-linejoin="round" paint-order="stroke">${nums}</g></svg>`;
}
/** ภาพย่อสำหรับชั้นเกมและหน้าวิธีเล่น: ตัดมาเฉพาะช่องแถว/หลักที่ต้องการ */
export const crop = (b, map, x, y, w, h, more = '') => board(b, map).replace(/^<svg[^>]*>/, `<svg class="bt" viewBox="${x} ${y} ${w} ${h}" aria-hidden="true">`).replace(/<\/svg>$/, more + '</svg>');
export const stand = (n, body, k = 0.0076) => { const [x, y] = at(n); return put(x - k * 50, y - k * 62, k, body); };

// ---------- การ์ดและมือดวล ----------
const l = (d, k = INK, w = 6) => `<path d="${d}" fill="none" stroke="${k}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, dots = l => l.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.5" fill="${INK}"/>`).join('');
const ART = {
  gold: `<g transform="rotate(-8 50 50)"><rect x="17" y="17" width="66" height="66" rx="16" fill="#ffc53d" ${o5}/>${dots([[35, 35], [65, 35], [50, 50], [35, 65], [65, 65]])}</g>${l('M12 22l-6-6M88 22l6-6M50 8V2', '#f2a916')}`,
  twin: `<g transform="rotate(-12 34 44)"><rect x="10" y="20" width="46" height="46" rx="11" fill="${PAPER}" ${o5}/>${dots([[23, 33], [43, 53]])}</g><g transform="rotate(10 66 62)"><rect x="44" y="40" width="46" height="46" rx="11" fill="${PAPER}" ${o5}/>${dots([[57, 53], [67, 63], [77, 73]])}</g>`,
  hook: `${l('M62 4v34', '#8a5a2b', 9)}<path d="M50 36h24v12H50z" fill="#8a9ab8" ${o5}/><path d="M56 48h12v16c0 18-10 28-24 28S20 82 20 68l-8 6 10-24 16 18-9-1c0 8 6 14 14 14 8 0 13-7 13-17z" fill="#c3cede" ${o5}/>`,
  swap: `<path d="M10 24h48V8l32 25-32 25V42H10z" fill="#38b6d0" ${o5}/><path d="M90 58H42V42L10 67l32 25V76h48z" fill="#e8432f" ${o5}/>`,
  shield: `<path d="M50 8l36 12v28c0 24-16 36-36 46C30 84 14 72 14 48V20z" fill="#2a68dc" ${o5}/><path d="M50 24l7 15 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2z" fill="#ffd36b" ${o5}/>`,
};
export const cardPic = k => svg(ART[k]);
export const SIGNS = [
  ['ค้อน', svg(`<path d="M44 40h13l4 52H40z" fill="#c98a45" ${o5}/><path d="M18 14h50q16 2 18 20-10-8-18-6v14H18z" fill="#8a9ab8" ${o5}/>`)],
  ['กระดาษ', svg(`<path d="M22 8h42l16 16v68H22z" fill="${PAPER}" ${o5}/><path d="M64 8v16h16" fill="#ecdcb8" ${o5}/>${l('M34 42h34M34 56h34M34 70h22', '#8a9ab8')}`)],
  ['กรรไกร', svg(`<path d="M30 8l26 52-10 6zM70 8L44 60l10 6z" fill="#dfe6f0" ${o5}/><circle cx="32" cy="76" r="14" fill="none" stroke="${INK}" stroke-width="15"/><circle cx="68" cy="76" r="14" fill="none" stroke="${INK}" stroke-width="15"/><circle cx="32" cy="76" r="14" fill="none" stroke="#e8432f" stroke-width="7"/><circle cx="68" cy="76" r="14" fill="none" stroke="#e8432f" stroke-width="7"/>`)],
];
