// ประวัติการเล่น: เก็บในเครื่องของแต่ละคนเท่านั้น จดทันทีที่เกมจบ ไม่ต้องรอหน้าสรุป
import { local } from './store.js';

const KEY = 'rtb.log', CAP = 80;
const text = s => String(s ?? '').replace(/<small[\s\S]*?<\/small>/g, '').replace(/<[^>]*>/g, '').replace(/&(amp|lt|gt|quot|#39);/g, (_, k) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[k]).trim();

export function records() { try { const l = JSON.parse(local.get(KEY) || '[]'); return Array.isArray(l) ? l.filter(r => r && r.t && Array.isArray(r.rows)) : []; } catch { return []; } }
export const clearRecords = () => local.del(KEY);

/** แปลงผลเกมเป็นบันทึกหนึ่งรายการ; x = G.result(v), rows ในบันทึก = [ชื่อ, ชื่อจริง, ผล, ชนะ, เป็นเรา] */
export function makeRecord(G, v, x, members = [], now = Date.now()) {
  const won = new Set((v.winners || [v.winner]).filter(id => id !== null && id !== undefined));
  const real = id => { const m = members.find(k => k.id === id); return m?.real && m.real !== m.name ? m.real : ''; };
  const rows = x.rows.slice(0, 30).map(([id, name, what]) => [text(name), real(id), text(what), won.has(id) ? 1 : 0, id === v.you ? 1 : 0]);
  const wins = rows.filter(r => r[3]), mine = rows.find(r => r[4]);
  return { t: now, g: G.id, n: G.name, m: G.modes[v.mode]?.name || '', head: wins.length === 1 ? wins[0][0] : text(x.title).replace(/ ?คุณชนะ.*$/, '') || 'จบเกม', win: mine ? mine[3] : 0, in: mine ? 1 : 0, rows };
}
const same = (a, b) => a.g === b.g && JSON.stringify(a.rows) === JSON.stringify(b.rows);
/** บันทึก; รีเฟรชหน้าสรุปแล้วผลเดิมไม่ถูกจดซ้ำ (fresh = เพิ่งเห็นเกมจบกับตา) */
export function remember(r, fresh) {
  const l = records();
  if (!fresh && l[0] && same(l[0], r) && r.t - l[0].t < 36e5) return l[0];
  local.set(KEY, JSON.stringify([r, ...l].slice(0, CAP)));
  return r;
}

const D = 864e5, day0 = t => new Date(t).setHours(0, 0, 0, 0);
export function when(t, now = Date.now()) {
  const d = new Date(t), hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`, ago = Math.round((day0(now) - day0(t)) / D);
  return `${ago === 0 ? 'วันนี้' : ago === 1 ? 'เมื่อวาน' : d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' })} ${hm}`;
}
export const fullDate = t => new Date(t).toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' });
/** สรุปยอด: เล่นกี่รอบ ชนะกี่รอบ และเกมที่ชนะบ่อยสุด */
export function tally(l) {
  const won = l.filter(r => r.win), by = {};
  for (const r of won) by[r.n] = (by[r.n] || 0) + 1;
  const top = Object.entries(by).sort((a, b) => b[1] - a[1])[0];
  return { played: l.filter(r => r.in).length, won: won.length, top: top ? top[0] : '' };
}
