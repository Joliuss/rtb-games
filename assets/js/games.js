// ทะเบียนกติกาของทุกเกม ที่ห้อง (room.js) และช่องส่งข้อมูล (net-claude.js) ใช้ร่วมกัน — ไม่แตะ DOM
// เพิ่มเกมใหม่: เพิ่ม rules ที่นี่ และหน้าตาเกมใน app.js
import clash from './clash/rules.js';
import pokdeng from './pokdeng/rules.js';
import wolf from './wolf/rules.js';
import coup from './coup/rules.js';
import rich from './rich/rules.js';
import boom from './boom/rules.js';
import snakes from './snake/rules.js';
import { BOARDS } from './board/index.js';
import { boardRules } from './board/core.js';
import { PARTY } from './party/index.js';
import { partyRules } from './party/core.js';

export const MAX_PLAYERS = 30;
export const RULES = { clash, pokdeng, wolf, coup, boom, rich, snakes, ...Object.fromEntries(BOARDS.map(L => [L.id, boardRules(L)])), ...Object.fromEntries(PARTY.map(P => [P.id, partyRules(P)])) };
export const rulesOf = id => RULES[id] || clash;
