// รูปผู้ชนะ 1080×1350 วาดบน canvas ในเครื่อง ไม่ส่งรูปไปที่ไหน ใช้ทั้งหน้าฉลองและตอนเซฟรูป
import { fullDate, when } from './history.js';

const W = 1080, H = 1350, PAPER = '#fff6e0', GOLD = '#f2a916', INK = '#0b1224', HUES = ['#e8432f', '#f2a916', '#16a06a', '#2a68dc', '#8b5bd6', '#d65a9b', '#1fa0b8'];
const BG = { card: ['#0b3a3c', '#14595a'], bluff: ['#2c0f2e', '#5a1f4a'], board: ['#121a45', '#27378c'], quiz: ['#2a1450', '#54309a'], tap: ['#4a160c', '#9a3318'] };
const F = (w, s) => `${w} ${s}px Mitr, "Noto Sans Thai", sans-serif`;
const first = n => [...String(n).replace(/^[เแโใไ]+/, '')][0] || '?';

export async function poster(r, cat) {
  await Promise.all(['400 40px Mitr', '600 40px Mitr', '40px Bowlby'].map(f => document.fonts.load(f, 'กA').catch(() => {})));
  const c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = W; c.height = H;
  let seed = r.t % 2147483647 || 7;
  const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647;
  const [dark, light] = BG[cat] || BG.card;
  const fit = (s, w, size, max, min = 30) => { do { x.font = F(w, size); } while (x.measureText(s).width > max && (size -= 2) >= min); if (x.measureText(s).width > max) { let k = [...s]; while (k.length > 1 && x.measureText(k.join('') + '…').width > max) k.pop(); s = k.join('') + '…'; } return s; };
  const box = (X, y, w, h, rad, fill) => { x.beginPath(); x.roundRect(X, y, w, h, rad); x.fillStyle = fill; x.fill(); };
  const say = (s, X, y, fill, align = 'center') => { x.textAlign = align; x.fillStyle = fill; x.fillText(s, X, y); };

  // พื้นหลังแสงฉายกับกระดาษสี
  const cy = 500, g = x.createRadialGradient(W / 2, cy, 60, W / 2, cy, 900);
  g.addColorStop(0, light); g.addColorStop(1, dark);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.save(); x.translate(W / 2, cy); x.fillStyle = '#ffffff12';
  for (let i = 0; i < 18; i++) { x.rotate(Math.PI / 9); x.beginPath(); x.moveTo(0, 0); x.lineTo(-90, -1200); x.lineTo(90, -1200); x.fill(); }
  x.restore();
  for (let i = 0; i < 90; i++) { const X = rnd() * W, y = rnd() * 880; if (Math.hypot(X - W / 2, y - cy) < 330 || (Math.abs(X - W / 2) < 400 && (y < 230 || y > 640))) continue; x.save(); x.translate(X, y); x.rotate(rnd() * 6); x.fillStyle = HUES[i % 7]; const s = 12 + rnd() * 16; if (i % 3) x.fillRect(-s / 2, -s / 4, s, s / 2); else { x.beginPath(); x.arc(0, 0, s / 3, 0, 7); x.fill(); } x.restore(); }

  // ป้ายแบรนด์
  x.textBaseline = 'middle'; x.font = '64px Bowlby, Impact';
  const a = x.measureText('RTB').width, b = x.measureText('GAMES').width, L = (W - a - b - 62) / 2;
  say('RTB', L, 92, PAPER, 'left');
  x.save(); x.translate(L + a + 40 + b / 2, 90); x.rotate(-0.05); box(-b / 2 - 22, -46, b + 44, 92, 16, '#e8432f'); x.font = '64px Bowlby, Impact'; say('GAMES', 0, 3, PAPER); x.restore();
  x.font = F(600, 44);
  say(fit(r.n + (r.m && r.m !== r.n ? ` · ${r.m}` : ''), 600, 44, W - 160), W / 2, 184, '#ffe2a0');

  // มงกุฎ + วงชื่อผู้ชนะ
  const wins = r.rows.filter(k => k[3]), solo = wins.length === 1 ? wins[0] : null, R = 150, my = 480;
  const crown = (X, y, s) => { x.save(); x.translate(X, y); x.scale(s, s); x.beginPath(); x.moveTo(-90, 50); x.lineTo(-108, -48); x.lineTo(-50, -4); x.lineTo(0, -84); x.lineTo(50, -4); x.lineTo(108, -48); x.lineTo(90, 50); x.closePath(); x.lineJoin = 'round'; x.lineWidth = 16; x.strokeStyle = INK; x.stroke(); x.fillStyle = GOLD; x.fill(); for (const [i, px, py] of [[0, -108, -54], [1, 0, -92], [2, 108, -54]]) { x.beginPath(); x.arc(px, py, 15, 0, 7); x.stroke(); x.fillStyle = ['#e8432f', '#fff6e0', '#2a68dc'][i]; x.fill(); } x.fillStyle = '#c67f00'; x.fillRect(-88, 24, 176, 20); x.restore(); };
  const face = (X, y, rad, name, hue) => { x.beginPath(); x.arc(X, y, rad + rad * 0.09, 0, 7); x.fillStyle = PAPER; x.fill(); x.beginPath(); x.arc(X, y, rad, 0, 7); x.fillStyle = hue; x.fill(); x.font = F(600, rad); say(first(name), X, y + rad * 0.06, '#fff'); };
  if (solo) face(W / 2, my, R, solo[0], HUES[r.rows.indexOf(solo) % 7]);
  else if (wins.length) { const n = Math.min(wins.length, 5), gap = n > 3 ? 150 : 215, rr = n > 3 ? 82 : 104; wins.slice(0, n).forEach((k, i) => face(W / 2 + (i - (n - 1) / 2) * gap, my + 20, rr, k[0], HUES[r.rows.indexOf(k) % 7])); }
  crown(W / 2, solo ? 316 : wins.length ? 350 : my, solo ? 0.95 : wins.length ? 0.8 : 1.6);

  // ชื่อ
  let y = 730;
  x.save(); x.translate(W / 2, y); x.rotate(-0.02);
  x.font = F(600, 46); const tag = r.win ? 'คุณชนะ!' : wins.length ? 'ผู้ชนะ' : 'จบเกม', tw = x.measureText(tag).width;
  box(-tw / 2 - 40, -42, tw + 80, 84, 18, GOLD); say(tag, 0, 3, INK); x.restore();
  y += 116;
  const head = fit(r.head, 600, solo ? 108 : 84, W - 140, 44);
  say(head, W / 2, y, PAPER);
  y += 92;
  const sub = solo ? solo[1] : wins.map(k => k[0] + (k[1] ? ` (${k[1]})` : '')).join(', ');
  if (sub) { say(fit(sub, 400, solo ? 50 : 38, W - 140, 30), W / 2, y, '#ffe2a0'); y += 40; }

  // อันดับ
  const list = r.rows.length > 1 ? r.rows.slice(0, 4) : [], top = Math.max(y + 14, 962), rowH = Math.min(66, (H - 96 - top) / Math.max(1, list.length));
  list.forEach((k, i) => {
    const Y = top + i * rowH;
    box(90, Y, W - 180, rowH - 8, 16, k[3] ? '#f2a916' : k[4] ? '#ffffff38' : '#ffffff1c');
    const ink = k[3] ? INK : PAPER, my2 = Y + (rowH - 8) / 2 + 3;
    x.font = F(400, 32); const what = fit(k[2], 400, 32, 400, 22); say(what, W - 118, my2, ink, 'right'); const used = x.measureText(what).width;
    say(fit(k[0] + (k[1] ? ` · ${k[1]}` : '') + (k[4] ? ' (คุณ)' : ''), 600, 34, W - 270 - used, 24), 118, my2, ink, 'left');
  });
  const more = r.rows.length - list.length;
  x.font = F(400, 30);
  say(`${fullDate(r.t)} เวลา ${when(r.t).split(' ').pop()} น.${more > 0 && list.length ? ` · เล่นกัน ${r.rows.length} คน` : ''}`, W / 2, H - 46, '#ffffffc8');
  return c;
}

/** มือถือเปิดหน้าแชร์ (เซฟลงอัลบั้มได้) คอมดาวน์โหลดไฟล์; คืน true ถ้าสำเร็จ */
export async function savePoster(canvas, r) {
  const blob = await new Promise(ok => canvas.toBlob(ok, 'image/png')), name = `rtb-${r.g}-${new Date(r.t).toISOString().slice(0, 16).replace(/[T:]/g, '-')}.png`;
  const file = new File([blob], name, { type: 'image/png' });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 20000);
  return true;
}
