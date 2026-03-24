import { LLMConfig } from '../game/types';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export async function streamChatWithProxy(
  config: LLMConfig,
  messages: ChatMessage[],
  onChunk: (chunk: string) => void
): Promise<void> {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages, config }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || 'API request failed');
  }

  const reader = response.body?.getReader();
  if (!reader) throw new Error('No response body');

  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data: ')) continue;

      const data = trimmed.slice(6);
      if (data === '[DONE]') continue;

      let parsed: unknown;
      try {
        parsed = JSON.parse(data);
      } catch {
        continue;
      }

      const payload = parsed as { error?: unknown };
      if (typeof payload.error === 'string' && payload.error) {
        throw new Error(payload.error);
      }

      const content = extractStreamContent(parsed);
      if (content) onChunk(content);
    }
  }
}

function extractStreamContent(parsed: unknown): string {
  if (!parsed || typeof parsed !== 'object') return '';
  const payload = parsed as {
    content?: unknown;
    choices?: Array<{ delta?: { content?: unknown } }>;
  };
  if (typeof payload.content === 'string') return payload.content;
  const deltaContent = payload.choices?.[0]?.delta?.content;
  return typeof deltaContent === 'string' ? deltaContent : '';
}
