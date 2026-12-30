// หน้าตาของเกมปริศนาและเกมแตะไวบนชั้นเกม เมนู ล็อบบี้ และหน้าวิธีเล่น สร้างจากข้อมูลของเกมนั้น
import { esc } from '../ui.js';
import { partyTable } from './table.js';
import { INK, PAPER, svg } from './art.js';

const cup = svg(`<path d="M20 22H8c0 18 6 30 20 32M80 22h12c0 18-6 30-20 32" fill="none" stroke="${INK}" stroke-width="7"/><path d="M20 10h60v26c0 22-14 34-30 34S20 58 20 36z" fill="#f2a916" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M50 22l5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2z" fill="${PAPER}"/><path d="M44 70h12v10h14v12H30V80h14z" fill="${INK}"/>`);
const points = svg(`<text x="50" y="46" text-anchor="middle" font-family="Bowlby" font-size="30" fill="#f2a916">1000</text><path d="M12 62h76" stroke="${PAPER}" stroke-opacity=".3" stroke-width="12" stroke-linecap="round"/><path d="M12 62h48" stroke="#f2a916" stroke-width="12" stroke-linecap="round"/>`);

export function partyInfo(P) {
  const art = [`<svg class="bt" viewBox="0 0 150 100" aria-hidden="true">${P.thumb()}</svg>`];
  return {
    id: P.id, name: P.name, logo: P.name, cat: P.cat, tone: P.tone, Table: partyTable(P), art,
    min: 1, max: 30, best: P.best, room: 30, soloBots: 3, text: P.text, lead: P.text,
    modes: Object.fromEntries(Object.entries(P.modes).map(([k, m]) => [k, { ...m, art }])),
    options: () => [
      ['rounds', 'กี่รอบ', P.rounds.map(n => [n, `${n} รอบ`])],
      ['bot', 'ฝีมือบอท', [['easy', 'ง่าย'], ['mid', 'กลาง'], ['hard', 'ยาก']]],
    ],
    steps: [...P.how.map(([h, p, pic]) => ({ h, p, pic: [pic()] })), { h: 'เก็บแต้มทุกรอบ', p: P.teams ? 'รอบละไม่เกิน 1,000 แต้ม เล่นครบแล้วใครแต้มรวมมากสุดชนะ' : 'รอบละไม่เกิน 1,000 แต้ม ยิ่งดีและยิ่งไวยิ่งได้มาก เล่นครบแล้วใครแต้มรวมมากสุดชนะ', pic: [points] }],
    more: () => '<h3>เล่นพร้อมกันทั้งห้อง</h3><p>ทุกคนได้โจทย์เดียวกันพร้อมกัน เล่นได้ตั้งแต่คนเดียวถึง 30 คน ไม่ต้องรอตาใคร คนที่เข้ามากลางเกมได้ลงรอบถัดไปเลย ถ้าใครหลุดบอทจะเล่นแทนจนกว่าจะกลับมา</p>',
    result(v) {
      const win = v.winners || [], names = win.map(id => v.players.find(p => p.id === id)?.name).filter(Boolean);
      return {
        art: cup, title: !names.length ? 'รอบนี้ไม่มีใครได้แต้ม' : win.length > 1 ? `${esc(names.slice(0, 3).join(' '))} แต้มเท่ากัน` : win[0] === v.you ? 'คุณชนะ!' : `${esc(names[0])} ชนะ`,
        rows: [...v.players].sort((a, b) => b.score - a.score).map(p => [p.id, p.name, `${p.score.toLocaleString('en')} แต้ม`, win.includes(p.id)]),
      };
    },
  };
}
