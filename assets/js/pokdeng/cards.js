// ไพ่ 52 ใบลาย RTB GAMES CARD และชิป — วาดด้วย SVG ทั้งหมด (ดอกไพ่ p-s p-h p-d p-c อยู่ใน index.html)
import { INK, PAPER } from '../clash/cards.js';

const RED = '#d2321f', GOLD = '#f2a916';
export const SUIT_NAME = { s: 'โพดำ', h: 'โพแดง', d: 'ข้าวหลามตัด', c: 'ดอกจิก' };
export const isRed = c => c[1] === 'h' || c[1] === 'd';
export const rankText = c => (c[0] === 'T' ? '10' : c[0]);
export const cardName = c => `${rankText(c)} ${SUIT_NAME[c[1]]}`;

const use = (s, x, y, w, flip) => `<use href="#p-${s}" x="${x - w / 2}" y="${y - w / 2}" width="${w}" height="${w}"${flip ? ` transform="rotate(180 ${x} ${y})"` : ''}/>`;
const L = 31, R = 69, M = 50;
const PIPS = {
  2: [[M, 32], [M, 118]], 3: [[M, 32], [M, 75], [M, 118]], 4: [[L, 32], [R, 32], [L, 118], [R, 118]],
  5: [[L, 32], [R, 32], [M, 75], [L, 118], [R, 118]], 6: [[L, 32], [R, 32], [L, 75], [R, 75], [L, 118], [R, 118]],
  7: [[L, 32], [R, 32], [M, 53], [L, 75], [R, 75], [L, 118], [R, 118]],
  8: [[L, 32], [R, 32], [M, 53], [L, 75], [R, 75], [M, 97], [L, 118], [R, 118]],
  9: [[L, 32], [R, 32], [L, 61], [R, 61], [M, 75], [L, 89], [R, 89], [L, 118], [R, 118]],
  T: [[L, 32], [R, 32], [M, 46], [L, 61], [R, 61], [L, 89], [R, 89], [M, 104], [L, 118], [R, 118]],
};

const SKIN = '#f6cfa4';
const eyes = `<circle cx="46" cy="47.5" r="1.3" fill="${INK}"/><circle cx="54" cy="47.5" r="1.3" fill="${INK}"/>`;
/** ครึ่งตัวบนของไพ่คน แล้วกลับหัวเป็นครึ่งล่าง */
const PEOPLE = {
  K: (a, b) => `<path fill="${INK}" d="M37 42h26v12q-2 13-13 13T37 54Z"/><path fill="${SKIN}" d="M40 40h20v9q0 8-10 8t-10-8Z"/><path fill="${INK}" d="M41 51q9-4 18 0-3 8-9 8t-9-8Z"/>${eyes}
    <path fill="${GOLD}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round" d="m36 41-3-15 9 6 8-9 8 9 9-6-3 15Z"/><circle cx="50" cy="35" r="2.4" fill="${a}"/>
    <path fill="${a}" d="M22 75q1-14 17-17l11 9 11-9q16 3 17 17Z"/><path fill="${b}" d="m39 58 11 9 11-9 3 2-14 13-14-13Z"/>`,
  Q: (a, b) => `<path fill="${b}" stroke="${INK}" stroke-width="1.4" d="M35 62q-3-31 15-31t15 31q-7 5-15 5t-15-5Z"/><path fill="${SKIN}" d="M41 40h18v9q0 9-9 9t-9-9Z"/>${eyes}<path stroke="${RED}" stroke-width="1.8" stroke-linecap="round" d="M47.5 53.500h5"/>
    <path fill="${GOLD}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round" d="m39 39 1-12 6 6 4-9 4 9 6-6 1 12Z"/>
    <path fill="${a}" d="M24 75q1-13 18-15 8 7 16 0 17 2 18 15Z"/><path fill="none" stroke="${GOLD}" stroke-width="2" d="M41 61q9 11 18 0"/><circle cx="50" cy="68.5" r="2.5" fill="${GOLD}"/>`,
  J: (a, b) => `<path fill="${b}" stroke="${INK}" stroke-width="1.4" d="M37 41h26v14q-2 5-6 5H43q-4 0-6-5Z"/><path fill="${SKIN}" d="M41 40h18v10q0 8-9 8t-9-8Z"/>${eyes}<path fill="none" stroke="${INK}" stroke-width="1.3" stroke-linecap="round" d="M47 53q3 2 6 0"/>
    <path fill="${GOLD}" stroke="${INK}" stroke-width="1.2" d="M61 33q6-13 15-9-1 9-13 13Z"/><path fill="${a}" stroke="${INK}" stroke-width="1.4" d="M34 41q-1-15 17-15 15 0 15 15-16-5-32 0Z"/>
    <path fill="${a}" d="M24 75q1-14 18-16h16q17 2 18 16Z"/><path fill="${GOLD}" d="m40 59 10 7 10-7v7l-10 6-10-6Z"/>`,
};

const cache = new Map();
export function cardSVG(c) {
  if (cache.has(c)) return cache.get(c);
  const [k, s] = c, col = isRed(c) ? RED : INK, t = rankText(c);
  let body;
  if (k === 'A') {
    body = `<use href="#rays" x="0" y="0" width="100" height="150" color="${isRed(c) ? '#f2a916' : '#2a68dc'}" opacity=".16" clip-path="url(#cp)"/><g color="${col}">${use(s, 50, 74, 62)}</g><text class="num" x="50" y="${s === 'd' ? 78 : s === 'h' ? 76 : 83}" text-anchor="middle" font-size="12" fill="${PAPER}">RTB</text>`;
  } else if (PEOPLE[k]) {
    const a = isRed(c) ? '#e8432f' : '#2a68dc', b = isRed(c) ? '#8f2a16' : '#17439c', half = PEOPLE[k](a, b);
    body = `<rect x="20" y="21" width="60" height="108" rx="5" fill="${isRed(c) ? '#fbdcc4' : '#d5e2f3'}" stroke="${col}" stroke-width="1.5"/><g clip-path="url(#half)">${half}</g><g transform="rotate(180 50 75)" clip-path="url(#half)">${half}</g>
      <path stroke="${GOLD}" stroke-width="2.5" d="M20.7 75h58.6"/><g color="${col}">${use(s, 28.5, 31, 12)}${use(s, 71.5, 119, 12, 1)}</g>`;
  } else body = `<g color="${col}">${PIPS[k].map(([x, y]) => use(s, x, y, 19, y > 75)).join('')}</g>`;
  const corner = `<text class="num" x="11.5" y="19.5" text-anchor="middle" font-size="${t.length > 1 ? 12 : 15}" ${t.length > 1 ? 'letter-spacing="-1"' : ''} fill="${col}">${t}</text><g color="${col}">${use(s, 11.5, 28.5, 12)}</g>`;
  const svg = `<svg viewBox="0 0 100 150" aria-hidden="true"><rect x=".6" y=".6" width="98.8" height="148.8" rx="11.5" fill="#fffaf0" stroke="#c9b484" stroke-width="1.2"/>${body}${corner}<g transform="rotate(180 50 75)">${corner}</g><text x="50" y="142.5" text-anchor="middle" class="micro ink">RTB GAMES CARD</text></svg>`;
  cache.set(c, svg);
  return svg;
}

/** ไพ่จิ๋วข้างที่นั่ง: เลขกับดอกตัวใหญ่ อ่านออกแม้เล็ก */
export const miniCard = c => (c ? `<i class="mf ${isRed(c) ? 'red' : ''}"><b>${rankText(c)}</b><svg aria-hidden="true"><use href="#p-${c[1]}"/></svg></i>` : '<i class="mf back"></i>');

const CHIP = { 10: '#2a68dc', 50: '#d2321f', 100: INK, 500: '#b87700' };
export const chipSVG = n => `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="54" r="45" fill="#000" opacity=".3"/><circle cx="50" cy="49" r="46" fill="${CHIP[n] || CHIP[100]}"/><circle cx="50" cy="49" r="40" fill="none" stroke="${PAPER}" stroke-width="12" stroke-dasharray="15.7 26.2"/><circle cx="50" cy="49" r="31" fill="${CHIP[n] || CHIP[100]}" stroke="${PAPER}" stroke-width="3"/>${n ? `<text class="num" x="50" y="${n > 99 ? 57 : 58}" text-anchor="middle" font-size="${n > 99 ? 22 : 26}" fill="${PAPER}">${n}</text>` : `<use href="#s-r" x="37" y="36" width="26" height="26" color="${PAPER}"/>`}</svg>`;
export const chipFly = `<div class="chip-fly">${chipSVG(0)}</div>`;
