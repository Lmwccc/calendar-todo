import { createOpenAI } from '@ai-sdk/openai';
import { streamText } from 'ai';
import { createClient } from '@supabase/supabase-js';

// 初始化 Supabase (服务端)
// 注意：这里使用的是 process.env 读取环境变量，确保你的 Vercel 后台配置了这些变量
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

// 初始化 DeepSeek (兼容 OpenAI 协议)
const deepseek = createOpenAI({
  baseURL: 'https://api.deepseek.com',
  apiKey: process.env.DEEPSEEK_API_KEY, // 必须在 Vercel 环境变量里配置
});

export async function POST(req: Request) {
  // 1. 解析前端发来的数据
  const { messages, userId, contextData } = await req.json();

  // 2. 去数据库查一下：这个用户有没有“长期记忆”？
  // (比如之前有没有总结过"用户觉得数学很难")
  const { data: settings } = await supabase
    .from('user_settings')
    .select('ai_summary, ai_name')
    .eq('user_id', userId)
    .single();

  const aiName = settings?.ai_name || '小小璐';
  const longTermMemory = settings?.ai_summary || '暂无关于用户的长期记忆。';

  // 3. 组装“人设”和“当前状态”给 AI
  const systemPrompt = `
    你叫${aiName}，是一个元气满满、有点傲娇但很体贴的公考伴读助手。
    
    [你的记忆库]:
    ${longTermMemory}

    [当前实时状态]:
    - 今天日期: ${new Date().toLocaleDateString()}
    - 距离考试: 还有 ${contextData?.daysLeft || '?'} 天
    - 今日待办: 共 ${contextData?.totalTodos || 0} 个，已完成 ${contextData?.completedTodos || 0} 个。
    
    [行为准则]:
    - 如果用户完成了任务，请花式夸奖。
    - 如果用户添加了很难的任务（如数量关系），记得鼓励他。
    - 每次回复不要太长，控制在 100 字以内，像朋友聊天一样。
  `;

  // 4. 发送给 DeepSeek 大模型
  const result = await streamText({
    model: deepseek('deepseek-chat'),
    messages: [
      { role: 'system', content: systemPrompt }, // 先把人设喂给它
      ...messages // 再把你们最近的聊天记录喂给它
    ],
    onFinish: async (completion) => {
      // 5. 聊完后，把这次对话存进数据库 (记忆)
      // 存用户说的话
      const lastUserMsg = messages[messages.length - 1];
      if (lastUserMsg.role === 'user') {
          await supabase.from('ai_chats').insert({ user_id: userId, role: 'user', content: lastUserMsg.content });
      }
      // 存 AI 说的话
      await supabase.from('ai_chats').insert({ user_id: userId, role: 'assistant', content: completion.text });
    },
  });

  // 把 AI 的回复流式传回给前端 (打字机效果)
  return result.toDataStreamResponse();
}
