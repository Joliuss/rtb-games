// ย่อสถานะป๊อกเด้งสำหรับช่องส่งข้อมูลขนาด 4 KB — ไม่แตะ DOM / network
import { viewFor, HOUSE } from './engine.js';

const PHASES = ['bet', 'deal', 'draw', 'dealer', 'show', 'over'];
const cut = s => s.match(/../g) || [];

/** ส่วนที่ทุกคนเห็นได้: ไพ่ที่ยังไม่เปิดมีแต่จำนวนใบ */
export function packPublic(g, left) {
  const v = viewFor(g, null);
  return {
    p: v.players.map(p => p.id).join(), m: v.mode, o: v.opts, r: v.round, f: PHASES.indexOf(v.phase), d: v.dealer, w: v.winner, s: v.seq, l: Math.round(left),
    c: v.players.map(p => [p.chips, p.bet, p.n * 2 + (p.done ? 1 : 0), p.delta, p.open ? p.cards.join('') : 0]), // ส่งถึงทุกคน จึงมีแค่ใบที่หงายแล้วจริง
  };
}
/** มือของผู้เล่นคนเดียว (ต้องเข้ารหัสก่อนส่ง) */
export function packHand(g, pid) {
  const p = g.players.find(x => x.id === pid);
  return p ? `${p.last}:${p.hand.join('')}` : null;
}
/** ประกอบกลับเป็น view แบบเดียวกับ engine.viewFor */
export function unpackView(q, hand, you, nameOf) {
  const players = q.p.split(',').map((id, i) => {
    const [chips, bet, nd, delta, cards] = q.c[i], house = id === HOUSE;
    return { id, name: house ? 'เจ้ามือ RTB' : nameOf(id), house, chips, bet, done: !!(nd & 1), n: nd >> 1, delta, cards: cards === 0 ? null : cut(cards) };
  });
  const me = players.some(p => p.id === you), [last, mine] = me && hand ? hand.split(':') : ['0', ''];
  return { mode: q.m, opts: q.o, round: q.r, phase: PHASES[q.f], dealer: q.d, winner: q.w, seq: q.s, you: me ? you : null, hand: cut(mine), last: +last, players };
}
