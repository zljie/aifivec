'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import Controls from '@/components/game/Controls';
import { Button } from '@/components/ui/button';
import {
  GameMode,
  GameStatus,
  Player,
  LLMConfig,
  type Board,
  Position,
  Move,
} from '@/lib/game/types';
import { createEmptyBoard, placePiece, isEmptyCell } from '@/lib/game/board';
import { checkWin, getWinningLine } from '@/lib/game/rules';
import { runManagedAgentFlow } from '@/lib/agents/manager';
import MarkdownStream from '@/components/agents/MarkdownStream';

// Dynamically import Board to avoid SSR issues
const Board = dynamic(() => import('@/components/game/Board'), {
  ssr: false,
  loading: () => (
    <div className="w-[570px] h-[570px] bg-board-bg rounded-lg flex items-center justify-center">
      <span className="text-muted-foreground">加载棋盘...</span>
    </div>
  ),
});

const DEFAULT_LLM_CONFIG: LLMConfig = {
  apiUrl: process.env.NEXT_PUBLIC_MINIMAX_API_URL || 'https://api.minimax.chat/v1',
  apiKey: process.env.NEXT_PUBLIC_MINIMAX_API_KEY || '',
  model: process.env.NEXT_PUBLIC_MINIMAX_MODEL || 'MiniMax-M2.7',
};

export default function Home() {
  // Game state
  const [board, setBoard] = useState<Board>(createEmptyBoard());
  const [currentPlayer, setCurrentPlayer] = useState<Player>(1);
  const [moveHistory, setMoveHistory] = useState<Move[]>([]);
  const [gameStatus, setGameStatus] = useState<GameStatus>('idle');
  const [winner, setWinner] = useState<Player | null>(null);
  const [winningLine, setWinningLine] = useState<Position[]>([]);

  // Configuration
  const [gameMode, setGameMode] = useState<GameMode>('ai-vs-ai');
  const [blackConfig, setBlackConfig] = useState<LLMConfig>(DEFAULT_LLM_CONFIG);
  const [whiteConfig, setWhiteConfig] = useState<LLMConfig>(DEFAULT_LLM_CONFIG);

  const [activeTab, setActiveTab] = useState<'game' | 'config'>('game');
  
  // 新的状态管理：按阶段独立存储文本
  const [aiOutputs, setAiOutputs] = useState<Record<Player, {
    analyzer: string;
    strategist: string;
    executor: string;
  }>>({
    1: { analyzer: '', strategist: '', executor: '' },
    2: { analyzer: '', strategist: '', executor: '' },
  });

  const [aiStatusByPlayer, setAiStatusByPlayer] = useState<Record<Player, string>>({
    1: '等待中',
    2: '等待中',
  });
  const [aiMoveError, setAiMoveError] = useState<string | null>(null);

  // Refs
  const isProcessingRef = useRef(false);

  // Determine if it's human's turn
  const isHumanTurn = useCallback(() => {
    if (gameMode === 'human-vs-human') return true;
    if (gameMode === 'human-vs-ai' && currentPlayer === 1) return true;
    if (gameMode === 'ai-vs-human' && currentPlayer === 2) return true;
    return false;
  }, [gameMode, currentPlayer]);

  // Get current player's config
  const getCurrentConfig = useCallback(() => {
    return currentPlayer === 1 ? blackConfig : whiteConfig;
  }, [currentPlayer, blackConfig, whiteConfig]);

  // Run AI move
  const runAIMove = useCallback(async () => {
    if (isProcessingRef.current || gameStatus !== 'playing') return;

    const isAI =
      (gameMode === 'ai-vs-ai') ||
      (gameMode === 'human-vs-ai' && currentPlayer === 2) ||
      (gameMode === 'ai-vs-human' && currentPlayer === 1);

    if (!isAI) return;

    isProcessingRef.current = true;
    setAiMoveError(null);
    const actingPlayer = currentPlayer;
    const actingName = actingPlayer === 1 ? '黑方' : '白方';

    try {
      const config = getCurrentConfig();
      if (!config.apiUrl || !config.apiKey || !config.model) {
        setAiMoveError('请先完整配置当前执子方的 API 地址、API Key 和模型');
        return;
      }

      const result = await runManagedAgentFlow({
          board,
          currentPlayer: actingPlayer,
          moveHistory,
          config,
          onStatus: (status) => {
            setAiStatusByPlayer(prev => ({ ...prev, [actingPlayer]: status }));
          },
          onText: (stage, text) => {
            setAiOutputs(prev => ({
              ...prev,
              [actingPlayer]: {
                ...prev[actingPlayer],
                [stage]: text
              }
            }));
          },
        });

      if (!result.position) {
        setAiMoveError('LLM未返回有效落子坐标，请点击重试AI落子');
        return;
      }

      const finalPosition = result.position;
      executeMove(finalPosition);
      setAiStatusByPlayer(prev => ({ ...prev, [actingPlayer]: `${actingName}已落子` }));
      // 执行阶段不在这里追加最终坐标，因为在 onText 中 executor 已经有内容了
      // 如果需要在 executor 末尾追加，可以这样：
      setAiOutputs(prev => ({
        ...prev,
        [actingPlayer]: {
          ...prev[actingPlayer],
          executor: `${prev[actingPlayer].executor}\n\n**最终坐标**: [${finalPosition.row}, ${finalPosition.col}]`
        }
      }));
    } catch (error) {
      console.error('AI error:', error);
      setAiMoveError('LLM调用失败，请检查模型配置后重试');
      setAiStatusByPlayer(prev => ({ ...prev, [actingPlayer]: '调用失败' }));
    } finally {
      isProcessingRef.current = false;
    }
  }, [board, currentPlayer, gameStatus, gameMode, moveHistory, getCurrentConfig]);

  // Execute a move
  const executeMove = useCallback((position: Position) => {
    if (!isEmptyCell(board, position)) return;

    const newBoard = placePiece(board, position, currentPlayer);
    setBoard(newBoard);

    const move: Move = {
      position,
      player: currentPlayer,
      timestamp: Date.now(),
    };
    setMoveHistory(prev => [...prev, move]);

    // Check for win
    if (checkWin(newBoard, position, currentPlayer)) {
      setWinner(currentPlayer);
      setGameStatus('over');
      const line = getWinningLine(newBoard, position, currentPlayer);
      if (line) setWinningLine(line);
      return;
    }

    // Switch player
    setCurrentPlayer(currentPlayer === 1 ? 2 : 1);
  }, [board, currentPlayer]);

  // Handle cell click
  const handleCellClick = useCallback((position: Position) => {
    if (gameStatus !== 'playing' || !isHumanTurn() || winner) return;
    if (isProcessingRef.current) return;

    executeMove(position);
  }, [gameStatus, winner, executeMove, isHumanTurn]);

  // Auto-run AI when it's AI's turn
  useEffect(() => {
    if (gameStatus === 'playing' && !winner) {
      const timer = setTimeout(() => {
        runAIMove();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [gameStatus, currentPlayer, winner, runAIMove]);

  // Handlers
  const handleStart = () => {
    setGameStatus('playing');
    setCurrentPlayer(1);
    setAiMoveError(null);
    setAiStatusByPlayer({ 1: '等待中', 2: '等待中' });
    setAiOutputs({
      1: { analyzer: '', strategist: '', executor: '' },
      2: { analyzer: '', strategist: '', executor: '' },
    });
  };

  const handlePause = () => {
    setGameStatus('paused');
  };

  const handleResume = () => {
    setGameStatus('playing');
  };

  const handleReset = () => {
    setBoard(createEmptyBoard());
    setCurrentPlayer(1);
    setMoveHistory([]);
    setGameStatus('idle');
    setWinner(null);
    setWinningLine([]);
    setAiStatusByPlayer({ 1: '等待中', 2: '等待中' });
    setAiOutputs({
      1: { analyzer: '', strategist: '', executor: '' },
      2: { analyzer: '', strategist: '', executor: '' },
    });
    setAiMoveError(null);
    isProcessingRef.current = false;
  };

  const handleModeChange = (mode: GameMode) => {
    setGameMode(mode);
    handleReset();
  };

  const handleBlackConfigChange = (config: Partial<LLMConfig>) => {
    setBlackConfig(prev => ({ ...prev, ...config }));
  };

  const handleWhiteConfigChange = (config: Partial<LLMConfig>) => {
    setWhiteConfig(prev => ({ ...prev, ...config }));
  };

  const handleUndo = useCallback(() => {
    if (isProcessingRef.current || moveHistory.length === 0) return;

    const nextHistory = moveHistory.slice(0, -1);
    const rebuiltBoard = createEmptyBoard();
    for (const move of nextHistory) {
      rebuiltBoard[move.position.row][move.position.col] = move.player;
    }

    setBoard(rebuiltBoard);
    setMoveHistory(nextHistory);
    setWinner(null);
    setWinningLine([]);
    setAiMoveError(null);
    setGameStatus(prev => prev === 'over' ? 'playing' : prev);

    if (nextHistory.length === 0) {
      setCurrentPlayer(1);
      return;
    }

    const lastMovePlayer = nextHistory[nextHistory.length - 1].player;
    setCurrentPlayer(lastMovePlayer === 1 ? 2 : 1);
  }, [moveHistory]);

  const handleRetryAIMove = useCallback(() => {
    if (gameStatus !== 'playing' || winner) return;
    if (isProcessingRef.current) return;
    runAIMove();
  }, [gameStatus, winner, runAIMove]);

  const blackMoves = moveHistory.filter(move => move.player === 1);
  const whiteMoves = moveHistory.filter(move => move.player === 2);
  const lastBlackMove = blackMoves.length > 0 ? blackMoves[blackMoves.length - 1] : null;
  const lastWhiteMove = whiteMoves.length > 0 ? whiteMoves[whiteMoves.length - 1] : null;
  const gameActionLabel = gameStatus === 'playing' ? '暂停' : gameStatus === 'paused' ? '继续' : '开始游戏';
  const blackOutputs = aiOutputs[1];
  const whiteOutputs = aiOutputs[2];

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="mb-8 text-center">
          <h1 className="text-3xl font-bold mb-2">五子棋 AI 对战系统</h1>
          <p className="text-muted-foreground">Multi-Agent Gobang Battle System</p>
        </header>

        <div className="mb-6 flex justify-center gap-2">
          <Button variant={activeTab === 'game' ? 'default' : 'outline'} onClick={() => setActiveTab('game')}>
            对局
          </Button>
          <Button variant={activeTab === 'config' ? 'default' : 'outline'} onClick={() => setActiveTab('config')}>
            AI配置
          </Button>
        </div>

        {activeTab === 'config' ? (
          <div className="max-w-3xl mx-auto">
            <Controls
              gameStatus={gameStatus}
              gameMode={gameMode}
              onStart={handleStart}
              onPause={handlePause}
              onResume={handleResume}
              onReset={handleReset}
              onUndo={handleUndo}
              onModeChange={handleModeChange}
              onBlackConfigChange={handleBlackConfigChange}
              onWhiteConfigChange={handleWhiteConfigChange}
              blackConfig={blackConfig}
              whiteConfig={whiteConfig}
              showActions={false}
            />
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex items-center justify-center gap-4">
              <div className="flex items-center gap-2">
                <div className={`w-4 h-4 rounded-full ${currentPlayer === 1 ? 'bg-piece-black' : 'bg-piece-white border'}`} />
                <span className="font-medium">
                  {winner ? (
                    <span className="text-green-600">{winner === 1 ? '黑方' : '白方'} 获胜！</span>
                  ) : gameStatus === 'playing' ? (
                    <>当前回合: {currentPlayer === 1 ? '黑方' : '白方'}</>
                  ) : gameStatus === 'over' ? (
                    '游戏结束'
                  ) : (
                    '等待开始'
                  )}
                </span>
              </div>
              <span className="text-sm text-muted-foreground">步数: {moveHistory.length}</span>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-[300px_auto_300px] gap-4 items-start">
              <div className="rounded-lg border bg-white p-4 flex flex-col h-full">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-black">黑方AI</h3>
                  <span className="text-xs text-muted-foreground">{aiStatusByPlayer[1]}</span>
                </div>
                
                <div className="flex flex-col flex-1 gap-2 min-h-[320px] max-h-[520px]">
                  <div className="flex-1 flex flex-col min-h-0 border rounded-md overflow-hidden">
                    <div className="bg-muted/50 px-2 py-1 text-xs font-medium border-b">分析阶段</div>
                    <div className="flex-1 overflow-hidden">
                      <MarkdownStream 
                        content={blackOutputs.analyzer || (gameStatus === 'playing' ? '' : '等待开始')} 
                        isStreaming={gameStatus === 'playing' && currentPlayer === 1 && aiStatusByPlayer[1] === '分析阶段'} 
                      />
                    </div>
                  </div>
                  
                  <div className="flex-1 flex flex-col min-h-0 border rounded-md overflow-hidden">
                    <div className="bg-muted/50 px-2 py-1 text-xs font-medium border-b">策略阶段</div>
                    <div className="flex-1 overflow-hidden">
                      <MarkdownStream 
                        content={blackOutputs.strategist} 
                        isStreaming={gameStatus === 'playing' && currentPlayer === 1 && aiStatusByPlayer[1] === '策略阶段'} 
                      />
                    </div>
                  </div>
                  
                  <div className="flex-1 flex flex-col min-h-0 border rounded-md overflow-hidden">
                    <div className="bg-muted/50 px-2 py-1 text-xs font-medium border-b">执行阶段</div>
                    <div className="flex-1 overflow-hidden">
                      <MarkdownStream 
                        content={blackOutputs.executor} 
                        isStreaming={gameStatus === 'playing' && currentPlayer === 1 && aiStatusByPlayer[1] === '执行阶段'} 
                      />
                    </div>
                  </div>
                </div>

                <div className="text-xs text-muted-foreground mt-3 pt-3 border-t">
                  当前落子: {lastBlackMove ? `[${lastBlackMove.position.row}, ${lastBlackMove.position.col}]` : '-'}
                </div>
              </div>

              <div className="flex flex-col items-center gap-4">
                <Board
                  board={board}
                  onCellClick={handleCellClick}
                  isHumanTurn={isHumanTurn()}
                  winningLine={winningLine}
                />
                <div className="flex flex-wrap justify-center gap-2">
                  <Button onClick={gameStatus === 'playing' ? handlePause : gameStatus === 'paused' ? handleResume : handleStart}>
                    {gameActionLabel}
                  </Button>
                  <Button variant="outline" onClick={handleUndo}>悔棋</Button>
                  <Button variant="outline" onClick={handleReset}>重置</Button>
                  <Button variant="outline" onClick={() => setActiveTab('config')}>去配置</Button>
                </div>
                {aiMoveError && (
                  <div className="w-full max-w-xl rounded-md border border-destructive/40 bg-destructive/10 p-3 space-y-2">
                    <p className="text-sm text-destructive">{aiMoveError}</p>
                    <Button onClick={handleRetryAIMove} size="sm" variant="secondary">重试AI落子</Button>
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full max-w-2xl">
                  <div className="rounded-md border p-3 space-y-2">
                    <div className="text-sm font-medium">黑方历史</div>
                    <div className="max-h-24 overflow-y-auto text-xs space-y-1">
                      {blackMoves.length === 0 ? <div className="text-muted-foreground">暂无历史</div> : blackMoves.map((move, index) => (
                        <div key={`${move.timestamp}-b`} className="text-muted-foreground">
                          第{index + 1}步: [{move.position.row}, {move.position.col}]
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-md border p-3 space-y-2">
                    <div className="text-sm font-medium">白方历史</div>
                    <div className="max-h-24 overflow-y-auto text-xs space-y-1">
                      {whiteMoves.length === 0 ? <div className="text-muted-foreground">暂无历史</div> : whiteMoves.map((move, index) => (
                        <div key={`${move.timestamp}-w`} className="text-muted-foreground">
                          第{index + 1}步: [{move.position.row}, {move.position.col}]
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border bg-white p-4 flex flex-col h-full">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-black">白方AI</h3>
                  <span className="text-xs text-muted-foreground">{aiStatusByPlayer[2]}</span>
                </div>
                
                <div className="flex flex-col flex-1 gap-2 min-h-[320px] max-h-[520px]">
                  <div className="flex-1 flex flex-col min-h-0 border rounded-md overflow-hidden">
                    <div className="bg-muted/50 px-2 py-1 text-xs font-medium border-b">分析阶段</div>
                    <div className="flex-1 overflow-hidden">
                      <MarkdownStream 
                        content={whiteOutputs.analyzer || (gameStatus === 'playing' ? '' : '等待开始')} 
                        isStreaming={gameStatus === 'playing' && currentPlayer === 2 && aiStatusByPlayer[2] === '分析阶段'} 
                      />
                    </div>
                  </div>
                  
                  <div className="flex-1 flex flex-col min-h-0 border rounded-md overflow-hidden">
                    <div className="bg-muted/50 px-2 py-1 text-xs font-medium border-b">策略阶段</div>
                    <div className="flex-1 overflow-hidden">
                      <MarkdownStream 
                        content={whiteOutputs.strategist} 
                        isStreaming={gameStatus === 'playing' && currentPlayer === 2 && aiStatusByPlayer[2] === '策略阶段'} 
                      />
                    </div>
                  </div>
                  
                  <div className="flex-1 flex flex-col min-h-0 border rounded-md overflow-hidden">
                    <div className="bg-muted/50 px-2 py-1 text-xs font-medium border-b">执行阶段</div>
                    <div className="flex-1 overflow-hidden">
                      <MarkdownStream 
                        content={whiteOutputs.executor} 
                        isStreaming={gameStatus === 'playing' && currentPlayer === 2 && aiStatusByPlayer[2] === '执行阶段'} 
                      />
                    </div>
                  </div>
                </div>

                <div className="text-xs text-muted-foreground mt-3 pt-3 border-t">
                  当前落子: {lastWhiteMove ? `[${lastWhiteMove.position.row}, ${lastWhiteMove.position.col}]` : '-'}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
