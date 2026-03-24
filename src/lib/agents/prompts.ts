import { Board, Position, Player } from '../game/types';
import { boardToString } from '../game/board';

/**
 * System prompts for each agent
 */
export const SYSTEM_PROMPTS = {
  analyzer: `你是一个专业的五子棋分析专家。你需要分析当前棋局状态，识别：
- 双方最新落子位置
- 当前的威胁和机会
- 关键点位（攻守要点）

请用中文回复，提供清晰的分析结果。`,

  strategist: `你是一个专业的五子棋策略专家。基于分析结果，你需要：
- 评估各个位置的优劣
- 提供3个候选落子位置
- 说明每个候选位置的理由

请用中文回复，格式如下：
候选1: [行,列] - 理由
候选2: [行,列] - 理由
候选3: [行,列] - 理由`,

  executor: `你是一个专业的五子棋执行专家。你需要：
- 从候选方案中选择最优落子
- 验证坐标是否有效（在棋盘范围内且为空位）
- 输出最终坐标

请只输出最终坐标，格式：[行,列]

如果所有候选都无效，请根据当前局势自行判断最佳落子位置。`,
};

/**
 * Build user prompt for analyzer agent
 */
export function buildAnalyzerPrompt(
  board: Board,
  currentPlayer: Player,
  moveHistory: { position: Position; player: Player }[]
): string {
  const boardStr = boardToString(board);
  const playerStr = currentPlayer === 1 ? '黑方 (●)' : '白方 (○)';

  let historyStr = '';
  if (moveHistory.length > 0) {
    const lastMove = moveHistory[moveHistory.length - 1];
    const lastPlayerStr = lastMove.player === 1 ? '黑方' : '白方';
    historyStr = `\n最近一手：${lastPlayerStr} 落在 [${lastMove.position.row}, ${lastMove.position.col}]`;
  }

  return `当前是${playerStr}回合。

棋盘状态：
${boardStr}
${historyStr}

请分析当前棋局状态。`;
}

/**
 * Build user prompt for strategist agent
 */
export function buildStrategistPrompt(
  board: Board,
  currentPlayer: Player,
  analysis: string
): string {
  const boardStr = boardToString(board);
  const playerStr = currentPlayer === 1 ? '黑方 (●)' : '白方 (○)';

  return `当前是${playerStr}回合。

棋盘状态：
${boardStr}

分析结果：
${analysis}

请提供3个候选落子位置及理由。`;
}

/**
 * Build user prompt for executor agent
 */
export function buildExecutorPrompt(
  board: Board,
  currentPlayer: Player,
  strategy: string
): string {
  const boardStr = boardToString(board);
  const playerStr = currentPlayer === 1 ? '黑方 (●)' : '白方 (○)';

  return `当前是${playerStr}回合。

棋盘状态：
${boardStr}

策略建议：
${strategy}

请选择最优落子位置，只输出坐标 [行,列]。`;
}

/**
 * Extract position from LLM response
 */
export function extractPosition(response: string): Position | null {
  // Try to find coordinates in format [row,col] or [row, col]
  const patterns = [
    /\[(\d+)[,\s]+(\d+)\]/g,
    /(\d+)[,\s]+(\d+)/g,
  ];

  for (const pattern of patterns) {
    const matches = response.matchAll(pattern);
    for (const match of matches) {
      const row = parseInt(match[1], 10);
      const col = parseInt(match[2], 10);
      if (row >= 0 && row <= 14 && col >= 0 && col <= 14) {
        return { row, col };
      }
    }
  }

  return null;
}

/**
 * Extract multiple positions from response (for strategist)
 */
export function extractPositions(response: string): { position: Position; reason: string }[] {
  const results: { position: Position; reason: string }[] = [];
  const lines = response.split('\n');

  for (const line of lines) {
    const match = line.match(/候选\d*[:：]\s*\[?(\d+)[,\s]+(\d+)\]?\s*[-–—]?\s*(.*)/);
    if (match) {
      const row = parseInt(match[1], 10);
      const col = parseInt(match[2], 10);
      const reason = match[3].trim();
      if (row >= 0 && row <= 14 && col >= 0 && col <= 14) {
        results.push({ position: { row, col }, reason });
      }
    }
  }

  return results;
}
