const DEFAULT_DEEPSEEK_BASE_URL = "https://api.deepseek.com";
const DEFAULT_DEEPSEEK_MODEL = "deepseek-chat";
const ALLOWED_ICONS = new Set(["bell", "cloud", "database", "droplet", "mapPin", "shield", "spark", "sun", "wind"]);
const ALLOWED_TONES = new Set(["sky", "amber", "emerald", "slate"]);

function getDeepSeekEnvValue(options, key, fallback = "") {
  if (Object.prototype.hasOwnProperty.call(options, key)) {
    return options[key] || fallback;
  }
  return process.env[key] || fallback;
}

function buildDeepSeekChatUrl(baseUrl) {
  const normalized = String(baseUrl || DEFAULT_DEEPSEEK_BASE_URL).replace(/\/$/, "");
  return `${normalized}/chat/completions`;
}

function sanitizeAdviceText(value, fallback = "") {
  return String(value || fallback).replace(/\s+/g, " ").trim().slice(0, 120);
}

function normalizeAdviceItem(item) {
  const title = sanitizeAdviceText(item?.title);
  const detail = sanitizeAdviceText(item?.detail);
  if (!title || !detail) return null;

  const icon = ALLOWED_ICONS.has(item?.icon) ? item.icon : "spark";
  const tone = ALLOWED_TONES.has(item?.tone) ? item.tone : "sky";
  return { title, detail, icon, tone };
}

function parseDeepSeekAdviceContent(content) {
  const parsed = JSON.parse(String(content || "{}"));
  const summary = sanitizeAdviceText(parsed.summary);
  const items = Array.isArray(parsed.items)
    ? parsed.items.map(normalizeAdviceItem).filter(Boolean).slice(0, 4)
    : [];

  if (!summary && !items.length) {
    throw new Error("DeepSeek advice response is empty.");
  }

  return { summary, items };
}

function compactDashboardData(dashboardData) {
  return {
    city: dashboardData.city,
    provider: dashboardData.provider,
    mode: dashboardData.mode,
    current: dashboardData.current,
    metrics: dashboardData.metrics,
    hourly: (dashboardData.hourly || []).slice(0, 12),
    days: (dashboardData.days || []).slice(0, 7),
    sourceReports: (dashboardData.sourceReports || []).map((report) => ({
      name: report.name,
      status: report.status,
      message: report.message,
    })),
    diagnosis: (dashboardData.diagnosis || []).slice(0, 4),
  };
}

function buildAdvicePrompt(dashboardData) {
  return [
    {
      role: "system",
      content:
        "你是天气建议分析器。请只根据用户提供的天气 JSON 生成前端可展示的 JSON，不要编造新天气数据。必须输出 json，格式为 {\"summary\":\"一句话建议\",\"items\":[{\"title\":\"短标题\",\"detail\":\"行动建议\",\"icon\":\"droplet|wind|sun|cloud|bell|database|mapPin|shield|spark\",\"tone\":\"sky|amber|emerald|slate\"}]}。items 最多 4 条，detail 不超过 45 个中文字符。",
    },
    {
      role: "user",
      content: JSON.stringify(compactDashboardData(dashboardData)),
    },
  ];
}

async function buildDeepSeekWeatherAdvice(dashboardData, options = {}) {
  const apiKey = getDeepSeekEnvValue(options, "apiKey") || getDeepSeekEnvValue(options, "DEEPSEEK_API_KEY");
  if (!apiKey) return null;

  const fetcher = options.fetcher || fetch;
  const baseUrl = getDeepSeekEnvValue(options, "baseUrl") || getDeepSeekEnvValue(options, "DEEPSEEK_BASE_URL", DEFAULT_DEEPSEEK_BASE_URL);
  const model = getDeepSeekEnvValue(options, "model") || getDeepSeekEnvValue(options, "DEEPSEEK_MODEL", DEFAULT_DEEPSEEK_MODEL);

  const response = await fetcher(buildDeepSeekChatUrl(baseUrl), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: buildAdvicePrompt(dashboardData),
      response_format: { type: "json_object" },
      temperature: 0.2,
      max_tokens: 700,
      stream: false,
    }),
  });

  if (!response.ok) {
    throw new Error(`DeepSeek advice request failed: HTTP ${response.status}`);
  }

  const payload = await response.json();
  const content = payload?.choices?.[0]?.message?.content;
  const parsed = parseDeepSeekAdviceContent(content);

  return {
    source: "deepseek",
    model,
    generatedAt: new Date().toISOString(),
    ...parsed,
  };
}

module.exports = {
  buildDeepSeekChatUrl,
  buildDeepSeekWeatherAdvice,
  parseDeepSeekAdviceContent,
};
