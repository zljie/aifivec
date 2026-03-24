import { Board, Position, Player, LLMConfig } from '../game/types';
import { streamLLM, callLLM } from '../game/minimax';
import { isEmptyCell, isValidPosition, getEmptyPositions } from '../game/board';
import { evaluatePosition } from '../game/rules';
import {
  SYSTEM_PROMPTS,
  buildAnalyzerPrompt,
  buildStrategistPrompt,
  buildExecutorPrompt,
  extractPosition,
  extractPositions,
} from './prompts';
import { AgentResult } from './types';

export interface PipelineCallbacks {
  onAnalyzerChunk: (chunk: string) => void;
  onStrategistChunk: (chunk: string) => void;
  onExecutorChunk: (chunk: string) => void;
  onComplete: (position: Position) => void;
  onError: (error: Error) => void;
}

/**
 * Run the multi-agent pipeline
 */
export async function runAgentPipeline(
  board: Board,
  currentPlayer: Player,
  moveHistory: { position: Position; player: Player }[],
  config: LLMConfig,
  callbacks: PipelineCallbacks
): Promise<void> {
  try {
    // Step 1: Analyzer Agent
    const analyzerPrompt = buildAnalyzerPrompt(board, currentPlayer, moveHistory);
    let analysis = '';

    await streamLLM(config, [
      { role: 'system', content: SYSTEM_PROMPTS.analyzer },
      { role: 'user', content: analyzerPrompt },
    ], {
      onChunk: (chunk) => {
        analysis += chunk;
        callbacks.onAnalyzerChunk(chunk);
      },
      onComplete: async () => {
        // Step 2: Strategist Agent
        const strategistPrompt = buildStrategistPrompt(board, currentPlayer, analysis);
        let strategy = '';

        try {
          await streamLLM(config, [
            { role: 'system', content: SYSTEM_PROMPTS.strategist },
            { role: 'user', content: strategistPrompt },
          ], {
            onChunk: (chunk) => {
              strategy += chunk;
              callbacks.onStrategistChunk(chunk);
            },
            onComplete: async () => {
              // Step 3: Executor Agent
              const executorPrompt = buildExecutorPrompt(board, currentPlayer, strategy);
              let executorResponse = '';

              try {
                await streamLLM(config, [
                  { role: 'system', content: SYSTEM_PROMPTS.executor },
                  { role: 'user', content: executorPrompt },
                ], {
                  onChunk: (chunk) => {
                    executorResponse += chunk;
                    callbacks.onExecutorChunk(chunk);
                  },
                  onComplete: () => {
                    // Extract position from response
                    let position = extractPosition(executorResponse);

                    // Fallback: try to find valid position from strategy
                    if (!position || !isValidPosition(position) || !isEmptyCell(board, position)) {
                      const candidates = extractPositions(strategy);
                      for (const candidate of candidates) {
                        if (isValidPosition(candidate.position) && isEmptyCell(board, candidate.position)) {
                          position = candidate.position;
                          break;
                        }
                      }
                    }

                    // Final fallback: use algorithm
                    if (!position || !isValidPosition(position) || !isEmptyCell(board, position)) {
                      position = findBestPosition(board, currentPlayer);
                    }

                    callbacks.onComplete(position);
                  },
                  onError: () => {
                    // Fallback to algorithm
                    const position = findBestPosition(board, currentPlayer);
                    callbacks.onComplete(position);
                  },
                });
              } catch {
                // Fallback to algorithm
                const position = findBestPosition(board, currentPlayer);
                callbacks.onComplete(position);
              }
            },
            onError: () => {
              // Fallback to algorithm
              const position = findBestPosition(board, currentPlayer);
              callbacks.onComplete(position);
            },
          });
        } catch {
          // Fallback to algorithm
          const position = findBestPosition(board, currentPlayer);
          callbacks.onComplete(position);
        }
      },
      onError: () => {
        // Fallback to algorithm
        const position = findBestPosition(board, currentPlayer);
        callbacks.onComplete(position);
      },
    });
  } catch {
    // Final fallback
    const position = findBestPosition(board, currentPlayer);
    callbacks.onComplete(position);
  }
}

/**
 * Find best position using simple algorithm (fallback)
 */
function findBestPosition(board: Board, player: Player): Position {
  const emptyPositions = getEmptyPositions(board);

  if (emptyPositions.length === 0) {
    throw new Error('Board is full');
  }

  let bestPosition = emptyPositions[0];
  let bestScore = -Infinity;

  for (const pos of emptyPositions) {
    const score = evaluatePosition(board, pos, player);
    if (score > bestScore) {
      bestScore = score;
      bestPosition = pos;
    }
  }

  return bestPosition;
}

/**
 * Run agent pipeline synchronously (non-streaming version)
 */
export async function runAgentPipelineSync(
  board: Board,
  currentPlayer: Player,
  moveHistory: { position: Position; player: Player }[],
  config: LLMConfig
): Promise<{ position: Position; results: AgentResult[] }> {
  const results: AgentResult[] = [];

  // Step 1: Analyzer
  const analyzerPrompt = buildAnalyzerPrompt(board, currentPlayer, moveHistory);
  const analysis = await callLLM(config, [
    { role: 'system', content: SYSTEM_PROMPTS.analyzer },
    { role: 'user', content: analyzerPrompt },
  ]);
  results.push({ type: 'analyzer', thinking: '', result: analysis });

  // Step 2: Strategist
  const strategistPrompt = buildStrategistPrompt(board, currentPlayer, analysis);
  const strategy = await callLLM(config, [
    { role: 'system', content: SYSTEM_PROMPTS.strategist },
    { role: 'user', content: strategistPrompt },
  ]);
  results.push({ type: 'strategist', thinking: '', result: strategy });

  // Step 3: Executor
  const executorPrompt = buildExecutorPrompt(board, currentPlayer, strategy);
  const executorResponse = await callLLM(config, [
    { role: 'system', content: SYSTEM_PROMPTS.executor },
    { role: 'user', content: executorPrompt },
  ]);
  results.push({ type: 'executor', thinking: '', result: executorResponse });

  // Extract position
  let position = extractPosition(executorResponse);

  // Fallback: try candidates from strategy
  if (!position || !isValidPosition(position) || !isEmptyCell(board, position)) {
    const candidates = extractPositions(strategy);
    for (const candidate of candidates) {
      if (isValidPosition(candidate.position) && isEmptyCell(board, candidate.position)) {
        position = candidate.position;
        break;
      }
    }
  }

  // Final fallback: algorithm
  if (!position || !isValidPosition(position) || !isEmptyCell(board, position)) {
    position = findBestPosition(board, currentPlayer);
  }

  return { position, results };
}
