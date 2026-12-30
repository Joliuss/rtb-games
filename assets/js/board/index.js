// เกมกระดานทั้งหมด เรียงตามที่อยากให้เห็นบนชั้นเกม; เพิ่มเกมใหม่ให้ใส่ที่นี่ที่เดียว
import { ttt, superttt, cupttt, four, gomoku } from './games/lines3.js';
import { reversi, checkers, dots, mancala, last, hasami } from './games/classic.js';
import { walls, hex, hare, animals } from './games/paths.js';
import { chess } from './games/chess.js';
import { snakes, ludo, ships } from './games/luck.js';

export const BOARDS = [snakes, ludo, four, checkers, chess, ships, reversi, ttt, cupttt, superttt, dots, walls, mancala, animals, gomoku, hare, hex, last, hasami];
