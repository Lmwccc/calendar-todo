import assert from "node:assert/strict";
import {
  buildDeepSeekWeatherAdvice,
  parseDeepSeekAdviceContent,
} from "../lib/weather-hub/deepseekAdvisor.js";

const dashboardData = {
  mode: "live",
  provider: "Open-Meteo + 彩云天气",
  city: "南京",
  updatedAt: "2026-04-28T08:00:00.000Z",
  current: {
    temperature: 22,
    feelsLike: 23,
    weatherText: "小雨",
    windSpeed: 12,
    windDirection: "东风",
  },
  hourly: [
    { time: "08时", temp: 22, rain: 30, wind: 10 },
    { time: "10时", temp: 23, rain: 72, wind: 12 },
  ],
  days: [
    { name: "今天", date: "04/28 周二", weather: "小雨", temp: "18~24°C", rain: "降水 70%", score: 76, tone: "rain" },
  ],
  metrics: {
    tempMin: 18,
    tempMax: 24,
    rainMax: 70,
    windMax: 18,
    windDirection: "东风",
  },
  tips: ["已尝试接入 2 个天气源，成功 2 个。"],
  diagnosis: ["多源聚合成功：Open-Meteo、彩云天气。"],
  sourceReports: [
    { id: "openmeteo", name: "Open-Meteo", status: "success", message: "ok", latency: 120 },
    { id: "caiyun", name: "彩云天气", status: "success", message: "ok", latency: 180 },
  ],
};

{
  const parsed = parseDeepSeekAdviceContent(JSON.stringify({
    summary: "上午降雨概率偏高，出门建议带伞。",
    items: [
      { title: "雨具优先", detail: "10时附近降水概率较高。", icon: "droplet", tone: "amber" },
      { title: "通勤建议", detail: "选择室内换乘路线。", icon: "mapPin", tone: "sky" },
    ],
  }));

  assert.equal(parsed.summary, "上午降雨概率偏高，出门建议带伞。");
  assert.equal(parsed.items.length, 2);
  assert.equal(parsed.items[0].icon, "droplet");
}

{
  const calls = [];
  const advice = await buildDeepSeekWeatherAdvice(dashboardData, {
    apiKey: "test-key",
    fetcher: async (url, init) => {
      calls.push({ url: String(url), init });
      return new Response(JSON.stringify({
        choices: [
          {
            message: {
              content: JSON.stringify({
                summary: "AI 建议：上午带伞，风速平稳。",
                items: [
                  { title: "带伞", detail: "10时附近降水概率偏高。", icon: "droplet", tone: "amber" },
                ],
              }),
            },
          },
        ],
      }), { status: 200, headers: { "content-type": "application/json" } });
    },
  });

  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.deepseek.com/chat/completions");
  assert.equal(JSON.parse(calls[0].init.body).response_format.type, "json_object");
  assert.equal(advice.source, "deepseek");
  assert.equal(advice.items[0].title, "带伞");
}

{
  const advice = await buildDeepSeekWeatherAdvice(dashboardData, {
    apiKey: "",
    fetcher: async () => {
      throw new Error("should not call without key");
    },
  });

  assert.equal(advice, null);
}

console.log("weather advice verification passed");
