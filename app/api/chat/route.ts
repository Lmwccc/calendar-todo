import { createOpenAI } from "@ai-sdk/openai";
import { streamText } from "ai";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const REQUEST_TIMEOUT_MS = 45_000;

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const deepseekApiKey = process.env.DEEPSEEK_API_KEY;

const deepseek = createOpenAI({
  baseURL: "https://api.deepseek.com",
  apiKey: deepseekApiKey,
});

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

type ContextData = {
  nowStr?: string;
  daysLeft?: number | string;
  todayTotal?: number;
  todayDone?: number;
  todayTaskNames?: string[];
  pastHistory?: string[];
  futurePlans?: string[];
  boardStatus?: string[];
  memoContent?: string[];
};

function asTextList(value: unknown): string {
  if (!Array.isArray(value)) return "none";
  const items = value
    .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    .map((item) => item.trim());
  return items.length > 0 ? items.join(" ; ") : "none";
}

async function readLongTermMemory(supabase: SupabaseClient, userId: string): Promise<string> {
  const { data } = await supabase
    .from("user_settings")
    .select("ai_summary")
    .eq("user_id", userId)
    .single();

  if (typeof data?.ai_summary === "string" && data.ai_summary.trim()) {
    return data.ai_summary.trim();
  }

  return "The user is preparing for exams and task management. Give practical and concise guidance.";
}

async function persistChat(
  supabase: SupabaseClient,
  userId: string,
  messages: ChatMessage[],
  assistantText: string
): Promise<void> {
  const lastUserMessage = [...messages].reverse().find((msg) => msg.role === "user");
  if (!lastUserMessage || !assistantText.trim()) return;
  const { error } = await supabase.from("ai_chats").insert([
    { user_id: userId, role: "user", content: lastUserMessage.content },
    { user_id: userId, role: "assistant", content: assistantText },
  ]);
  if (error) throw error;
}

function toErrorResponse(message: string, status = 500): Response {
  return new Response(message, {
    status,
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}

export async function POST(req: Request) {
  try {
    const token = req.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token) return toErrorResponse("Please sign in.", 401);
    if (!supabaseUrl || !supabaseKey) return toErrorResponse("Auth unavailable.", 503);

    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) return toErrorResponse("Invalid session.", 401);
    const userId = user.id;

    if (!deepseekApiKey) {
      return toErrorResponse("AI service is not configured: missing DEEPSEEK_API_KEY.");
    }

    const raw = await req.text();
    if (raw.length > 32000) return toErrorResponse("请求内容过长。", 413);
    let body: unknown;
    try { body = JSON.parse(raw); } catch { return toErrorResponse("Invalid JSON.", 400); }
    if (!body || typeof body !== "object") {
      return toErrorResponse("Invalid request body.", 400);
    }

    const rawMessages = Array.isArray((body as { messages?: unknown }).messages)
      ? ((body as { messages: unknown[] }).messages ?? [])
      : [];

    const messages: ChatMessage[] = rawMessages
      .filter(
        (msg): msg is { role: unknown; content: unknown } =>
          !!msg && typeof msg === "object"
      )
      .map<ChatMessage>((msg) => ({
        role:
          msg.role === "assistant"
            ? (msg.role as "assistant")
            : "user",
        content: typeof msg.content === "string" ? msg.content : "",
      }))
      .filter((msg) => msg.content.trim().length > 0);

    const contextData =
      typeof (body as { contextData?: unknown }).contextData === "object" &&
      (body as { contextData?: unknown }).contextData !== null
        ? ((body as { contextData: ContextData }).contextData ?? {})
        : {};

    if (!messages.length || messages.length > 40 || messages.at(-1)?.role !== "user") {
      return toErrorResponse("请提供有效的聊天内容。", 400);
    }
    const quota = await supabase.rpc("consume_calendar_chat");
    if (quota.error || typeof quota.data !== "boolean") {
      return toErrorResponse("暂时无法核对调用额度，请稍后重试。", 503);
    }
    if (!quota.data) return toErrorResponse("已达到每分钟 5 次或每日 50 次的调用上限。", 429);
    const longTermMemory = (await readLongTermMemory(supabase, userId)).slice(0, 4000);
    const nowStr = contextData.nowStr ?? "unknown time";
    const daysLeft = contextData.daysLeft ?? "unknown";
    const todayTotal = contextData.todayTotal ?? 0;
    const todayDone = contextData.todayDone ?? 0;
    const todayTaskNames = asTextList(contextData.todayTaskNames);
    const pastHistory = asTextList(contextData.pastHistory);
    const futurePlans = asTextList(contextData.futurePlans);
    const boardStatus = asTextList(contextData.boardStatus);
    const memoContent = asTextList(contextData.memoContent);

    const systemPrompt = [
      "You are Xiaolu, a study companion assistant.",
      "Always reply in Simplified Chinese.",
      "Tone: warm, concise, actionable.",
      "Keep most responses around 50-140 Chinese characters.",
      "",
      `[Long-term memory] ${longTermMemory}`,
      `[Now] ${nowStr}`,
      `[Countdown days left] ${daysLeft}`,
      `[Today progress] ${todayDone}/${todayTotal}`,
      `[Today tasks] ${todayTaskNames}`,
      `[Past 3 days done] ${pastHistory}`,
      `[Next 5 days plan] ${futurePlans}`,
      `[Board status] ${boardStatus}`,
      `[Memos] ${memoContent}`,
      "",
      "Rules:",
      "1) Do not fabricate facts that are not in the context.",
      "2) If tasks are overloaded, suggest priorities and breaks.",
      "3) Prefer specific next actions over generic encouragement.",
    ].join("\n");

    const result = streamText({
      model: deepseek.chat("deepseek-chat"),
      abortSignal: AbortSignal.any([req.signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]),
      maxRetries: 0,
      maxOutputTokens: 1024,
      instructions: systemPrompt,
      messages,
      onFinish: async ({ text }) => {
        await persistChat(supabase, userId, messages, text);
      },
    });

    return result.toUIMessageStreamResponse();
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unknown server error while generating AI response.";

    if (message.toLowerCase().includes("abort")) {
      return toErrorResponse(
        `AI service timeout after ${REQUEST_TIMEOUT_MS / 1000}s. Please retry.`,
        504
      );
    }

    return toErrorResponse("AI service unavailable.", 500);
  }
}
