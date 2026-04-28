const crypto = require("node:crypto");
const { buildDeepSeekWeatherAdvice } = require("./deepseekAdvisor");

const DEFAULT_CITY = "南京市浦口区";
const DEFAULT_LOCATION = {
  city: DEFAULT_CITY,
  latitude: 31.95,
  longitude: 118.63,
};

const KNOWN_LOCATIONS = {
  南京市浦口区: DEFAULT_LOCATION,
  "南京 浦口": DEFAULT_LOCATION,
  南京: { city: "南京", latitude: 32.06, longitude: 118.79 },
  北京: { city: "北京", latitude: 39.9, longitude: 116.41 },
  上海: { city: "上海", latitude: 31.23, longitude: 121.47 },
  广州: { city: "广州", latitude: 23.13, longitude: 113.26 },
  深圳: { city: "深圳", latitude: 22.54, longitude: 114.06 },
};

const PROVIDERS = {
  openmeteo: { id: "openmeteo", name: "Open-Meteo", env: "" },
  weatherapi: { id: "weatherapi", name: "WeatherAPI", env: "WEATHERAPI_KEY" },
  qweather: { id: "qweather", name: "和风天气", env: "QWEATHER_JWT_TOKEN / QWEATHER_PRIVATE_KEY / QWEATHER_API_KEY" },
  caiyun: { id: "caiyun", name: "彩云天气", env: "CAIYUN_APP_KEY / CAIYUN_APP_SECRET" },
};

const OPEN_METEO_BASE_URL = "https://api.open-meteo.com/v1/forecast";
const OPEN_METEO_GEOCODING_BASE_URL = "https://geocoding-api.open-meteo.com/v1/search";
const WEATHERAPI_BASE_URL = "https://api.weatherapi.com/v1/forecast.json";
const QWEATHER_BASE_URL = "https://devapi.qweather.com";
const CAIYUN_BASE_URL = "https://api.caiyunapp.com/v2.6";
const PROVIDER_RATE_LIMIT_COOLDOWN_MS = 10 * 60 * 1000;
const PROVIDER_SUCCESS_CACHE_TTL_MS = 2 * 60 * 1000;
const WEATHER_TIME_ZONE = "Asia/Shanghai";
const providerCooldownUntil = new Map();
const providerSuccessCache = new Map();

const mockHourly = [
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

const mockDays = [
  { name: "今天", date: "04/27 周一", weather: "小雨", temp: "17~24°C", rain: "降水 60%", score: 82, tone: "rain" },
  { name: "明天", date: "04/28 周二", weather: "阴转多云", temp: "16~23°C", rain: "降水 30%", score: 88, tone: "cloud" },
  { name: "周三", date: "04/29 周三", weather: "多云", temp: "15~25°C", rain: "降水 10%", score: 90, tone: "sun" },
  { name: "周四", date: "04/30 周四", weather: "小雨", temp: "18~22°C", rain: "降水 60%", score: 78, tone: "rain" },
  { name: "周五", date: "05/01 周五", weather: "中雨", temp: "17~21°C", rain: "降水 70%", score: 70, tone: "rain" },
  { name: "周六", date: "05/02 周六", weather: "阴", temp: "16~22°C", rain: "降水 30%", score: 85, tone: "cloud" },
  { name: "周日", date: "05/03 周日", weather: "多云", temp: "15~24°C", rain: "降水 20%", score: 88, tone: "cloud" },
];

function resolveWeatherLocation(input) {
  const raw = String(input || "").trim();
  const city = raw || DEFAULT_CITY;
  const coordinateMatch = city.match(/^\s*(-?\d+(?:\.\d+)?)\s*[,，]\s*(-?\d+(?:\.\d+)?)\s*$/);

  if (coordinateMatch) {
    return {
      city,
      latitude: Number(coordinateMatch[1]),
      longitude: Number(coordinateMatch[2]),
    };
  }

  return KNOWN_LOCATIONS[city] || { ...DEFAULT_LOCATION, city };
}

function resolveStaticWeatherLocation(input) {
  const raw = String(input || "").trim();
  const city = raw || DEFAULT_CITY;
  const coordinateMatch = city.match(/^\s*(-?\d+(?:\.\d+)?)\s*[,，]\s*(-?\d+(?:\.\d+)?)\s*$/);

  if (coordinateMatch) {
    return {
      location: {
        city,
        latitude: Number(coordinateMatch[1]),
        longitude: Number(coordinateMatch[2]),
      },
      needsLookup: false,
    };
  }

  if (!raw || KNOWN_LOCATIONS[city]) {
    return {
      location: KNOWN_LOCATIONS[city] || DEFAULT_LOCATION,
      needsLookup: false,
    };
  }

  return {
    location: null,
    city,
    needsLookup: true,
  };
}

function hasQWeatherCredential() {
  return Boolean(
    getEnvValue("QWEATHER_API_KEY", "QWEATHER_KEY") ||
      getEnvValue("QWEATHER_JWT_TOKEN") ||
      (getEnvValue("QWEATHER_JWT_KID", "QWEATHER_KEY_ID") &&
        getEnvValue("QWEATHER_PROJECT_ID") &&
        getEnvValue("QWEATHER_PRIVATE_KEY"))
  );
}

function buildQWeatherGeoUrl(query) {
  const url = new URL("/geo/v2/city/lookup", normalizeQWeatherHost(process.env.QWEATHER_API_HOST));
  if (!getQWeatherJwtToken()) {
    url.searchParams.set("key", getEnvValue("QWEATHER_API_KEY", "QWEATHER_KEY"));
  }
  url.searchParams.set("location", query);
  url.searchParams.set("lang", "zh");
  return url;
}

function buildOpenMeteoGeocodingUrl(query) {
  const url = new URL(process.env.WEATHER_GEOCODING_BASE_URL || OPEN_METEO_GEOCODING_BASE_URL);
  url.searchParams.set("name", query);
  url.searchParams.set("count", "1");
  url.searchParams.set("language", "zh");
  url.searchParams.set("format", "json");
  return url;
}

function normalizeGeocodedName(...parts) {
  return parts.map((part) => String(part || "").trim()).filter(Boolean).join(" · ");
}

async function geocodeWithQWeather(query, fetcher) {
  if (!hasQWeatherCredential()) return null;
  try {
    const response = await fetcher(buildQWeatherGeoUrl(query), buildQWeatherRequestInit());
    if (!response.ok) return null;
    const payload = await response.json();
    if (payload?.code && payload.code !== "200") return null;
    const match = Array.isArray(payload?.location) ? payload.location[0] : null;
    const latitude = Number(match?.lat);
    const longitude = Number(match?.lon);
    if (!match || !Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
    return {
      city: normalizeGeocodedName(match.name, match.adm2, match.adm1) || query,
      latitude,
      longitude,
    };
  } catch {
    return null;
  }
}

async function geocodeWithOpenMeteo(query, fetcher) {
  try {
    const response = await fetcher(buildOpenMeteoGeocodingUrl(query));
    if (!response.ok) return null;
    const payload = await response.json();
    const match = Array.isArray(payload?.results) ? payload.results[0] : null;
    const latitude = Number(match?.latitude);
    const longitude = Number(match?.longitude);
    if (!match || !Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
    return {
      city: normalizeGeocodedName(match.name, match.admin2, match.admin1, match.country) || query,
      latitude,
      longitude,
    };
  } catch {
    return null;
  }
}

async function resolveWeatherLocationForRequest(input, fetcher) {
  const resolved = resolveStaticWeatherLocation(input);
  if (!resolved.needsLookup) {
    return { location: resolved.location, error: "" };
  }

  const city = resolved.city;
  const location = (await geocodeWithQWeather(city, fetcher)) || (await geocodeWithOpenMeteo(city, fetcher));
  if (location) {
    return { location, error: "" };
  }

  return {
    location: { city, latitude: 0, longitude: 0 },
    error: `暂时无法解析“${city}”的经纬度。请尝试输入城市名、区县名，或直接输入坐标，例如 31.95,118.63。`,
  };
}

function sourceReport(provider, status, message, latency = null) {
  return {
    id: provider.id,
    name: provider.name,
    status,
    message,
    latency,
  };
}

function getEnvValue(...keys) {
  for (const key of keys) {
    if (process.env[key]) return process.env[key];
  }
  return "";
}

function normalizeProviderIds(providerIds) {
  if (!providerIds) return Object.keys(PROVIDERS);
  const ids = Array.isArray(providerIds) ? providerIds : String(providerIds).split(",");
  const normalized = ids.map((id) => String(id).trim().toLowerCase()).filter(Boolean);
  const knownIds = normalized.filter((id) => PROVIDERS[id]);
  return Array.from(new Set(knownIds));
}

function providerConfigHash(provider) {
  const configValues = {
    openmeteo: [process.env.WEATHER_OPEN_METEO_BASE_URL || ""],
    weatherapi: [getEnvValue("WEATHERAPI_KEY"), process.env.WEATHERAPI_BASE_URL || ""],
    qweather: [
      getEnvValue("QWEATHER_API_KEY", "QWEATHER_KEY"),
      getEnvValue("QWEATHER_JWT_TOKEN"),
      getEnvValue("QWEATHER_JWT_KID", "QWEATHER_KEY_ID"),
      getEnvValue("QWEATHER_PROJECT_ID"),
      getEnvValue("QWEATHER_PRIVATE_KEY"),
      process.env.QWEATHER_API_HOST || "",
    ],
    caiyun: [
      getEnvValue("CAIYUN_APP_KEY", "CAIYUN_API_TOKEN", "CAIYUN_TOKEN"),
      getEnvValue("CAIYUN_APP_SECRET"),
      process.env.CAIYUN_API_BASE_URL || "",
    ],
  }[provider.id] || [];

  return crypto.createHash("sha256").update(configValues.join("|")).digest("hex").slice(0, 16);
}

function providerCacheKey(provider, location, unit) {
  return [
    provider.id,
    unit,
    location.latitude.toFixed(4),
    location.longitude.toFixed(4),
    providerConfigHash(provider),
  ].join("|");
}

function cloneProviderResult(result) {
  return JSON.parse(JSON.stringify(result));
}

function clearWeatherProviderRuntimeState() {
  providerCooldownUntil.clear();
  providerSuccessCache.clear();
}

function getShanghaiDateParts(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    const fallback = new Date();
    return getShanghaiDateParts(fallback);
  }
  const parts = new Intl.DateTimeFormat("zh-CN", {
    timeZone: WEATHER_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    weekday: "short",
    hour12: false,
  }).formatToParts(date);
  const value = (type) => parts.find((part) => part.type === type)?.value || "";
  const hour = Number(value("hour"));
  return {
    year: Number(value("year")),
    month: Number(value("month")),
    day: Number(value("day")),
    hour: Number.isFinite(hour) ? hour % 24 : 0,
    weekday: value("weekday"),
  };
}

function normalizeQWeatherHost(host) {
  const rawHost = String(host || "").trim();
  if (!rawHost) return QWEATHER_BASE_URL;
  return /^https?:\/\//i.test(rawHost) ? rawHost : `https://${rawHost}`;
}

function base64Url(input) {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function normalizePemEnvValue(value) {
  const trimmed = String(value || "").trim();
  const unquoted = trimmed.replace(/^(['"])([\s\S]*)\1$/, "$2");
  return unquoted.replace(/\\r\\n/g, "\n").replace(/\\n/g, "\n").replace(/\r\n/g, "\n").trim();
}

function getQWeatherJwtToken() {
  const staticToken = getEnvValue("QWEATHER_JWT_TOKEN");
  if (staticToken) return staticToken;

  const keyId = getEnvValue("QWEATHER_JWT_KID", "QWEATHER_KEY_ID");
  const projectId = getEnvValue("QWEATHER_PROJECT_ID");
  const privateKey = normalizePemEnvValue(getEnvValue("QWEATHER_PRIVATE_KEY"));
  if (!keyId || !projectId || !privateKey) return "";

  const iat = Math.floor(Date.now() / 1000) - 30;
  const exp = iat + 900;
  const header = base64Url(JSON.stringify({ alg: "EdDSA", kid: keyId }));
  const payload = base64Url(JSON.stringify({ sub: projectId, iat, exp }));
  const data = `${header}.${payload}`;
  let signature;
  try {
    signature = crypto.sign(null, Buffer.from(data), privateKey);
  } catch (error) {
    throw new Error(`QWEATHER_PRIVATE_KEY 格式无效，请在 Vercel 填 PRIVATE KEY PEM，不能填 PUBLIC KEY。原始错误：${error instanceof Error ? error.message : String(error)}`);
  }
  return `${data}.${base64Url(signature)}`;
}

function buildOpenMeteoUrl(location, unit) {
  const url = new URL(process.env.WEATHER_OPEN_METEO_BASE_URL || OPEN_METEO_BASE_URL);
  url.searchParams.set("latitude", String(location.latitude));
  url.searchParams.set("longitude", String(location.longitude));
  url.searchParams.set(
    "current",
    "temperature_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m"
  );
  url.searchParams.set("hourly", "temperature_2m,precipitation_probability,wind_speed_10m,weather_code");
  url.searchParams.set(
    "daily",
    "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max"
  );
  url.searchParams.set("timezone", "Asia/Shanghai");
  url.searchParams.set("forecast_days", "7");
  if (unit === "f") {
    url.searchParams.set("temperature_unit", "fahrenheit");
  }
  return url;
}

function buildWeatherApiUrl(location) {
  const url = new URL(process.env.WEATHERAPI_BASE_URL || WEATHERAPI_BASE_URL);
  url.searchParams.set("key", getEnvValue("WEATHERAPI_KEY"));
  url.searchParams.set("q", `${location.latitude},${location.longitude}`);
  url.searchParams.set("days", "7");
  url.searchParams.set("aqi", "no");
  url.searchParams.set("alerts", "no");
  url.searchParams.set("lang", "zh");
  return url;
}

function buildQWeatherUrl(path, location) {
  const url = new URL(path, normalizeQWeatherHost(process.env.QWEATHER_API_HOST));
  if (!getQWeatherJwtToken()) {
    url.searchParams.set("key", getEnvValue("QWEATHER_API_KEY", "QWEATHER_KEY"));
  }
  url.searchParams.set("location", `${location.longitude.toFixed(2)},${location.latitude.toFixed(2)}`);
  url.searchParams.set("lang", "zh");
  url.searchParams.set("unit", "m");
  return url;
}

function buildQWeatherRequestInit() {
  const jwtToken = getQWeatherJwtToken();
  if (!jwtToken) return undefined;
  return {
    headers: {
      Authorization: `Bearer ${jwtToken}`,
    },
  };
}

function buildCaiyunUrl(location) {
  const token = getEnvValue("CAIYUN_APP_KEY", "CAIYUN_API_TOKEN", "CAIYUN_TOKEN");
  const base = process.env.CAIYUN_API_BASE_URL || CAIYUN_BASE_URL;
  const url = new URL(`${base.replace(/\/$/, "")}/${token}/${location.longitude},${location.latitude}/weather`);
  url.searchParams.set("alert", "true");
  url.searchParams.set("dailysteps", "7");
  url.searchParams.set("hourlysteps", "24");
  url.searchParams.set("unit", "metric:v2");
  return url;
}

function encodeCaiyunQueryComponent(input) {
  return encodeURIComponent(String(input))
    .replace(/[!'()*]/g, (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`)
    .replace(/%20/g, "+");
}

function buildCaiyunRequestInit(url) {
  const appKey = getEnvValue("CAIYUN_APP_KEY");
  const appSecret = getEnvValue("CAIYUN_APP_SECRET");
  if (!appKey || !appSecret) return undefined;

  const nonce = crypto.randomUUID();
  const timestamp = String(Math.floor(Date.now() / 1000));
  const sortedQuery = Array.from(url.searchParams.entries())
    .sort(([leftKey], [rightKey]) => leftKey.localeCompare(rightKey))
    .map(([key, value]) => `${encodeCaiyunQueryComponent(key)}=${encodeCaiyunQueryComponent(value)}`)
    .join("&");
  const stringToSign = ["GET", url.pathname, sortedQuery, appKey, nonce, timestamp].join(":");
  const signature = crypto
    .createHmac("sha256", appSecret)
    .update(stringToSign)
    .digest("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");

  return {
    headers: {
      "x-cy-nonce": nonce,
      "x-cy-timestamp": timestamp,
      "x-cy-signature": signature,
    },
  };
}

function weatherCodeText(code) {
  if ([0].includes(code)) return "晴";
  if ([1, 2].includes(code)) return "少云";
  if ([3].includes(code)) return "多云";
  if ([45, 48].includes(code)) return "雾";
  if ([51, 53, 55, 56, 57].includes(code)) return "毛毛雨";
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return code >= 63 ? "中雨" : "小雨";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "雪";
  if ([95, 96, 99].includes(code)) return "雷阵雨";
  return "多云";
}

function textToTone(text) {
  const value = String(text || "");
  if (/晴|sun/i.test(value)) return "sun";
  if (/雨|rain|shower|drizzle|雷/i.test(value)) return "rain";
  return "cloud";
}

function textToWeather(text) {
  const value = String(text || "");
  if (/moderate|中雨/i.test(value)) return "中雨";
  if (/rain|shower|drizzle|小雨|雨/i.test(value)) return "小雨";
  if (/sun|clear|晴/i.test(value)) return "晴";
  if (/overcast|阴/i.test(value)) return "阴";
  if (/cloud|多云/i.test(value)) return "多云";
  return value || "多云";
}

function weatherTone(code) {
  if ([0, 1].includes(code)) return "sun";
  if ([61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code)) return "rain";
  return "cloud";
}

function caiyunSkyconText(skycon) {
  const map = {
    CLEAR_DAY: "晴",
    CLEAR_NIGHT: "晴",
    PARTLY_CLOUDY_DAY: "少云",
    PARTLY_CLOUDY_NIGHT: "少云",
    CLOUDY: "多云",
    LIGHT_HAZE: "轻度雾霾",
    MODERATE_HAZE: "中度雾霾",
    HEAVY_HAZE: "重度雾霾",
    LIGHT_RAIN: "小雨",
    MODERATE_RAIN: "中雨",
    HEAVY_RAIN: "大雨",
    STORM_RAIN: "暴雨",
    FOG: "雾",
    LIGHT_SNOW: "小雪",
    MODERATE_SNOW: "中雪",
    HEAVY_SNOW: "大雪",
    STORM_SNOW: "暴雪",
  };
  return map[skycon] || "多云";
}

function windDirectionText(degrees) {
  if (typeof degrees !== "number" || Number.isNaN(degrees)) return "东南风";
  const directions = ["北风", "东北风", "东风", "东南风", "南风", "西南风", "西风", "西北风"];
  return directions[Math.round(degrees / 45) % 8];
}

function weatherApiWindDirectionText(direction) {
  const map = {
    N: "北风",
    NE: "东北风",
    E: "东风",
    SE: "东南风",
    S: "南风",
    SW: "西南风",
    W: "西风",
    NW: "西北风",
  };
  return map[String(direction || "").toUpperCase()] || "东南风";
}

function parseShanghaiCalendarDate(dateText) {
  const match = String(dateText || "").match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!match) return parseWeatherDate(dateText);
  const [, year, month, day] = match;
  return new Date(Date.UTC(Number(year), Number(month) - 1, Number(day), -8));
}

function formatDateLabel(dateText, index) {
  const date = parseShanghaiCalendarDate(dateText);
  const weekNames = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
  const parts = getShanghaiDateParts(date);
  const weekday = weekNames.includes(parts.weekday) ? parts.weekday : parts.weekday || weekNames[0];
  const dayName = index === 0 ? "今天" : index === 1 ? "明天" : weekday;
  const month = String(parts.month).padStart(2, "0");
  const day = String(parts.day).padStart(2, "0");
  return { name: dayName, date: `${month}/${day} ${weekday}` };
}

function parseWeatherDate(dateText) {
  if (dateText instanceof Date) return dateText;
  if (typeof dateText === "number" && Number.isFinite(dateText)) {
    return new Date(dateText < 10000000000 ? dateText * 1000 : dateText);
  }
  const value = String(dateText || "").replace(" ", "T");
  if (!value) return new Date(Number.NaN);
  if (/[zZ]$|[+-]\d{2}:\d{2}$/.test(value)) {
    return new Date(value);
  }
  return new Date(`${value}+08:00`);
}

function firstPresent(...values) {
  return values.find((value) => value !== undefined && value !== null && value !== "");
}

function normalizeProbabilityPercent(value) {
  const numeric = Number(value ?? 0);
  if (!Number.isFinite(numeric)) return 0;
  const percent = numeric <= 1 ? numeric * 100 : numeric;
  return Math.max(0, Math.min(100, Math.round(percent)));
}

function formatHourLabel(dateText, baseDateText) {
  const date = parseWeatherDate(dateText);
  const hour = Number.isNaN(date.getTime()) ? 0 : getShanghaiDateParts(date).hour;
  return `${String(hour).padStart(2, "0")}时`;
}

function isSameWeatherDay(dateText, baseDateText) {
  const date = parseWeatherDate(dateText);
  const baseDate = parseWeatherDate(baseDateText);
  return (
    !Number.isNaN(date.getTime()) &&
    !Number.isNaN(baseDate.getTime()) &&
    getShanghaiDateParts(date).year === getShanghaiDateParts(baseDate).year &&
    getShanghaiDateParts(date).month === getShanghaiDateParts(baseDate).month &&
    getShanghaiDateParts(date).day === getShanghaiDateParts(baseDate).day
  );
}

function pickHourlySamples(items, limit = 13) {
  if (items.length <= limit) return items;
  return Array.from({ length: limit }, (_, index) => {
    const itemIndex = Math.round((index * (items.length - 1)) / (limit - 1));
    return items[itemIndex];
  });
}

function pickTodayHourlySamples(items, getTime, limit = 13) {
  if (!items.length) return [];
  const baseTime = getTime(items[0]);
  const todayItems = items.filter((item) => isSameWeatherDay(getTime(item), baseTime));
  return pickHourlySamples(todayItems.length ? todayItems : items.slice(0, 24), limit);
}

function createMockDashboardData(options = {}) {
  const location = options.location || resolveWeatherLocation(options.city);
  const now = options.now || new Date();
  const sourceReports = options.sourceReports || [
    sourceReport(PROVIDERS.openmeteo, "failed", "真实接口不可用，使用本地模拟。"),
    sourceReport(PROVIDERS.weatherapi, "missing-key", "未配置 WEATHERAPI_KEY。"),
    sourceReport(PROVIDERS.qweather, "missing-key", "未配置 QWEATHER_JWT_TOKEN / QWEATHER_PRIVATE_KEY 或 QWEATHER_API_KEY。"),
    sourceReport(PROVIDERS.caiyun, "missing-key", "未配置 CAIYUN_APP_KEY 和 CAIYUN_APP_SECRET。"),
  ];

  return {
    mode: "mock",
    provider: "本地模拟",
    city: location.city,
    coordinates: { latitude: location.latitude, longitude: location.longitude },
    updatedAt: now.toISOString(),
    current: {
      temperature: 22,
      feelsLike: 21,
      weatherText: "小雨",
      windSpeed: 18,
      windDirection: "东南风",
    },
    hourly: mockHourly,
    days: mockDays,
    metrics: {
      tempMin: 17,
      tempMax: 24,
      rainMax: 60,
      windMax: 18,
      windDirection: "东南风",
    },
    tips: [
      "提前 2 小时提醒降水，上午和晚间建议携带雨具。",
      "关注风速变化，骑行和露天活动注意防风。",
    ],
    diagnosis: options.diagnosis || [
      "当前使用本地模拟数据，可在网络或接口密钥不可用时保持页面完整。",
      "真实 API 接通后会自动切换为多源天气聚合结果。",
    ],
    sourceReports,
    error: options.error || "",
  };
}

function normalizeOpenMeteo(payload, location, unit, now) {
  const current = payload.current || {};
  const hourly = payload.hourly || {};
  const daily = payload.daily || {};
  const unitSuffix = unit === "f" ? "°F" : "°C";
  const hourlyTimes = Array.isArray(hourly.time) ? hourly.time : [];
  const hourlyPoints = pickTodayHourlySamples(hourlyTimes
    .map((time, index) => ({
      time,
      temp: Number(hourly.temperature_2m?.[index] ?? 0),
      rain: Number(hourly.precipitation_probability?.[index] ?? 0),
      wind: Number(hourly.wind_speed_10m?.[index] ?? 0),
      active: index === 0,
    })), (point) => point.time)
    .map((point) => ({
      ...point,
      time: formatHourLabel(point.time),
    }));

  const days = (daily.time || []).slice(0, 7).map((dateText, index) => {
    const labels = formatDateLabel(dateText, index);
    const code = Number(daily.weather_code?.[index] ?? 3);
    const min = Number(daily.temperature_2m_min?.[index] ?? 0);
    const max = Number(daily.temperature_2m_max?.[index] ?? 0);
    const rain = Number(daily.precipitation_probability_max?.[index] ?? 0);
    return {
      ...labels,
      weather: weatherCodeText(code),
      temp: `${Math.round(min)}~${Math.round(max)}${unitSuffix}`,
      rain: `降水 ${Math.round(rain)}%`,
      score: Math.max(62, 94 - Math.round(rain / 3)),
      tone: weatherTone(code),
    };
  });

  const allTemps = days.flatMap((_, index) => [
    Number(daily.temperature_2m_min?.[index] ?? current.temperature_2m ?? 0),
    Number(daily.temperature_2m_max?.[index] ?? current.temperature_2m ?? 0),
  ]);
  const rainValues = Array.isArray(daily.precipitation_probability_max) ? daily.precipitation_probability_max : [];
  const windValues = Array.isArray(daily.wind_speed_10m_max) ? daily.wind_speed_10m_max : [];
  const rainMax = Math.round(Math.max(0, ...rainValues.map(Number)));
  const windMax = Math.round(Math.max(0, ...windValues.map(Number)));
  const windDirection = windDirectionText(Number(current.wind_direction_10m));

  return {
    mode: "live",
    provider: "Open-Meteo",
    city: location.city,
    coordinates: {
      latitude: Number(payload.latitude ?? location.latitude),
      longitude: Number(payload.longitude ?? location.longitude),
    },
    updatedAt: now.toISOString(),
    current: {
      temperature: Number(current.temperature_2m ?? 0),
      feelsLike: Number(current.apparent_temperature ?? current.temperature_2m ?? 0),
      weatherText: weatherCodeText(Number(current.weather_code ?? 3)),
      windSpeed: Number(current.wind_speed_10m ?? 0),
      windDirection,
    },
    hourly: hourlyPoints.length ? hourlyPoints : mockHourly,
    days: days.length ? days : mockDays,
    metrics: {
      tempMin: Math.round(Math.min(...allTemps)),
      tempMax: Math.round(Math.max(...allTemps)),
      rainMax,
      windMax,
      windDirection,
    },
    tips: [
      rainMax >= 50 ? `未来 7 天最高降水概率 ${rainMax}%，建议保留雨具提醒。` : "未来 7 天降水概率较低，可关闭高频降雨提醒。",
      windMax >= 18 ? `最大风速约 ${windMax} km/h，露天活动注意防风。` : "风速整体平稳，适合通勤和短途出行。",
    ],
    diagnosis: [
      "数据来自 Open-Meteo Forecast API，并已归一化为前端统一结构。",
      `当前坐标 ${Number(payload.latitude ?? location.latitude).toFixed(2)}, ${Number(payload.longitude ?? location.longitude).toFixed(2)}。`,
    ],
    error: "",
  };
}

function normalizeWeatherApi(payload, location, unit, now) {
  const current = payload.current || {};
  const forecastDays = payload.forecast?.forecastday || [];
  const unitSuffix = unit === "f" ? "°F" : "°C";
  const firstHours = forecastDays.flatMap((day) => day.hour || []).slice(0, 24);
  const hourlyPoints = pickTodayHourlySamples(firstHours
    .map((hour, index) => ({
      rawTime: hour.time,
      temp: Number(hour.temp_c ?? hour.temp_f ?? 0),
      rain: Number(hour.chance_of_rain ?? 0),
      wind: Number(hour.wind_kph ?? 0),
      active: index === 0,
    })), (point) => point.rawTime).map((point) => ({
      ...point,
      time: formatHourLabel(point.rawTime),
    }));

  const days = forecastDays.slice(0, 7).map((item, index) => {
    const labels = formatDateLabel(item.date, index);
    const day = item.day || {};
    const rain = Number(day.daily_chance_of_rain ?? 0);
    const weather = textToWeather(day.condition?.text);
    return {
      ...labels,
      weather,
      temp: `${Math.round(Number(day.mintemp_c ?? 0))}~${Math.round(Number(day.maxtemp_c ?? 0))}${unitSuffix}`,
      rain: `降水 ${Math.round(rain)}%`,
      score: Math.max(62, 94 - Math.round(rain / 3)),
      tone: textToTone(weather),
    };
  });

  const tempMins = forecastDays.map((item) => Number(item.day?.mintemp_c ?? current.temp_c ?? 0));
  const tempMaxes = forecastDays.map((item) => Number(item.day?.maxtemp_c ?? current.temp_c ?? 0));
  const rainValues = forecastDays.map((item) => Number(item.day?.daily_chance_of_rain ?? 0));
  const windValues = forecastDays.map((item) => Number(item.day?.maxwind_kph ?? current.wind_kph ?? 0));
  const windDirection = weatherApiWindDirectionText(current.wind_dir);

  return {
    mode: "live",
    provider: "WeatherAPI",
    city: location.city,
    coordinates: { latitude: location.latitude, longitude: location.longitude },
    updatedAt: now.toISOString(),
    current: {
      temperature: Number(current.temp_c ?? current.temp_f ?? 0),
      feelsLike: Number(current.feelslike_c ?? current.feelslike_f ?? current.temp_c ?? 0),
      weatherText: textToWeather(current.condition?.text),
      windSpeed: Number(current.wind_kph ?? 0),
      windDirection,
    },
    hourly: hourlyPoints.length ? hourlyPoints : mockHourly,
    days: days.length ? days : mockDays,
    metrics: {
      tempMin: Math.round(Math.min(...tempMins)),
      tempMax: Math.round(Math.max(...tempMaxes)),
      rainMax: Math.round(Math.max(0, ...rainValues)),
      windMax: Math.round(Math.max(0, ...windValues)),
      windDirection,
    },
    tips: ["WeatherAPI 已接入实时和 7 天预报数据。"],
    diagnosis: ["WeatherAPI forecast.json 已归一化为统一天气结构。"],
    error: "",
  };
}

function normalizeQWeather(payloads, location, unit, now) {
  const nowPayload = payloads.now?.now || {};
  const hourly = payloads.hourly?.hourly || [];
  const daily = payloads.daily?.daily || [];
  const unitSuffix = unit === "f" ? "°F" : "°C";
  const hourlyPoints = pickTodayHourlySamples(hourly
    .map((item, index) => ({
      rawTime: item.fxTime,
      temp: Number(item.temp ?? 0),
      rain: Number(item.pop ?? 0),
      wind: Number(item.windSpeed ?? 0),
      active: index === 0,
    })), (point) => point.rawTime).map((point) => ({
      ...point,
      time: formatHourLabel(point.rawTime),
    }));

  const days = daily.slice(0, 7).map((item, index) => {
    const labels = formatDateLabel(item.fxDate, index);
    const rain = Number(item.precip ?? 0) > 0 ? Math.min(95, Math.round(Number(item.precip) * 30)) : 20;
    const weather = textToWeather(item.textDay || item.textNight);
    return {
      ...labels,
      weather,
      temp: `${Math.round(Number(item.tempMin ?? 0))}~${Math.round(Number(item.tempMax ?? 0))}${unitSuffix}`,
      rain: `降水 ${rain}%`,
      score: Math.max(62, 94 - Math.round(rain / 3)),
      tone: textToTone(weather),
    };
  });

  const tempMins = daily.map((item) => Number(item.tempMin ?? nowPayload.temp ?? 0));
  const tempMaxes = daily.map((item) => Number(item.tempMax ?? nowPayload.temp ?? 0));
  const rainValues = daily.map((item) => (Number(item.precip ?? 0) > 0 ? Math.min(95, Math.round(Number(item.precip) * 30)) : 20));
  const windValues = daily.map((item) => Number(item.windSpeedDay ?? nowPayload.windSpeed ?? 0));

  return {
    mode: "live",
    provider: "和风天气",
    city: location.city,
    coordinates: { latitude: location.latitude, longitude: location.longitude },
    updatedAt: now.toISOString(),
    current: {
      temperature: Number(nowPayload.temp ?? 0),
      feelsLike: Number(nowPayload.feelsLike ?? nowPayload.temp ?? 0),
      weatherText: textToWeather(nowPayload.text),
      windSpeed: Number(nowPayload.windSpeed ?? 0),
      windDirection: nowPayload.windDir || windDirectionText(Number(nowPayload.wind360)),
    },
    hourly: hourlyPoints.length ? hourlyPoints : mockHourly,
    days: days.length ? days : mockDays,
    metrics: {
      tempMin: Math.round(Math.min(...tempMins)),
      tempMax: Math.round(Math.max(...tempMaxes)),
      rainMax: Math.round(Math.max(0, ...rainValues)),
      windMax: Math.round(Math.max(0, ...windValues)),
      windDirection: nowPayload.windDir || windDirectionText(Number(nowPayload.wind360)),
    },
    tips: ["和风天气已接入实况、逐小时和 7 天预报数据。"],
    diagnosis: ["和风天气 v7 weather 接口已归一化为统一天气结构。"],
    error: "",
  };
}

function normalizeCaiyun(payload, location, unit, now) {
  const result = payload.result || {};
  const realtime = result.realtime || {};
  const hourly = result.hourly || {};
  const daily = result.daily || {};
  const unitSuffix = unit === "f" ? "°F" : "°C";
  const temperatureHours = hourly.temperature || [];
  const precipitationHours = hourly.precipitation || [];
  const windHours = hourly.wind || [];
  const hourlyPoints = pickTodayHourlySamples(temperatureHours
    .map((item, index) => ({
      rawTime: firstPresent(item.datetime, precipitationHours[index]?.datetime, windHours[index]?.datetime, payload.server_time, now),
      temp: Number(item.value ?? 0),
      rain: normalizeProbabilityPercent(precipitationHours[index]?.probability),
      wind: Number(windHours[index]?.speed ?? 0),
      active: index === 0,
    })), (point) => point.rawTime).map((point) => ({
      ...point,
      time: formatHourLabel(point.rawTime),
    }));

  const temperatures = daily.temperature || [];
  const precipitations = daily.precipitation || [];
  const winds = daily.wind || [];
  const skycons = daily.skycon || [];
  const days = temperatures.slice(0, 7).map((item, index) => {
    const labels = formatDateLabel(firstPresent(item.date, precipitations[index]?.date, winds[index]?.date, skycons[index]?.date, now), index);
    const rain = normalizeProbabilityPercent(precipitations[index]?.probability);
    const weather = caiyunSkyconText(skycons[index]?.value);
    return {
      ...labels,
      weather,
      temp: `${Math.round(Number(item.min ?? 0))}~${Math.round(Number(item.max ?? 0))}${unitSuffix}`,
      rain: `降水 ${rain}%`,
      score: Math.max(62, 94 - Math.round(rain / 3)),
      tone: textToTone(weather),
    };
  });
  const rainValues = precipitations.map((item) => normalizeProbabilityPercent(item.probability));
  const windValues = winds.map((item) => Number(item.max?.speed ?? item.avg?.speed ?? realtime.wind?.speed ?? 0));
  const windDirection = windDirectionText(Number(realtime.wind?.direction));

  return {
    mode: "live",
    provider: "彩云天气",
    city: location.city,
    coordinates: { latitude: location.latitude, longitude: location.longitude },
    updatedAt: now.toISOString(),
    current: {
      temperature: Number(realtime.temperature ?? 0),
      feelsLike: Number(realtime.apparent_temperature ?? realtime.temperature ?? 0),
      weatherText: caiyunSkyconText(realtime.skycon),
      windSpeed: Number(realtime.wind?.speed ?? 0),
      windDirection,
    },
    hourly: hourlyPoints.length ? hourlyPoints : mockHourly,
    days: days.length ? days : mockDays,
    metrics: {
      tempMin: Math.round(Math.min(...temperatures.map((item) => Number(item.min ?? realtime.temperature ?? 0)))),
      tempMax: Math.round(Math.max(...temperatures.map((item) => Number(item.max ?? realtime.temperature ?? 0)))),
      rainMax: Math.round(Math.max(0, ...rainValues)),
      windMax: Math.round(Math.max(0, ...windValues)),
      windDirection,
    },
    tips: [result.forecast_keypoint || "彩云天气已接入综合天气接口。"],
    diagnosis: ["彩云天气 v2.6 综合接口已归一化为统一天气结构。"],
    error: "",
  };
}

async function readJson(fetcher, url, providerName, init) {
  const response = await fetcher(url, init);
  if (!response.ok) {
    const error = new Error(`${providerName} 请求失败：HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return response.json();
}

async function fetchOpenMeteo(location, unit, fetcher, now) {
  const startedAt = Date.now();
  const payload = await readJson(fetcher, buildOpenMeteoUrl(location, unit), PROVIDERS.openmeteo.name);
  const data = normalizeOpenMeteo(payload, location, unit, now);
  return {
    data,
    report: sourceReport(PROVIDERS.openmeteo, "success", "已接入免密真实天气接口。", Date.now() - startedAt),
  };
}

async function fetchWeatherApi(location, unit, fetcher, now) {
  const key = getEnvValue("WEATHERAPI_KEY");
  if (!key) {
    return { report: sourceReport(PROVIDERS.weatherapi, "missing-key", "未配置 WEATHERAPI_KEY。") };
  }
  const startedAt = Date.now();
  const payload = await readJson(fetcher, buildWeatherApiUrl(location), PROVIDERS.weatherapi.name);
  const data = normalizeWeatherApi(payload, location, unit, now);
  return {
    data,
    report: sourceReport(PROVIDERS.weatherapi, "success", "已接入 forecast.json。", Date.now() - startedAt),
  };
}

async function fetchQWeather(location, unit, fetcher, now) {
  const key = getEnvValue("QWEATHER_API_KEY", "QWEATHER_KEY");
  const jwtToken = getQWeatherJwtToken();
  if (!key && !jwtToken) {
    return { report: sourceReport(PROVIDERS.qweather, "missing-key", "未配置 QWEATHER_JWT_TOKEN / QWEATHER_PRIVATE_KEY 或 QWEATHER_API_KEY。") };
  }
  const startedAt = Date.now();
  const requestInit = buildQWeatherRequestInit();
  const [nowPayload, dailyPayload, hourlyPayload] = await Promise.all([
    readJson(fetcher, buildQWeatherUrl("/v7/weather/now", location), PROVIDERS.qweather.name, requestInit),
    readJson(fetcher, buildQWeatherUrl("/v7/weather/7d", location), PROVIDERS.qweather.name, requestInit),
    readJson(fetcher, buildQWeatherUrl("/v7/weather/24h", location), PROVIDERS.qweather.name, requestInit),
  ]);
  if (nowPayload.code !== "200" || dailyPayload.code !== "200" || hourlyPayload.code !== "200") {
    throw new Error(`和风天气返回异常：${nowPayload.code || dailyPayload.code || hourlyPayload.code}`);
  }
  const data = normalizeQWeather({ now: nowPayload, daily: dailyPayload, hourly: hourlyPayload }, location, unit, now);
  return {
    data,
    report: sourceReport(PROVIDERS.qweather, "success", "已接入 v7 weather now/7d/24h。", Date.now() - startedAt),
  };
}

async function fetchCaiyun(location, unit, fetcher, now) {
  const token = getEnvValue("CAIYUN_APP_KEY", "CAIYUN_API_TOKEN", "CAIYUN_TOKEN");
  const appSecret = getEnvValue("CAIYUN_APP_SECRET");
  if (!token) {
    return { report: sourceReport(PROVIDERS.caiyun, "missing-key", "未配置 CAIYUN_APP_KEY。") };
  }
  if (getEnvValue("CAIYUN_APP_KEY") && !appSecret) {
    return { report: sourceReport(PROVIDERS.caiyun, "missing-key", "未配置 CAIYUN_APP_SECRET。") };
  }
  const startedAt = Date.now();
  const url = buildCaiyunUrl(location);
  const payload = await readJson(fetcher, url, PROVIDERS.caiyun.name, buildCaiyunRequestInit(url));
  if (payload.status && payload.status !== "ok") {
    throw new Error(`彩云天气返回异常：${payload.status}`);
  }
  const data = normalizeCaiyun(payload, location, unit, now);
  return {
    data,
    report: sourceReport(PROVIDERS.caiyun, "success", "已接入 v2.6 综合天气接口。", Date.now() - startedAt),
  };
}

async function settleProvider(provider, loader, options = {}) {
  const nowMs = Date.now();
  const cacheKey = options.cacheKey;
  const cached = cacheKey ? providerSuccessCache.get(cacheKey) : null;
  if (cached && nowMs < cached.expiresAt) {
    const cachedResult = cloneProviderResult(cached.result);
    return {
      ...cachedResult,
      report: {
        ...cachedResult.report,
        message: `${cachedResult.report.message}（短时缓存，避免重复请求）`,
      },
    };
  }

  const cooldownUntil = providerCooldownUntil.get(provider.id) || 0;
  if (nowMs < cooldownUntil) {
    const retryMinutes = Math.max(1, Math.ceil((cooldownUntil - nowMs) / 60000));
    return {
      report: sourceReport(provider, "rate-limited", `请求受限，约 ${retryMinutes} 分钟后自动重试。`),
    };
  }

  try {
    const result = await loader();
    if (cacheKey && result?.data) {
      providerSuccessCache.set(cacheKey, {
        expiresAt: nowMs + PROVIDER_SUCCESS_CACHE_TTL_MS,
        result: cloneProviderResult(result),
      });
    }
    return result;
  } catch (error) {
    if (error && error.status === 429) {
      providerCooldownUntil.set(provider.id, nowMs + PROVIDER_RATE_LIMIT_COOLDOWN_MS);
      return {
        report: sourceReport(provider, "rate-limited", `${provider.name} 请求受限：HTTP 429，已暂停该来源 10 分钟。`),
      };
    }

    return {
      report: sourceReport(provider, "failed", error instanceof Error ? error.message : String(error)),
    };
  }
}

function average(values) {
  const valid = values.filter((value) => Number.isFinite(value));
  if (!valid.length) return 0;
  return Math.round((valid.reduce((sum, value) => sum + value, 0) / valid.length) * 10) / 10;
}

function averageRounded(values) {
  return Math.round(average(values));
}

function mostCommon(values, fallback = "") {
  const counts = new Map();
  for (const value of values.map((item) => String(item || "").trim()).filter(Boolean)) {
    counts.set(value, (counts.get(value) || 0) + 1);
  }
  let winner = fallback;
  let bestCount = 0;
  for (const [value, count] of counts.entries()) {
    if (count > bestCount) {
      winner = value;
      bestCount = count;
    }
  }
  return winner || fallback;
}

function hourSortValue(label) {
  const hour = Number(String(label || "").match(/(\d{1,2})/)?.[1] ?? 0);
  return Number.isFinite(hour) ? hour : 0;
}

function parseTempRange(value) {
  const numbers = String(value || "").match(/-?\d+(?:\.\d+)?/g)?.map(Number) || [];
  return {
    min: Number.isFinite(numbers[0]) ? numbers[0] : 0,
    max: Number.isFinite(numbers[1]) ? numbers[1] : Number.isFinite(numbers[0]) ? numbers[0] : 0,
  };
}

function parseRainPercent(value) {
  const numeric = Number(String(value || "").match(/-?\d+(?:\.\d+)?/)?.[0] ?? 0);
  return Number.isFinite(numeric) ? Math.max(0, Math.min(100, numeric)) : 0;
}

function aggregateHourlyPoints(dataItems, fallbackHourly) {
  const labels = Array.from(new Set(dataItems.flatMap((item) => item.hourly || []).map((point) => point.time).filter(Boolean)))
    .sort((left, right) => hourSortValue(left) - hourSortValue(right));
  if (!labels.length) return fallbackHourly;

  return labels.map((time) => {
    const points = dataItems.flatMap((item) => (item.hourly || []).filter((point) => point.time === time));
    return {
      time,
      temp: average(points.map((point) => Number(point.temp))),
      rain: averageRounded(points.map((point) => Number(point.rain))),
      wind: average(points.map((point) => Number(point.wind))),
      active: points.some((point) => point.active),
    };
  });
}

function aggregateForecastDays(dataItems, fallbackDays, unitSuffix) {
  const maxLength = Math.max(0, ...dataItems.map((item) => (item.days || []).length));
  if (!maxLength) return fallbackDays;

  return Array.from({ length: maxLength }, (_, index) => {
    const days = dataItems.map((item) => item.days?.[index]).filter(Boolean);
    const firstDay = days[0] || fallbackDays[index] || fallbackDays[0];
    const ranges = days.map((day) => parseTempRange(day.temp));
    const rain = averageRounded(days.map((day) => parseRainPercent(day.rain)));
    const weather = mostCommon(days.map((day) => day.weather), firstDay?.weather || "多云");
    return {
      name: firstDay?.name || (index === 0 ? "今天" : `第 ${index + 1} 天`),
      date: firstDay?.date || "",
      weather,
      temp: `${averageRounded(ranges.map((range) => range.min))}~${averageRounded(ranges.map((range) => range.max))}${unitSuffix}`,
      rain: `降水 ${rain}%`,
      score: Math.max(0, Math.min(100, averageRounded(days.map((day) => Number(day.score))))),
      tone: textToTone(weather),
    };
  });
}

function aggregateDashboardData(successes, sourceReports) {
  const base = successes[0].data;
  const dataItems = successes.map((item) => item.data);
  const provider = dataItems.map((item) => item.provider).join(" + ");
  const unitSuffix = String(base.days?.[0]?.temp || "").includes("°F") ? "°F" : "°C";
  const hourly = aggregateHourlyPoints(dataItems, base.hourly);
  const days = aggregateForecastDays(dataItems, base.days, unitSuffix);
  const rainMax = averageRounded(dataItems.map((item) => Number(item.metrics.rainMax)));
  const windMax = averageRounded(dataItems.map((item) => Number(item.metrics.windMax)));
  const tempMin = averageRounded(dataItems.map((item) => Number(item.metrics.tempMin)));
  const tempMax = averageRounded(dataItems.map((item) => Number(item.metrics.tempMax)));
  const successfulNames = sourceReports.filter((report) => report.status === "success").map((report) => report.name);
  const missingNames = sourceReports.filter((report) => report.status === "missing-key").map((report) => report.name);
  const failedNames = sourceReports.filter((report) => report.status === "failed").map((report) => report.name);
  const rateLimitedNames = sourceReports.filter((report) => report.status === "rate-limited").map((report) => report.name);

  return {
    ...base,
    mode: "live",
    provider,
    current: {
      ...base.current,
      temperature: average(dataItems.map((item) => item.current.temperature)),
      feelsLike: average(dataItems.map((item) => item.current.feelsLike)),
      weatherText: mostCommon(dataItems.map((item) => item.current.weatherText), base.current.weatherText),
      windSpeed: average(dataItems.map((item) => item.current.windSpeed)),
      windDirection: mostCommon(dataItems.map((item) => item.current.windDirection), base.current.windDirection),
    },
    hourly,
    days,
    metrics: {
      ...base.metrics,
      tempMin,
      tempMax,
      rainMax,
      windMax,
      windDirection: mostCommon(dataItems.map((item) => item.metrics.windDirection), base.metrics.windDirection),
    },
    tips: [
      `已尝试接入 ${sourceReports.length} 个天气源，成功 ${successfulNames.length} 个。`,
      ...base.tips,
    ],
    diagnosis: [
      `多源聚合成功：${successfulNames.join("、") || "无"}。`,
      missingNames.length ? `未配置密钥：${missingNames.join("、")}。` : "已配置的密钥源均已尝试请求。",
      failedNames.length ? `请求失败：${failedNames.join("、")}。` : "已配置供应商未出现请求失败。",
      rateLimitedNames.length ? `请求受限：${rateLimitedNames.join("、")}，稍后自动重试。` : "当前没有供应商处于限流冷却。",
      ...base.diagnosis,
    ],
    sourceReports,
  };
}

async function attachDeepSeekAdvice(dashboardData, options) {
  try {
    const aiAdvice = await buildDeepSeekWeatherAdvice(dashboardData, {
      fetcher: options.fetcher,
      DEEPSEEK_API_KEY: process.env.DEEPSEEK_API_KEY,
      DEEPSEEK_BASE_URL: process.env.DEEPSEEK_BASE_URL,
      DEEPSEEK_MODEL: process.env.DEEPSEEK_MODEL,
    });

    return aiAdvice ? { ...dashboardData, aiAdvice } : dashboardData;
  } catch (error) {
    return {
      ...dashboardData,
      aiAdvice: {
        source: "fallback",
        summary: "AI 建议暂不可用，已保留本地规则建议。",
        items: [],
        error: error instanceof Error ? error.message : String(error),
        generatedAt: new Date().toISOString(),
      },
    };
  }
}

async function getWeatherDashboardData(options = {}) {
  const unit = options.unit === "f" ? "f" : "c";
  const fetcher = options.fetcher || fetch;
  const now = options.now || new Date();
  const resolvedLocation = await resolveWeatherLocationForRequest(options.city, fetcher);
  const location = resolvedLocation.location;
  if (resolvedLocation.error) {
    return attachDeepSeekAdvice(createMockDashboardData({
      city: location.city,
      location,
      now,
      sourceReports: [],
      diagnosis: [
        resolvedLocation.error,
        "未解析到坐标时不会使用默认区域，避免把其他地址误显示为南京浦口。",
      ],
      error: resolvedLocation.error,
    }), options);
  }

  const providerIds = normalizeProviderIds(options.providers);
  const providerLoaders = {
    openmeteo: () => fetchOpenMeteo(location, unit, fetcher, now),
    weatherapi: () => fetchWeatherApi(location, unit, fetcher, now),
    qweather: () => fetchQWeather(location, unit, fetcher, now),
    caiyun: () => fetchCaiyun(location, unit, fetcher, now),
  };

  const results = await Promise.all(
    providerIds.map((providerId) => {
      const provider = PROVIDERS[providerId];
      return settleProvider(provider, providerLoaders[providerId], {
        cacheKey: providerCacheKey(provider, location, unit),
      });
    })
  );

  const sourceReports = results.map((result) => result.report);
  const successes = results.filter((result) => result.data);

  if (successes.length) {
    return attachDeepSeekAdvice(aggregateDashboardData(successes, sourceReports), options);
  }

  return attachDeepSeekAdvice(createMockDashboardData({
    city: location.city,
    location,
    now,
    sourceReports,
    error: sourceReports.map((report) => report.message).join("；"),
  }), options);
}

module.exports = {
  buildCaiyunUrl,
  buildOpenMeteoGeocodingUrl,
  buildOpenMeteoUrl,
  buildQWeatherGeoUrl,
  buildQWeatherUrl,
  buildWeatherApiUrl,
  clearWeatherProviderRuntimeState,
  createMockDashboardData,
  getWeatherDashboardData,
  normalizeCaiyun,
  normalizeOpenMeteo,
  normalizeQWeather,
  normalizeWeatherApi,
  resolveWeatherLocation,
  resolveWeatherLocationForRequest,
};
