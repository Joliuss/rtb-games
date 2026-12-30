// บทบาททั้งหมดของ RTB Werewolf — team: v หมู่บ้าน, w ฝูงหมาป่า, s เล่นคนเดียว; w: น้ำหนักสมดุล (บวก = หมู่บ้านได้เปรียบ)
export const ROLES = {
  villager: { name: 'ชาวบ้าน', team: 'v', w: 1, text: 'ไม่มีพลังพิเศษ ใช้การคุย จับพิรุธ และโหวตหาหมาป่า' },
  seer: { name: 'หมอดู', team: 'v', w: 7, max: 1, base: true, text: 'ทุกคืนเลือกส่อง 1 คน รู้ว่าเป็นหมาป่าหรือไม่' },
  doctor: { name: 'หมอ', team: 'v', w: 4, max: 1, base: true, text: 'ทุกคืนป้องกัน 1 คนไม่ให้ถูกฆ่า ป้องกันตัวเองได้ แต่ซ้ำคนเดิมสองคืนติดไม่ได้' },
  hunter: { name: 'นายพราน', team: 'v', w: 3, max: 1, base: true, text: 'เมื่อตาย จะยิงใครก็ได้ไปด้วย 1 คน' },
  witch: { name: 'แม่มด', team: 'v', w: 5, max: 1, base: true, text: 'มียาชุบ 1 ขวด ช่วยคนที่ถูกหมาป่ากัด และยาพิษ 1 ขวด ฆ่าใครก็ได้' },
  cupid: { name: 'กามเทพ', team: 'v', w: -2, max: 1, base: true, text: 'คืนแรกจับคู่รัก 2 คน คนหนึ่งตาย อีกคนตรอมใจตาม ถ้าคู่รักอยู่คนละฝั่งและเหลือสองคนสุดท้าย คู่รักชนะ' },
  prince: { name: 'เจ้าชาย', team: 'v', w: 3, max: 1, text: 'ถูกโหวตออกครั้งแรกจะเปิดตัวและรอด' },
  elder: { name: 'ผู้เฒ่า', team: 'v', w: 2, max: 1, text: 'ทนการกัดของหมาป่าได้ 1 ครั้ง' },
  girl: { name: 'เด็กแอบฟัง', team: 'v', w: 3, max: 1, text: 'ตอนกลางคืนได้เห็นแช⁠ทของฝูงหมาป่า แต่ไม่รู้ว่าใครพิมพ์' },
  medium: { name: 'คนทรง', team: 'v', w: 3, max: 1, text: 'ตอนกลางคืนคุยกับคนตายได้' },
  detective: { name: 'นักสืบ', team: 'v', w: 4, max: 1, text: 'ทุกคืนเลือก 2 คน รู้ว่าอยู่ฝั่งเดียวกันหรือไม่' },
  silencer: { name: 'แม่เฒ่าปิดปาก', team: 'v', w: 1, max: 1, text: 'ทุกคืนเลือก 1 คน วันรุ่งขึ้นคนนั้นพิมพ์แช⁠ทไม่ได้' },
  mason: { name: 'พี่น้องช่างหิน', team: 'v', w: 2, max: 3, text: 'พี่น้องช่างหินรู้จักกันตั้งแต่แรก ไว้ใจกันได้ (ใส่ 2 คนขึ้นไป)' },
  lycan: { name: 'คนมีกลิ่นหมา', team: 'v', w: -1, max: 1, text: 'อยู่ฝั่งหมู่บ้าน แต่หมอดูส่องแล้วเห็นเป็นหมาป่า' },
  cursed: { name: 'คนต้องคำสาป', team: 'v', w: -3, max: 1, text: 'อยู่ฝั่งหมู่บ้าน แต่ถ้าถูกหมาป่ากัด จะกลายเป็นหมาป่าแทนที่จะตาย' },
  wolf: { name: 'หมาป่า', team: 'w', w: -6, max: 8, base: true, text: 'ทุกคืนเลือกเหยื่อกับฝูง 1 คน เห็นว่าใครอยู่ฝูงเดียวกัน' },
  alpha: { name: 'จ่าฝูง', team: 'w', w: -8, max: 1, text: 'เป็นหมาป่า และครั้งเดียวในเกม เปลี่ยนเหยื่อให้กลายเป็นหมาป่าแทนการฆ่าได้' },
  cub: { name: 'ลูกหมาป่า', team: 'w', w: -7, max: 1, text: 'เป็นหมาป่า ถ้าตาย คืนถัดไปฝูงแค้นและฆ่าได้ 2 คน' },
  sniffer: { name: 'หมาป่าจมูกไว', team: 'w', w: -7, max: 1, text: 'เป็นหมาป่า ทุกคืนดมหา 1 คนว่าเป็นหมอดูหรือไม่ เมื่อเหลือตัวเดียวจะล่าแทน' },
  minion: { name: 'สมุนหมาป่า', team: 'w', w: -5, max: 1, text: 'เป็นคนธรรมดาที่รู้ว่าใครเป็นหมาป่า ชนะเมื่อหมาป่าชนะ หมอดูส่องไม่เจอ' },
  jester: { name: 'ตัวตลก', team: 's', w: 0, max: 1, text: 'ชนะคนเดียวทันที ถ้าหลอกให้หมู่บ้านโหวตตัวเองออกได้' },
  killer: { name: 'ฆาตกร', team: 's', w: -5, max: 1, text: 'ทุกคืนฆ่าได้ 1 คน หมาป่ากัดไม่ตาย ชนะเมื่อเหลือรอดเป็นคนสุดท้าย' },
  piper: { name: 'คนเป่าปี่', team: 's', w: -3, max: 1, text: 'ทุกคืนสะกด 2 คน ชนะเมื่อทุกคนที่ยังอยู่ถูกสะกดครบ' },
};
export const TEAMS = { v: 'ฝั่งหมู่บ้าน', w: 'ฝั่งหมาป่า', s: 'เล่นคนเดียว' };
export const WOLVES = ['wolf', 'alpha', 'cub', 'sniffer'];
export const MIN_PLAYERS = 5;

const wolvesFor = n => (n < 7 ? 1 : n < 11 ? 2 : n < 15 ? 3 : n < 20 ? 4 : n < 25 ? 5 : 6);
const CLASSIC = ['seer', 'doctor', 'hunter', 'witch', 'cupid'];
const EXTREME = ['seer', 'doctor', 'jester', 'hunter', 'witch', 'girl', 'cursed', 'silencer', 'prince', 'detective', 'cupid', 'medium', 'killer', 'elder', 'mason', 'mason', 'lycan', 'minion', 'piper'];

/** ชุดบทบาทแนะนำตามจำนวนคน (ไม่รวมชาวบ้าน ที่เหลือเติมชาวบ้านให้เอง) */
export function recommend(n, mode) {
  const out = {}, add = (r, k = 1) => { out[r] = (out[r] || 0) + k; };
  let w = wolvesFor(n);
  const list = mode === 'classic' ? CLASSIC : EXTREME;
  const room = Math.floor(n * (mode === 'classic' ? 0.62 : 0.85)) - w;
  if (mode !== 'classic') {
    if (n >= 8) { add('alpha'); w--; }
    if (n >= 12) { add('cub'); w--; }
    if (n >= 16) { add('sniffer'); w--; }
  }
  if (w) add('wolf', w);
  let take = list.slice(0, Math.max(2, room));
  if (take.filter(r => r === 'mason').length === 1) take = take.filter(r => r !== 'mason');
  for (const r of take) add(r);
  return out;
}
/** เรียงบทบาทในชุดตามลำดับไพ่ คืน [บทบาท, จำนวน] */
export const sorted = set => Object.keys(ROLES).filter(r => set[r]).map(r => [r, set[r]]);
export const countRoles = set => Object.values(set).reduce((a, b) => a + b, 0);
/** คะแนนสมดุลของชุดบทบาท เมื่อเติมชาวบ้านจนครบ n คน */
export const balance = (set, n) => Object.entries(set).reduce((a, [r, k]) => a + ROLES[r].w * k, 0) + Math.max(0, n - countRoles(set));
/** ปัญหาของชุดบทบาทที่เลือกเอง ถ้าใช้ได้คืน '' */
export function problem(set, n) {
  const wolves = WOLVES.reduce((a, r) => a + (set[r] || 0), 0);
  if (n < MIN_PLAYERS) return `ต้องมีผู้เล่นอย่างน้อย ${MIN_PLAYERS} คน`;
  if (!wolves) return 'ต้องมีหมาป่าอย่างน้อย 1 ตัว';
  if (wolves * 2 >= n) return 'หมาป่าเยอะเกินไป ต้องน้อยกว่าครึ่งวง';
  if (countRoles(set) > n) return `เลือกไว้ ${countRoles(set)} บทบาท แต่มีผู้เล่น ${n} คน`;
  if (set.mason === 1) return 'พี่น้องช่างหินต้องมี 2 คนขึ้นไป';
  return '';
}
