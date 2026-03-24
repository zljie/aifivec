import { NextRequest } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { messages, config } = body;

    if (!config?.apiUrl || !config?.apiKey || !config?.model) {
      return new Response(JSON.stringify({ error: 'Missing config' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 无论用户填的什么，我们都强行保证是以 /chat/completions 结尾，
    // 以完全匹配 OpenAI 兼容协议。
    let endpoint = config.apiUrl.replace(/\/+$/, '');
    if (!endpoint.endsWith('/chat/completions')) {
      if (endpoint.endsWith('/v1')) {
        endpoint = `${endpoint}/chat/completions`;
      } else {
        endpoint = `${endpoint}/v1/chat/completions`;
      }
    }

    // 直接使用原生 fetch 转发请求，这是最可靠、绝对不会被任何第三方 SDK "魔法" 坑到的方案。
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        messages,
        stream: true,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return new Response(
        JSON.stringify({
          error: `Upstream LLM request failed: ${response.status}`,
          detail: errorText.slice(0, 500),
        }),
        {
          status: response.status,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    // 直接透传流
    return new Response(response.body, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (error) {
    console.error('LLM Error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: `LLM request failed: ${message}` }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
