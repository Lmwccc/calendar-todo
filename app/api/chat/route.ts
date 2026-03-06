import { createOpenAI } from "@ai-sdk/openai";
import { streamText } from "ai";
import { createClient } from "@supabase/supabase-js";

const REQUEST_TIMEOUT_MS = 45_000;

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const deepseekApiKey = process.env.DEEPSEEK_API_KEY;

const supabase =
  supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

function timeoutFetch(timeoutMs: number): typeof fetch {
  return async (input, init) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const upstreamSignal = init?.signal;

    const abortByUpstream = () => controller.abort();
    if (upstreamSignal) {
      upstreamSignal.addEventListener("abort", abortByUpstream, { once: true });
    }

    try {
      return await fetch(input, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
      if (upstreamSignal) {
        upstreamSignal.removeEventListener("abort", abortByUpstream);
      }
    }
  };
}

const deepseek = createOpenAI({
  baseURL: "https://api.deepseek.com",
  apiKey: deepseekApiKey,
  fetch: timeoutFetch(REQUEST_TIMEOUT_MS),
});

type ChatMessage = {
  role: "user" | "assistant" | "system";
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

async function readLongTermMemory(userId?: string): Promise<string> {
  if (!userId || !supabase) {
    return "The user is preparing for exams and task management. Give practical and concise guidance.";
  }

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
  userId: string,
  messages: ChatMessage[],
  assistantText: string
): Promise<void> {
  if (!supabase) return;

  const lastUserMessage = [...messages].reverse().find((msg) => msg.role === "user");
  if (lastUserMessage?.content) {
    await supabase
      .from("ai_chats")
      .insert({ user_id: userId, role: "user", content: lastUserMessage.content });
  }

  if (assistantText.trim()) {
    await supabase
      .from("ai_chats")
      .insert({ user_id: userId, role: "assistant", content: assistantText });
  }
}

function toErrorResponse(message: string, status = 500): Response {
  return new Response(message, {
    status,
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}

export async function POST(req: Request) {
  try {
    if (!deepseekApiKey) {
      return toErrorResponse("AI service is not configured: missing DEEPSEEK_API_KEY.");
    }

    const body = await req.json().catch(() => null);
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
      .map((msg) => ({
        role:
          msg.role === "assistant" || msg.role === "system"
            ? (msg.role as "assistant" | "system")
            : "user",
        content: typeof msg.content === "string" ? msg.content : "",
      }))
      .filter((msg) => msg.content.trim().length > 0);

    const userId =
      typeof (body as { userId?: unknown }).userId === "string"
        ? (body as { userId: string }).userId
        : undefined;

    const contextData =
      typeof (body as { contextData?: unknown }).contextData === "object" &&
      (body as { contextData?: unknown }).contextData !== null
        ? ((body as { contextData: ContextData }).contextData ?? {})
        : {};

    const longTermMemory = await readLongTermMemory(userId);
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

    const result = await streamText({
      model: deepseek("deepseek-chat"),
      messages: [{ role: "system", content: systemPrompt }, ...messages],
      onFinish: ({ text }) => {
        if (!userId) return;
        void persistChat(userId, messages, text).catch(() => {});
      },
    });

    return result.toDataStreamResponse();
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

    return toErrorResponse(`AI service error: ${message}`, 500);
  }
}
