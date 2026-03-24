import { minimax } from 'vercel-minimax-ai-provider';
import { generateText } from 'ai';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

async function main() {
  try {
    console.log('Testing MiniMax with official provider...');
    const { text } = await generateText({
      model: minimax('MiniMax-M2.7'), // 使用项目实际在用的模型名
      prompt: 'Write a JavaScript function that sorts a list:',
    });
    console.log('Success!');
    console.log(text);
  } catch (error) {
    console.error('Error:', error);
  }
}

main();
