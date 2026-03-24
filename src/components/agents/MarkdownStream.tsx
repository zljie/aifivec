import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface MarkdownStreamProps {
  content: string;
  isStreaming: boolean;
}

// 预处理函数：将 <think>...</think> 转换为 Markdown 可识别的自定义结构
// 由于标准的 react-markdown 不直接支持解析非标准 HTML 标签内部的 markdown
// 我们将其转化为一个特殊的块引用或特殊的标记，然后在 components 中拦截
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function preprocessThinkTags(text: string) {
  // 如果还在输入中且有 <think> 但没有 </think>，自动补全以便渲染折叠框
  let processed = text;
  const thinkStartMatches = processed.match(/<think>/g);
  const thinkEndMatches = processed.match(/<\/think>/g);
  
  const startCount = thinkStartMatches ? thinkStartMatches.length : 0;
  const endCount = thinkEndMatches ? thinkEndMatches.length : 0;

  if (startCount > endCount) {
    processed += '\n</think>';
  }

  // 将 <think> 标签转换为具有特定前缀的 div，利用 react-markdown 的 rehypeRaw 或自定义渲染
  // 但为了最简单稳定，我们将其转为自定义的 JSX 渲染：
  // 我们使用特殊的字符串包裹，然后用正则拆分渲染，但这破坏了流式渲染的简单性。
  // 更优雅的方法：使用 rehype-raw 允许 HTML，但这有 XSS 风险。
  // 最佳方案：在渲染前，把 <think> 替换成标准的 details/summary html，并启用 rehype-raw，
  // 或者自定义一个 remark 插件。考虑到这只是个展示组件，最快的方法是手动切分组件。
  return processed;
}

export const MarkdownStream: React.FC<MarkdownStreamProps> = ({ content, isStreaming }) => {
  const [displayedContent, setDisplayedContent] = useState('');
  const contentRef = useRef(content);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    contentRef.current = content;
  }, [content]);

  useEffect(() => {
    if (!isStreaming) {
      setDisplayedContent(content);
      return;
    }

    let animationFrameId: number;
    let lastTime = performance.now();
    const charsPerFrame = 3; 

    const updateContent = (time: number) => {
      if (time - lastTime > 30) {
        setDisplayedContent(prev => {
          const target = contentRef.current;
          if (prev.length < target.length) {
            return target.substring(0, prev.length + charsPerFrame);
          }
          return prev;
        });
        lastTime = time;
      }
      animationFrameId = requestAnimationFrame(updateContent);
    };

    animationFrameId = requestAnimationFrame(updateContent);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [isStreaming, content]);

  useEffect(() => {
    if (containerRef.current && isStreaming) {
      const { scrollHeight, clientHeight } = containerRef.current;
      containerRef.current.scrollTo({
        top: scrollHeight - clientHeight,
        behavior: 'smooth'
      });
    }
  }, [displayedContent, isStreaming]);

  // 手动解析 think 标签来渲染折叠面板，剩余部分用 react-markdown 渲染
  const renderContent = () => {
    const rawText = displayedContent;
    const parts = rawText.split(/(<think>[\s\S]*?<\/think>|<think>[\s\S]*$)/i);

    return parts.map((part, index) => {
      if (!part) return null;
      
      if (part.startsWith('<think>')) {
        const isUnclosed = !part.endsWith('</think>');
        const innerText = part.replace(/^<think>/i, '').replace(/<\/think>$/i, '');
        
        return (
          <details key={index} className="group border rounded-md mb-4 bg-muted/20" open={isUnclosed}>
            <summary className="cursor-pointer text-xs font-medium text-muted-foreground p-2 select-none hover:bg-muted/40 transition-colors list-none flex items-center">
              <span className="inline-block w-4 h-4 mr-1 transition-transform group-open:rotate-90">▶</span>
              {isUnclosed ? '思考中...' : '思考过程'}
            </summary>
            <div className="p-3 pt-0 border-t mt-1 text-muted-foreground">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {innerText}
              </ReactMarkdown>
            </div>
          </details>
        );
      }

      return (
        <ReactMarkdown key={index} remarkPlugins={[remarkGfm]}>
          {part}
        </ReactMarkdown>
      );
    });
  };

  return (
    <div 
      ref={containerRef}
      className="prose prose-sm prose-neutral max-w-none text-xs h-full overflow-y-auto bg-muted/40 rounded-md p-3 break-words whitespace-pre-wrap text-foreground"
    >
      {renderContent()}
      {isStreaming && (
        <span className="inline-block w-1.5 h-3 ml-1 bg-black animate-pulse align-middle" />
      )}
    </div>
  );
};

export default MarkdownStream;