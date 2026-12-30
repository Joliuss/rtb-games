// เช็กว่าเว็บมีเวอร์ชันใหม่ไหม แล้วรีเฟรชให้เองเฉพาะตอนที่ไม่ขัดจังหวะการเล่น
import { VERSION } from './version.js';
import { session } from './store.js';

const TRIED = 'rtb.upd', EVERY = 90e3;
let next = null, asked = 0;

/** โหลดไฟล์ใหม่เข้าแคชให้ครบก่อน ไม่งั้นรีเฟรชแล้วได้ของเก่าปนของใหม่ */
async function fetchAll(files) { await Promise.all(files.map(f => fetch(f, { cache: 'reload' }).then(r => { if (!r.ok) throw new Error(f); }))); }
async function look() {
  if (next || document.hidden || Date.now() - asked < 8e3) return;
  asked = Date.now();
  try {
    const r = await (await fetch('version.json?t=' + asked, { cache: 'no-store' })).json();
    if (!r.v || r.v === VERSION || session.get(TRIED) === r.v) return; // ลองรุ่นนี้แล้วยังไม่เปลี่ยน อย่าวนรีเฟรช
    await fetchAll(r.files);
    next = r.v;
  } catch { /* เน็ตหลุดหรือไม่มีไฟล์เวอร์ชัน: ไว้รอบหน้า */ }
}
export function reloadNow() { session.set(TRIED, next); session.set('rtb.fresh', '1'); location.reload(); }
/** when() ตอบ 'go' รีเฟรชได้เลย, 'ask' ให้คนกดเอง, อื่นๆ รอก่อน; ask() วาดปุ่ม */
export function watchUpdate(when, ask) {
  let calm = 0, shown = false;
  setTimeout(look, 4000);
  setInterval(look, EVERY);
  document.addEventListener('visibilitychange', look);
  setInterval(() => {
    if (!next) return;
    const w = when();
    calm = w === 'go' ? calm + 1 : 0;
    if (calm >= 3) reloadNow(); // นิ่งต่อเนื่องราว 3 วินาที
    if (w === 'ask' && !shown) { shown = true; ask(); }
  }, 1000);
}
/** เพิ่งรีเฟรชมาเพราะอัปเดตหรือเปล่า */
export function justUpdated() { const f = session.get('rtb.fresh'); session.del('rtb.fresh'); return !!f; }
