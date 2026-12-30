// แผงอีโมจิของช่องแชท: แตะเพื่อแทรกตรงตำแหน่งที่พิมพ์ค้างไว้ ใช้อีโมจิของเครื่อง ไม่ต้องโหลดรูป
import { local } from './store.js';

const ALL = '😂 🤣 😆 😊 😍 🥰 😘 😋 😎 🤓 😏 😜 🤪 🤔 🤨 😐 🙄 😬 😳 😱 😨 🥶 😰 😢 😭 😤 😡 🤬 😴 🤯 🥳 😇 🤫 🤥 🤭 🤡 👻 💀 🤖 🐺 🌕 🌙 🗳️ 🔪 🏹 🧪 🔮 🛡️ ⚰️ 🩸 🔥 💥 💯 ❤️ 💔 👀 👍 👎 👏 🙏 🤝 💪 ✌️ 🤞 👌 👉 👈 🍺 🍿 🎉 🏆'.split(' ');
const KEY = 'rtb.emoji';
const recent = () => (local.get(KEY) || '').split(' ').filter(x => ALL.includes(x)).slice(0, 8);

const loose = /[\s\ufe0f\u200d]/gu;
/** ข้อความที่มีแต่อีโมจิไม่กี่ตัว แสดงตัวใหญ่ */
export const onlyEmoji = t => { const x = t.replace(loose, ''); return !!x && [...x].length <= 6 && /^[\p{Extended_Pictographic}\u{1f3fb}-\u{1f3ff}]+$/u.test(x); };

/** ผูกปุ่มเปิดปิดกับแผง; on(open) ถูกเรียกทุกครั้งที่เปิดหรือปิด */
export function emojiPanel(button, panel, input, on) {
  const set = open => {
    if (panel.hidden === !open) return;
    panel.hidden = !open;
    button.setAttribute('aria-expanded', open);
    if (open) panel.innerHTML = [...new Set([...recent(), ...ALL])].map(x => `<button type="button">${x}</button>`).join('');
    on?.(open);
  };
  button.onclick = () => { const open = panel.hidden; if (open && matchMedia('(pointer: coarse)').matches) input.blur(); set(open); };
  panel.onmousedown = e => { if (e.target.closest('button')) e.preventDefault(); }; // คีย์บอร์ดไม่หุบระหว่างเลือก
  panel.onclick = e => {
    const x = e.target.closest('button')?.textContent;
    if (!x || input.value.length + x.length > input.maxLength) return;
    input.setRangeText(x, input.selectionStart, input.selectionEnd, 'end');
    local.set(KEY, [x, ...recent().filter(r => r !== x)].slice(0, 8).join(' '));
  };
  const esc = e => { if (e.key === 'Escape' && !panel.hidden) { e.stopPropagation(); set(false); input.focus(); } };
  panel.onkeydown = esc;
  button.onkeydown = esc;
  return { close: () => set(false), get open() { return !panel.hidden; } };
}
