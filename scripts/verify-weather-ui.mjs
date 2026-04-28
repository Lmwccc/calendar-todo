import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function read(path) {
  return readFileSync(join(root, path), "utf8");
}

const weatherPagePath = "app/weather/page.tsx";
assert(existsSync(join(root, weatherPagePath)), "Expected app/weather/page.tsx to exist.");

const sidebar = read("components/Sidebar.tsx");
assert(sidebar.includes('path: "/weather"'), "Expected Sidebar to include a /weather navigation item.");
assert(sidebar.includes("overflow-y-auto"), "Expected Sidebar navigation area to support vertical scrolling.");
assert(sidebar.includes("天气"), "Expected Sidebar weather item to use the Chinese label 天气.");

const homePage = read("app/page.tsx");
assert(!homePage.includes("XiaoluFloat"), "Expected homepage to stop rendering/importing XiaoluFloat.");
assert(!homePage.includes("useChat("), "Expected homepage to remove unused Xiaolu useChat wiring.");

const weatherPage = read(weatherPagePath);
for (const text of ["多源天气聚合", "今日逐小时预报", "未来 7 天综合预报", "来源管理", "添加更多来源"]) {
  assert(weatherPage.includes(text), `Expected weather page to include "${text}".`);
}
assert(weatherPage.includes("useState"), "Expected weather page to include interactive client state.");
assert(
  weatherPage.includes("showSecondaryAxis") && weatherPage.includes("setShowSecondaryAxis"),
  "Expected secondary axis control to have selectable state."
);
assert(
  weatherPage.includes("autoRefreshEnabled") && weatherPage.includes("setAutoRefreshEnabled"),
  "Expected top-right auto refresh control to have toggle state."
);
assert(
  weatherPage.includes("aria-pressed={showSecondaryAxis}") && weatherPage.includes("aria-pressed={autoRefreshEnabled}"),
  "Expected secondary axis and auto refresh controls to expose pressed state."
);
assert(weatherPage.includes('id: "openmeteo"'), "Expected source list to include Open-Meteo as a real provider.");
assert(!weatherPage.includes("模拟延迟"), "Expected weather page to remove mock latency copy.");
assert(
  !weatherPage.includes("new Date(nextData.updatedAt)") &&
    weatherPage.includes("recordRefreshOnComplete") &&
    weatherPage.includes("recordWeatherRefresh();\n    void loadWeatherDashboard(city, settings.temperatureUnit, false, false);"),
  "Expected manual refresh time to update immediately from the click, not after provider data returns."
);
assert(weatherPage.includes("buildAgreementScore"), "Expected agreement score to be derived from successful real providers.");
assert(weatherPage.includes("单源参考"), "Expected one-provider weather data to be labeled as single-source reference.");
assert(weatherPage.includes("DeepSeek AI"), "Expected weather advice panel to clearly label DeepSeek-generated advice.");
assert(weatherPage.includes("本地规则"), "Expected weather advice panel to clearly label local-rule generated advice.");
assert(!weatherPage.includes("70 + enabledCount * 3 + refreshCount"), "Expected agreement score not to grow from refresh count.");
assert(weatherPage.includes('const WEATHER_TIME_ZONE = "Asia/Shanghai"'), "Expected weather UI to pin display time to Beijing time.");
assert(weatherPage.includes("timeZone: WEATHER_TIME_ZONE"), "Expected weather timestamps not to depend on browser fingerprint timezone.");
assert(weatherPage.includes("getWeatherDisplayHour"), "Expected current-hour chart marker not to depend on browser fingerprint timezone.");
assert(weatherPage.includes("rate-limited"), "Expected UI to support provider rate-limit status.");
assert(weatherPage.includes("请求受限"), "Expected rate-limited providers to be labeled as request-limited.");
assert(weatherPage.includes("updateWeatherSourceWithReport"), "Expected source tests and dashboard refreshes to share real provider status mapping.");
assert(weatherPage.includes("providers: id"), "Expected source test button to call the real weather API for that provider.");
assert(weatherPage.includes("Vercel") && weatherPage.includes("Environment Variables"), "Expected missing-key copy to explain Vercel deployment environment variables.");
assert(!weatherPage.includes("params.set(\"providers\", enabledProviderIds.join(\",\"))"), "Expected dashboard refresh to let backend re-detect configured providers instead of freezing old disabled localStorage state.");
assert(!weatherPage.includes("Math.random()"), "Expected source test button not to fake provider latency.");
assert(weatherPage.includes("buildSmoothPath"), "Expected hourly chart to use a smoothed area path.");
assert(weatherPage.includes("linearGradient") && weatherPage.includes("chart-area-gradient"), "Expected hourly chart to render a gradient area fill.");
assert(weatherPage.includes("getCurrentHourIndex"), "Expected hourly chart to align the current marker to the current hour.");
assert(weatherPage.includes("chart-label-layer"), "Expected hourly chart labels to be rendered outside scaled SVG for clarity.");
assert(weatherPage.includes("chartPlot"), "Expected hourly chart to use a fixed internal coordinate system like the reference design.");
assert(weatherPage.includes("hourly-metric-card"), "Expected hourly chart metrics to live in polished cards under the chart.");
assert(weatherPage.includes('gridTemplateColumns: `60px repeat(${hourlyData.length}'), "Expected hourly weather and rain rows to align with a dedicated label column.");
assert(!weatherPage.includes('preserveAspectRatio="none"'), "Expected hourly chart not to stretch SVG text or paths with preserveAspectRatio=none.");
for (const handler of [
  "handleSetDefaultCity",
  "handleTestSource",
  "handleEditSource",
  "resetSettings",
  "clearWeatherCache",
  "persistWeatherSources",
  "recordWeatherRefresh",
  "handleSelectSuggestedCity",
  "handleOpenSettings",
  "validateNewSource",
  "handleTestConnection",
  "handleDeleteSource",
  "buildAlertTips",
  "formatTemperature",
  "algorithmCopy",
  "formatCoordinates",
  "handleExportDiagnostics",
  "SourceEmptyState",
  "getCacheStatus",
  "CacheStatusBanner",
  "SourceMobileCard",
  "buildSourceHealth",
  "SourceHealthBanner",
  "AddSourceSummary",
  "PhaseRoadmap",
  "handleDismissOverviewBanner",
  "applyWeatherSourceReports",
  "sourceReports",
]) {
  assert(weatherPage.includes(handler), `Expected weather page to implement ${handler}.`);
}
for (const stateName of ["sourceId", "sourceWeight", "sourceRefreshMinutes", "addSourceError"]) {
  assert(weatherPage.includes(stateName), `Expected AddSourcePage to manage ${stateName}.`);
}
assert(weatherPage.includes("existingSourceIds"), "Expected AddSourcePage to receive existing source ids for duplicate checks.");
for (const phaseText of ["界面接入与复刻", "本地模拟数据完整交互", "体验打磨与边界补全", "真实天气 API / 后端接入"]) {
  assert(weatherPage.includes(phaseText), `Expected about page phase roadmap to include "${phaseText}".`);
}
for (const settingsBridge of [
  "onToggleConfidence",
  "showConfidence={settings.confidence}",
  "highlightDisagreement={settings.highlightDisagreement}",
  "lowConfidenceThreshold={settings.lowConfidenceThreshold}",
  "alertSettings={settings}",
  "temperatureUnit={settings.temperatureUnit}",
  "algorithm={settings.algorithm}",
  "privacyMode={settings.privacy}",
  "onExportDiagnostics={handleExportDiagnostics}",
  "cacheDays={settings.cacheDays}",
]) {
  assert(weatherPage.includes(settingsBridge), `Expected overview display settings bridge "${settingsBridge}".`);
}
for (const storageKey of ["WEATHER_SOURCES_KEY", "WEATHER_DELETED_SOURCE_IDS_KEY", "WEATHER_AUTO_REFRESH_KEY", "WEATHER_REFRESH_KEY"]) {
  assert(weatherPage.includes(storageKey), `Expected weather page to define ${storageKey}.`);
}
assert(weatherPage.includes("deletedSourceIdsRef"), "Expected deleted sources to persist and filter backend source reports.");
assert(weatherPage.includes("onSettingsChange={persistWeatherSettings}"), "Expected settings changes to persist immediately instead of requiring a later save before refresh.");
assert(weatherPage.includes("onToggleAutoRefresh={() => persistAutoRefreshEnabled(!autoRefreshEnabled)}"), "Expected auto refresh toggle to persist across reloads.");
assert(weatherPage.includes("params.set(\"providers\", providerIds.join(\",\"))"), "Expected dashboard refresh to exclude user-deleted built-in providers.");
assert(weatherPage.includes("WEATHER_DISMISSED_BANNERS_KEY"), "Expected weather page to persist dismissed overview banners.");
assert(weatherPage.includes("dismissedOverviewBanners"), "Expected weather page to track dismissed overview banners.");
assert(weatherPage.includes("aria-label=\"隐藏缓存状态提示\""), "Expected cache banner to expose a hide button.");
assert(weatherPage.includes("aria-label=\"隐藏来源健康提示\""), "Expected source health banner to expose a hide button.");
assert(!weatherPage.includes("onClick={() => {}}"), "Expected weather page not to contain empty click handlers.");

console.log("Weather UI verification passed.");
