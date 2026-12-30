// เกมปริศนาและเกมแตะไวทั้งหมด เรียงตามที่อยากให้เห็นบนชั้นเกม; เพิ่มเกมใหม่ให้ใส่ที่นี่ที่เดียว
import { flags, maths, odd, match, count, seek, mix } from './games/quiz.js';
import { pairs, numbers, slide, jigsaw, tubes, sudoku, code, echo } from './games/puzzle.js';
import { stop, react, moles, tower, tug, raise, typing } from './games/tap.js';

export const PARTY = [flags, seek, match, pairs, count, odd, maths, mix, numbers, echo, code, tubes, jigsaw, slide, sudoku, moles, react, stop, tug, tower, raise, typing];
