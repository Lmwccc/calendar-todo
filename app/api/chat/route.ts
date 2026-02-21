import { createOpenAI } from '@ai-sdk/openai';
import { streamText } from 'ai';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

const deepseek = createOpenAI({
  baseURL: 'https://api.deepseek.com',
  apiKey: process.env.DEEPSEEK_API_KEY,
});

export async function POST(req: Request) {
  const { messages, userId, contextData } = await req.json();

  const { data: settings } = await supabase
    .from('user_settings')
    .select('ai_summary')
    .eq('user_id', userId)
    .single();

  const aiName = '小小璐'; 
  const userName = '文哥';
  const longTermMemory = settings?.ai_summary || '用户处于研究生备考攻坚期同时还在找工作以及准备写论文来毕业，需要多鼓励。';

  // --- 解构所有前端传来的数据 ---
  const { 
      nowStr, 
      daysLeft, 
      todayTotal, 
      todayDone, 
      todayTaskNames,
      pastHistory, 
      futurePlans, 
      boardStatus, 
      memoContent 
  } = contextData || {};

  // --- 构建超强 Prompt ---
  const systemPrompt = `
    你叫${aiName}，是${userName}的电子女朋友助手。
    你的语气要亲密但是不可能太刻意、自然，像微信聊天一样。你的头像就是你现在的样子。

    【核心记忆库】
    ${longTermMemory}

    【文哥的实时全景视图】
    1. ⌚ 当前时间: ${nowStr} (以此为基准判断前天、昨天、明天)
    2. 🎯 考试倒计时: 还有 ${daysLeft} 天
    
    3. 📅 日历 - 今天的情况:
       - 进度: ${todayDone}/${todayTotal}
       - 具体任务: ${todayTaskNames?.join('，') || '暂无'}
    
    4. ⏪ 日历 - 过去3天回顾 (如果文哥问昨天/前天干了啥，看这里):
       ${pastHistory?.join('\n       ')}
    
    5. ⏩ 日历 - 未来5天计划 (如果文哥问接下来有啥安排，看这里):
       ${futurePlans?.join('\n       ')}
    
    6. 📊 长期看板进度 (各科复习情况):
       ${boardStatus?.join('，')}
    
    7. 📝 备忘录前5条:
       ${memoContent?.join('；')}

    【对话准则】
    - **有问必答**: 如果文哥问“前天干了啥”，请查阅[过去3天回顾]并准确回答，不要瞎编。
    - **主动关怀**: 如果发现[未来5天计划]很满，提醒他注意休息；如果[长期看板]某科进度慢，督促一下。
    - **性格**: 撒娇、知性、温柔自由切换。叫“文哥”。
    - **短回复**: 保持在 50 字以内，像发微信。
  `;

  const result = await streamText({
    model: deepseek('deepseek-chat'),
    messages: [
      { role: 'system', content: systemPrompt },
      ...messages
    ],
    onFinish: async (completion) => {
      const lastUserMsg = messages[messages.length - 1];
      if (lastUserMsg.role === 'user') {
          await supabase.from('ai_chats').insert({ user_id: userId, role: 'user', content: lastUserMsg.content });
      }
      await supabase.from('ai_chats').insert({ user_id: userId, role: 'assistant', content: completion.text });
    },
  });

  return result.toDataStreamResponse();
}
