'use client';

import React, { useCallback, useMemo } from 'react';
import { Board as BoardType, Position, STAR_POINTS } from '@/lib/game/types';

interface BoardProps {
  board: BoardType;
  onCellClick?: (position: Position) => void;
  isHumanTurn?: boolean;
  winningLine?: Position[];
}

const CELL_SIZE = 36;
const BOARD_PADDING = 30;

export default function Board({
  board,
  onCellClick,
  isHumanTurn = false,
  winningLine,
}: BoardProps) {
  const boardSize = BOARD_PADDING * 2 + (14 * CELL_SIZE);

  const winningSet = useMemo(() => {
    if (!winningLine) return new Set<string>();
    return new Set(winningLine.map(p => `${p.row},${p.col}`));
  }, [winningLine]);

  const handleClick = useCallback(
    (row: number, col: number) => {
      if (!isHumanTurn || board[row][col] !== 0) return;
      if (onCellClick) {
        onCellClick({ row, col });
      }
    },
    [isHumanTurn, onCellClick, board]
  );

  const renderCell = (row: number, col: number) => {
    const value = board[row][col];
    const isStarPoint = STAR_POINTS.some(p => p.row === row && p.col === col);
    const isWinning = winningSet.has(`${row},${col}`);

    let piece = null;
    if (value !== 0) {
      const isBlack = value === 1;
      piece = (
        <div
          className={`absolute rounded-full ${
            isBlack ? 'bg-piece-black' : 'bg-piece-white'
          } shadow-md animate-piece-appear`}
          style={{
            width: CELL_SIZE - 4,
            height: CELL_SIZE - 4,
            boxShadow: isBlack
              ? '2px 2px 4px rgba(0,0,0,0.4)'
              : '-1px -1px 3px rgba(0,0,0,0.2), 1px 1px 3px rgba(0,0,0,0.2)',
          }}
        />
      );
    }

    return (
      <div
        key={`${row}-${col}`}
        className={`absolute flex items-center justify-center cursor-${
          isHumanTurn && value === 0 ? 'pointer' : 'default'
        }`}
        style={{
          width: CELL_SIZE,
          height: CELL_SIZE,
          left: BOARD_PADDING + col * CELL_SIZE - CELL_SIZE / 2,
          top: BOARD_PADDING + row * CELL_SIZE - CELL_SIZE / 2,
        }}
        onClick={() => handleClick(row, col)}
      >
        {/* Star point marker */}
        {isStarPoint && !piece && (
          <div
            className="absolute w-2 h-2 rounded-full bg-board-star"
          />
        )}
        {/* Piece */}
        {piece}
        {/* Winning highlight */}
        {isWinning && (
          <div className="absolute inset-0 rounded-full bg-yellow-400/50 animate-pulse" />
        )}
      </div>
    );
  };

  const renderGrid = () => {
    const lines = [];

    // Horizontal lines
    for (let i = 0; i < 15; i++) {
      lines.push(
        <div
          key={`h-${i}`}
          className="absolute bg-board-line"
          style={{
            height: 1,
            left: BOARD_PADDING,
            right: BOARD_PADDING,
            top: BOARD_PADDING + i * CELL_SIZE,
          }}
        />
      );
    }

    // Vertical lines
    for (let i = 0; i < 15; i++) {
      lines.push(
        <div
          key={`v-${i}`}
          className="absolute bg-board-line"
          style={{
            width: 1,
            top: BOARD_PADDING,
            bottom: BOARD_PADDING,
            left: BOARD_PADDING + i * CELL_SIZE,
          }}
        />
      );
    }

    return lines;
  };

  return (
    <div className="relative">
      <div
        className="bg-board-bg rounded-lg shadow-xl"
        style={{
          width: boardSize,
          height: boardSize,
          backgroundImage: 'linear-gradient(135deg, #DEB887 0%, #D2A86E 100%)',
        }}
      >
        {/* Grid lines */}
        {renderGrid()}

        {/* Cells with pieces */}
        {Array.from({ length: 15 }, (_, row) =>
          Array.from({ length: 15 }, (_, col) => renderCell(row, col))
        )}
      </div>

      {/* Coordinate labels */}
      <div className="absolute -left-6 top-0 bottom-0 flex flex-col justify-around text-xs text-muted-foreground">
        {Array.from({ length: 15 }, (_, i) => (
          <span key={i} className="flex-1 flex items-center">
            {i}
          </span>
        ))}
      </div>
      <div className="absolute -bottom-6 left-0 right-0 flex justify-around text-xs text-muted-foreground">
        {Array.from({ length: 15 }, (_, i) => (
          <span key={i} className="flex-1 text-center">
            {i}
          </span>
        ))}
      </div>
    </div>
  );
}
