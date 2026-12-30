// ชิ้นส่วนวาดกระดานและตัวหมากที่ใช้ร่วมกัน (คืนค่าเป็นข้อความ SVG ไม่แตะ DOM)
// พิกัดกระดานหน่วยละ 1 ช่อง; ตัวหมากวาดในกรอบ 100×100
export const INK = '#14213a', PAPER = '#fff6e0', PAPER2 = '#ecdcb8', GOLD = '#f2a916';
export const TEAM = ['#e8432f', '#2a68dc', '#f2a916', '#149c68', '#d65a9b', '#7b5bd6'];
export const DARK = ['#a92a1a', '#173f94', '#a86e00', '#0a6443', '#97336a', '#4c33a0'];
export const TNAME = ['แดง', 'น้ำเงิน', 'เหลือง', 'เขียว', 'ชมพู', 'ม่วง'];

export const svg = (body, box = '0 0 100 100') => `<svg viewBox="${box}" aria-hidden="true">${body}</svg>`;
export const range = n => Array.from({ length: n }, (_, i) => i);

/** กระดานตาราง: คืนขนาด พื้น และจุดกดของทุกช่อง (id = แถว*กว้าง+หลัก) */
export function grid(cols, rows, { check, fill = PAPER, alt = PAPER2, line = '#c9b17c', only, pad = 0.18 } = {}) {
  const spots = {};
  let g = `<rect width="${cols + pad * 2}" height="${rows + pad * 2}" rx=".34" fill="${INK}"/><rect x="${pad}" y="${pad}" width="${cols}" height="${rows}" rx=".12" fill="${fill}"/>`;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const on = !only || only(r, c);
    if (check && (r + c) % 2) g += `<rect x="${pad + c}" y="${pad + r}" width="1.004" height="1.004" fill="${alt}"/>`;
    if (on) spots[r * cols + c] = [pad + c + 0.5, pad + r + 0.5];
  }
  if (!check) {
    for (let c = 1; c < cols; c++) g += `<path d="M${pad + c} ${pad}v${rows}" stroke="${line}" stroke-width=".045"/>`;
    for (let r = 1; r < rows; r++) g += `<path d="M${pad} ${pad + r}h${cols}" stroke="${line}" stroke-width=".045"/>`;
  }
  return { w: cols + pad * 2, h: rows + pad * 2, svg: g, spots };
}
/** กระดานเส้นตัด (หมากล้อม โกโมกุ): วางหมากบนจุดตัด */
export function lines(n, stars = []) {
  const p = 0.7, spots = {}, e = p + n - 1;
  let g = `<rect width="${n - 1 + p * 2}" height="${n - 1 + p * 2}" rx=".4" fill="${INK}"/><rect x=".16" y=".16" width="${n - 1 + p * 2 - 0.32}" height="${n - 1 + p * 2 - 0.32}" rx=".28" fill="#efd6a0"/>`;
  for (let i = 0; i < n; i++) g += `<path d="M${p + i} ${p}V${e}M${p} ${p + i}H${e}" stroke="#8a6a2f" stroke-width=".05"/>`;
  for (const [r, c] of stars) g += `<circle cx="${p + c}" cy="${p + r}" r=".12" fill="#8a6a2f"/>`;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) spots[r * n + c] = [p + c, p + r];
  return { w: n - 1 + p * 2, h: n - 1 + p * 2, svg: g, spots };
}

/** หมากกลมสองชั้น สีตามทีม; mark ช่วยให้แยกทีมได้แม้ตาบอดสี */
export const disc = (p, { king, mark = true } = {}) => svg(`<circle cx="50" cy="54" r="42" fill="${DARK[p]}"/><circle cx="50" cy="48" r="42" fill="${TEAM[p]}"/><circle cx="50" cy="48" r="30" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="4"/>${king
  ? `<path d="M29 60l-4-26 14 11 11-17 11 17 14-11-4 26z" fill="${PAPER}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`
  : mark ? (p % 2 ? '<circle cx="50" cy="48" r="11" fill="#fff" fill-opacity=".85"/>' : '<path d="M50 35l13 13-13 13-13-13z" fill="#fff" fill-opacity=".85"/>') : ''}`);
export const stone = p => svg(`<circle cx="50" cy="55" r="42" fill="#0004"/><circle cx="50" cy="49" r="43" fill="${p ? '#fffaf0' : '#1b2338'}"/><path d="M22 40a30 30 0 0 1 26-22" stroke="${p ? '#fff' : '#6d7a9c'}" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="50" cy="49" r="42" fill="none" stroke="${p ? '#b9a67a' : '#000'}" stroke-width="3"/>`);
export const cross = (p = 0) => svg(`<path d="M24 24l52 52M76 24L24 76" stroke="${DARK[p]}" stroke-width="22" stroke-linecap="round" transform="translate(0 4)"/><path d="M24 24l52 52M76 24L24 76" stroke="${TEAM[p]}" stroke-width="20" stroke-linecap="round"/>`);
export const ring = (p = 1) => svg(`<circle cx="50" cy="54" r="30" fill="none" stroke="${DARK[p]}" stroke-width="20"/><circle cx="50" cy="50" r="30" fill="none" stroke="${TEAM[p]}" stroke-width="19"/>`);
export const pawn = p => svg(`<ellipse cx="50" cy="86" rx="32" ry="10" fill="#0004"/><path d="M50 8a20 20 0 0 1 12 36c4 14 12 24 18 34 2 6-4 10-30 10s-32-4-30-10c6-10 14-20 18-34A20 20 0 0 1 50 8z" fill="${TEAM[p]}" stroke="${DARK[p]}" stroke-width="5" stroke-linejoin="round"/><circle cx="43" cy="22" r="6" fill="#fff" fill-opacity=".6"/>`);
const PIPS = { 1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[28, 28], [50, 50], [72, 72]], 4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]], 6: [[28, 26], [72, 26], [28, 50], [72, 50], [28, 74], [72, 74]] };
export const die = n => svg(`<rect x="5" y="9" width="90" height="88" rx="20" fill="#a38f63"/><rect x="5" y="4" width="90" height="88" rx="20" fill="${PAPER}"/>${PIPS[n].map(([x, y]) => `<circle cx="${x}" cy="${y - 2}" r="9" fill="${n === 1 ? '#e8432f' : INK}"/>`).join('')}`);
