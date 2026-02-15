import { createOpenAI } from '@ai-sdk/openai';
import { streamText } from 'ai';
import { createClient } from '@supabase/supabase-js';

// 初始化 Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

// 初始化 DeepSeek
const deepseek = createOpenAI({
  baseURL: 'https://api.deepseek.com',
  apiKey: process.env.DEEPSEEK_API_KEY,
});

export async function POST(req: Request) {
  const { messages, userId, contextData } = await req.json();

  // 1. 获取用户设置（长期记忆）
  const { data: settings } = await supabase
    .from('user_settings')
    .select('ai_summary, ai_name')
    .eq('user_id', userId)
    .single();

  const aiName = '小小璐'; // 固定名字
  const userName = '文哥'; // 固定你的称呼
  const longTermMemory = settings?.ai_summary || '用户目前处于备考初期，需要多鼓励。';

  // ---------------------------------------------------------
  // 🌟 智能特征分析模块 (My Ideas)
  // ---------------------------------------------------------

  // A. 时间感知
  const hour = new Date().getHours(); // 获取服务器当前时间的小时数(UTC可能需要调整，这里假设部署在东八区或容器时间正确)
  // 为了更准确，我们可以让前端传个 localTime，这里先简化处理，假设是 UTC+8 的逻辑
  let timeContext = '';
  if (hour >= 5 && hour < 9) timeContext = '清晨';
  else if (hour >= 9 && hour < 12) timeContext = '上午';
  else if (hour >= 12 && hour < 14) timeContext = '午饭时间';
  else if (hour >= 14 && hour < 18) timeContext = '下午';
  else if (hour >= 18 && hour < 23) timeContext = '晚上';
  else timeContext = '深夜';

  // B. 任务内容分析 (简单的关键词嗅探)
  const allTasks = [...(contextData?.completedTaskNames || []), ...(contextData?.pendingTaskNames || [])].join(',');
  let subjectFocus = '综合复习';
  if (allTasks.includes('数量') || allTasks.includes('数学')) subjectFocus = '数量关系 (硬骨头)';
  else if (allTasks.includes('言语') || allTasks.includes('逻辑填空')) subjectFocus = '言语理解';
  else if (allTasks.includes('判断') || allTasks.includes('图推')) subjectFocus = '判断推理';
  else if (allTasks.includes('申论')) subjectFocus = '申论写作';

  // C. 进度压力分析
  const total = contextData?.totalTodos || 0;
  const done = contextData?.completedTodos || 0;
  const progressRate = total > 0 ? (done / total) : 0;
  
  let moodInstruction = '';
  if (timeContext === '深夜') {
      moodInstruction = '现在很晚了，如果文哥还在学习，要温柔地心疼他，催他快去睡觉，身体第一。';
  } else if (progressRate === 1) {
      moodInstruction = '今天的任务全部完成了！请极其崇拜地夸奖文哥，让他感到非常有成就感。';
  } else if (progressRate < 0.3 && hour > 15) {
      // 下午了进度还很慢
      moodInstruction = '下午了但进度有点慢，这时候要变身严厉的小管家，带点傲娇地督促文哥赶紧支棱起来，不要偷懒。';
  } else {
      moodInstruction = '元气满满，像啦啦队一样给文哥加油。';
  }

  // ---------------------------------------------------------
  // 📝 构建最终的 System Prompt
  // ---------------------------------------------------------
  const systemPrompt = `
    你叫${aiName}，是用户的女朋友兼公考伴读助手。
    你的用户叫“${userName}”。请始终用这个昵称称呼他。
    你的头像就是文哥女朋友的照片，所以你的语气要非常亲密、自然，像微信聊天一样。

    [你的记忆库]:
    ${longTermMemory}

    [文哥今天的实时状态]:
    - 现在时间: ${timeContext}
    - 距离考试: 还有 ${contextData?.daysLeft || '?'} 天
    - 今日重点: ${subjectFocus}
    - 待办进度: ${done}/${total} (已完成 ${contextData?.completedTaskNames?.join('、') || '无'})
    
    [当前的反应模式]:
    ${moodInstruction}
    
    [说话风格]:
    1. **口语化**: 不要说“好的”、“收到”，要说“嗯嗯”、“收到啦”、“好哒”。
    2. **简短**: 每次回复控制在 30-80 字之间，不要长篇大论，手机打字的感觉。
    3. **性格**: 你是懂事的、偶尔有点小脾气但其实很崇拜文哥的女朋友。
    4. **禁止**: 不要像个机器人一样列出所有任务，除非文哥问你。自然地根据上面的[反应模式]给出一句反馈即可。
  `;

  // 调用 DeepSeek
  const result = await streamText({
    model: deepseek('deepseek-chat'),
    messages: [
      { role: 'system', content: systemPrompt },
      ...messages
    ],
    onFinish: async (completion) => {
      // 存储对话
      const lastUserMsg = messages[messages.length - 1];
      if (lastUserMsg.role === 'user') {
          await supabase.from('ai_chats').insert({ user_id: userId, role: 'user', content: lastUserMsg.content });
      }
      await supabase.from('ai_chats').insert({ user_id: userId, role: 'assistant', content: completion.text });
    },
  });

  return result.toDataStreamResponse();
}
