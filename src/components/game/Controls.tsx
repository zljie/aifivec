'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { GameMode, GameStatus, LLMConfig } from '@/lib/game/types';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Play, Pause, RotateCcw, ChevronDown, ChevronUp } from 'lucide-react';

interface ControlsProps {
  gameStatus: GameStatus;
  gameMode: GameMode;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onReset: () => void;
  onUndo: () => void;
  onModeChange: (mode: GameMode) => void;
  onBlackConfigChange: (config: Partial<LLMConfig>) => void;
  onWhiteConfigChange: (config: Partial<LLMConfig>) => void;
  blackConfig: LLMConfig;
  whiteConfig: LLMConfig;
  showActions?: boolean;
}

export default function Controls({
  gameStatus,
  gameMode,
  onStart,
  onPause,
  onResume,
  onReset,
  onUndo,
  onModeChange,
  onBlackConfigChange,
  onWhiteConfigChange,
  blackConfig,
  whiteConfig,
  showActions = true,
}: ControlsProps) {
  const isPlaying = gameStatus === 'playing';
  const isPaused = gameStatus === 'paused';
  const isIdle = gameStatus === 'idle';

  const [blackPromptsExpanded, setBlackPromptsExpanded] = React.useState(false);
  const [whitePromptsExpanded, setWhitePromptsExpanded] = React.useState(false);

  return (
    <div className="space-y-4">
      {showActions && (
        <div className="flex gap-2">
          {isIdle && (
            <Button onClick={onStart} className="flex-1">
              <Play className="w-4 h-4 mr-2" />
              开始游戏
            </Button>
          )}
          {isPlaying && (
            <Button onClick={onPause} variant="secondary" className="flex-1">
              <Pause className="w-4 h-4 mr-2" />
              暂停
            </Button>
          )}
          {isPaused && (
            <Button onClick={onResume} className="flex-1">
              <Play className="w-4 h-4 mr-2" />
              继续
            </Button>
          )}
          <Button onClick={onReset} variant="outline">
            <RotateCcw className="w-4 h-4 mr-2" />
            重置
          </Button>
          <Button onClick={onUndo} variant="outline">
            悔棋
          </Button>
        </div>
      )}

      {/* Game mode selection */}
      <div className="space-y-2">
        <Label>游戏模式</Label>
        <Select
          value={gameMode}
          onValueChange={(value) => onModeChange(value as GameMode)}
        >
          <SelectTrigger>
            <SelectValue placeholder="选择游戏模式" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ai-vs-ai">AI vs AI</SelectItem>
            <SelectItem value="human-vs-ai">玩家 vs AI</SelectItem>
            <SelectItem value="ai-vs-human">AI vs 玩家</SelectItem>
            <SelectItem value="human-vs-human">玩家 vs 玩家</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Black player config */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-piece-black" />
            黑方配置
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="space-y-1">
            <Label className="text-xs">API URL</Label>
            <Input
              placeholder="https://api.minimax.chat/v1"
              value={blackConfig.apiUrl}
              onChange={(e) => onBlackConfigChange({ apiUrl: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">API Key</Label>
            <Input
              type="password"
              placeholder="输入API Key"
              value={blackConfig.apiKey}
              onChange={(e) => onBlackConfigChange({ apiKey: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">模型</Label>
            <Input
              placeholder="MiniMax-M2.7"
              value={blackConfig.model}
              onChange={(e) => onBlackConfigChange({ model: e.target.value })}
            />
          </div>

          <div className="pt-2">
            <Button
              variant="ghost"
              size="sm"
              className="w-full flex justify-between items-center text-xs text-muted-foreground"
              onClick={() => setBlackPromptsExpanded(!blackPromptsExpanded)}
            >
              <span>高级设置：自定义 Agent 提示词 (Prompt)</span>
              {blackPromptsExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>
            
            {blackPromptsExpanded && (
              <div className="space-y-3 mt-3 pl-1 border-l-2 border-muted">
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">分析者 (Analyzer) Prompt</Label>
                  <Textarea
                    placeholder="留空使用系统默认"
                    className="text-xs min-h-[80px]"
                    value={blackConfig.agentPrompts?.analyzer || ''}
                    onChange={(e) => onBlackConfigChange({ 
                      agentPrompts: { ...blackConfig.agentPrompts, analyzer: e.target.value } 
                    })}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">策略者 (Strategist) Prompt</Label>
                  <Textarea
                    placeholder="留空使用系统默认"
                    className="text-xs min-h-[80px]"
                    value={blackConfig.agentPrompts?.strategist || ''}
                    onChange={(e) => onBlackConfigChange({ 
                      agentPrompts: { ...blackConfig.agentPrompts, strategist: e.target.value } 
                    })}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground flex justify-between">
                    <span>执行者 (Executor) Prompt</span>
                    <span className="text-[10px] text-blue-500 opacity-80" title="系统会自动在此末尾追加坐标格式约束，请放心填写你的逻辑">*已自动保护输出格式</span>
                  </Label>
                  <Textarea
                    placeholder="留空使用系统默认"
                    className="text-xs min-h-[80px]"
                    value={blackConfig.agentPrompts?.executor || ''}
                    onChange={(e) => onBlackConfigChange({ 
                      agentPrompts: { ...blackConfig.agentPrompts, executor: e.target.value } 
                    })}
                  />
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* White player config */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-piece-white border" />
            白方配置
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="space-y-1">
            <Label className="text-xs">API URL</Label>
            <Input
              placeholder="https://api.minimax.chat/v1"
              value={whiteConfig.apiUrl}
              onChange={(e) => onWhiteConfigChange({ apiUrl: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">API Key</Label>
            <Input
              type="password"
              placeholder="输入API Key"
              value={whiteConfig.apiKey}
              onChange={(e) => onWhiteConfigChange({ apiKey: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">模型</Label>
            <Input
              placeholder="MiniMax-M2.7"
              value={whiteConfig.model}
              onChange={(e) => onWhiteConfigChange({ model: e.target.value })}
            />
          </div>

          <div className="pt-2">
            <Button
              variant="ghost"
              size="sm"
              className="w-full flex justify-between items-center text-xs text-muted-foreground"
              onClick={() => setWhitePromptsExpanded(!whitePromptsExpanded)}
            >
              <span>高级设置：自定义 Agent 提示词 (Prompt)</span>
              {whitePromptsExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>
            
            {whitePromptsExpanded && (
              <div className="space-y-3 mt-3 pl-1 border-l-2 border-muted">
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">分析者 (Analyzer) Prompt</Label>
                  <Textarea
                    placeholder="留空使用系统默认"
                    className="text-xs min-h-[80px]"
                    value={whiteConfig.agentPrompts?.analyzer || ''}
                    onChange={(e) => onWhiteConfigChange({ 
                      agentPrompts: { ...whiteConfig.agentPrompts, analyzer: e.target.value } 
                    })}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">策略者 (Strategist) Prompt</Label>
                  <Textarea
                    placeholder="留空使用系统默认"
                    className="text-xs min-h-[80px]"
                    value={whiteConfig.agentPrompts?.strategist || ''}
                    onChange={(e) => onWhiteConfigChange({ 
                      agentPrompts: { ...whiteConfig.agentPrompts, strategist: e.target.value } 
                    })}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground flex justify-between">
                    <span>执行者 (Executor) Prompt</span>
                    <span className="text-[10px] text-blue-500 opacity-80" title="系统会自动在此末尾追加坐标格式约束，请放心填写你的逻辑">*已自动保护输出格式</span>
                  </Label>
                  <Textarea
                    placeholder="留空使用系统默认"
                    className="text-xs min-h-[80px]"
                    value={whiteConfig.agentPrompts?.executor || ''}
                    onChange={(e) => onWhiteConfigChange({ 
                      agentPrompts: { ...whiteConfig.agentPrompts, executor: e.target.value } 
                    })}
                  />
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
