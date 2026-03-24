import { Board, Position, Player } from './types';
import { isValidPosition } from './board';

/**
 * Check for win condition - five in a row
 */
export function checkWin(board: Board, lastMove: Position, player: Player): boolean {
  const directions = [
    [0, 1],   // horizontal
    [1, 0],   // vertical
    [1, 1],   // diagonal \
    [1, -1],  // diagonal /
  ];

  for (const [dr, dc] of directions) {
    let count = 1;

    // Check forward direction
    let r = lastMove.row + dr;
    let c = lastMove.col + dc;
    while (isValidPosition({ row: r, col: c }) && board[r][c] === player) {
      count++;
      r += dr;
      c += dc;
    }

    // Check backward direction
    r = lastMove.row - dr;
    c = lastMove.col - dc;
    while (isValidPosition({ row: r, col: c }) && board[r][c] === player) {
      count++;
      r -= dr;
      c -= dc;
    }

    if (count >= 5) {
      return true;
    }
  }

  return false;
}

/**
 * Get winning line positions (for highlighting)
 */
export function getWinningLine(board: Board, lastMove: Position, player: Player): Position[] | null {
  const directions = [
    [0, 1],   // horizontal
    [1, 0],   // vertical
    [1, 1],   // diagonal \
    [1, -1],  // diagonal /
  ];

  for (const [dr, dc] of directions) {
    let count = 1;
    const line: Position[] = [lastMove];

    // Check forward direction
    let r = lastMove.row + dr;
    let c = lastMove.col + dc;
    while (isValidPosition({ row: r, col: c }) && board[r][c] === player) {
      line.push({ row: r, col: c });
      count++;
      r += dr;
      c += dc;
    }

    // Check backward direction
    r = lastMove.row - dr;
    c = lastMove.col - dc;
    while (isValidPosition({ row: r, col: c }) && board[r][c] === player) {
      line.unshift({ row: r, col: c });
      count++;
      r -= dr;
      c -= dc;
    }

    if (count >= 5) {
      return line;
    }
  }

  return null;
}

/**
 * Count continuous pieces in a direction
 */
export function countInDirection(
  board: Board,
  start: Position,
  dr: number,
  dc: number,
  player: Player
): number {
  let count = 0;
  let r = start.row + dr;
  let c = start.col + dc;

  while (isValidPosition({ row: r, col: c }) && board[r][c] === player) {
    count++;
    r += dr;
    c += dc;
  }

  return count;
}

/**
 * Evaluate a position for AI - returns score
 */
export function evaluatePosition(board: Board, pos: { row: number; col: number }, player: Player): number {
  const opponent = player === 1 ? 2 : 1;
  let score = 0;

  const directions = [[0, 1], [1, 0], [1, 1], [1, -1]];

  for (const [dr, dc] of directions) {
    // Count our pieces
    const ourCount = countInDirection(board, pos, dr, dc, player) +
                     countInDirection(board, pos, -dr, -dc, player) + 1;

    // Count opponent pieces
    const oppCount = countInDirection(board, pos, dr, dc, opponent) +
                      countInDirection(board, pos, -dr, -dc, opponent) + 1;

    // Score based on count
    if (ourCount >= 5) score += 100000;
    else if (ourCount === 4) score += 10000;
    else if (ourCount === 3) score += 1000;
    else if (ourCount === 2) score += 100;
    else score += ourCount * 10;

    // Block opponent
    if (oppCount >= 5) score += 100000;
    else if (oppCount === 4) score += 10000;
    else if (oppCount === 3) score += 1000;
    else if (oppCount === 2) score += 100;
  }

  // Bonus for center positions
  const center = 7;
  const distFromCenter = Math.abs(pos.row - center) + Math.abs(pos.col - center);
  score += (14 - distFromCenter) * 5;

  return score;
}
