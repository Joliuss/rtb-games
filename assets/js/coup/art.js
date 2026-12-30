// ไพ่ตัวละครและเหรียญของ RTB Coup วาดด้วย SVG ทั้งหมด
import { INK, PAPER } from '../clash/cards.js';
import { ROLES } from './engine.js';

const SKIN = '#f3c79a', GOLD = '#f2a916', DEEP = '#b87700', RED = '#d2321f';
export const HUE = { duke: '#7a3fa6', assassin: '#3b4252', captain: '#2463b8', ambassador: '#14804f', contessa: '#c22f3f' };
const DARK = { duke: '#43205f', assassin: '#1a1e28', captain: '#123a72', ambassador: '#0a4a2d', contessa: '#741622' };
const dots = (y, c = INK) => `<circle cx="44" cy="${y}" r="2" fill="${c}"/><circle cx="56" cy="${y}" r="2" fill="${c}"/>`;
const line = (d, c = INK, w = 1.8) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const head = (y = 56, c = SKIN) => `<path fill="${c}" d="M43 ${y + 10}h14v14q-7 7-14 0Z"/><ellipse cx="50" cy="${y}" rx="14.5" ry="17" fill="${c}"/>`;
const bust = c => `<path fill="${c}" d="M12 116q1-31 24-36l14 6 14-6q23 5 24 36Z"/>`;

const ART = {
  duke: `<path fill="#efe9da" d="M31 72q-7-9-3-18-3-12 8-17 6-9 14-7 8-2 14 7 11 5 8 17 4 9-3 18Z"/>${line('M30 58q5 3 6 9M70 58q-5 3-6 9M34 46q4 1 5 5M66 46q-4 1-5 5', '#c9c0a8')}${bust('#5b2a83')}${head()}<path fill="#efe9da" d="M35 52q2-13 15-13t15 13q-7-6-15-6t-15 6Z"/>${dots(55)}${line('M40 50q4-2 7 0M53 50q3-2 7 0')}<path fill="#d9d0ba" d="M50 62q-4-2-8 0-3 2-5 0 2 6 7 5 4-1 6-3 2 2 6 3 5 1 7-5-2 2-5 0-4-2-8 0Z"/><path fill="${PAPER}" d="m50 88-10-8 2-5q8 5 16 0l2 5Z"/><path fill="${PAPER}" d="m50 86-7 22 7 6 7-6Z"/><path fill="${RED}" d="m50 90-3 4 3 4 3-4Z"/><path fill="${GOLD}" d="M12 104q1-14 10-19l9 5q-10 5-10 16Zm76 0q-1-14-10-19l-9 5q10 5 10 16Z"/>${line('M34 84l-4 30M66 84l4 30', GOLD, 2)}<path fill="${GOLD}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round" d="m36 32-3-15 9 6 8-11 8 11 9-6-3 15Z"/><circle cx="50" cy="26" r="2.600" fill="${RED}"/>`,
  assassin: `<path fill="#11141b" d="M50 20q28 5 28 44 0 14-7 24H29q-7-10-7-24 0-39 28-44Z"/>${bust('#232936')}<ellipse cx="50" cy="58" rx="17" ry="20" fill="#0a0c11"/><path fill="${SKIN}" d="M34 55q16-9 32 0v6q-16 5-32 0Z"/><path fill="#f7f3e8" d="m38 58 8-1.500-3 4Zm24 0-8-1.500 3 4Z"/>${line('m37 53 9 3M63 53l-9 3', '#11141b', 2.4)}<path fill="#8f1d26" d="M33 62q17 6 34 0-1 13-8 19-9 6-18 0-7-6-8-19Z"/>${line('M37 69q13 5 26 0M40 75q10 4 20 0', '#5f0f17', 1.5)}<path fill="#8f1d26" d="M33 82q17 12 34 0l5 6q-22 16-44 0Z"/><g transform="rotate(24 74 88)"><path fill="#e6ecf3" d="M71 84V54l4-9 4 9v30Z"/><path fill="#aeb9c6" d="M75 45l4 9v30h-4Z"/><rect x="64" y="84" width="22" height="5" rx="2.500" fill="${GOLD}"/><rect x="72" y="89" width="6" height="15" fill="#5b3216"/><circle cx="75" cy="106" r="4" fill="${GOLD}"/></g><path fill="${SKIN}" d="M61 95q7-5 14 1l-2 8q-8 3-13-2Z"/>`,
  captain: `<path fill="#3b2415" d="M33 52q-6 18 2 28h30q8-10 2-28Z"/>${bust('#1b4d91')}${head(58)}<path fill="#3b2415" d="M35 60q0 22 15 24 15-2 15-24-3 7-8 6-7-4-14 0-5 1-8-6Z"/>${line('M45 70q5 3 10 0', '#c98a6a', 2)}${dots(57)}${line('M40 52l7 1M60 52l-7 1', '#3b2415', 2.4)}<path fill="#122f5c" d="M18 47q6-22 32-25 26 3 32 25-10-6-19-2-13 5-26 0-9-4-19 2Z"/>${line('M18 47q6-22 32-25 26 3 32 25-10-6-19-2-13 5-26 0-9-4-19 2Z', GOLD, 2)}<circle cx="50" cy="35" r="6" fill="${PAPER}"/>${line('M50 31v8M47 33h6M46.500 36.500q3.500 4 7 0', '#122f5c', 1.4)}<path fill="${PAPER}" d="m50 86-8 10 8 18 8-18Z"/><path fill="${GOLD}" d="M14 103q2-13 12-18l8 6q-9 4-10 13Zm72 0q-2-13-12-18l-8 6q9 4 10 13Z"/><circle cx="37" cy="100" r="2.400" fill="${GOLD}"/><circle cx="35" cy="109" r="2.400" fill="${GOLD}"/><circle cx="63" cy="100" r="2.400" fill="${GOLD}"/><circle cx="65" cy="109" r="2.400" fill="${GOLD}"/>`,
  ambassador: `${bust('#1c6b46')}${head()}<path fill="#201812" d="M34 56q-3-22 16-23 19 1 16 23-2-10-8-12-9 3-17-1-5 3-7 13Z"/><path fill="#201812" d="M44 68q6 10 12 0l-2 9q-4 4-8 0Z"/>${line('M43 65q4-3 7 0 3-3 7 0', '#201812', 2.2)}${dots(56)}${line('M40 51q4-2 7 0M53 51q3-2 7 0', '#201812')}<path fill="${PAPER}" d="m50 88-12-8 3-6q9 7 18 0l3 6Z"/><path fill="${GOLD}" d="m27 84 9-4 34 34H56Z"/>${line('M50 88v26', '#0d4a2e', 1.6)}<g transform="rotate(-14 70 96)"><rect x="54" y="84" width="34" height="20" fill="#f6e7bd"/><rect x="50" y="82" width="6" height="24" rx="3" fill="#d9c28a"/><rect x="86" y="82" width="6" height="24" rx="3" fill="#d9c28a"/>${line('M60 90h20M60 95h20M60 100h9', '#9c8449', 1.6)}<circle cx="78" cy="101" r="4.500" fill="${RED}"/></g><circle cx="33" cy="98" r="5" fill="${GOLD}"/>${line('m33 95 1 2 2 .3-1.500 1.500.4 2.200-1.900-1-1.900 1 .4-2.200L30 97.300l2-.3Z', DEEP, 1)}`,
  contessa: `<path fill="#4a1d12" d="M28 70q-3-14 5-22-3-22 17-24 20 2 17 24 8 8 5 22-5 12-10 10H38q-5 2-10-10Z"/><circle cx="50" cy="26" r="9" fill="#4a1d12"/>${line('M43 27q7-6 14 0M34 47q7-10 16-10t16 10', '#7c3a26', 1.6)}<path fill="${SKIN}" d="M26 98q4-14 17-18h14q13 4 17 18Z"/>${head()}<path fill="#4a1d12" d="M34 57q0-18 16-18t16 18q-3-10-10-11-11 4-16 1-4 2-6 10Z"/>${line('M40 55q4 3 7 0M53 55q3 3 7 0')}${line('M39.500 50q4-3 7.500-1M53 49q3.500-2 7.500 1', '#4a1d12', 1.5)}<path fill="${RED}" d="M45 65q3-3 5-1 2-2 5 1-5 5-10 0Z"/><circle cx="60" cy="61" r="1" fill="${INK}"/><path fill="#b5202f" d="M14 116q2-22 18-26 8 7 18 7t18-7q16 4 18 26Z"/>${line('M32 90q8 8 18 8t18-8', GOLD, 2)}<path fill="${GOLD}" d="m50 83-4 5 4 6 4-6Z"/>${line('M39 81q5 5 11 5t11-5', GOLD, 1.8)}<circle cx="35.500" cy="64" r="2.300" fill="${GOLD}"/><circle cx="64.500" cy="64" r="2.300" fill="${GOLD}"/><circle cx="50" cy="20" r="3" fill="${GOLD}"/><g transform="rotate(12 76 104)"><path fill="${PAPER}" d="M76 114 58 90q18-13 36 0Z"/><path fill="${RED}" d="M58 90q18-13 36 0l-3 4q-15-10-30 0Z"/>${line('M76 113 66 89M76 113l0-28M76 113l10-24', '#cdbd97', 1.4)}</g>`,
};
/** เครื่องหมายเล็กประจำตัว ใช้มุมไพ่และปุ่ม */
const PIP = {
  duke: '<path d="m3 17-1-10 5 4 5-7 5 7 5-4-1 10Z"/>', assassin: '<path d="M12 2l3 5v8H9V7Zm-6 13h12v2.500H6Zm4.500 2.500h3V22h-3Z"/>',
  captain: '<path d="M12 2a3 3 0 0 1 1.300 5.700V10H17v2.500h-3.700v6.200Q17 18 18 14h2.500q-1 7.500-8.500 8-7.500-.5-8.500-8H6q1 4 4.700 4.700v-6.200H7V10h3.700V7.700A3 3 0 0 1 12 2Z"/>',
  ambassador: '<path d="M5 3h12v13h3v2q0 3-3 3H8q-3 0-3-3Zm3 4v2h6V7Zm0 4v2h6v-2Z" fill-rule="evenodd"/>', contessa: '<path d="M12 21 2 9q10-9 20 0Zm0-4.500L16 9q-4-2-8 0Z" fill-rule="evenodd"/>',
};
const fix = s => s.replace(/(\.\d)00\b/g, '$1');
export const pip = r => `<svg class="pip" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${PIP[r]}</svg>`;

const cache = new Map();
const frame = (a, b, art, name, en, mark) => fix(`<svg viewBox="0 0 100 150" aria-hidden="true"><rect x=".6" y=".6" width="98.8" height="148.8" rx="11.500" fill="${PAPER}" stroke="#c9b484" stroke-width="1.200"/><g clip-path="url(#rolebox)"><rect x="6" y="6" width="88" height="108" fill="${a}"/><path fill="${b}" d="M6 6h88v108h-9V56a35 35 0 0 0-70 0v58H6Z"/><path fill="none" stroke="${GOLD}" stroke-width="1.600" d="M15 114V56a35 35 0 0 1 70 0v58"/>${art}</g>${mark ? `<g fill="${GOLD}"><g transform="translate(8.500 8.500) scale(.62)">${mark}</g><g transform="translate(76.600 8.500) scale(.62)">${mark}</g></g>` : ''}
  <text x="50" y="131" text-anchor="middle" font-family="Mitr,sans-serif" font-weight="600" font-size="${name.length > 7 ? 13 : 15}" fill="${INK}">${name}</text><text x="50" y="142.500" text-anchor="middle" font-family="Bowlby,Impact,sans-serif" font-size="6.800" letter-spacing=".6" fill="${b}">${en}</text></svg>`);
export function roleSVG(r) {
  if (!cache.has(r)) cache.set(r, frame(HUE[r], DARK[r], ART[r], ROLES[r].name, ROLES[r].en, PIP[r]));
  return cache.get(r);
}
export const roleFace = r => fix(`<svg viewBox="14 14 72 72" aria-hidden="true"><rect width="100" height="120" fill="${HUE[r]}"/>${ART[r]}</svg>`);

const coin = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cy="2.500" rx="13" ry="13" fill="${DEEP}"/><circle r="13" fill="${GOLD}"/><circle r="9.500" fill="none" stroke="#ffe08a" stroke-width="1.800"/><path fill="#fff3c4" d="m0-6 1.800 3.700 4 .6-2.900 2.900.7 4L0 3.300l-3.600 1.900.7-4L-5.800-1.700l4-.6Z"/></g>`;
export const coinSVG = fix(`<svg class="coin" viewBox="-14 -14 28 31" aria-hidden="true">${coin(0, 0)}</svg>`);
const PLAIN = {
  income: ['#2f5d50', '#1a3a31', coin(50, 66, 2.1), 'รายได้', '+1'],
  aid: ['#2f5d50', '#1a3a31', coin(39, 74, 1.7) + coin(61, 60, 1.7), 'เงินช่วยเหลือ', '+2'],
  coup: ['#a62a1d', '#5e130b', `<g transform="rotate(-42 50 66)"><path fill="#e6ecf3" d="M46 74V32l4-9 4 9v42Z"/><rect x="38" y="74" width="24" height="5" rx="2.500" fill="${GOLD}"/><rect x="47" y="79" width="6" height="13" fill="#3b2415"/></g><g transform="rotate(42 50 66)"><path fill="#cfd8e2" d="M46 74V32l4-9 4 9v42Z"/><rect x="38" y="74" width="24" height="5" rx="2.500" fill="${GOLD}"/><rect x="47" y="79" width="6" height="13" fill="#3b2415"/></g><path fill="${GOLD}" stroke="${INK}" stroke-width="1.400" stroke-linejoin="round" d="m37 112-4-19 10 7 7-12 7 12 10-7-4 19Z"/>`, 'รัฐประหาร', '−7'],
};
export const plainSVG = a => { if (!cache.has(a)) { const [x, y, art, name, en] = PLAIN[a]; cache.set(a, frame(x, y, art, name, en)); } return cache.get(a); };
/** ไพ่จิ๋วที่เปิดแล้วข้างที่นั่ง */
export const roleMini = r => fix(`<svg viewBox="26 20 48 72" aria-hidden="true"><rect width="100" height="120" fill="${HUE[r]}"/>${ART[r]}</svg>`);
