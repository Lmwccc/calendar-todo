"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Sidebar from "@/components/Sidebar";

type WeatherSection = "overview" | "sources" | "settings" | "about" | "add-source";
type ChartMetric = "temp" | "rain" | "wind";
type SourceType = "api" | "model" | "business";
type SourceStatus = "成功" | "分歧较大" | "未配置" | "待接入" | "请求受限";
type IconName =
  | "activity"
  | "bell"
  | "chart"
  | "check"
  | "close"
  | "cloud"
  | "database"
  | "droplet"
  | "home"
  | "info"
  | "key"
  | "mapPin"
  | "moon"
  | "plus"
  | "refresh"
  | "settings"
  | "shield"
  | "spark"
  | "sun"
  | "wind";

type WeatherSource = {
  id: string;
  name: string;
  tag: string;
  status: SourceStatus;
  color: string;
  desc: string[];
  by: string;
  enabled: boolean;
  apiKey: string;
  latency: number | null;
};

type HourlyPoint = {
  time: string;
  temp: number;
  rain: number;
  wind: number;
  active?: boolean;
};

type ForecastDay = {
  name: string;
  date: string;
  weather: string;
  temp: string;
  rain: string;
  score: number;
  tone: "rain" | "cloud" | "sun";
};

type WeatherSettings = {
  refreshMinutes: number;
  temperatureUnit: "c" | "f";
  algorithm: "agreement" | "weight" | "safe";
  lowConfidenceThreshold: number;
  confidence: boolean;
  highlightDisagreement: boolean;
  rainAlert: boolean;
  temperatureAlert: boolean;
  windAlert: boolean;
  remindHours: number;
  cacheDays: number;
  privacy: boolean;
  exportLogs: boolean;
};

type WeatherDashboardData = {
  mode: "mock" | "live";
  provider: string;
  city: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  updatedAt: string;
  current: {
    temperature: number;
    feelsLike: number;
    weatherText: string;
    windSpeed: number;
    windDirection: string;
  };
  hourly: HourlyPoint[];
  days: ForecastDay[];
  metrics: {
    tempMin: number;
    tempMax: number;
    rainMax: number;
    windMax: number;
    windDirection: string;
  };
  tips: string[];
  diagnosis: string[];
  sourceReports: WeatherSourceReport[];
  aiAdvice?: WeatherAiAdvice;
  error?: string;
};

type WeatherAdviceItem = {
  title: string;
  detail: string;
  icon: IconName;
  tone: "sky" | "amber" | "emerald" | "slate";
};

type WeatherAiAdvice = {
  source: "deepseek" | "fallback";
  model?: string;
  summary: string;
  items: WeatherAdviceItem[];
  generatedAt?: string;
  error?: string;
};

type WeatherSourceReport = {
  id: string;
  name: string;
  status: "success" | "missing-key" | "failed" | "rate-limited";
  message: string;
  latency: number | null;
};

type DismissedOverviewBanners = {
  cache: boolean;
  sourceHealth: boolean;
};

const WEATHER_CITY_KEY = "weather.defaultCity";
const WEATHER_SETTINGS_KEY = "weather.settings";
const WEATHER_SOURCES_KEY = "weather.sources";
const WEATHER_DELETED_SOURCE_IDS_KEY = "weather.deletedSourceIds";
const WEATHER_AUTO_REFRESH_KEY = "weather.autoRefreshEnabled";
const WEATHER_REFRESH_KEY = "weather.refreshState";
const WEATHER_DISMISSED_BANNERS_KEY = "weather.dismissedOverviewBanners";
const WEATHER_TIME_ZONE = "Asia/Shanghai";
const DEFAULT_LAST_UPDATED = new Date(2024, 4, 16, 7, 45);
const BUILT_IN_WEATHER_SOURCE_IDS = ["openmeteo", "weatherapi", "qweather", "caiyun"];

const defaultWeatherSettings: WeatherSettings = {
  refreshMinutes: 30,
  temperatureUnit: "c",
  algorithm: "agreement",
  lowConfidenceThreshold: 70,
  confidence: true,
  highlightDisagreement: true,
  rainAlert: true,
  temperatureAlert: false,
  windAlert: true,
  remindHours: 2,
  cacheDays: 7,
  privacy: true,
  exportLogs: false,
};

const initialSources: WeatherSource[] = [
  {
    id: "openmeteo",
    name: "Open-Meteo",
    tag: "免密 API",
    status: "成功",
    color: "#34d399",
    desc: ["已接入免密真实天气接口", "刷新后显示最新请求结果"],
    by: "open-meteo.com",
    enabled: true,
    apiKey: "免密",
    latency: null,
  },
  {
    id: "weatherapi",
    name: "WeatherAPI",
    tag: "扩展 API",
    status: "未配置",
    color: "#fbbf24",
    desc: ["请前往来源管理中配置 API Key"],
    by: "weatherapi.com",
    enabled: false,
    apiKey: "未配置",
    latency: null,
  },
  {
    id: "qweather",
    name: "和风天气",
    tag: "扩展 API",
    status: "未配置",
    color: "#fbbf24",
    desc: ["本地写入 .env.local，Vercel 线上需在 Environment Variables 配置和风密钥"],
    by: "qweather.com",
    enabled: false,
    apiKey: "未配置",
    latency: null,
  },
  {
    id: "caiyun",
    name: "彩云天气",
    tag: "扩展 API",
    status: "未配置",
    color: "#fbbf24",
    desc: ["本地写入 .env.local，Vercel 线上需在 Environment Variables 配置彩云密钥"],
    by: "caiyun.com",
    enabled: false,
    apiKey: "未配置",
    latency: null,
  },
];

const hourly: HourlyPoint[] = [
  { time: "00时", temp: 18, rain: 10, wind: 8 },
  { time: "02时", temp: 17, rain: 10, wind: 9 },
  { time: "04时", temp: 16.5, rain: 20, wind: 10 },
  { time: "06时", temp: 18, rain: 30, wind: 12 },
  { time: "07时", temp: 21, rain: 40, wind: 14, active: true },
  { time: "08时", temp: 21.5, rain: 60, wind: 16 },
  { time: "10时", temp: 21, rain: 70, wind: 15 },
  { time: "12时", temp: 24, rain: 50, wind: 18 },
  { time: "14时", temp: 21, rain: 30, wind: 16 },
  { time: "16时", temp: 20, rain: 20, wind: 13 },
  { time: "18时", temp: 19, rain: 20, wind: 11 },
  { time: "20时", temp: 17, rain: 30, wind: 9 },
  { time: "22时", temp: 18, rain: 40, wind: 8 },
];

const days: ForecastDay[] = [
  { name: "今天", date: "05/16 周四", weather: "小雨", temp: "17~24°C", rain: "降水 60%", score: 82, tone: "rain" },
  { name: "明天", date: "05/17 周五", weather: "阴转多云", temp: "16~23°C", rain: "降水 30%", score: 88, tone: "cloud" },
  { name: "周六", date: "05/18 周六", weather: "多云", temp: "15~25°C", rain: "降水 10%", score: 90, tone: "sun" },
  { name: "周日", date: "05/19 周日", weather: "小雨", temp: "18~22°C", rain: "降水 60%", score: 78, tone: "rain" },
  { name: "周一", date: "05/20 周一", weather: "中雨", temp: "17~21°C", rain: "降水 70%", score: 70, tone: "rain" },
  { name: "周二", date: "05/21 周二", weather: "阴", temp: "16~22°C", rain: "降水 30%", score: 85, tone: "cloud" },
  { name: "周三", date: "05/22 周三", weather: "多云", temp: "15~24°C", rain: "降水 20%", score: 88, tone: "cloud" },
];

const defaultDashboardData: WeatherDashboardData = {
  mode: "mock",
  provider: "本地模拟",
  city: "南京市浦口区",
  coordinates: {
    latitude: 31.95,
    longitude: 118.63,
  },
  updatedAt: DEFAULT_LAST_UPDATED.toISOString(),
  current: {
    temperature: 22,
    feelsLike: 21,
    weatherText: "小雨",
    windSpeed: 18,
    windDirection: "东南风",
  },
  hourly,
  days,
  metrics: {
    tempMin: 17,
    tempMax: 24,
    rainMax: 60,
    windMax: 18,
    windDirection: "东南风",
  },
  tips: ["本地模拟数据可完整演示交互，真实接口接通后会自动切换。"],
  diagnosis: ["当前使用本地模拟数据。", "真实 API 可用时会显示 Open-Meteo 归一化结果。"],
  sourceReports: [
    { id: "openmeteo", name: "Open-Meteo", status: "success", message: "免密默认源可用。", latency: null },
    { id: "weatherapi", name: "WeatherAPI", status: "missing-key", message: "未配置 WEATHERAPI_KEY。", latency: null },
    { id: "qweather", name: "和风天气", status: "missing-key", message: "未配置 QWEATHER_JWT_TOKEN / QWEATHER_PRIVATE_KEY 或 QWEATHER_API_KEY。", latency: null },
    { id: "caiyun", name: "彩云天气", status: "missing-key", message: "未配置 CAIYUN_APP_KEY 和 CAIYUN_APP_SECRET。", latency: null },
  ],
  error: "",
};

const sectionItems: Array<{ key: WeatherSection; label: string; icon: IconName }> = [
  { key: "overview", label: "概览", icon: "activity" },
  { key: "sources", label: "来源管理", icon: "database" },
  { key: "settings", label: "设置", icon: "settings" },
  { key: "about", label: "关于", icon: "info" },
];

function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  const common = {
    className,
    fill: "none",
    viewBox: "0 0 24 24",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  const paths: Record<IconName, JSX.Element> = {
    activity: <><path d="M22 12h-4l-3 8L9 4l-3 8H2" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></>,
    chart: <><path d="M3 3v18h18" /><path d="m19 9-5 5-4-4-4 4" /></>,
    check: <><path d="m20 6-11 11-5-5" /></>,
    close: <><path d="M18 6 6 18" /><path d="m6 6 12 12" /></>,
    cloud: <><path d="M17.5 19H8a5 5 0 1 1 1.2-9.85A7 7 0 0 1 22 12a4 4 0 0 1-4.5 7Z" /></>,
    database: <><ellipse cx="12" cy="5" rx="8" ry="3" /><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5" /><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" /></>,
    droplet: <><path d="M12 22a7 7 0 0 0 7-7c0-5-7-13-7-13S5 10 5 15a7 7 0 0 0 7 7Z" /></>,
    home: <><path d="m3 11 9-8 9 8" /><path d="M5 10v10h14V10" /><path d="M9 20v-6h6v6" /></>,
    info: <><circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" /></>,
    key: <><circle cx="7.5" cy="15.5" r="5.5" /><path d="m12 11 8-8" /><path d="m16 7 3 3" /></>,
    mapPin: <><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="3" /></>,
    moon: <><path d="M20 14.7A7.5 7.5 0 0 1 9.3 4 8.5 8.5 0 1 0 20 14.7Z" /></>,
    plus: <><path d="M12 5v14" /><path d="M5 12h14" /></>,
    refresh: <><path d="M21 12a9 9 0 0 1-15.3 6.4" /><path d="M3 12A9 9 0 0 1 18.3 5.6" /><path d="M18 2v4h-4" /><path d="M6 22v-4h4" /></>,
    settings: <><path d="M12 15.5A3.5 3.5 0 1 0 12 8a3.5 3.5 0 0 0 0 7.5Z" /><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .9l-.03.08a2 2 0 0 1-3.84 0l-.03-.08A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.88.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.9-1l-.08-.03a2 2 0 0 1 0-3.84l.08-.03A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.88l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.9l.03-.08a2 2 0 0 1 3.84 0l.03.08a1.7 1.7 0 0 0 1 .9 1.7 1.7 0 0 0 1.88-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9a1.7 1.7 0 0 0 .9 1l.08.03a2 2 0 0 1 0 3.84l-.08.03a1.7 1.7 0 0 0-.9 1Z" /></>,
    shield: <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" /></>,
    spark: <><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" /></>,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2" /><path d="M12 20v2" /><path d="m4.93 4.93 1.41 1.41" /><path d="m17.66 17.66 1.41 1.41" /><path d="M2 12h2" /><path d="M20 12h2" /><path d="m6.34 17.66-1.41 1.41" /><path d="m19.07 4.93-1.41 1.41" /></>,
    wind: <><path d="M3 8h12a3 3 0 1 0-3-3" /><path d="M4 14h13a3 3 0 1 1-3 3" /><path d="M2 20h9" /></>,
  };

  return <svg {...common}>{paths[name]}</svg>;
}

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

function formatTime(date: Date) {
  return date.toLocaleString("zh-CN", {
    timeZone: WEATHER_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function getWeatherDisplayHour(date = new Date()) {
  const hour = new Intl.DateTimeFormat("zh-CN", {
    timeZone: WEATHER_TIME_ZONE,
    hour: "2-digit",
    hour12: false,
  }).formatToParts(date).find((part) => part.type === "hour")?.value;
  const parsedHour = Number(hour);
  return Number.isFinite(parsedHour) ? parsedHour % 24 : date.getHours();
}

function formatTemperature(value: number, unit: WeatherSettings["temperatureUnit"]) {
  if (unit === "f") {
    return `${Math.round((value * 9) / 5 + 32)}°F`;
  }
  return `${value}°C`;
}

function formatCoordinates(privacyMode: boolean, coordinates = defaultDashboardData.coordinates) {
  if (privacyMode) {
    return `${coordinates.latitude.toFixed(1)}°N, ${coordinates.longitude.toFixed(1)}°E（模糊）`;
  }
  return `${coordinates.latitude.toFixed(4)}°N, ${coordinates.longitude.toFixed(4)}°E`;
}

function algorithmCopy(algorithm: WeatherSettings["algorithm"]) {
  if (algorithm === "weight") {
    return { title: "权重均衡", confidence: "中高", className: "text-sky-300" };
  }
  if (algorithm === "safe") {
    return { title: "保守预警", confidence: "稳健", className: "text-amber-300" };
  }
  return { title: "较一致", confidence: "高", className: "text-lime-300" };
}

function buildAgreementScore(sourceReports: WeatherSourceReport[], algorithm: WeatherSettings["algorithm"]) {
  const successfulCount = sourceReports.filter((report) => report.status === "success").length;
  const failedCount = sourceReports.filter((report) => report.status === "failed").length;

  if (successfulCount === 0) {
    return { score: 0, title: "暂无来源", confidence: "无", className: "text-slate-300" };
  }
  if (successfulCount === 1) {
    return { score: 48, title: "单源参考", confidence: "单源", className: "text-sky-300" };
  }

  const baseScore = algorithm === "safe" ? 78 : algorithm === "weight" ? 84 : 88;
  const score = Math.max(55, Math.min(96, baseScore + successfulCount * 2 - failedCount * 8));
  const copy = algorithmCopy(algorithm);
  return { score, title: copy.title, confidence: copy.confidence, className: copy.className };
}

function getCacheStatus(lastUpdated: Date, cacheDays: number) {
  if (cacheDays === 0) {
    return { tone: "off", title: "本地缓存未保留", text: "当前设置为不保留缓存，刷新后只保留本次会话数据。" };
  }

  const ageMs = Date.now() - lastUpdated.getTime();
  const ageDays = ageMs / (24 * 60 * 60 * 1000);
  if (ageDays > cacheDays) {
    return { tone: "expired", title: "本地缓存已过期", text: `上次数据超过 ${cacheDays} 天，建议刷新模拟数据。` };
  }

  return { tone: "fresh", title: "本地缓存有效", text: `缓存保留 ${cacheDays} 天，当前数据仍在有效期内。` };
}

function buildSourceHealth(sources: WeatherSource[]) {
  const misconfigured = sources.filter((source) => source.status === "未配置").length;
  const pending = sources.filter((source) => source.status === "待接入").length;
  const divergent = sources.filter((source) => source.status === "分歧较大").length;
  const rateLimited = sources.filter((source) => source.status === "请求受限").length;
  const disabled = sources.filter((source) => !source.enabled).length;
  const totalIssues = misconfigured + pending + divergent + rateLimited;

  if (sources.length === 0) {
    return { tone: "empty", title: "暂无来源可诊断", text: "添加来源后会显示健康状态。", totalIssues };
  }
  if (totalIssues === 0 && disabled === 0) {
    return { tone: "healthy", title: "来源状态稳定", text: "所有来源均可参与聚合判断。", totalIssues };
  }

  const parts = [
    misconfigured ? `${misconfigured} 个未配置` : "",
    divergent ? `${divergent} 个分歧较大` : "",
    rateLimited ? `${rateLimited} 个请求受限` : "",
    pending ? `${pending} 个待接入` : "",
    disabled ? `${disabled} 个未启用` : "",
  ].filter(Boolean);

  return {
    tone: "warning",
    title: "来源需要处理",
    text: parts.join("，"),
    totalIssues,
  };
}

function updateWeatherSourceWithReport(source: WeatherSource, report: WeatherSourceReport): WeatherSource {
  if (report.status === "success") {
    return {
      ...source,
      name: report.name || source.name,
      enabled: true,
      status: "成功",
      color: "#34d399",
      desc: [report.message, "真实接口已完成请求并归一化。"],
      apiKey: source.apiKey === "未配置" ? "env_****_key" : source.apiKey,
      latency: report.latency,
    };
  }

  if (report.status === "missing-key") {
    return {
      ...source,
      name: report.name || source.name,
      enabled: false,
      status: "未配置",
      color: "#fbbf24",
      desc: [report.message, "本地写入 .env.local；部署到 Vercel 后请在项目 Environment Variables 中配置同名变量。"],
      apiKey: "未配置",
      latency: null,
    };
  }

  if (report.status === "rate-limited") {
    return {
      ...source,
      name: report.name || source.name,
      enabled: false,
      status: "请求受限",
      color: "#fbbf24",
      desc: [report.message, "已进入冷却期，避免继续触发接口限流。"],
      latency: null,
    };
  }

  return {
    ...source,
    name: report.name || source.name,
    enabled: false,
    status: "分歧较大",
    color: "#f87171",
    desc: [report.message, "本次请求失败，页面已保留其他可用来源。"],
    latency: null,
  };
}

function applyWeatherSourceReports(currentSources: WeatherSource[], sourceReports: WeatherSourceReport[], deletedSourceIds: string[] = []) {
  if (!sourceReports.length) return currentSources;

  const deletedIds = new Set(deletedSourceIds);
  const activeReports = sourceReports.filter((report) => !deletedIds.has(report.id));
  const currentById = new Map(currentSources.map((source) => [source.id, source]));
  const reportIds = new Set(activeReports.map((report) => report.id));
  const staleReplicaSourceIds = new Set(["ecmwf", "noaa", "cma", "moji"]);
  const sourceFromReport = (report: WeatherSourceReport): WeatherSource =>
    currentById.get(report.id) || {
      id: report.id,
      name: report.name,
      tag: report.id === "openmeteo" ? "免密 API" : "扩展 API",
      status: "待接入",
      color: "#94a3b8",
      desc: [report.message],
      by: report.id === "openmeteo" ? "open-meteo.com" : report.name,
      enabled: false,
      apiKey: "未配置",
      latency: null,
    };

  const syncedSources: WeatherSource[] = activeReports.map((report) => updateWeatherSourceWithReport(sourceFromReport(report), report));

  const customSources = currentSources.filter((source) => !reportIds.has(source.id) && !staleReplicaSourceIds.has(source.id) && !deletedIds.has(source.id));
  return [...syncedSources, ...customSources];
}

function PageHeader({ title, subtitle, right }: { title: string; subtitle: string; right?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div>
        <h1 className="text-2xl font-bold text-white">{title}</h1>
        <p className="mt-1 text-sm text-slate-400">{subtitle}</p>
      </div>
      {right && <div className="flex items-center gap-3">{right}</div>}
    </div>
  );
}

function WeatherTabs({
  section,
  onNavigate,
}: {
  section: WeatherSection;
  onNavigate: (section: WeatherSection) => void;
}) {
  return (
    <div className="custom-scrollbar flex gap-2 overflow-x-auto border-b border-white/10 bg-[#0f1a25] px-4 py-3 md:px-6">
      {sectionItems.map((item) => (
        <button
          key={item.key}
          type="button"
          onClick={() => onNavigate(item.key)}
          className={cn(
            "flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition",
            section === item.key
              ? "bg-sky-500/15 text-sky-200 ring-1 ring-sky-400/30"
              : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
          )}
        >
          <Icon name={item.icon} className="h-4 w-4" />
          {item.label}
        </button>
      ))}
    </div>
  );
}

function WeatherGlyph({ tone }: { tone: ForecastDay["tone"] }) {
  const icon = tone === "sun" ? "sun" : tone === "cloud" ? "cloud" : "droplet";
  const color = tone === "sun" ? "text-amber-300" : tone === "cloud" ? "text-slate-300" : "text-sky-300";
  return <Icon name={icon} className={cn("mx-auto h-9 w-9", color)} />;
}

function StatCard({
  city,
  lastUpdated,
  temperatureUnit,
  privacyMode,
  dashboardData,
}: {
  city: string;
  lastUpdated: Date;
  temperatureUnit: WeatherSettings["temperatureUnit"];
  privacyMode: boolean;
  dashboardData: WeatherDashboardData;
}) {
  const currentTemperature = formatTemperature(Math.round(dashboardData.current.temperature), temperatureUnit);
  const feelTemperature = formatTemperature(Math.round(dashboardData.current.feelsLike), temperatureUnit);

  return (
    <section className="rounded-xl border border-white/10 bg-[#172432] p-5 shadow-xl shadow-black/10">
      <div className="text-lg font-semibold text-white">{city || dashboardData.city}</div>
      <div className="text-sm text-slate-400">{formatCoordinates(privacyMode, dashboardData.coordinates)}</div>
      <div className="mt-4 flex items-center justify-between gap-4">
        <div className="text-6xl font-semibold tracking-tight text-white md:text-7xl">
          {currentTemperature.replace(/[°CF]/g, "")}<span className="align-top text-2xl">{temperatureUnit === "f" ? "°F" : "°C"}</span>
        </div>
        <div className="text-center">
          <Icon name="droplet" className="mx-auto h-14 w-14 text-sky-300" />
          <div className="mt-1 text-white">{dashboardData.current.weatherText}</div>
          <div className="text-sm text-slate-400">体感 {feelTemperature}</div>
        </div>
      </div>
      <div className="mt-3 text-sm text-slate-400">综合更新时间：{formatTime(lastUpdated).slice(-5)}</div>
    </section>
  );
}

function ScoreCard({ agreement }: { agreement: ReturnType<typeof buildAgreementScore> }) {
  return (
    <section className="rounded-xl border border-white/10 bg-[#172432] p-5">
      <div className="text-lg font-semibold text-white">一致性评分</div>
      <div className="mt-4 flex items-center gap-8">
        <div
          className="grid h-24 w-24 place-items-center rounded-full"
          style={{ background: `conic-gradient(#87d96b 0 ${agreement.score}%, #2a3948 ${agreement.score}% 100%)` }}
        >
          <div className="grid h-16 w-16 place-items-center rounded-full bg-[#172432] text-center font-bold leading-tight text-white">
            {agreement.score}
            <span className="text-[10px] font-normal text-slate-400">/100</span>
          </div>
        </div>
        <div>
          <div className={cn("text-2xl font-bold", agreement.className)}>{agreement.title}</div>
          <div className="mt-2 text-slate-400">
            可信度：<span className={agreement.className}>{agreement.confidence}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

function buildAlertTips(alertSettings: WeatherSettings) {
  const tips: string[] = [];

  if (alertSettings.rainAlert) {
    tips.push(`提前 ${alertSettings.remindHours} 小时提醒降雨，上午和晚间建议携带雨具。`);
  }
  if (alertSettings.temperatureAlert) {
    tips.push("昼夜温差较明显，外出建议准备薄外套。");
  }
  if (alertSettings.windAlert) {
    tips.push(`提前 ${alertSettings.remindHours} 小时关注风速变化，骑行和露天活动注意防风。`);
  }

  return tips.length ? tips : ["当前未开启场景提醒，仅展示基础天气数据。"];
}

function getRainFocusText(dashboardData: WeatherDashboardData) {
  const rainyHours = dashboardData.hourly
    .filter((item) => item.rain >= 50)
    .map((item) => item.time)
    .slice(0, 3);

  if (rainyHours.length) {
    return `重点关注 ${rainyHours.join("、")} 附近的降水变化。`;
  }
  if (dashboardData.metrics.rainMax >= 60) {
    return "未来 7 天存在较高降水概率，出门前建议再刷新一次预报。";
  }
  return "降水风险暂时不高，按常规通勤准备即可。";
}

function buildWeatherAdvice(alertSettings: WeatherSettings, temperatureUnit: WeatherSettings["temperatureUnit"], dashboardData: WeatherDashboardData): WeatherAdviceItem[] {
  const successfulSources = dashboardData.sourceReports.filter((report) => report.status === "success");
  const tempSpread = Math.abs(dashboardData.metrics.tempMax - dashboardData.metrics.tempMin);
  const advice: WeatherAdviceItem[] = [
    {
      title: dashboardData.metrics.rainMax >= 60 ? "雨具优先" : "降水观察",
      detail: getRainFocusText(dashboardData),
      icon: "droplet",
      tone: dashboardData.metrics.rainMax >= 60 ? "amber" : "sky",
    },
    {
      title: dashboardData.metrics.windMax >= 20 ? "注意防风" : "风况平稳",
      detail:
        dashboardData.metrics.windMax >= 20
          ? `最大风速约 ${dashboardData.metrics.windMax} km/h，骑行和露天活动建议留意阵风。`
          : `最大风速约 ${dashboardData.metrics.windMax} km/h，户外安排受风影响较小。`,
      icon: "wind",
      tone: dashboardData.metrics.windMax >= 20 ? "amber" : "emerald",
    },
    {
      title: tempSpread >= 8 ? "温差提醒" : "穿着稳定",
      detail:
        tempSpread >= 8
          ? `最高 ${formatTemperature(dashboardData.metrics.tempMax, temperatureUnit)}、最低 ${formatTemperature(dashboardData.metrics.tempMin, temperatureUnit)}，建议准备可增减外层。`
          : `气温区间 ${formatTemperature(dashboardData.metrics.tempMin, temperatureUnit)} - ${formatTemperature(dashboardData.metrics.tempMax, temperatureUnit)}，穿着不需要大幅调整。`,
      icon: "sun",
      tone: tempSpread >= 8 ? "amber" : "emerald",
    },
    {
      title: successfulSources.length >= 2 ? "多源结论可参考" : successfulSources.length === 1 ? "单源结果需保守" : "等待真实来源",
      detail:
        successfulSources.length >= 2
          ? `已成功接入 ${successfulSources.length} 个天气源，可优先参考聚合建议。`
          : successfulSources.length === 1
            ? "当前只有 1 个天气源成功，建议把结果当作参考而非确定结论。"
            : "真实天气源暂不可用，当前建议来自本地回退数据。",
      icon: "database",
      tone: successfulSources.length >= 2 ? "emerald" : "slate",
    },
  ];

  return [...advice, ...buildAlertTips(alertSettings).map((detail) => ({
    title: "提醒设置",
    detail,
    icon: "bell" as IconName,
    tone: "sky" as const,
  }))].slice(0, 5);
}

function TipsCard({
  alertSettings,
  temperatureUnit,
  dashboardData,
}: {
  alertSettings: WeatherSettings;
  temperatureUnit: WeatherSettings["temperatureUnit"];
  dashboardData: WeatherDashboardData;
}) {
  const aiItems = dashboardData.aiAdvice?.source === "deepseek" ? dashboardData.aiAdvice.items : [];
  const adviceItems = aiItems.length ? aiItems : buildWeatherAdvice(alertSettings, temperatureUnit, dashboardData);
  const successfulCount = dashboardData.sourceReports.filter((report) => report.status === "success").length;
  const confidenceLabel = dashboardData.aiAdvice?.source === "deepseek"
    ? "DeepSeek AI"
    : successfulCount >= 2
      ? "本地规则"
      : successfulCount === 1
        ? "本地规则"
        : "本地规则";
  const sourceText = dashboardData.aiAdvice?.source === "deepseek"
    ? `来源：DeepSeek AI${dashboardData.aiAdvice.model ? ` · ${dashboardData.aiAdvice.model}` : ""}`
    : successfulCount >= 2
      ? `来源：本地规则 · ${successfulCount} 个天气源聚合`
      : successfulCount === 1
        ? "来源：本地规则 · 单一天气源参考"
        : "来源：本地规则 · 本地回退数据";
  const summaryText = dashboardData.aiAdvice?.source === "deepseek" && dashboardData.aiAdvice.summary
    ? dashboardData.aiAdvice.summary
    : "基于多源聚合、降水、风速和提醒设置生成";
  const toneClass = {
    sky: "border-sky-300/15 bg-sky-400/10 text-sky-100",
    amber: "border-amber-300/20 bg-amber-400/10 text-amber-100",
    emerald: "border-emerald-300/20 bg-emerald-400/10 text-emerald-100",
    slate: "border-slate-300/15 bg-white/5 text-slate-200",
  } satisfies Record<(typeof adviceItems)[number]["tone"], string>;

  return (
    <section className="rounded-xl border border-white/10 bg-[#172432] p-5 shadow-xl shadow-black/10">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-lg font-semibold text-white">智能天气建议</div>
          <div className="mt-1 text-sm text-slate-400">{summaryText}</div>
          <div className="mt-2 text-xs font-semibold text-sky-200/80">{sourceText}</div>
        </div>
        <span className="shrink-0 rounded-full border border-sky-300/20 bg-sky-400/10 px-3 py-1 text-xs font-semibold text-sky-100">
          {confidenceLabel}
        </span>
      </div>

      <div className="mt-4 space-y-3">
        {adviceItems.map((item) => (
          <div key={`${item.title}-${item.detail}`} className={cn("flex gap-3 rounded-lg border px-3 py-3", toneClass[item.tone])}>
            <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/10">
              <Icon name={item.icon} className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-white">{item.title}</div>
              <div className="mt-1 text-sm leading-6 text-current/85">{item.detail}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function DiagnosisCard({ items }: { items: string[] }) {
  return (
    <section className="min-h-[250px] rounded-xl border border-white/10 bg-[#172432] p-5">
      <div className="text-lg font-semibold text-white">关键诊断</div>
      <ul className="mt-4 list-disc space-y-2 pl-4 text-sm text-slate-400">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

function MetricCard({ title, value, sub, icon }: { title: string; value: string; sub: string; icon: IconName }) {
  return (
    <div className="hourly-metric-card flex min-h-[112px] items-center gap-5 rounded-2xl border border-sky-200/10 bg-white/[0.045] px-6 py-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_18px_45px_rgba(0,0,0,0.18)]">
      <div className="grid h-12 w-12 shrink-0 place-items-center text-slate-300">
        <Icon name={icon} className="h-11 w-11" />
      </div>
      <div className="min-w-0">
        <div className="text-base font-semibold text-slate-200">{title}</div>
        <div className="mt-2 text-2xl font-bold leading-none text-white md:text-3xl">{value}</div>
        <div className="mt-3 text-sm text-slate-400">{sub}</div>
      </div>
    </div>
  );
}

function buildSmoothPath(points: Array<{ x: number; y: number }>) {
  if (!points.length) return "";
  return points.reduce((path, point, index) => {
    if (index === 0) return `M ${point.x} ${point.y}`;
    const previous = points[index - 1];
    const controlX = (previous.x + point.x) / 2;
    return `${path} C ${controlX} ${previous.y}, ${controlX} ${point.y}, ${point.x} ${point.y}`;
  }, "");
}

function getCurrentHourIndex(hourlyData: HourlyPoint[]) {
  const currentHour = getWeatherDisplayHour();
  const hourDistances = hourlyData.map((item, index) => {
    const match = item.time.match(/(\d{1,2})/);
    const hour = match ? Number(match[1]) : 0;
    return { index, distance: Math.abs(hour - currentHour) };
  });
  return hourDistances.reduce((best, item) => (item.distance < best.distance ? item : best), hourDistances[0] || { index: 0, distance: 0 }).index;
}

const chartPlot = {
  width: 1000,
  height: 320,
  left: 70,
  right: 980,
  top: 34,
  bottom: 262,
};

function formatTick(value: number, unit: string) {
  return `${Math.round(value)}${unit}`;
}

function getHourlyIcon(item: HourlyPoint): IconName {
  const hour = Number(item.time.match(/(\d{1,2})/)?.[1] ?? 0);
  if (hour >= 20 || hour <= 4) return "moon";
  if (item.rain >= 45) return "droplet";
  if (item.temp >= 24) return "sun";
  return "cloud";
}

function getHourlyIconClass(icon: IconName) {
  if (icon === "sun" || icon === "moon") return "text-amber-300";
  if (icon === "droplet") return "text-sky-300";
  return "text-slate-300";
}

function ChartCard({
  metric,
  onMetricChange,
  showConfidence,
  onToggleConfidence,
  temperatureUnit,
  dashboardData,
}: {
  metric: ChartMetric;
  onMetricChange: (metric: ChartMetric) => void;
  showConfidence: boolean;
  onToggleConfidence: () => void;
  temperatureUnit: WeatherSettings["temperatureUnit"];
  dashboardData: WeatherDashboardData;
}) {
  const [showSecondaryAxis, setShowSecondaryAxis] = useState(false);
  const hourlyData = dashboardData.hourly.length ? dashboardData.hourly : hourly;
  const chartValues = hourlyData.map((item) => {
    if (metric === "rain") return item.rain;
    if (metric === "wind") return item.wind;
    return item.temp;
  });
  const rawMin = Math.min(...chartValues);
  const rawMax = Math.max(...chartValues);
  const scaleMin = metric === "temp"
    ? Math.min(6, Math.floor(rawMin / 3) * 3)
    : 0;
  const scaleMax = metric === "temp"
    ? Math.max(30, Math.ceil(rawMax / 3) * 3)
    : metric === "rain"
      ? 100
      : Math.max(30, Math.ceil(rawMax / 5) * 5);
  const range = Math.max(1, scaleMax - scaleMin);
  const chartPoints = chartValues.map((value, index) => {
    const x = chartPlot.left + (index / Math.max(1, chartValues.length - 1)) * (chartPlot.right - chartPlot.left);
    const y = chartPlot.bottom - ((value - scaleMin) / range) * (chartPlot.bottom - chartPlot.top);
    return { x, y, value };
  });
  const smoothPath = buildSmoothPath(chartPoints);
  const areaPath = `${smoothPath} L ${chartPoints[chartPoints.length - 1]?.x ?? chartPlot.right} ${chartPlot.bottom} L ${chartPoints[0]?.x ?? chartPlot.left} ${chartPlot.bottom} Z`;
  const currentIndex = getCurrentHourIndex(hourlyData);
  const currentPoint = chartPoints[currentIndex] ?? chartPoints[0];
  const maxIndex = chartValues.indexOf(rawMax);
  const ticks = Array.from({ length: 5 }, (_, index) => scaleMax - (index * range) / 4);
  const labels = {
    temp: { title: "温度", unit: temperatureUnit === "f" ? "°F" : "°C", stroke: "#6ca8ff", glow: "#2f7cf6" },
    rain: { title: "降水", unit: "%", stroke: "#38bdf8", glow: "#0891b2" },
    wind: { title: "风速", unit: "km/h", stroke: "#a3e635", glow: "#65a30d" },
  } satisfies Record<ChartMetric, { title: string; unit: string; stroke: string; glow: string }>;
  const active = labels[metric];
  const formatChartValue = (value: number) => metric === "temp" ? `${Math.round(value)}°` : `${Math.round(value)}${active.unit}`;
  const formatTooltipValue = (value: number) => metric === "temp" ? `${Math.round(value)}${active.unit}` : `${Math.round(value)}${active.unit}`;
  const confidenceUpper = buildSmoothPath(chartPoints.map((point) => ({ ...point, y: Math.max(chartPlot.top, point.y - 14) })));
  const confidenceLower = buildSmoothPath(chartPoints.map((point) => ({ ...point, y: Math.min(chartPlot.bottom, point.y + 14) })));

  return (
    <section className="rounded-[24px] border border-sky-200/15 bg-[radial-gradient(circle_at_18%_0%,rgba(28,120,255,0.16),transparent_32%),linear-gradient(145deg,#0b1724,#102235_58%,#0a1724)] p-5 shadow-[0_24px_70px_rgba(0,0,0,0.26),inset_0_1px_0_rgba(255,255,255,0.06)] md:p-7">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <h2 className="text-2xl font-bold tracking-normal text-white md:text-3xl">
          今日逐小时预报 <span className="ml-2 text-base font-semibold text-slate-300">（综合）</span>
        </h2>
        <div className="flex flex-wrap items-center gap-6 text-sm text-slate-300">
          <button
            type="button"
            aria-pressed={showConfidence}
            onClick={onToggleConfidence}
            className="flex items-center gap-2 rounded-lg px-1 py-1 transition hover:text-slate-100"
          >
            <span className={cn("grid h-5 w-5 place-items-center rounded-md border shadow-sm", showConfidence ? "border-sky-400 bg-sky-500 text-white shadow-sky-500/30" : "border-slate-600 bg-white/5")}>
              {showConfidence && <Icon name="check" className="h-3 w-3" />}
            </span>
            显示置信区间
          </button>
          <button
            type="button"
            aria-pressed={showSecondaryAxis}
            onClick={() => setShowSecondaryAxis((value) => !value)}
            className="flex items-center gap-2 rounded-lg px-1 py-1 transition hover:text-slate-100"
          >
            <span className={cn("grid h-5 w-5 place-items-center rounded-md border shadow-sm", showSecondaryAxis ? "border-sky-400 bg-sky-500 text-white shadow-sky-500/30" : "border-slate-600 bg-white/5")}>
              {showSecondaryAxis && <Icon name="check" className="h-3 w-3" />}
            </span>
            显示次要坐标
          </button>
        </div>
      </div>

      <div className="mt-8 flex w-full max-w-[470px] overflow-hidden rounded-2xl border border-sky-100/10 bg-white/[0.035] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
        {(["temp", "rain", "wind"] as ChartMetric[]).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => onMetricChange(item)}
            className={cn(
              "min-h-[64px] flex-1 border-r border-white/5 px-6 text-lg font-semibold transition last:border-none",
              metric === item
                ? "bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-[0_0_24px_rgba(46,144,255,0.42),inset_0_1px_0_rgba(255,255,255,0.45)]"
                : "text-slate-400 hover:bg-white/[0.035] hover:text-slate-200"
            )}
          >
            {labels[item].title}
          </button>
        ))}
      </div>

      <div className="mt-7 rounded-[20px] bg-[#0a1825]/70 px-5 py-6 shadow-[inset_0_1px_22px_rgba(12,31,49,0.8)]">
        <div className="text-base text-sky-100">单位：{active.unit}</div>
        <div className="custom-scrollbar mt-5 overflow-x-auto pb-1">
          <div className="min-w-[900px]">
            <div className="relative h-[320px]">
              {ticks.map((tick) => {
                const y = chartPlot.bottom - ((tick - scaleMin) / range) * (chartPlot.bottom - chartPlot.top);
                return (
                  <div
                    key={tick}
                    className="absolute left-0 right-0 border-t border-dashed border-slate-500/20 text-base text-slate-400"
                    style={{ top: `${(y / chartPlot.height) * 100}%` }}
                  >
                    <span className="absolute -top-3 left-0">{formatTick(tick, active.unit)}</span>
                  </div>
                );
              })}

              <div className="chart-label-layer pointer-events-none absolute inset-0">
                {chartPoints.map((point, index) => (
                  <div
                    key={`${hourlyData[index]?.time}-label-${index}`}
                    className={cn(
                      "absolute -translate-x-1/2 whitespace-nowrap text-lg font-bold text-white drop-shadow-[0_2px_5px_rgba(0,0,0,0.65)]",
                      index === maxIndex && metric === "temp" && "text-amber-300"
                    )}
                    style={{ left: `${(point.x / chartPlot.width) * 100}%`, top: `calc(${(point.y / chartPlot.height) * 100}% - 34px)` }}
                  >
                    {index === maxIndex && metric === "temp" ? formatTooltipValue(point.value) : formatChartValue(point.value)}
                  </div>
                ))}
                <div
                  className="absolute z-10 -translate-x-1/2 rounded-lg border border-sky-400/70 bg-[#10263a]/95 px-6 py-3 text-center shadow-[0_0_28px_rgba(57,135,255,0.28)]"
                  style={{
                    left: `${(currentPoint.x / chartPlot.width) * 100}%`,
                    top: `calc(${(Math.max(chartPlot.top + 8, currentPoint.y - 84) / chartPlot.height) * 100}% - 4px)`,
                  }}
                >
                  <div className="text-sm font-semibold text-sky-300">当前</div>
                  <div className="text-2xl font-bold leading-tight text-sky-100">{formatTooltipValue(currentPoint.value)}</div>
                </div>
              </div>

              <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox={`0 0 ${chartPlot.width} ${chartPlot.height}`} aria-label={`${active.title}趋势图`}>
                <defs>
                  <linearGradient id="chart-area-gradient" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor={active.glow} stopOpacity="0.62" />
                    <stop offset="62%" stopColor={active.glow} stopOpacity="0.22" />
                    <stop offset="100%" stopColor={active.glow} stopOpacity="0" />
                  </linearGradient>
                  <filter id="chart-line-glow" x="-12%" y="-30%" width="124%" height="160%">
                    <feGaussianBlur stdDeviation="5" result="blur" />
                    <feColorMatrix in="blur" type="matrix" values="0 0 0 0 0.25 0 0 0 0 0.58 0 0 0 0 1 0 0 0 0.8 0" result="coloredBlur" />
                    <feMerge>
                      <feMergeNode in="coloredBlur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
                <line x1={chartPlot.left} x2={chartPlot.right} y1={chartPlot.bottom} y2={chartPlot.bottom} stroke="rgba(226,232,240,0.24)" strokeWidth="1.2" />
                <path d={areaPath} fill="url(#chart-area-gradient)" />
                {showConfidence && (
                  <>
                    <path d={confidenceUpper} fill="none" stroke="#7ea0c9" strokeWidth="4" strokeDasharray="8 12" strokeLinecap="round" opacity="0.5" />
                    <path d={confidenceLower} fill="none" stroke="#7ea0c9" strokeWidth="4" strokeDasharray="8 12" strokeLinecap="round" opacity="0.42" />
                  </>
                )}
                <path d={smoothPath} fill="none" stroke={active.stroke} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" filter="url(#chart-line-glow)" />
                <line x1={currentPoint.x} x2={currentPoint.x} y1={chartPlot.top - 8} y2={chartPlot.bottom + 2} stroke="#3b82f6" strokeWidth="2.8" strokeDasharray="8 8" />
                {chartPoints.map((point, index) => (
                  <circle
                    key={`${hourlyData[index]?.time}-${index}`}
                    cx={point.x}
                    cy={point.y}
                    r={index === currentIndex ? 8 : 5.2}
                    fill={index === currentIndex ? "#fbbf24" : "#eff6ff"}
                    stroke={active.stroke}
                    strokeWidth={index === currentIndex ? 4 : 3}
                  />
                ))}
              </svg>
            </div>

            {showSecondaryAxis && (
              <div className="mt-2 grid grid-cols-5 text-right text-xs text-lime-300/80">
                {[0, 25, 50, 75, 100].map((tick) => (
                  <span key={tick}>次轴 {tick}%</span>
                ))}
              </div>
            )}

            <div className="mt-2 grid items-start gap-x-2 gap-y-4" style={{ gridTemplateColumns: `60px repeat(${hourlyData.length}, minmax(0, 1fr))` }}>
              <div />
              {hourlyData.map((item, index) => {
                return (
                  <div key={`${item.time}-hour`} className="text-center text-sm text-slate-300">
                    <div className={cn("mx-auto min-h-[34px] w-fit rounded-lg px-3 py-1 text-base leading-6", index === currentIndex ? "bg-blue-500 text-white shadow-[0_0_18px_rgba(59,130,246,0.55)]" : "text-slate-300")}>
                      {item.time}
                    </div>
                  </div>
                );
              })}
              <div />
              {hourlyData.map((item) => {
                const icon = getHourlyIcon(item);
                return (
                  <div key={`${item.time}-icon`} className="text-center text-sm text-slate-300">
                    <Icon name={icon} className={cn("mx-auto h-8 w-8", getHourlyIconClass(icon))} />
                  </div>
                );
              })}
              <div className="pt-1 text-base leading-tight text-slate-400">
                降水<br />概率
              </div>
              {hourlyData.map((item) => (
                <div key={`${item.time}-rain`} className="text-center text-sm text-slate-300">
                    <div className="mt-5 text-base text-slate-100">{item.rain}%</div>
                    <div className="mx-auto mt-3 h-1.5 w-11 rounded-full bg-sky-400/85 shadow-[0_0_12px_rgba(56,189,248,0.45)]" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard title="温度" value={`${formatTemperature(dashboardData.metrics.tempMin, temperatureUnit)} ~ ${formatTemperature(dashboardData.metrics.tempMax, temperatureUnit)}`} sub={`当前 ${formatTemperature(Math.round(dashboardData.current.temperature), temperatureUnit)}`} icon="activity" />
        <MetricCard title="降水" value={`${dashboardData.metrics.rainMax}%`} sub="未来 7 天最大概率" icon="droplet" />
        <MetricCard title="风速" value={`${dashboardData.metrics.windMax} km/h`} sub={`当前 ${Math.round(dashboardData.current.windSpeed)} km/h`} icon="wind" />
        <MetricCard title="风向" value={dashboardData.metrics.windDirection} sub={dashboardData.mode === "live" ? "真实接口归一化" : "本地模拟气流"} icon="mapPin" />
      </div>
    </section>
  );
}

function SevenDays({ daysData }: { daysData: ForecastDay[] }) {
  return (
    <section className="rounded-xl border border-white/10 bg-[#172432] p-4">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-semibold text-white">未来 7 天综合预报</h2>
        <span className="text-sm text-slate-400">一致性评分说明</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-7">
        {daysData.map((day) => (
          <div key={day.date} className="rounded-lg border border-white/10 bg-[#1b2a39] p-3 text-center text-slate-300">
            <div className="font-semibold text-white">{day.name}</div>
            <div className="mt-1 text-xs text-slate-400">{day.date}</div>
            <div className="mt-3"><WeatherGlyph tone={day.tone} /></div>
            <div className="mt-2 text-sm">{day.weather}</div>
            <div className="font-semibold text-white">{day.temp}</div>
            <div className="text-xs text-slate-400">{day.rain}</div>
            <div className={cn("mx-auto mt-2 w-fit rounded-full border px-2 text-xs", day.score < 75 ? "border-amber-400 text-amber-300" : "border-emerald-400 text-emerald-300")}>
              {day.score}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function sourceConfidenceScore(source: WeatherSource) {
  if (!source.enabled) return 48;
  if (source.status === "分歧较大") return 62;
  if (source.status === "请求受限") return 48;
  if (source.status === "未配置") return 42;
  if (source.status === "待接入") return 54;
  return 88;
}

function SourceEmptyState({ onAddSource, compact = false }: { onAddSource: () => void; compact?: boolean }) {
  return (
    <div className={cn("rounded-lg border border-dashed border-white/10 bg-[#13202c] text-center", compact ? "p-4" : "p-8")}>
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-white/10 text-sky-200">
        <Icon name="database" className="h-6 w-6" />
      </div>
      <div className="mt-3 font-semibold text-white">暂无天气来源</div>
      <div className="mt-1 text-sm text-slate-500">添加至少一个来源后，聚合评分和来源诊断会恢复显示。</div>
      <button
        type="button"
        onClick={onAddSource}
        className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-[#243546] px-4 py-2 text-sm text-slate-200 transition hover:bg-[#2b4055]"
      >
        <Icon name="plus" className="h-4 w-4" />
        添加来源
      </button>
    </div>
  );
}

function CacheStatusBanner({
  lastUpdated,
  cacheDays,
  onRefresh,
  onDismiss,
}: {
  lastUpdated: Date;
  cacheDays: number;
  onRefresh: () => void;
  onDismiss: () => void;
}) {
  const status = getCacheStatus(lastUpdated, cacheDays);
  const isFresh = status.tone === "fresh";

  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-xl border px-4 py-3 text-sm md:flex-row md:items-center md:justify-between",
        isFresh ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-100" : "border-amber-400/20 bg-amber-400/10 text-amber-100"
      )}
    >
      <div>
        <div className="font-semibold">{status.title}</div>
        <div className={cn("mt-1", isFresh ? "text-emerald-200/80" : "text-amber-200/80")}>{status.text}</div>
      </div>
      <div className="flex items-center gap-2">
        {!isFresh && (
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-white transition hover:bg-white/15"
          >
            <Icon name="refresh" className="h-4 w-4" />
            立即刷新
          </button>
        )}
        <button
          type="button"
          aria-label="隐藏缓存状态提示"
          onClick={onDismiss}
          className="grid h-10 w-10 place-items-center rounded-lg border border-white/10 bg-white/5 text-white transition hover:bg-white/10"
        >
          <Icon name="close" className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function SourceHealthBanner({
  sources,
  onAddSource,
  onDismiss,
}: {
  sources: WeatherSource[];
  onAddSource: () => void;
  onDismiss: () => void;
}) {
  const health = buildSourceHealth(sources);
  const isHealthy = health.tone === "healthy";

  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-xl border px-4 py-3 text-sm md:flex-row md:items-center md:justify-between",
        isHealthy ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-100" : "border-amber-400/20 bg-amber-400/10 text-amber-100"
      )}
    >
      <div>
        <div className="font-semibold">{health.title}</div>
        <div className={cn("mt-1", isHealthy ? "text-emerald-200/80" : "text-amber-200/80")}>{health.text}</div>
      </div>
      <div className="flex items-center gap-2">
        {!isHealthy && (
          <button
            type="button"
            onClick={onAddSource}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-white transition hover:bg-white/15"
          >
            <Icon name="plus" className="h-4 w-4" />
            处理来源
          </button>
        )}
        <button
          type="button"
          aria-label="隐藏来源健康提示"
          onClick={onDismiss}
          className="grid h-10 w-10 place-items-center rounded-lg border border-white/10 bg-white/5 text-white transition hover:bg-white/10"
        >
          <Icon name="close" className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function SourcePanel({
  sources,
  onAddSource,
  highlightDisagreement,
  lowConfidenceThreshold,
}: {
  sources: WeatherSource[];
  onAddSource: () => void;
  highlightDisagreement: boolean;
  lowConfidenceThreshold: number;
}) {
  return (
    <aside className="rounded-xl border border-white/10 bg-[#172432] p-4 xl:w-[330px] xl:shrink-0">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-semibold text-white">来源状态</h2>
      </div>
      <div className="space-y-3">
        {sources.length === 0 && <SourceEmptyState onAddSource={onAddSource} compact />}
        {sources.map((source) => {
          const confidenceScore = sourceConfidenceScore(source);
          const shouldHighlight = highlightDisagreement && (source.status === "分歧较大" || confidenceScore < lowConfidenceThreshold);

          return (
          <div key={source.id} className={cn("rounded-lg border bg-[#1d2b3a] p-3", shouldHighlight ? "border-amber-400/40 shadow-lg shadow-amber-950/20" : "border-white/10")}>
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2 font-semibold text-white">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white/10 text-sky-200">
                  <Icon name={source.enabled ? "database" : "key"} className="h-4 w-4" />
                </span>
                <span className="truncate">{source.name}</span>
                <span className="shrink-0 rounded bg-white/10 px-2 py-0.5 text-[10px] text-slate-300">{source.tag}</span>
              </div>
              <div className="shrink-0 text-sm font-bold" style={{ color: source.color }}>{source.status}</div>
            </div>
            {shouldHighlight && (
              <div className="mt-2 rounded-md border border-amber-400/20 bg-amber-400/10 px-2 py-1 text-xs text-amber-200">
                可信度 {confidenceScore}% · 低于阈值 {lowConfidenceThreshold}%
              </div>
            )}
            <div className="mt-2 text-sm text-slate-400">
              {source.desc.map((line) => <div key={line}>{line}</div>)}
            </div>
            <div className="mt-1 text-right text-xs text-slate-500">{source.by}</div>
          </div>
          );
        })}
      </div>
      <button type="button" onClick={onAddSource} className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 bg-[#243546] py-3 text-slate-300 transition hover:bg-[#2b4055]">
        <Icon name="plus" className="h-4 w-4" />
        添加更多来源
      </button>
    </aside>
  );
}

function OverviewPage({
  city,
  setCity,
  lastUpdated,
  sources,
  agreement,
  metric,
  onMetricChange,
  onRefresh,
  onAddSource,
  onSetDefaultCity,
  defaultCitySaved,
  onSelectSuggestedCity,
  onOpenSettings,
  showConfidence,
  onToggleConfidence,
  highlightDisagreement,
  lowConfidenceThreshold,
  alertSettings,
  temperatureUnit,
  algorithm,
  privacyMode,
  cacheDays,
  dismissedOverviewBanners,
  onDismissOverviewBanner,
  dashboardData,
  weatherLoading,
  weatherMessage,
}: {
  city: string;
  setCity: (value: string) => void;
  lastUpdated: Date;
  sources: WeatherSource[];
  agreement: ReturnType<typeof buildAgreementScore>;
  metric: ChartMetric;
  onMetricChange: (metric: ChartMetric) => void;
  onRefresh: () => void;
  onAddSource: () => void;
  onSetDefaultCity: () => void;
  defaultCitySaved: boolean;
  onSelectSuggestedCity: (city: string) => void;
  onOpenSettings: () => void;
  showConfidence: boolean;
  onToggleConfidence: () => void;
  highlightDisagreement: boolean;
  lowConfidenceThreshold: number;
  alertSettings: WeatherSettings;
  temperatureUnit: WeatherSettings["temperatureUnit"];
  algorithm: WeatherSettings["algorithm"];
  privacyMode: boolean;
  cacheDays: number;
  dismissedOverviewBanners: DismissedOverviewBanners;
  onDismissOverviewBanner: (banner: keyof DismissedOverviewBanners) => void;
  dashboardData: WeatherDashboardData;
  weatherLoading: boolean;
  weatherMessage: string;
}) {
  const cityExamples = ["南京 浦口", "上海", "杭州", "31.95,118.63"];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 2xl:flex-row 2xl:items-center 2xl:justify-between">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <label className="relative w-full md:w-[420px]">
            <Icon name="mapPin" className="absolute left-4 top-3.5 h-5 w-5 text-slate-400" />
            <input value={city} onChange={(event) => setCity(event.target.value)} className="w-full rounded-lg border border-white/10 bg-[#1a2836] py-3 pl-11 pr-4 text-white outline-none transition focus:border-sky-400/50 focus:ring-2 focus:ring-sky-400/15" />
          </label>
          <button type="button" onClick={onRefresh} className="flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-[#1b2a39] px-6 py-3 text-slate-200 transition hover:bg-[#243546]">
            <Icon name="refresh" className="h-5 w-5" />
            刷新数据
          </button>
          <button type="button" onClick={onSetDefaultCity} className="flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-[#1b2a39] px-6 py-3 text-amber-300 transition hover:bg-[#243546]">
            <Icon name="spark" className="h-5 w-5" />
            {defaultCitySaved ? "已设为默认区域" : "设为默认区域"}
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-sm text-slate-400">
          <span>数据更新时间：{formatTime(lastUpdated)}</span>
          <span className={cn("rounded-full border px-3 py-1 text-xs", dashboardData.mode === "live" ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200" : "border-amber-400/30 bg-amber-400/10 text-amber-200")}>
            {weatherLoading ? "正在刷新..." : `${dashboardData.provider} · ${dashboardData.mode === "live" ? "真实 API" : "本地回退"}`}
          </span>
          <span className="h-3 w-3 rounded-full bg-emerald-400 shadow-lg shadow-emerald-400/50" />
          <button type="button" aria-label="打开天气设置" onClick={onOpenSettings} className="rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-slate-200">
            <Icon name="settings" className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="text-xs text-slate-500">
        示例：{" "}
        {cityExamples.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => onSelectSuggestedCity(example)}
            className="mr-2 rounded-full bg-[#243546] px-3 py-1 text-slate-400 transition hover:bg-[#2f455c] hover:text-slate-100"
          >
            {example}
          </button>
        ))}
      </div>

      {weatherMessage && (
        <div className={cn("rounded-xl border px-4 py-3 text-sm", dashboardData.mode === "live" ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-100" : "border-amber-400/20 bg-amber-400/10 text-amber-100")}>
          {weatherMessage}
        </div>
      )}

      {!dismissedOverviewBanners.cache && (
        <CacheStatusBanner
          lastUpdated={lastUpdated}
          cacheDays={cacheDays}
          onRefresh={onRefresh}
          onDismiss={() => onDismissOverviewBanner("cache")}
        />
      )}
      {!dismissedOverviewBanners.sourceHealth && (
        <SourceHealthBanner
          sources={sources}
          onAddSource={onAddSource}
          onDismiss={() => onDismissOverviewBanner("sourceHealth")}
        />
      )}

      <div className="grid gap-5 xl:grid-cols-[290px_minmax(620px,1fr)_330px]">
        <div className="space-y-3">
          <StatCard city={city} lastUpdated={lastUpdated} temperatureUnit={temperatureUnit} privacyMode={privacyMode} dashboardData={dashboardData} />
          <ScoreCard agreement={agreement} />
          <TipsCard alertSettings={alertSettings} temperatureUnit={temperatureUnit} dashboardData={dashboardData} />
          <DiagnosisCard items={dashboardData.diagnosis} />
        </div>
        <div className="space-y-5">
          <ChartCard metric={metric} onMetricChange={onMetricChange} showConfidence={showConfidence} onToggleConfidence={onToggleConfidence} temperatureUnit={temperatureUnit} dashboardData={dashboardData} />
          <SevenDays daysData={dashboardData.days} />
        </div>
        <SourcePanel sources={sources} onAddSource={onAddSource} highlightDisagreement={highlightDisagreement} lowConfidenceThreshold={lowConfidenceThreshold} />
      </div>
      <div className="pb-3 text-center text-sm text-slate-500">多源比较 · 综合判断 · 理性决策</div>
    </div>
  );
}

function MiniStat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-[#172432] p-5">
      <div className="text-sm text-slate-400">{label}</div>
      <div className="mt-2 text-3xl font-bold text-white">{value}</div>
      <div className="mt-1 text-xs text-slate-500">{sub}</div>
    </div>
  );
}

function SourceMobileCard({
  source,
  onToggleSource,
  onTestSource,
  onEditSource,
  onDeleteSource,
}: {
  source: WeatherSource;
  onToggleSource: (id: string) => void;
  onTestSource: (id: string) => void;
  onEditSource: (id: string) => void;
  onDeleteSource: (id: string) => void;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-[#172432] p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-sky-200">
            <Icon name={source.enabled ? "database" : "key"} className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <div className="truncate font-semibold text-white">{source.name}</div>
            <div className="mt-1 text-xs text-slate-500">{source.tag} · {source.by}</div>
          </div>
        </div>
        <span className="shrink-0 rounded-full px-3 py-1 text-xs font-semibold" style={{ color: source.color, background: `${source.color}22` }}>
          {source.status}
        </span>
      </div>
      <div className="mt-4 grid gap-2 text-sm text-slate-400">
        <div className="flex justify-between gap-3"><span>API Key</span><span className="text-slate-200">{source.apiKey}</span></div>
        <div className="flex justify-between gap-3"><span>延迟</span><span className="text-slate-200">{source.latency ? `${source.latency}ms` : "--"}</span></div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => onTestSource(source.id)} className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-300 transition hover:bg-white/10">测试</button>
        <button type="button" onClick={() => onEditSource(source.id)} className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-300 transition hover:bg-white/10">编辑</button>
        <button type="button" onClick={() => onToggleSource(source.id)} className={cn("rounded-lg px-3 py-2 text-sm transition", source.enabled ? "bg-emerald-400/10 text-emerald-300" : "bg-slate-500/10 text-slate-400")}>
          {source.enabled ? "已启用" : "未启用"}
        </button>
        <button type="button" onClick={() => onDeleteSource(source.id)} className="rounded-lg border border-red-400/20 bg-red-500/10 px-3 py-2 text-sm text-red-300 transition hover:bg-red-500/20">删除</button>
      </div>
    </div>
  );
}

function SourcesPage({
  sources,
  onAddSource,
  onToggleSource,
  onTestSource,
  onEditSource,
  onDeleteSource,
  sourceActionMessage,
}: {
  sources: WeatherSource[];
  onAddSource: () => void;
  onToggleSource: (id: string) => void;
  onTestSource: (id: string) => void;
  onEditSource: (id: string) => void;
  onDeleteSource: (id: string) => void;
  sourceActionMessage: string;
}) {
  const enabledCount = sources.filter((source) => source.enabled).length;
  const activeLatencies = sources.filter((source) => source.enabled && source.latency).map((source) => source.latency ?? 0);
  const averageLatency = activeLatencies.length
    ? Math.round(activeLatencies.reduce((sum, latency) => sum + latency, 0) / activeLatencies.length)
    : 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="来源管理"
        subtitle="管理模型源、扩展 API、商业天气服务，以及每个来源的状态、权重和密钥。"
        right={<button type="button" onClick={onAddSource} className="flex items-center gap-2 rounded-lg bg-sky-500 px-5 py-3 font-semibold text-white transition hover:bg-sky-400"><Icon name="plus" className="h-4 w-4" /> 添加更多来源</button>}
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MiniStat label="启用来源" value={String(enabledCount)} sub={`共 ${sources.length} 个来源`} />
        <MiniStat label="平均延迟" value={`${averageLatency || 0}ms`} sub="近 30 分钟" />
        <MiniStat label="异常来源" value={String(sources.filter((source) => source.status !== "成功").length)} sub="需配置或观察" />
        <MiniStat label="聚合权重" value="自动" sub="一致性优先" />
      </div>
      {sourceActionMessage && (
        <div className="rounded-xl border border-sky-400/20 bg-sky-400/10 px-4 py-3 text-sm text-sky-200">
          {sourceActionMessage}
        </div>
      )}
      <div className="grid gap-3 lg:hidden">
        {sources.length === 0 && <SourceEmptyState onAddSource={onAddSource} />}
        {sources.map((source) => (
          <SourceMobileCard
            key={source.id}
            source={source}
            onToggleSource={onToggleSource}
            onTestSource={onTestSource}
            onEditSource={onEditSource}
            onDeleteSource={onDeleteSource}
          />
        ))}
      </div>
      <div className="custom-scrollbar hidden overflow-x-auto rounded-xl border border-white/10 bg-[#172432] lg:block">
        <div className="min-w-[920px]">
          <div className="grid grid-cols-[1.4fr_0.8fr_0.8fr_0.8fr_1fr] border-b border-white/10 px-5 py-3 text-xs uppercase tracking-wider text-slate-500">
            <span>来源</span><span>状态</span><span>API Key</span><span>延迟</span><span>操作</span>
          </div>
          {sources.length === 0 && (
            <div className="p-5">
              <SourceEmptyState onAddSource={onAddSource} />
            </div>
          )}
          {sources.map((source) => (
            <div key={source.id} className="grid grid-cols-[1.4fr_0.8fr_0.8fr_0.8fr_1fr] items-center border-b border-white/5 px-5 py-4 last:border-none">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-sky-200">
                  <Icon name={source.enabled ? "database" : "key"} className="h-5 w-5" />
                </span>
                <div>
                  <div className="font-semibold text-white">{source.name}</div>
                  <div className="text-xs text-slate-500">{source.tag} · {source.by}</div>
                </div>
              </div>
              <div><span className="rounded-full px-3 py-1 text-xs font-semibold" style={{ color: source.color, background: `${source.color}22` }}>{source.status}</span></div>
              <div className="text-sm text-slate-300">{source.apiKey}</div>
              <div className="text-sm text-slate-400">{source.latency ? `${source.latency}ms` : "--"}</div>
              <div className="flex gap-2">
                <button type="button" onClick={() => onTestSource(source.id)} className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-300 transition hover:bg-white/10">测试</button>
                <button type="button" onClick={() => onEditSource(source.id)} className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-300 transition hover:bg-white/10">编辑</button>
                <button type="button" onClick={() => onToggleSource(source.id)} className={cn("rounded-lg px-3 py-2 text-sm transition", source.enabled ? "bg-emerald-400/10 text-emerald-300" : "bg-slate-500/10 text-slate-400")}>
                  {source.enabled ? "已启用" : "未启用"}
                </button>
                <button type="button" onClick={() => onDeleteSource(source.id)} className="rounded-lg border border-red-400/20 bg-red-500/10 px-3 py-2 text-sm text-red-300 transition hover:bg-red-500/20">删除</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SettingCard({ title, icon, children }: { title: string; icon: IconName; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-white/10 bg-[#172432] p-5">
      <div className="mb-5 flex items-center gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-sky-500/15 text-sky-300"><Icon name={icon} className="h-5 w-5" /></div>
        <h2 className="text-xl font-semibold text-white">{title}</h2>
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function FormRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm text-slate-400">{label}</span>
      {children}
    </label>
  );
}

function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn("w-full rounded-[10px] border border-white/10 bg-[#13202c] px-3.5 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-sky-400/50 focus:ring-2 focus:ring-sky-400/15", props.className)} />;
}

function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cn("w-full rounded-[10px] border border-white/10 bg-[#13202c] px-3.5 py-3 text-white outline-none transition focus:border-sky-400/50 focus:ring-2 focus:ring-sky-400/15", props.className)} />;
}

function ToggleRow({ label, checked, onClick }: { label: string; checked: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center justify-between rounded-lg border border-white/5 bg-[#13202c] px-4 py-3 text-left transition hover:bg-white/5">
      <span className="text-sm text-slate-300">{label}</span>
      <span className={cn("relative h-5 w-10 rounded-full transition", checked ? "bg-emerald-500" : "bg-slate-600")}>
        <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-white transition", checked ? "right-0.5" : "left-0.5")} />
      </span>
    </button>
  );
}

function SettingsPage({
  city,
  setCity,
  autoRefreshEnabled,
  onToggleAutoRefresh,
  settings,
  onSettingsChange,
  onSaveSettings,
  resetSettings,
  clearWeatherCache,
  onExportDiagnostics,
  settingsMessage,
}: {
  city: string;
  setCity: (value: string) => void;
  autoRefreshEnabled: boolean;
  onToggleAutoRefresh: () => void;
  settings: WeatherSettings;
  onSettingsChange: (settings: WeatherSettings) => void;
  onSaveSettings: () => void;
  resetSettings: () => void;
  clearWeatherCache: () => void;
  onExportDiagnostics: () => void;
  settingsMessage: string;
}) {
  const updateSetting = <K extends keyof WeatherSettings>(key: K, value: WeatherSettings[K]) => {
    onSettingsChange({ ...settings, [key]: value });
  };

  return (
    <div className="space-y-5">
      <PageHeader title="设置" subtitle="配置天气聚合策略、刷新频率、默认城市、通知和界面显示。" />
      <div className="grid gap-5 xl:grid-cols-2">
        <SettingCard title="基础设置" icon="settings">
          <FormRow label="默认区域"><Input value={city} onChange={(event) => setCity(event.target.value)} /></FormRow>
          <FormRow label="刷新频率"><Select value={String(settings.refreshMinutes)} onChange={(event) => updateSetting("refreshMinutes", Number(event.target.value))}><option value="30">每 30 分钟</option><option value="15">每 15 分钟</option><option value="60">每 1 小时</option></Select></FormRow>
          <FormRow label="温度单位"><Select value={settings.temperatureUnit} onChange={(event) => updateSetting("temperatureUnit", event.target.value as WeatherSettings["temperatureUnit"])}><option value="c">摄氏度 °C</option><option value="f">华氏度 °F</option></Select></FormRow>
          <ToggleRow label="启动时自动刷新" checked={autoRefreshEnabled} onClick={onToggleAutoRefresh} />
        </SettingCard>
        <SettingCard title="聚合策略" icon="chart">
          <FormRow label="综合算法"><Select value={settings.algorithm} onChange={(event) => updateSetting("algorithm", event.target.value as WeatherSettings["algorithm"])}><option value="agreement">一致性优先</option><option value="weight">权重平均</option><option value="safe">保守预警</option></Select></FormRow>
          <FormRow label="低可信阈值"><Input type="number" min="0" max="100" value={settings.lowConfidenceThreshold} onChange={(event) => updateSetting("lowConfidenceThreshold", Number(event.target.value))} /></FormRow>
          <ToggleRow label="显示置信区间" checked={settings.confidence} onClick={() => updateSetting("confidence", !settings.confidence)} />
          <ToggleRow label="分歧较大时高亮提醒" checked={settings.highlightDisagreement} onClick={() => updateSetting("highlightDisagreement", !settings.highlightDisagreement)} />
        </SettingCard>
        <SettingCard title="通知提醒" icon="bell">
          <ToggleRow label="降雨提醒" checked={settings.rainAlert} onClick={() => updateSetting("rainAlert", !settings.rainAlert)} />
          <ToggleRow label="高温 / 低温提醒" checked={settings.temperatureAlert} onClick={() => updateSetting("temperatureAlert", !settings.temperatureAlert)} />
          <ToggleRow label="大风提醒" checked={settings.windAlert} onClick={() => updateSetting("windAlert", !settings.windAlert)} />
          <FormRow label="提前提醒"><Select value={String(settings.remindHours)} onChange={(event) => updateSetting("remindHours", Number(event.target.value))}><option value="2">提前 2 小时</option><option value="1">提前 1 小时</option><option value="0.5">提前 30 分钟</option></Select></FormRow>
        </SettingCard>
        <SettingCard title="隐私与缓存" icon="shield">
          <FormRow label="缓存保留"><Select value={String(settings.cacheDays)} onChange={(event) => updateSetting("cacheDays", Number(event.target.value))}><option value="7">7 天</option><option value="30">30 天</option><option value="0">不保留</option></Select></FormRow>
          <ToggleRow label="仅保存模糊位置" checked={settings.privacy} onClick={() => updateSetting("privacy", !settings.privacy)} />
          <ToggleRow label="允许导出诊断日志" checked={settings.exportLogs} onClick={() => updateSetting("exportLogs", !settings.exportLogs)} />
          <div className="mt-3 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onExportDiagnostics}
              disabled={!settings.exportLogs}
              className={cn(
                "rounded-lg border px-4 py-2 text-sm transition",
                settings.exportLogs
                  ? "border-sky-400/20 bg-sky-500/10 text-sky-200 hover:bg-sky-500/20"
                  : "cursor-not-allowed border-white/10 bg-white/5 text-slate-500"
              )}
            >
              导出诊断日志
            </button>
            <button type="button" onClick={clearWeatherCache} className="rounded-lg border border-red-400/20 bg-red-500/10 px-4 py-2 text-sm text-red-300 transition hover:bg-red-500/20">清空本地缓存</button>
          </div>
        </SettingCard>
      </div>
      <div className="flex justify-end gap-3">
        <button type="button" onClick={resetSettings} className="rounded-lg border border-white/10 bg-white/5 px-5 py-3 text-slate-300 transition hover:bg-white/10">恢复默认</button>
        <button type="button" onClick={onSaveSettings} className="rounded-lg bg-sky-500 px-5 py-3 font-semibold text-white transition hover:bg-sky-400">保存设置</button>
      </div>
      {settingsMessage && <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200">{settingsMessage}</div>}
    </div>
  );
}

function AboutPage() {
  return (
    <div className="space-y-5">
      <PageHeader title="关于" subtitle="多源天气聚合用于比较不同天气来源，输出更稳健的综合判断。" />
      <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-xl border border-white/10 bg-[#172432] p-6">
          <div className="flex items-center gap-4">
            <div className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-sky-400 via-violet-500 to-emerald-400 text-white"><Icon name="cloud" className="h-8 w-8" /></div>
            <div>
              <h2 className="text-2xl font-bold text-white">多源天气聚合</h2>
              <p className="text-slate-400">版本 v1.0.0 · Calendar Todo 模拟数据版</p>
            </div>
          </div>
          <p className="mt-6 leading-8 text-slate-300">
            本页面复刻了天气聚合面板的主要视觉风格，并补充了来源管理、设置、关于、添加来源等二级界面。当前数据来自前端本地模拟，后续可以把来源配置替换为真实 API。
          </p>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <Feature icon="database" title="多来源比较" text="模型、API、商业源统一管理。" />
            <Feature icon="chart" title="一致性评分" text="对温度、降水、风速进行分歧诊断。" />
            <Feature icon="bell" title="场景提醒" text="聚合后输出明确出行建议。" />
          </div>
        </section>
        <section className="rounded-xl border border-white/10 bg-[#172432] p-6">
          <h3 className="text-xl font-semibold text-white">开发信息</h3>
          <div className="mt-4 space-y-3 text-sm">
            <InfoLine label="前端框架" value="Next.js + Tailwind" />
            <InfoLine label="数据状态" value="本地模拟数据" />
            <InfoLine label="页面状态" value="useState 交互" />
            <InfoLine label="当前城市" value="南京市浦口区" />
            <InfoLine label="刷新方式" value="前端时间戳刷新" />
          </div>
          <div className="mt-6 rounded-xl border border-sky-300/20 bg-sky-400/10 p-4 text-sm text-sky-200">
            下一步可增加 /api/weather 路由，并把 WeatherAPI、和风、彩云等服务统一归一化。
          </div>
        </section>
      </div>
      <PhaseRoadmap />
      <section className="rounded-xl border border-white/10 bg-[#172432] p-6">
        <h3 className="text-xl font-semibold text-white">更新日志</h3>
        <div className="mt-4 space-y-4 text-sm text-slate-300">
          <Timeline date="v1.2.0" text="完成体验打磨与边界补全，补齐空态、缓存提示、移动端来源管理和阶段路线图。" />
          <Timeline date="v1.1.0" text="完成本地模拟数据交互、设置联动、来源持久化和诊断日志导出。" />
          <Timeline date="v1.0.0" text="完成天气概览、来源管理、设置、关于和添加来源流程。" />
          <Timeline date="v0.9.0" text="完成天气卡片、逐小时折线图、未来 7 天预报与来源状态侧栏。" />
          <Timeline date="v0.8.0" text="移除外部图标依赖，使用内联 SVG 图标。" />
        </div>
      </section>
    </div>
  );
}

function Feature({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-[#13202c] p-4">
      <Icon name={icon} className="h-7 w-7 text-sky-300" />
      <div className="mt-3 font-semibold text-white">{title}</div>
      <div className="mt-1 text-sm text-slate-400">{text}</div>
    </div>
  );
}

function InfoLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-white/5 pb-3">
      <span className="text-slate-500">{label}</span>
      <span className="text-slate-200">{value}</span>
    </div>
  );
}

function Timeline({ date, text }: { date: string; text: string }) {
  return (
    <div className="flex gap-4">
      <div className="w-20 font-semibold text-sky-300">{date}</div>
      <div className="flex-1 border-l border-white/10 pl-4">{text}</div>
    </div>
  );
}

function PhaseRoadmap() {
  const phases = [
    { name: "界面接入与复刻", status: "已完成", text: "天气入口、首页侧栏、视觉复刻和小鹿悬浮窗移除。" },
    { name: "本地模拟数据完整交互", status: "已完成", text: "来源管理、设置联动、本地缓存、诊断导出和模拟刷新。" },
    { name: "体验打磨与边界补全", status: "已完成", text: "空态、异常提示、移动端来源管理、缓存状态和添加来源移动端收口。" },
    { name: "真实天气 API / 后端接入", status: "下一阶段", text: "接入真实天气源、统一归一化、服务端缓存和错误兜底。" },
  ];

  return (
    <section className="rounded-xl border border-white/10 bg-[#172432] p-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <h3 className="text-xl font-semibold text-white">阶段路线图</h3>
          <p className="mt-1 text-sm text-slate-500">当前前端体验已收口，下一步进入真实数据接入。</p>
        </div>
        <span className="w-fit rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-sm text-emerald-200">第 3 阶段已完成</span>
      </div>
      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {phases.map((phase) => (
          <div key={phase.name} className="rounded-xl border border-white/10 bg-[#13202c] p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="font-semibold text-white">{phase.name}</div>
              <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs", phase.status === "下一阶段" ? "bg-sky-400/10 text-sky-200" : "bg-emerald-400/10 text-emerald-200")}>
                {phase.status}
              </span>
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-400">{phase.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function SourceTypeButton({
  active,
  icon,
  title,
  text,
  onClick,
}: {
  active: boolean;
  icon: IconName;
  title: string;
  text: string;
  onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick} className={cn("w-full rounded-xl border p-4 text-left transition", active ? "border-sky-400/40 bg-sky-500/15" : "border-white/10 bg-[#13202c] hover:bg-white/5")}>
      <div className="flex items-center gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-sky-200"><Icon name={icon} className="h-5 w-5" /></div>
        <div>
          <div className="font-semibold text-white">{title}</div>
          <div className="mt-1 text-sm text-slate-400">{text}</div>
        </div>
      </div>
    </button>
  );
}

function AddSourceSummary({
  type,
  name,
  sourceId,
  provider,
  sourceWeight,
  sourceRefreshMinutes,
  tested,
}: {
  type: SourceType;
  name: string;
  sourceId: string;
  provider: string;
  sourceWeight: string;
  sourceRefreshMinutes: string;
  tested: boolean;
}) {
  const typeLabel: Record<SourceType, string> = {
    api: "扩展 API",
    model: "模型数据源",
    business: "商业接入",
  };

  return (
    <div className="rounded-xl border border-white/10 bg-[#13202c] p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-sm text-slate-500">当前配置</div>
          <div className="mt-1 font-semibold text-white">{name.trim() || "未命名来源"}</div>
        </div>
        <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", tested ? "bg-emerald-400/10 text-emerald-300" : "bg-amber-400/10 text-amber-300")}>
          {tested ? "已测试" : "待测试"}
        </span>
      </div>
      <div className="mt-4 grid gap-2 text-sm text-slate-400 sm:grid-cols-2">
        <div>类型：<span className="text-slate-200">{typeLabel[type]}</span></div>
        <div>标识：<span className="text-slate-200">{sourceId.trim() || "--"}</span></div>
        <div>服务商：<span className="text-slate-200">{provider.trim() || "--"}</span></div>
        <div>权重：<span className="text-slate-200">{sourceWeight || "--"}</span></div>
        <div>刷新：<span className="text-slate-200">每 {sourceRefreshMinutes} 分钟</span></div>
      </div>
    </div>
  );
}

function AddSourcePage({
  onBack,
  onCreate,
  existingSourceIds,
}: {
  onBack: () => void;
  onCreate: (source: WeatherSource) => void;
  existingSourceIds: string[];
}) {
  const [type, setType] = useState<SourceType>("api");
  const [name, setName] = useState("新天气 API");
  const [sourceId, setSourceId] = useState("custom_weather_source");
  const [provider, setProvider] = useState("qweather.com");
  const [sourceWeight, setSourceWeight] = useState("1.0");
  const [sourceRefreshMinutes, setSourceRefreshMinutes] = useState("30");
  const [apiKey, setApiKey] = useState("");
  const [endpoint, setEndpoint] = useState("");
  const [tested, setTested] = useState(false);
  const [addSourceError, setAddSourceError] = useState("");

  const typeMeta: Record<SourceType, { title: string; tag: string; icon: IconName; by: string }> = {
    api: { title: "扩展 API", tag: "扩展 API", icon: "key", by: provider || "custom-api" },
    model: { title: "模型数据源", tag: "模型数据源", icon: "database", by: provider || "custom-model" },
    business: { title: "商业接入", tag: "商业接入", icon: "shield", by: provider || "business" },
  };

  const handleTypeChange = (nextType: SourceType) => {
    setType(nextType);
    setName(nextType === "api" ? "新天气 API" : nextType === "model" ? "新模型源" : "商业天气源");
    setSourceId(nextType === "api" ? "custom_weather_source" : nextType === "model" ? "custom_model_source" : "business_weather_source");
    setTested(false);
    setAddSourceError("");
  };

  const validateNewSource = () => {
    const normalizedId = sourceId.trim();
    const normalizedName = name.trim();
    const normalizedWeight = Number(sourceWeight);

    if (!normalizedName) return "请填写来源名称。";
    if (!normalizedId) return "请填写来源标识。";
    if (!/^[a-zA-Z0-9_-]+$/.test(normalizedId)) return "来源标识只能包含字母、数字、下划线和短横线。";
    if (existingSourceIds.includes(normalizedId)) return "来源标识已存在，请换一个。";
    if (!Number.isFinite(normalizedWeight) || normalizedWeight <= 0) return "来源权重必须大于 0。";
    if (!provider.trim()) return "请填写服务商。";

    return "";
  };

  const handleTestConnection = () => {
    const error = validateNewSource();
    if (error) {
      setAddSourceError(error);
      setTested(false);
      return;
    }
    setAddSourceError("");
    setTested(true);
  };

  const handleSave = () => {
    const error = validateNewSource();
    if (error) {
      setAddSourceError(error);
      return;
    }

    const meta = typeMeta[type];
    onCreate({
      id: sourceId.trim(),
      name: name.trim(),
      tag: meta.tag,
      status: tested ? "成功" : "未配置",
      color: tested ? "#34d399" : "#fbbf24",
      desc: tested
        ? [`权重 ${Number(sourceWeight).toFixed(1)} · 每 ${sourceRefreshMinutes} 分钟刷新`, "今天: 多云 18~24°C", "降水: 35%（模拟测试通过）"]
        : [`权重 ${Number(sourceWeight).toFixed(1)} · 每 ${sourceRefreshMinutes} 分钟刷新`, "已保存，等待连接测试"],
      by: meta.by,
      enabled: tested,
      apiKey: apiKey.trim() ? `${apiKey.slice(0, 3)}_****_${apiKey.slice(-3)}` : "未配置",
      latency: tested ? 260 : null,
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="添加更多来源"
        subtitle="创建新的天气数据来源，并设置来源类型、API Key、权重和刷新策略。"
        right={<button type="button" onClick={onBack} className="rounded-lg border border-white/10 bg-white/5 px-5 py-3 text-slate-300 transition hover:bg-white/10">返回来源管理</button>}
      />
      <div className="grid gap-5 pb-24 xl:grid-cols-[0.8fr_1.2fr] xl:pb-0">
        <section className="rounded-xl border border-white/10 bg-[#172432] p-5">
          <h2 className="text-xl font-semibold text-white">选择来源类型</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-3 xl:grid-cols-1">
            <SourceTypeButton active={type === "api"} icon="key" title="扩展 API" text="适合 WeatherAPI、和风天气、彩云天气等 API 服务。" onClick={() => handleTypeChange("api")} />
            <SourceTypeButton active={type === "model"} icon="database" title="模型数据源" text="适合 ECMWF、GFS、GRAPES 等模型数据。" onClick={() => handleTypeChange("model")} />
            <SourceTypeButton active={type === "business"} icon="shield" title="商业接入" text="适合墨迹天气、企业合同源或私有天气服务。" onClick={() => handleTypeChange("business")} />
          </div>
          <div className="mt-5">
            <AddSourceSummary
              type={type}
              name={name}
              sourceId={sourceId}
              provider={provider}
              sourceWeight={sourceWeight}
              sourceRefreshMinutes={sourceRefreshMinutes}
              tested={tested}
            />
          </div>
        </section>
        <section className="rounded-xl border border-white/10 bg-[#172432] p-5">
          <h2 className="text-xl font-semibold text-white">来源配置</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <FormRow label="来源名称"><Input value={name} onChange={(event) => { setName(event.target.value); setTested(false); }} /></FormRow>
            <FormRow label="来源标识"><Input value={sourceId} onChange={(event) => { setSourceId(event.target.value); setTested(false); }} /></FormRow>
            <FormRow label="服务商"><Input value={provider} onChange={(event) => setProvider(event.target.value)} placeholder="例如 qweather.com" /></FormRow>
            <FormRow label="来源权重"><Input type="number" min="0.1" step="0.1" value={sourceWeight} onChange={(event) => { setSourceWeight(event.target.value); setTested(false); }} /></FormRow>
            <FormRow label="API Key"><Input value={apiKey} onChange={(event) => setApiKey(event.target.value)} placeholder="请输入 API Key / Token" /></FormRow>
            <FormRow label="刷新频率"><Select value={sourceRefreshMinutes} onChange={(event) => { setSourceRefreshMinutes(event.target.value); setTested(false); }}><option value="30">每 30 分钟</option><option value="15">每 15 分钟</option><option value="60">每 1 小时</option></Select></FormRow>
          </div>
          <div className="mt-5">
            <FormRow label="接口地址"><Input value={endpoint} onChange={(event) => setEndpoint(event.target.value)} placeholder="https://api.example.com/v1/weather" /></FormRow>
          </div>
          <div className="mt-5 rounded-xl border border-white/10 bg-[#13202c] p-4">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <div className="font-semibold text-white">连接测试</div>
                <div className="mt-1 text-sm text-slate-500">保存前建议先验证接口连通性与返回格式。当前为前端模拟测试。</div>
              </div>
              <button type="button" onClick={handleTestConnection} className="rounded-lg border border-emerald-400/20 bg-emerald-500/15 px-4 py-2 text-emerald-300 transition hover:bg-emerald-500/25">测试连接</button>
            </div>
            {addSourceError && <div className="mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-200">{addSourceError}</div>}
            {tested && <div className="mt-3 rounded-lg bg-emerald-400/10 px-3 py-2 text-sm text-emerald-200">模拟连接成功，延迟 260ms，权重 {Number(sourceWeight).toFixed(1)}。</div>}
          </div>
          <div className="fixed inset-x-0 bottom-0 z-20 flex gap-3 border-t border-white/10 bg-[#0d1822]/95 p-4 backdrop-blur xl:static xl:mt-6 xl:justify-end xl:border-0 xl:bg-transparent xl:p-0 xl:backdrop-blur-0">
            <button type="button" onClick={onBack} className="flex-1 rounded-lg border border-white/10 bg-white/5 px-5 py-3 text-slate-300 transition hover:bg-white/10 xl:flex-none">取消</button>
            <button type="button" onClick={handleSave} className="flex-1 rounded-lg bg-sky-500 px-5 py-3 font-semibold text-white transition hover:bg-sky-400 xl:flex-none">保存来源</button>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function WeatherPage() {
  const [section, setSection] = useState<WeatherSection>("overview");
  const [city, setCity] = useState("南京市浦口区");
  const [sources, setSources] = useState<WeatherSource[]>(initialSources);
  const [lastUpdated, setLastUpdated] = useState(() => new Date(DEFAULT_LAST_UPDATED));
  const [metric, setMetric] = useState<ChartMetric>("temp");
  const [refreshCount, setRefreshCount] = useState(0);
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(true);
  const [settings, setSettings] = useState<WeatherSettings>(defaultWeatherSettings);
  const [defaultCitySaved, setDefaultCitySaved] = useState(false);
  const [sourceActionMessage, setSourceActionMessage] = useState("");
  const [settingsMessage, setSettingsMessage] = useState("");
  const [dismissedOverviewBanners, setDismissedOverviewBanners] = useState<DismissedOverviewBanners>({
    cache: false,
    sourceHealth: false,
  });
  const [dashboardData, setDashboardData] = useState<WeatherDashboardData>(defaultDashboardData);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherMessage, setWeatherMessage] = useState("当前使用本地模拟数据，刷新后会尝试连接真实天气 API。");
  const [deletedSourceIds, setDeletedSourceIds] = useState<string[]>([]);
  const sourcesRef = useRef(sources);
  const deletedSourceIdsRef = useRef(deletedSourceIds);

  const enabledCount = sources.filter((source) => source.enabled).length;
  const agreement = useMemo(
    () => buildAgreementScore(dashboardData.sourceReports, settings.algorithm),
    [dashboardData.sourceReports, settings.algorithm]
  );

  const recordWeatherRefresh = useCallback((updatedAt?: Date) => {
    const nextUpdatedAt = updatedAt ?? new Date();
    setLastUpdated(nextUpdatedAt);
    setRefreshCount((count) => {
      const nextCount = count + 1;
      window.localStorage.setItem(
        WEATHER_REFRESH_KEY,
        JSON.stringify({ lastUpdated: nextUpdatedAt.toISOString(), refreshCount: nextCount })
      );
      return nextCount;
    });
  }, []);

  useEffect(() => {
    sourcesRef.current = sources;
  }, [sources]);

  useEffect(() => {
    deletedSourceIdsRef.current = deletedSourceIds;
  }, [deletedSourceIds]);

  const persistWeatherSettings = useCallback((nextSettings: WeatherSettings) => {
    setSettings(nextSettings);
    window.localStorage.setItem(WEATHER_SETTINGS_KEY, JSON.stringify(nextSettings));
  }, []);

  const persistAutoRefreshEnabled = useCallback((nextEnabled: boolean) => {
    setAutoRefreshEnabled(nextEnabled);
    window.localStorage.setItem(WEATHER_AUTO_REFRESH_KEY, JSON.stringify(nextEnabled));
  }, []);

  const loadWeatherDashboard = useCallback(async (
    targetCity: string,
    targetUnit: WeatherSettings["temperatureUnit"],
    silent = false,
    recordRefreshOnComplete = true
  ) => {
    if (!silent) {
      setWeatherMessage("");
    }
    setWeatherLoading(true);
    try {
      const params = new URLSearchParams({ city: targetCity, unit: targetUnit });
      const deletedIds = new Set(deletedSourceIdsRef.current);
      const providerIds = BUILT_IN_WEATHER_SOURCE_IDS.filter((id) => !deletedIds.has(id));
      params.set("providers", providerIds.join(","));
      const response = await fetch(`/api/weather?${params.toString()}`);
      const payload = await response.json();
      if (!response.ok || !payload?.data) {
        throw new Error(payload?.message || "天气接口返回异常");
      }

      const nextData = payload.data as WeatherDashboardData;
      setDashboardData(nextData);
      if (Array.isArray(nextData.sourceReports)) {
        setSources((current) => {
          const nextSources = applyWeatherSourceReports(current, nextData.sourceReports, deletedSourceIdsRef.current);
          window.localStorage.setItem(WEATHER_SOURCES_KEY, JSON.stringify(nextSources));
          return nextSources;
        });
      }
      if (recordRefreshOnComplete) {
        recordWeatherRefresh();
      }
      setWeatherMessage(
        nextData.mode === "live"
          ? `已接入 ${nextData.provider} 真实天气数据。`
          : `真实天气接口暂不可用，已回退到本地模拟数据。${nextData.error ? `原因：${nextData.error}` : ""}`
      );
    } catch (error) {
      setDashboardData(defaultDashboardData);
      if (recordRefreshOnComplete) {
        recordWeatherRefresh();
      }
      setWeatherMessage(`天气接口请求失败，已保留本地模拟数据。原因：${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setWeatherLoading(false);
    }
  }, [recordWeatherRefresh]);

  const handleRefresh = () => {
    recordWeatherRefresh();
    void loadWeatherDashboard(city, settings.temperatureUnit, false, false);
  };

  useEffect(() => {
    let initialCity = "南京市浦口区";
    let initialSettings = defaultWeatherSettings;

    const savedCity = window.localStorage.getItem(WEATHER_CITY_KEY);
    if (savedCity) {
      initialCity = savedCity;
      setCity(savedCity);
    }

    const savedSettings = window.localStorage.getItem(WEATHER_SETTINGS_KEY);
    if (savedSettings) {
      try {
        const parsedSettings = { ...defaultWeatherSettings, ...JSON.parse(savedSettings) };
        initialSettings = parsedSettings;
        setSettings(parsedSettings);
      } catch {
        window.localStorage.removeItem(WEATHER_SETTINGS_KEY);
      }
    }

    const savedAutoRefresh = window.localStorage.getItem(WEATHER_AUTO_REFRESH_KEY);
    if (savedAutoRefresh) {
      try {
        setAutoRefreshEnabled(JSON.parse(savedAutoRefresh) !== false);
      } catch {
        window.localStorage.removeItem(WEATHER_AUTO_REFRESH_KEY);
      }
    }

    let initialDeletedSourceIds: string[] = [];
    const savedDeletedSourceIds = window.localStorage.getItem(WEATHER_DELETED_SOURCE_IDS_KEY);
    if (savedDeletedSourceIds) {
      try {
        const parsedDeletedSourceIds = JSON.parse(savedDeletedSourceIds);
        if (Array.isArray(parsedDeletedSourceIds)) {
          initialDeletedSourceIds = parsedDeletedSourceIds.filter((id) => typeof id === "string");
          setDeletedSourceIds(initialDeletedSourceIds);
          deletedSourceIdsRef.current = initialDeletedSourceIds;
        }
      } catch {
        window.localStorage.removeItem(WEATHER_DELETED_SOURCE_IDS_KEY);
      }
    }

    const savedSources = window.localStorage.getItem(WEATHER_SOURCES_KEY);
    if (savedSources) {
      try {
        const parsedSources = JSON.parse(savedSources);
        if (Array.isArray(parsedSources)) {
          setSources(parsedSources.filter((source) => !initialDeletedSourceIds.includes(source.id)));
        }
      } catch {
        window.localStorage.removeItem(WEATHER_SOURCES_KEY);
      }
    }

    const savedRefresh = window.localStorage.getItem(WEATHER_REFRESH_KEY);
    if (savedRefresh) {
      try {
        const parsedRefresh = JSON.parse(savedRefresh);
        const parsedDate = new Date(parsedRefresh.lastUpdated);
        if (!Number.isNaN(parsedDate.getTime())) {
          setLastUpdated(parsedDate);
        }
        if (typeof parsedRefresh.refreshCount === "number") {
          setRefreshCount(parsedRefresh.refreshCount);
        }
      } catch {
        window.localStorage.removeItem(WEATHER_REFRESH_KEY);
      }
    }

    const savedDismissedBanners = window.localStorage.getItem(WEATHER_DISMISSED_BANNERS_KEY);
    if (savedDismissedBanners) {
      try {
        setDismissedOverviewBanners({ cache: false, sourceHealth: false, ...JSON.parse(savedDismissedBanners) });
      } catch {
        window.localStorage.removeItem(WEATHER_DISMISSED_BANNERS_KEY);
      }
    }

    void loadWeatherDashboard(initialCity, initialSettings.temperatureUnit, true);
  }, [loadWeatherDashboard]);

  useEffect(() => {
    if (!autoRefreshEnabled) return;
    const timer = window.setInterval(() => {
      void loadWeatherDashboard(city, settings.temperatureUnit, true);
    }, settings.refreshMinutes * 60 * 1000);
    return () => window.clearInterval(timer);
  }, [autoRefreshEnabled, city, loadWeatherDashboard, settings.refreshMinutes, settings.temperatureUnit]);

  const persistWeatherSources = (updater: (current: WeatherSource[]) => WeatherSource[]) => {
    setSources((current) => {
      const nextSources = updater(current);
      window.localStorage.setItem(WEATHER_SOURCES_KEY, JSON.stringify(nextSources));
      return nextSources;
    });
  };

  const flashSourceMessage = (message: string) => {
    setSourceActionMessage(message);
    window.setTimeout(() => setSourceActionMessage(""), 1800);
  };

  const flashSettingsMessage = (message: string) => {
    setSettingsMessage(message);
    window.setTimeout(() => setSettingsMessage(""), 1800);
  };

  const handleToggleSource = (id: string) => {
    persistWeatherSources((current) =>
      current.map((source) =>
        source.id === id
          ? {
              ...source,
              enabled: !source.enabled,
              status: !source.enabled && source.apiKey !== "未配置" ? "成功" : source.status,
              color: !source.enabled && source.apiKey !== "未配置" ? "#34d399" : source.color,
            }
          : source
      )
    );
  };

  const handleSetDefaultCity = () => {
    const nextCity = city.trim() || "南京市浦口区";
    setCity(nextCity);
    window.localStorage.setItem(WEATHER_CITY_KEY, nextCity);
    setDefaultCitySaved(true);
    window.setTimeout(() => setDefaultCitySaved(false), 1800);
  };

  const handleSelectSuggestedCity = (nextCity: string) => {
    setCity(nextCity);
  };

  const handleOpenSettings = () => {
    setSection("settings");
  };

  const handleDismissOverviewBanner = (banner: keyof DismissedOverviewBanners) => {
    setDismissedOverviewBanners((current) => {
      const next = { ...current, [banner]: true };
      window.localStorage.setItem(WEATHER_DISMISSED_BANNERS_KEY, JSON.stringify(next));
      return next;
    });
  };

  const handleTestSource = async (id: string) => {
    const source = sourcesRef.current.find((item) => item.id === id);
    if (!source) return;

    flashSourceMessage(`正在测试 ${source.name}...`);
    try {
      const params = new URLSearchParams({
        city,
        unit: settings.temperatureUnit,
        providers: id,
      });
      const response = await fetch(`/api/weather?${params.toString()}`);
      const payload = await response.json();
      if (!response.ok || !payload?.data) {
        throw new Error(payload?.message || "天气接口返回异常");
      }

      const report = (payload.data.sourceReports as WeatherSourceReport[] | undefined)?.find((item) => item.id === id);
      if (!report) {
        throw new Error("测试接口没有返回该来源的诊断结果。");
      }

      persistWeatherSources((current) =>
        current.map((item) => (item.id === id ? updateWeatherSourceWithReport(item, report) : item))
      );
      flashSourceMessage(
        report.status === "success"
          ? `${report.name} 真实连接测试通过。`
          : `${report.name} 测试完成：${report.message}`
      );
    } catch (error) {
      persistWeatherSources((current) =>
        current.map((item) =>
          item.id === id
            ? {
                ...item,
                enabled: false,
                status: "分歧较大",
                color: "#f87171",
                desc: [error instanceof Error ? error.message : String(error), "测试失败，未参与聚合。"],
                latency: null,
              }
            : item
        )
      );
      flashSourceMessage(`${source.name} 测试失败，请稍后重试。`);
    }
  };

  const handleEditSource = (id: string) => {
    const source = sources.find((item) => item.id === id);
    if (!source) return;

    const nextName = window.prompt("编辑来源名称", source.name);
    if (nextName === null) return;

    const trimmedName = nextName.trim();
    if (!trimmedName) {
      flashSourceMessage("来源名称不能为空。");
      return;
    }

    persistWeatherSources((current) =>
      current.map((item) =>
        item.id === id
          ? {
              ...item,
              name: trimmedName,
              enabled: true,
              status: item.status === "未配置" ? "成功" : item.status,
              color: item.status === "未配置" ? "#34d399" : item.color,
              apiKey: item.apiKey === "未配置" ? "manual_****_key" : item.apiKey,
              latency: item.latency ?? 260,
            }
          : item
      )
    );
    flashSourceMessage(`已更新来源：${trimmedName}`);
  };

  const handleDeleteSource = (id: string) => {
    const source = sources.find((item) => item.id === id);
    if (!source) return;
    if (!window.confirm(`确定删除来源「${source.name}」吗？`)) return;

    setDeletedSourceIds((current) => {
      const nextDeletedIds = Array.from(new Set([...current, id]));
      deletedSourceIdsRef.current = nextDeletedIds;
      window.localStorage.setItem(WEATHER_DELETED_SOURCE_IDS_KEY, JSON.stringify(nextDeletedIds));
      return nextDeletedIds;
    });
    persistWeatherSources((current) => current.filter((item) => item.id !== id));
    flashSourceMessage(`已删除来源：${source.name}`);
  };

  const handleCreateSource = (source: WeatherSource) => {
    setDeletedSourceIds((current) => {
      const nextDeletedIds = current.filter((id) => id !== source.id);
      deletedSourceIdsRef.current = nextDeletedIds;
      window.localStorage.setItem(WEATHER_DELETED_SOURCE_IDS_KEY, JSON.stringify(nextDeletedIds));
      return nextDeletedIds;
    });
    persistWeatherSources((current) => [source, ...current]);
    setSection("sources");
  };

  const handleSaveSettings = () => {
    window.localStorage.setItem(WEATHER_SETTINGS_KEY, JSON.stringify(settings));
    flashSettingsMessage("设置已保存到本地。");
  };

  const handleExportDiagnostics = () => {
    if (!settings.exportLogs) {
      flashSettingsMessage("请先开启“允许导出诊断日志”。");
      return;
    }

    const diagnostics = {
      exportedAt: new Date().toISOString(),
      city: settings.privacy ? "已模糊处理" : city,
      coordinates: formatCoordinates(settings.privacy, dashboardData.coordinates),
      weatherProvider: dashboardData.provider,
      weatherMode: dashboardData.mode,
      settings,
      sources: sources.map((source) => ({
        id: source.id,
        name: source.name,
        status: source.status,
        enabled: source.enabled,
        latency: source.latency,
      })),
      refresh: {
        lastUpdated: lastUpdated.toISOString(),
        refreshCount,
      },
    };
    const blob = new Blob([JSON.stringify(diagnostics, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `weather-diagnostics-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    flashSettingsMessage("诊断日志已导出。");
  };

  const resetSettings = () => {
    persistWeatherSettings(defaultWeatherSettings);
    persistAutoRefreshEnabled(true);
    window.localStorage.setItem(WEATHER_SETTINGS_KEY, JSON.stringify(defaultWeatherSettings));
    flashSettingsMessage("已恢复默认设置。");
  };

  const clearWeatherCache = () => {
    window.localStorage.removeItem(WEATHER_CITY_KEY);
    window.localStorage.removeItem(WEATHER_SETTINGS_KEY);
    window.localStorage.removeItem(WEATHER_SOURCES_KEY);
    window.localStorage.removeItem(WEATHER_DELETED_SOURCE_IDS_KEY);
    window.localStorage.removeItem(WEATHER_AUTO_REFRESH_KEY);
    window.localStorage.removeItem(WEATHER_REFRESH_KEY);
    window.localStorage.removeItem(WEATHER_DISMISSED_BANNERS_KEY);
    setCity("南京市浦口区");
    setSettings(defaultWeatherSettings);
    setSources(initialSources);
    setDeletedSourceIds([]);
    deletedSourceIdsRef.current = [];
    setLastUpdated(new Date(DEFAULT_LAST_UPDATED));
    setRefreshCount(0);
    setDashboardData(defaultDashboardData);
    setWeatherMessage("已清空本地缓存，当前回到本地模拟数据。");
    setDismissedOverviewBanners({ cache: false, sourceHealth: false });
    setAutoRefreshEnabled(true);
    flashSettingsMessage("本地天气缓存已清空。");
  };

  return (
    <div className="app-shell flex h-screen overflow-hidden">
      <Sidebar />
      <main className="custom-scrollbar flex-1 overflow-y-auto bg-[#0d1822] text-slate-200">
        <div className="sticky top-0 z-10 border-b border-white/10 bg-[#0d1822]/95 backdrop-blur">
          <div className="flex items-center justify-between gap-4 px-4 py-4 md:px-6">
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-sky-400 via-violet-500 to-emerald-400 text-white shadow-lg shadow-sky-950/30">
                <Icon name="cloud" className="h-6 w-6" />
              </div>
              <div>
                <div className="font-bold tracking-wide text-white">多源天气聚合</div>
                <div className="text-xs text-slate-500">{dashboardData.mode === "live" ? "真实 API 数据" : "本地模拟数据"} · v1.3.0</div>
              </div>
            </div>
            <button
              type="button"
              aria-pressed={autoRefreshEnabled}
              onClick={() => setAutoRefreshEnabled((value) => !value)}
              className="hidden items-center gap-3 rounded-xl px-3 py-2 text-xs text-slate-400 transition hover:bg-white/5 hover:text-slate-200 md:flex"
            >
              <span>自动刷新</span>
              <span className={cn("relative h-5 w-9 rounded-full transition", autoRefreshEnabled ? "bg-emerald-500" : "bg-slate-600")}>
                <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-white transition", autoRefreshEnabled ? "right-0.5" : "left-0.5")} />
              </span>
              <span>{autoRefreshEnabled ? `${settings.refreshMinutes} 分钟` : "已关闭"}</span>
            </button>
          </div>
          <WeatherTabs section={section} onNavigate={setSection} />
        </div>

        <div className="mx-auto w-full max-w-[1680px] p-4 md:p-5">
          {section === "overview" && (
            <OverviewPage
              city={city}
              setCity={setCity}
              lastUpdated={lastUpdated}
              sources={sources}
              agreement={agreement}
              metric={metric}
              onMetricChange={setMetric}
              onRefresh={handleRefresh}
              onAddSource={() => setSection("add-source")}
              onSetDefaultCity={handleSetDefaultCity}
              defaultCitySaved={defaultCitySaved}
              onSelectSuggestedCity={handleSelectSuggestedCity}
              onOpenSettings={handleOpenSettings}
              showConfidence={settings.confidence}
              onToggleConfidence={() => persistWeatherSettings({ ...settings, confidence: !settings.confidence })}
              highlightDisagreement={settings.highlightDisagreement}
              lowConfidenceThreshold={settings.lowConfidenceThreshold}
              alertSettings={settings}
              temperatureUnit={settings.temperatureUnit}
              algorithm={settings.algorithm}
              privacyMode={settings.privacy}
              cacheDays={settings.cacheDays}
              dismissedOverviewBanners={dismissedOverviewBanners}
              onDismissOverviewBanner={handleDismissOverviewBanner}
              dashboardData={dashboardData}
              weatherLoading={weatherLoading}
              weatherMessage={weatherMessage}
            />
          )}
          {section === "sources" && (
            <SourcesPage
              sources={sources}
              onAddSource={() => setSection("add-source")}
              onToggleSource={handleToggleSource}
              onTestSource={handleTestSource}
              onEditSource={handleEditSource}
              onDeleteSource={handleDeleteSource}
              sourceActionMessage={sourceActionMessage}
            />
          )}
          {section === "settings" && (
            <SettingsPage
              city={city}
              setCity={setCity}
              autoRefreshEnabled={autoRefreshEnabled}
              onToggleAutoRefresh={() => persistAutoRefreshEnabled(!autoRefreshEnabled)}
              settings={settings}
              onSettingsChange={persistWeatherSettings}
              onSaveSettings={handleSaveSettings}
              resetSettings={resetSettings}
              clearWeatherCache={clearWeatherCache}
              onExportDiagnostics={handleExportDiagnostics}
              settingsMessage={settingsMessage}
            />
          )}
          {section === "about" && <AboutPage />}
          {section === "add-source" && (
            <AddSourcePage
              onBack={() => setSection("sources")}
              onCreate={handleCreateSource}
              existingSourceIds={sources.map((source) => source.id)}
            />
          )}
        </div>
      </main>
    </div>
  );
}
