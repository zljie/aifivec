import { Board, Position, Player, BOARD_SIZE, EMPTY_BOARD } from './types';

/**
 * Create an empty board
 */
export function createEmptyBoard(): Board {
  return EMPTY_BOARD.map(row => [...row]);
}

/**
 * Place a piece on the board
 */
export function placePiece(board: Board, position: Position, player: Player): Board {
  const newBoard = board.map(row => [...row]);
  newBoard[position.row][position.col] = player;
  return newBoard;
}

/**
 * Check if a position is valid and empty
 */
export function isValidPosition(position: Position): boolean {
  return (
    position.row >= 0 &&
    position.row < BOARD_SIZE &&
    position.col >= 0 &&
    position.col < BOARD_SIZE
  );
}

/**
 * Check if a cell is empty
 */
export function isEmptyCell(board: Board, position: Position): boolean {
  return board[position.row][position.col] === 0;
}

/**
 * Get all empty positions on the board
 */
export function getEmptyPositions(board: Board): Position[] {
  const positions: Position[] = [];
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (board[row][col] === 0) {
        positions.push({ row, col });
      }
    }
  }
  return positions;
}

/**
 * Check if the board is full
 */
export function isBoardFull(board: Board): boolean {
  return getEmptyPositions(board).length === 0;
}

/**
 * Convert board to string representation for LLM
 */
export function boardToString(board: Board): string {
  const lines: string[] = [];
  const colLabels = '  0  1  2  3  4  5  6  7  8  9 10 11 12 13 14';

  lines.push(colLabels);
  lines.push('  ' + '─'.repeat(43));

  for (let row = 0; row < BOARD_SIZE; row++) {
    const rowStr = row.toString().padStart(2, ' ');
    const cells = board[row].map(cell => {
      if (cell === 0) return '·';
      if (cell === 1) return '●';
      return '○';
    }).join(' ');
    lines.push(`${rowStr}│${cells}│`);
  }

  lines.push('  ' + '─'.repeat(43));
  return lines.join('\n');
}

/**
 * Format position for display
 */
export function formatPosition(pos: Position): string {
  return `[${pos.row},${pos.col}]`;
}

/**
 * Parse position from string
 */
export function parsePosition(str: string): Position | null {
  const match = str.match(/\[(\d+)[,\s]+(\d+)\]/);
  if (match) {
    const row = parseInt(match[1], 10);
    const col = parseInt(match[2], 10);
    if (isValidPosition({ row, col })) {
      return { row, col };
    }
  }
  return null;
}
