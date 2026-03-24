export type ManagedAgentId = 'analyzer' | 'strategist' | 'executor';
export type ManagedAgentStatus = '分析中' | '策略中' | '执行中' | '重试执行中';

export interface PromptContext {
  boardStr: string;
  playerLabel: string;
  analysisHandoff: string;
  strategyHandoff: string;
  historyStr: string;
}

export interface AgentRegistryItem {
  id: ManagedAgentId;
  status: ManagedAgentStatus;
  systemPrompt: string;
  buildUserPrompt: (ctx: PromptContext) => string;
}

export const AGENT_REGISTRY: AgentRegistryItem[] = [
  {
    id: 'analyzer',
    status: '分析中',
    systemPrompt: '你是一个专业的五子棋分析专家。你需要分析当前棋局状态，识别：\n- 双方最新落子位置\n- 当前的威胁和机会\n- 关键点位（攻守要点）\n\n请用中文回复，提供清晰的分析结果。',
    buildUserPrompt: (ctx) =>
      `当前是${ctx.playerLabel}回合。\n\n棋盘状态：\n${ctx.boardStr}${ctx.historyStr}\n\n请分析当前棋局状态。`,
  },
  {
    id: 'strategist',
    status: '策略中',
    systemPrompt: '你是一个专业的五子棋策略专家。你必须严格基于“分析交接包”制定策略，不允许忽略分析结论。请输出3个候选坐标并说明理由，且每条理由都要对应分析中的威胁或机会。\n\n输出格式：\n候选1: [行,列] - 理由\n候选2: [行,列] - 理由\n候选3: [行,列] - 理由',
    buildUserPrompt: (ctx) =>
      `当前是${ctx.playerLabel}回合。\n\n棋盘状态：\n${ctx.boardStr}\n\n分析交接包：\n${ctx.analysisHandoff}\n\n请提供3个候选落子位置及理由。`,
  },
  {
    id: 'executor',
    status: '执行中',
    systemPrompt: '你是一个专业的五子棋执行专家。你必须先读取分析交接包，再读取策略交接包，从候选方案中选择最优合法坐标。若候选全部无效，再自行给出一个合法坐标。',
    buildUserPrompt: (ctx) =>
      `当前是${ctx.playerLabel}回合。\n\n棋盘状态：\n${ctx.boardStr}\n\n分析交接包：\n${ctx.analysisHandoff}\n\n策略交接包：\n${ctx.strategyHandoff}\n\n请选择最优落子位置。`,
  },
];

export const EXECUTOR_FORMAT_CONSTRAINT = `

=== 格式强制要求 ===
无论你前面的思考过程或理由如何，你的最后一行必须包含且仅包含以下格式的最终坐标（行和列是从0开始的整数，用英文逗号分隔）：
[行,列]`;
