// Board types
export type Player = 1 | 2; // 1 = black, 2 = white
export type CellValue = 0 | Player;
export type Board = CellValue[][];

// Coordinate
export interface Position {
  row: number;
  col: number;
}

// Move record
export interface Move {
  position: Position;
  player: Player;
  timestamp: number;
}

// Game state
export type GameStatus = 'idle' | 'playing' | 'paused' | 'over';

export interface GameState {
  board: Board;
  currentPlayer: Player;
  moveHistory: Move[];
  status: GameStatus;
  winner: Player | null;
}

// LLM Configuration
export interface AgentPrompts {
  analyzer?: string;
  strategist?: string;
  executor?: string;
}

export interface LLMConfig {
  apiUrl: string;
  apiKey: string;
  model: string;
  agentPrompts?: AgentPrompts;
}

// Agent types
export type AgentType = 'analyzer' | 'strategist' | 'executor';

export interface AgentState {
  type: AgentType;
  thinking: string;
  result: string | null;
  isThinking: boolean;
}

// Game mode
export type GameMode = 'ai-vs-ai' | 'human-vs-ai' | 'ai-vs-human' | 'human-vs-human';

export interface GameConfig {
  mode: GameMode;
  blackConfig: LLMConfig;
  whiteConfig: LLMConfig;
  blackIsAI: boolean;
  whiteIsAI: boolean;
}

// Default board size
export const BOARD_SIZE = 15;
export const EMPTY_BOARD: Board = Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(0));

// Star points (positions for star markers)
export const STAR_POINTS: Position[] = [
  { row: 3, col: 3 }, { row: 3, col: 11 },
  { row: 11, col: 3 }, { row: 11, col: 11 },
  { row: 7, col: 7 },
  { row: 3, col: 7 }, { row: 7, col: 3 },
  { row: 7, col: 11 }, { row: 11, col: 7 },
];
