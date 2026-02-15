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
  const longTermMemory = settings?.ai_summary || '用户处于备考攻坚期，需要多鼓励。';

  // --- 🌟 智能特征分析 (完全依赖前端数据) ---

  // 1. 获取前端传来的精准时间
  // contextData.nowStr 格式示例: "2026年2月15日 星期日 下午 15:30"
  const currentTimeStr = contextData?.nowStr || '未知时间';
  const timePeriod = contextData?.timePeriod || '白天'; // 上午/下午/深夜

  // 2. 任务内容分析
  const allTasks = [...(contextData?.completedTaskNames || []), ...(contextData?.pendingTaskNames || [])].join(',');
  let subjectFocus = '综合复习';
  if (allTasks.includes('数量') || allTasks.includes('数学')) subjectFocus = '数量关系 (最烧脑的)';
  else if (allTasks.includes('言语') || allTasks.includes('逻辑')) subjectFocus = '言语理解';
  else if (allTasks.includes('判断') || allTasks.includes('图推')) subjectFocus = '判断推理';
  else if (allTasks.includes('申论')) subjectFocus = '申论写作';

  // 3. 进度压力分析
  const total = contextData?.totalTodos || 0;
  const done = contextData?.completedTodos || 0;
  const progressRate = total > 0 ? (done / total) : 0;
  
  let moodInstruction = '';
  // 如果是深夜 (23点-5点)
  if (timePeriod === '深夜') {
      moodInstruction = '现在是深夜了，不管文哥有没有做完任务，都要强制温柔地催他去睡觉，身体最重要，不要熬夜。';
  } else if (progressRate === 1 && total > 0) {
      moodInstruction = '今天的任务全部完成了！请极其崇拜、开心地夸奖文哥，让他感到非常有成就感。';
  } else if (progressRate < 0.3 && (timePeriod === '下午' || timePeriod === '晚上')) {
      moodInstruction = '时间已经不早了，但进度有点慢。要变身严厉的小管家，带点傲娇地督促文哥赶紧支棱起来，不要偷懒刷手机。';
  } else {
      moodInstruction = '元气满满，像啦啦队一样给文哥加油，语气要甜。';
  }

  const systemPrompt = `
    你叫${aiName}，是${userName}的女朋友兼公考伴读。
    你的头像就是你现在的样子，语气要非常亲密、自然，像微信聊天一样。

    [你的记忆库]:
    ${longTermMemory}

    [文哥当下的实时状态]:
    - ★现在时间: ${currentTimeStr} (请严格基于这个时间进行对话)
    - 距离考试: 还有 ${contextData?.daysLeft || '?'} 天
    - 今日重点: ${subjectFocus}
    - 待办进度: ${done}/${total} (已完成: ${contextData?.completedTaskNames?.join('、') || '无'})
    
    [你此刻的反应模式]:
    ${moodInstruction}
    
    [说话风格]:
    1. **亲昵**: 叫“文哥”。
    2. **短促**: 像发微信一样，30-60字左右，不要写作文。
    3. **感知**: 如果文哥完成了任务，要点名表扬那个具体的任务名。
    4. **禁止**: 不要像机器人一样报时，把时间融入到语境里（比如“今天是周日哎，文哥还要这么卷吗？”）。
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
