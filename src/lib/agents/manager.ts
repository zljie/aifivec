import { boardToString, isEmptyCell, isValidPosition } from '../game/board';
import { Board, LLMConfig, Move, Player, Position } from '../game/types';
import { extractPosition, extractPositions } from './prompts';
import { streamChatWithProxy } from '../llm/client';
import { AGENT_REGISTRY, ManagedAgentId, ManagedAgentStatus, PromptContext, EXECUTOR_FORMAT_CONSTRAINT } from './registry';

interface ManagerParams {
  board: Board;
  currentPlayer: Player;
  moveHistory: Move[];
  config: LLMConfig;
  onStatus: (status: ManagedAgentStatus) => void;
  onText: (stage: ManagedAgentId, text: string) => void;
}

export interface ManagerOutput {
  position: Position | null;
  analysis: string;
  strategy: string;
  executor: string;
}

export async function runManagedAgentFlow(params: ManagerParams): Promise<ManagerOutput> {
  const { board, currentPlayer, moveHistory, config, onStatus, onText } = params;
  const playerLabel = currentPlayer === 1 ? '黑方 (●)' : '白方 (○)';
  const boardStr = boardToString(board);
  const historyStr = moveHistory.length > 0
    ? `\n最近一手：${moveHistory[moveHistory.length - 1].player === 1 ? '黑方' : '白方'} 落在 [${moveHistory[moveHistory.length - 1].position.row}, ${moveHistory[moveHistory.length - 1].position.col}]`
    : '';

  let analysis = '';
  let strategy = '';
  let executor = '';
  let analysisHandoff = '';
  let strategyHandoff = '';

  for (const item of AGENT_REGISTRY) {
    onStatus(item.status);
    const ctx: PromptContext = {
      boardStr,
      playerLabel,
      analysisHandoff,
      strategyHandoff,
      historyStr,
    };
    // 获取用户的自定义提示词，如果没有则使用默认提示词
    let finalSystemPrompt = config.agentPrompts?.[item.id] || item.systemPrompt;
    
    // 如果是执行者，强制在系统提示词末尾追加不可被覆盖的格式约束
    if (item.id === 'executor') {
      finalSystemPrompt += EXECUTOR_FORMAT_CONSTRAINT;
    }

    const messages = [
      { role: 'system' as const, content: finalSystemPrompt },
      { role: 'user' as const, content: item.buildUserPrompt(ctx) },
    ];

    let stageText = '';
    await streamChatWithProxy(config, messages, (chunk) => {
      stageText += chunk;
      onText(item.id, stageText);
    });

    if (item.id === 'analyzer') {
      analysis = stageText;
      analysisHandoff = buildAnalyzerHandoff(analysis);
    }
    if (item.id === 'strategist') {
      strategy = stageText;
      strategyHandoff = buildStrategyHandoff(strategy, extractPositions(strategy));
    }
    if (item.id === 'executor') {
      executor = stageText;
    }
  }

  let position = extractPosition(executor);
  const candidates = extractPositions(strategy);
  if (!position || !isValidPosition(position) || !isEmptyCell(board, position)) {
    for (const candidate of candidates) {
      if (isValidPosition(candidate.position) && isEmptyCell(board, candidate.position)) {
        position = candidate.position;
        break;
      }
    }
  }

  if (!position || !isValidPosition(position) || !isEmptyCell(board, position)) {
    onStatus('重试执行中');
    let retried = '';
    const retrySystemPrompt = (config.agentPrompts?.executor || '你是五子棋落子执行器。你必须综合分析交接包与策略交接包，只输出一个合法坐标。') + EXECUTOR_FORMAT_CONSTRAINT;
    
    const retryMessages = [
      {
        role: 'system' as const,
        content: retrySystemPrompt,
      },
        {
          role: 'user' as const,
          content: `当前是${playerLabel}回合。\n\n棋盘状态：\n${boardStr}\n\n分析交接包：\n${analysisHandoff}\n\n策略交接包：\n${strategyHandoff}\n\n上一次输出无效，请重新给出一个唯一合法落子坐标。`,
        },
      ];
    await streamChatWithProxy(config, retryMessages, (chunk) => {
      retried += chunk;
      onText('executor', retried);
    });
    executor = retried;
    position = extractPosition(retried);
  }

  if (!position || !isValidPosition(position) || !isEmptyCell(board, position)) {
    return { position: null, analysis, strategy, executor };
  }

  return { position, analysis, strategy, executor };
}

function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength)}...`;
}

function buildAnalyzerHandoff(analysis: string): string {
  const compact = analysis.replace(/\n{2,}/g, '\n').trim();
  return truncateText(compact || '无有效分析内容', 900);
}

function buildStrategyHandoff(
  strategy: string,
  candidates: { position: Position; reason: string }[]
): string {
  const candidateText = candidates.length > 0
    ? candidates
      .map((candidate, index) => `候选${index + 1}: [${candidate.position.row},${candidate.position.col}] - ${candidate.reason || '未提供理由'}`)
      .join('\n')
    : '未解析到候选点';
  const summary = truncateText(strategy.replace(/\n{2,}/g, '\n').trim() || '无策略原文', 600);
  return `候选点清单:\n${candidateText}\n\n策略原文摘要:\n${summary}`;
}
