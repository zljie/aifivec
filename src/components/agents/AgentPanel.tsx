'use client';

import React from 'react';
import { AgentType } from '@/lib/agents/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Brain, Search, Play } from 'lucide-react';

interface AgentPanelProps {
  agentType: AgentType;
  title: string;
  thinking: string;
  result: string | null;
  isThinking: boolean;
}

const agentIcons = {
  analyzer: Brain,
  strategist: Search,
  executor: Play,
};

const agentColors = {
  analyzer: 'border-blue-500',
  strategist: 'border-purple-500',
  executor: 'border-green-500',
};

export default function AgentPanel({
  agentType,
  title,
  thinking,
  result,
  isThinking,
}: AgentPanelProps) {
  const Icon = agentIcons[agentType];
  const colorClass = agentColors[agentType];

  return (
    <Card className={`border-l-4 ${colorClass} h-full`}>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm">
          <Icon className="w-4 h-4" />
          {title}
          {isThinking && (
            <span className="ml-auto">
              <span className="inline-flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
              </span>
            </span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="text-xs">
        <div className="min-h-[100px] max-h-[200px] overflow-y-auto">
          {thinking || result ? (
            <pre className="whitespace-pre-wrap font-sans text-muted-foreground">
              {thinking}
            </pre>
          ) : (
            <span className="text-muted-foreground italic">
              {isThinking ? '思考中...' : '等待执行...'}
            </span>
          )}
        </div>
        {result && (
          <div className="mt-2 pt-2 border-t">
            <span className="font-medium text-foreground">结果: </span>
            <span className="text-green-600 font-mono">{result}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
