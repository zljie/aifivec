import { Board, Position, Player, LLMConfig } from '../game/types';

export type AgentType = 'analyzer' | 'strategist' | 'executor';

export interface AgentMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AgentResult {
  type: AgentType;
  thinking: string;
  result: string;
}

export interface PipelineInput {
  board: Board;
  currentPlayer: Player;
  moveHistory: { position: Position; player: Player }[];
  config: LLMConfig;
}

export interface PipelineOutput {
  position: Position;
  agentResults: AgentResult[];
}
