// หน้าตาของเกมกระดานบนชั้นเกม เมนู ล็อบบี้ และหน้าวิธีเล่น สร้างจากกติกาของเกมนั้นโดยตรง
import { esc } from '../ui.js';
import { boardTable, colourOf } from './table.js';
import { svg, INK, PAPER, TEAM } from './geo.js';

/** กระดานพร้อมตัวหมากเป็นภาพนิ่งภาพเดียว */
export function thumb(L, s, mode) {
  const n = s.k || 2, B = L.board(mode, n), f = x => +x.toFixed(3), line = s.end?.line, box = s.crop || L.crop || [0, 0, f(B.w), f(B.h)];
  const mark = (id, body) => (B.spots[id] ? `<g transform="translate(${f(B.spots[id][0])} ${f(B.spots[id][1])})">${body}</g>` : ''); // ช่องที่เดินได้ในหน้าวิธีเล่น
  const bits = L.pieces(s, 0, mode).map(p => {
    const [w, h] = Array.isArray(p.size) ? p.size : [p.size || 1, p.size || 1], x = B.spots[p.at][0] + (p.dx || 0), y = B.spots[p.at][1] + (p.dy || 0);
    const g = p.svg.replace('<svg ', `<svg x="${f(x - w / 2)}" y="${f(y - h / 2)}" width="${w}" height="${h}" ${Array.isArray(p.size) ? 'preserveAspectRatio="none" ' : ''}`);
    return `<g${L.turns && p.own === 1 ? ` transform="rotate(180 ${f(x)} ${f(y)})"` : ''}${line && !line.includes(p.at) ? ' opacity=".45"' : ''}>${g}</g>`;
  }).join('');
  const marks = (s.sel !== undefined ? mark(s.sel, '<circle r=".5" fill="none" stroke="#f2a916" stroke-width=".1"/>') : '') + (s.hint || []).map(id => mark(id, `<circle r=".2" fill="#159a68" stroke="${PAPER}" stroke-width=".07"/>`)).join('');
  return `<svg class="bt" viewBox="0 0 ${box[2]} ${box[3]}" aria-hidden="true"><svg width="${box[2]}" height="${box[3]}" viewBox="${box.join(' ')}">${B.svg}${bits}${B.over || ''}${marks}</svg></svg>`;
}
const trophy = c => svg(`<path d="M20 22h-12c0 18 6 30 20 32M80 22h12c0 18-6 30-20 32" fill="none" stroke="${INK}" stroke-width="7"/><path d="M20 10h60v26c0 22-14 34-30 34S20 58 20 36z" fill="${c}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M50 22l5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2z" fill="${c === PAPER || c === '#fffaf0' || c === TEAM[2] ? INK : PAPER}"/><path d="M44 70h12v10h14v12H30V80h14z" fill="${INK}"/>`);

export function boardInfo(L) {
  const first = Object.keys(L.modes)[0], small = L.thumbMode || first, many = Math.min(4, L.max), cache = {}, seats = L.min === L.max;
  const start = (mode, s) => ({ ...L.init(s?.k || many, mode), end: null, ...s });
  const pic = (key, s, mode = small) => cache[key] ||= [thumb(L, start(mode, s), mode)];
  return {
    id: L.id, name: L.name, logo: L.name, cat: 'board', tone: L.tone, Table: boardTable(L), board: true,
    min: L.min, max: L.max, best: L.best, room: 30, soloBots: L.soloBots || 1, text: L.text, lead: L.text,
    get art() { return pic('demo', L.demo); },
    modes: Object.fromEntries(Object.entries(L.modes).map(([k, m]) => [k, { ...m, get art() { return k === small ? pic('demo', L.demo) : pic(k, null, k); } }])),
    options: () => [
      ['timer', 'เวลาต่อตา', [[20, '20 วิ'], [45, '45 วิ'], [120, '2 นาที']]],
      ...(L.luck ? [] : [['bot', 'ฝีมือบอท', [['easy', 'ง่าย'], ['mid', 'กลาง'], ['hard', 'ยาก']]]]),
    ],
    lobby: l => (l.members.length > L.max ? `<p class="bd-note">เล่นทีละ ${L.max} คน ที่เหลือดูสดในห้อง จบแล้วผู้ชนะได้อยู่ต่อ คนที่รอนานสุดได้ลงก่อน</p>` : ''),
    get steps() { return L.how.map(([h, p, s], i) => ({ h, p, pic: pic('how' + i, s || L.demo) })); },
    more: () => (L.more || '') + `<h3>เล่นกันหลายคน</h3><p>${seats ? 'เกมนี้เล่นทีละสองคน' : `เกมนี้เล่นพร้อมกันได้ ${L.min}–${L.max} คน`} แต่เข้าห้องได้ถึง 30 คน คนที่เหลือดูสดแล้วผลัดกันลง ผู้ชนะได้อยู่ต่อ ถ้าใครหลุดบอทจะเล่นแทนจนกว่าจะกลับมา</p>`,
    result(v) {
      const w = v.players.find(p => p.id === v.winner), i = v.players.indexOf(w), unit = L.scoreName ? L.scoreName + ' ' : '';
      const s = v.players.map((p, k) => [p, k]).sort((a, b) => (b[0] === w) - (a[0] === w));
      return {
        art: trophy(w ? colourOf(L, i) : '#b9c2cc'), team: true,
        title: `${w ? (w.id === v.you ? 'คุณชนะ!' : `${esc(w.name)} ชนะ`) : 'เสมอกัน'}${v.s.end?.why ? `<small class="bd-why">${esc(v.s.end.why)}</small>` : ''}`,
        rows: s.map(([p, k]) => [p.id, p.name, L.score && L.score(v.s, k) !== '' ? `${unit}${L.score(v.s, k)}` : L.who?.[k] || '', p === w]),
      };
    },
  };
}
