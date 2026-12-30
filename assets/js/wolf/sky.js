// ฉากหมู่บ้าน: ดวงอาทิตย์กับดวงจันทร์อยู่บนวงล้อเดียวกัน หมุนครึ่งรอบเมื่อเปลี่ยนเวลา (ขยับเฉพาะ transform/opacity)
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const stars = Array.from({ length: 70 }, () => `<circle cx="${(rnd() * 1000).toFixed(0)}" cy="${(rnd() * 420).toFixed(0)}" r="${(0.8 + rnd() * 1.7).toFixed(1)}"/>`);
const house = (x, w, h, roof, chim) => `<path d="M${x} 200v-${h}l${w / 2}-${roof} ${w / 2} ${roof}v${h}Z"/>${chim ? `<path d="M${x + w * 0.68} ${200 - h - roof * 0.2}v-${roof}h${w * 0.11}v${roof}Z"/>` : ''}`;
const lamp = (x, y, w = 9, h = 12) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5"/>`;
const pine = (x, s) => `<path d="M${x} ${200 - 74 * s}l${17 * s} ${30 * s}h-${8 * s}l${15 * s} ${24 * s}h-${10 * s}l${12 * s} ${20 * s}h-${52 * s}l${12 * s}-${20 * s}h-${10 * s}l${15 * s}-${24 * s}h-${8 * s}Z"/>`;
const eyes = (x, y, d) => `<g class="eyes" style="animation-delay:${d}s"><path d="m${x} ${y} 9 3-7 3Zm24 0-9 3 7 3Z"/></g>`;

export const SKY = `<i class="s-night"></i><i class="s-dusk"></i><i class="s-day"></i>
<svg class="stars" viewBox="0 0 1000 420" preserveAspectRatio="xMidYMin slice"><g>${stars.slice(0, 35).join('')}</g><g class="tw">${stars.slice(35).join('')}</g></svg>
<div class="wheel"><svg class="sun" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#ffd97a" opacity=".35"/><circle cx="50" cy="50" r="33" fill="#ffdf8f"/></svg><svg class="moon" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#fff3cf" opacity=".14"/><circle cx="50" cy="50" r="36" fill="#fbeec2"/><g fill="#d9c998"><circle cx="38" cy="42" r="7"/><circle cx="60" cy="36" r="4"/><circle cx="58" cy="62" r="9"/><circle cx="36" cy="65" r="4"/></g></svg></div>
<svg class="clouds" viewBox="0 0 1200 200" preserveAspectRatio="xMidYMin slice">${[[150, 80, 1.1], [560, 52, 0.75], [840, 104, 1], [1080, 44, 0.8]].map(([x, y, s]) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-50 20a17 17 0 0 1 3-33 26 26 0 0 1 48-10 20 20 0 0 1 33 14 15 15 0 0 1 4 29Z"/>`).join('')}</svg>
<svg class="town" viewBox="0 0 1200 200" preserveAspectRatio="xMidYMax slice"><path class="hill" d="M0 200v-70q170-62 330-34t300 6 300-32 270 40v90Z"/>
<g class="near">${pine(40, 1.5)}${pine(100, 1.05)}${pine(1160, 1.6)}${pine(1098, 1.15)}${pine(780, 0.95)}${pine(372, 0.9)}${house(150, 92, 58, 40, 1)}${house(262, 74, 46, 34)}${house(430, 104, 66, 44, 1)}${house(560, 46, 116, 62)}${house(604, 118, 58, 38)}${house(840, 96, 54, 42, 1)}${house(958, 82, 66, 36)}<path d="M0 194q300-10 600 0t600-2v8H0Z"/></g>
<g class="lamps">${lamp(172, 160)}${lamp(200, 160)}${lamp(290, 172)}${lamp(456, 152)}${lamp(484, 152)}${lamp(578, 110, 10, 16)}${lamp(634, 160)}${lamp(690, 160)}${lamp(866, 164)}${lamp(896, 164)}${lamp(988, 156)}</g>${eyes(62, 176, 0)}${eyes(772, 180, 2.3)}${eyes(1122, 172, 4.1)}${eyes(364, 183, 5.6)}</svg><i class="fog"></i>`;
