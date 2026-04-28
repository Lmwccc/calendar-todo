import assert from "node:assert/strict";

const service = await import("../lib/weather-hub/weatherService.js");

function makeOpenMeteoPayload() {
  return {
    latitude: 31.95,
    longitude: 118.63,
    current: {
      time: "2026-04-26T18:00",
      temperature_2m: 22,
      apparent_temperature: 21,
      precipitation: 0.2,
      weather_code: 61,
      wind_speed_10m: 18,
      wind_direction_10m: 135,
    },
    hourly: {
      time: Array.from({ length: 26 }, (_, index) => {
        const day = index < 24 ? "27" : "28";
        const hour = String(index % 24).padStart(2, "0");
        return `2026-04-${day}T${hour}:00`;
      }),
      temperature_2m: Array.from({ length: 26 }, (_, index) => 17 + (index % 8)),
      precipitation_probability: Array.from({ length: 26 }, (_, index) => (index * 7) % 90),
      wind_speed_10m: Array.from({ length: 26 }, (_, index) => 8 + (index % 11)),
      weather_code: Array.from({ length: 26 }, () => 61),
    },
    daily: {
      time: Array.from({ length: 7 }, (_, index) => `2026-04-${27 + index}`),
      weather_code: [61, 3, 2, 61, 63, 3, 2],
      temperature_2m_max: [24, 23, 25, 22, 21, 22, 24],
      temperature_2m_min: [17, 16, 15, 18, 17, 16, 15],
      precipitation_probability_max: [60, 30, 10, 60, 70, 30, 20],
      wind_speed_10m_max: [18, 16, 12, 14, 15, 13, 10],
    },
  };
}

function makeWeatherApiPayload() {
  return {
    current: {
      temp_c: 23,
      feelslike_c: 22,
      condition: { text: "Patchy rain nearby" },
      wind_kph: 16,
      wind_dir: "SE",
      precip_mm: 0.3,
    },
    forecast: {
      forecastday: Array.from({ length: 7 }, (_, index) => ({
        date: `2026-04-${27 + index}`,
        day: {
          maxtemp_c: 24 + index,
          mintemp_c: 17,
          daily_chance_of_rain: 50 + index,
          maxwind_kph: 14 + index,
          condition: { text: index % 2 ? "Cloudy" : "Moderate rain" },
        },
        hour: Array.from({ length: 24 }, (_, hour) => ({
          time: `2026-04-${27 + index} ${String(hour).padStart(2, "0")}:00`,
          temp_c: 18 + (hour % 7),
          chance_of_rain: (hour * 5) % 90,
          wind_kph: 8 + (hour % 10),
          condition: { text: hour % 3 ? "Cloudy" : "Rain" },
        })),
      })),
    },
  };
}

function makeQWeatherPayloads() {
  return {
    now: {
      code: "200",
      now: {
        obsTime: "2026-04-27T09:00+08:00",
        temp: "22",
        feelsLike: "21",
        text: "小雨",
        wind360: "135",
        windDir: "东南风",
        windSpeed: "18",
        precip: "0.2",
      },
    },
    daily: {
      code: "200",
      daily: Array.from({ length: 7 }, (_, index) => ({
        fxDate: `2026-04-${27 + index}`,
        textDay: index % 2 ? "多云" : "小雨",
        tempMax: String(24 + index),
        tempMin: "17",
        precip: "1.2",
        windSpeedDay: String(14 + index),
      })),
    },
    hourly: {
      code: "200",
      hourly: Array.from({ length: 24 }, (_, hour) => ({
        fxTime: `2026-04-27T${String(hour).padStart(2, "0")}:00+08:00`,
        temp: String(18 + (hour % 6)),
        pop: String((hour * 6) % 90),
        windSpeed: String(8 + (hour % 10)),
        text: hour % 3 ? "多云" : "小雨",
      })),
    },
  };
}

function makeCaiyunPayload() {
  return {
    status: "ok",
    location: [31.95, 118.63],
    server_time: 1777251600,
    result: {
      forecast_keypoint: "未来两小时有小雨，出门记得带伞",
      realtime: {
        temperature: 22,
        apparent_temperature: 21,
        skycon: "LIGHT_RAIN",
        wind: { speed: 18, direction: 135 },
      },
      hourly: {
        temperature: Array.from({ length: 24 }, (_, hour) => ({
          datetime: `2026-04-27T${String(hour).padStart(2, "0")}:00+08:00`,
          value: 18 + (hour % 8),
        })),
        precipitation: Array.from({ length: 24 }, (_, hour) => ({
          datetime: `2026-04-27T${String(hour).padStart(2, "0")}:00+08:00`,
          probability: (hour * 4) % 90,
        })),
        wind: Array.from({ length: 24 }, (_, hour) => ({
          datetime: `2026-04-27T${String(hour).padStart(2, "0")}:00+08:00`,
          speed: 8 + (hour % 12),
          direction: 135,
        })),
      },
      daily: {
        skycon: Array.from({ length: 7 }, (_, index) => ({
          date: `2026-04-${27 + index}`,
          value: index % 2 ? "CLOUDY" : "LIGHT_RAIN",
        })),
        temperature: Array.from({ length: 7 }, (_, index) => ({
          date: `2026-04-${27 + index}`,
          min: 17,
          max: 24 + index,
        })),
        precipitation: Array.from({ length: 7 }, (_, index) => ({
          date: `2026-04-${27 + index}`,
          probability: 0.35 + index / 20,
        })),
        wind: Array.from({ length: 7 }, (_, index) => ({
          date: `2026-04-${27 + index}`,
          max: { speed: 14 + index, direction: 135 },
        })),
      },
    },
  };
}

async function testLiveNormalization() {
  service.clearWeatherProviderRuntimeState?.();
  const calls = [];
  const fetcher = async (url, init = {}) => {
    calls.push(String(url));
    return {
      ok: true,
      status: 200,
      json: async () => makeOpenMeteoPayload(),
    };
  };

  const result = await service.getWeatherDashboardData({
    city: "31.95,118.63",
    unit: "c",
    fetcher,
    now: new Date("2026-04-27T01:00:00.000Z"),
  });

  assert.equal(result.mode, "live");
  assert.equal(result.provider, "Open-Meteo");
  assert.equal(result.city, "31.95,118.63");
  assert.match(calls[0], /api\.open-meteo\.com\/v1\/forecast/);
  assert.match(calls[0], /current=temperature_2m/);
  assert.match(calls[0], /hourly=temperature_2m/);
  assert.match(calls[0], /daily=weather_code/);
  assert.equal(result.current.temperature, 22);
  assert.equal(result.updatedAt, "2026-04-27T01:00:00.000Z");
  assert.equal(result.current.weatherText, "小雨");
  assert.equal(result.hourly.length, 13);
  assert.equal(result.hourly[0].time, "00时");
  assert.ok(result.hourly.every((point) => !point.time.includes("明天")));
  assert.ok(result.hourly.every((point) => /^([01]\d|2[0-3])时$/.test(point.time)));
  assert.equal(result.days.length, 7);
  assert.equal(result.metrics.rainMax, 70);
  assert.ok(result.tips.some((tip) => tip.includes("降水")));
  assert.ok(result.sourceReports.some((report) => report.id === "openmeteo" && report.status === "success"));
}

async function testHourlyLabelsAreShanghaiTimezoneStable() {
  service.clearWeatherProviderRuntimeState?.();
  const originalTimezone = process.env.TZ;
  process.env.TZ = "America/New_York";

  try {
    const result = await service.getWeatherDashboardData({
      city: "31.95,118.63",
      unit: "c",
      providers: ["openmeteo"],
      fetcher: async () => ({
        ok: true,
        status: 200,
        json: async () => makeOpenMeteoPayload(),
      }),
      now: new Date("2026-04-27T01:00:00.000Z"),
    });

    assert.equal(result.hourly[0].time, "00时");
    assert.equal(result.days[0].date, "04/27 周一");
    assert.ok(result.hourly.every((point) => /^([01]\d|2[0-3])时$/.test(point.time)));
  } finally {
    if (originalTimezone === undefined) {
      delete process.env.TZ;
    } else {
      process.env.TZ = originalTimezone;
    }
  }
}

async function testFallbackOnFailure() {
  service.clearWeatherProviderRuntimeState?.();
  const result = await service.getWeatherDashboardData({
    city: "南京市浦口区",
    unit: "c",
    fetcher: async () => {
      throw new Error("network down");
    },
    now: new Date("2026-04-27T01:00:00.000Z"),
  });

  assert.equal(result.mode, "mock");
  assert.equal(result.provider, "本地模拟");
  assert.equal(result.city, "南京市浦口区");
  assert.equal(result.current.temperature, 22);
  assert.equal(result.hourly.length, 13);
  assert.match(result.error, /network down/);
}

async function testAllConfiguredProvidersAreAttempted() {
  service.clearWeatherProviderRuntimeState?.();
  const originalEnv = {
    WEATHERAPI_KEY: process.env.WEATHERAPI_KEY,
    QWEATHER_API_KEY: process.env.QWEATHER_API_KEY,
    CAIYUN_API_TOKEN: process.env.CAIYUN_API_TOKEN,
    CAIYUN_APP_KEY: process.env.CAIYUN_APP_KEY,
    CAIYUN_APP_SECRET: process.env.CAIYUN_APP_SECRET,
  };
  process.env.WEATHERAPI_KEY = "weatherapi-test-key";
  process.env.QWEATHER_API_KEY = "qweather-test-key";
  delete process.env.CAIYUN_API_TOKEN;
  process.env.CAIYUN_APP_KEY = "caiyun-test-app-key";
  process.env.CAIYUN_APP_SECRET = "caiyun-test-app-secret";

  const qweatherPayloads = makeQWeatherPayloads();
  const calls = [];
  const fetcher = async (url, init = {}) => {
    const href = String(url);
    calls.push(href);
    if (href.includes("weatherapi.com")) return { ok: true, status: 200, json: async () => makeWeatherApiPayload() };
    if (href.includes("devapi.qweather.com/v7/weather/now")) return { ok: true, status: 200, json: async () => qweatherPayloads.now };
    if (href.includes("devapi.qweather.com/v7/weather/7d")) return { ok: true, status: 200, json: async () => qweatherPayloads.daily };
    if (href.includes("devapi.qweather.com/v7/weather/24h")) return { ok: true, status: 200, json: async () => qweatherPayloads.hourly };
    if (href.includes("caiyunapp.com")) {
      const signature = init.headers?.["x-cy-signature"];
      assert.match(href, /\/v2\.6\/caiyun-test-app-key\//);
      assert.ok(signature, "Expected Caiyun signed requests to include x-cy-signature.");
      return { ok: true, status: 200, json: async () => makeCaiyunPayload() };
    }
    return { ok: true, status: 200, json: async () => makeOpenMeteoPayload() };
  };

  try {
    const result = await service.getWeatherDashboardData({
      city: "31.95,118.63",
      unit: "c",
      fetcher,
      now: new Date("2026-04-27T01:00:00.000Z"),
    });

    assert.equal(result.mode, "live");
    assert.equal(result.updatedAt, "2026-04-27T01:00:00.000Z");
    assert.match(result.provider, /Open-Meteo/);
    assert.match(result.provider, /WeatherAPI/);
    assert.match(result.provider, /和风天气/);
    assert.match(result.provider, /彩云天气/);
    assert.ok(calls.some((url) => url.includes("api.weatherapi.com/v1/forecast.json")));
    assert.ok(calls.some((url) => url.includes("devapi.qweather.com/v7/weather/now")));
    assert.ok(calls.some((url) => url.includes("api.caiyunapp.com/v2.6")));
    assert.equal(result.sourceReports.filter((report) => report.status === "success").length, 4);
    assert.equal(result.current.temperature, 22.3);
    assert.equal(result.hourly[0].time, "00时");
    assert.equal(result.hourly[0].temp, 17.8);
    assert.equal(result.days[0].rain, "降水 45%");
    assert.equal(result.metrics.rainMax, 57);
    assert.ok(result.diagnosis.some((item) => item.includes("多源")));
  } finally {
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

async function testQWeatherJwtUsesAuthorizationHeaderAndApiHost() {
  service.clearWeatherProviderRuntimeState?.();
  const originalEnv = {
    QWEATHER_API_KEY: process.env.QWEATHER_API_KEY,
    QWEATHER_KEY: process.env.QWEATHER_KEY,
    QWEATHER_JWT_TOKEN: process.env.QWEATHER_JWT_TOKEN,
    QWEATHER_API_HOST: process.env.QWEATHER_API_HOST,
  };
  delete process.env.QWEATHER_API_KEY;
  delete process.env.QWEATHER_KEY;
  process.env.QWEATHER_JWT_TOKEN = "jwt-test-token";
  process.env.QWEATHER_API_HOST = "https://abc123.qweatherapi.com";

  const qweatherPayloads = makeQWeatherPayloads();
  const calls = [];
  const fetcher = async (url, init = {}) => {
    const href = String(url);
    calls.push({ href, auth: init.headers?.Authorization });
    if (href.includes("/v7/weather/now")) return { ok: true, status: 200, json: async () => qweatherPayloads.now };
    if (href.includes("/v7/weather/7d")) return { ok: true, status: 200, json: async () => qweatherPayloads.daily };
    if (href.includes("/v7/weather/24h")) return { ok: true, status: 200, json: async () => qweatherPayloads.hourly };
    return { ok: true, status: 200, json: async () => makeOpenMeteoPayload() };
  };

  try {
    const result = await service.getWeatherDashboardData({
      city: "31.95,118.63",
      unit: "c",
      fetcher,
      now: new Date("2026-04-27T01:00:00.000Z"),
    });

    const qweatherCalls = calls.filter((call) => call.href.includes("qweatherapi.com"));
    assert.equal(qweatherCalls.length, 3);
    assert.ok(qweatherCalls.every((call) => call.auth === "Bearer jwt-test-token"));
    assert.ok(qweatherCalls.every((call) => !call.href.includes("key=")));
    assert.equal(result.sourceReports.find((report) => report.id === "qweather").status, "success");
  } finally {
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

async function testQWeatherPrivateKeyAcceptsVercelEscapedPem() {
  service.clearWeatherProviderRuntimeState?.();
  const { generateKeyPairSync } = await import("node:crypto");
  const originalEnv = {
    QWEATHER_API_KEY: process.env.QWEATHER_API_KEY,
    QWEATHER_KEY: process.env.QWEATHER_KEY,
    QWEATHER_JWT_TOKEN: process.env.QWEATHER_JWT_TOKEN,
    QWEATHER_JWT_KID: process.env.QWEATHER_JWT_KID,
    QWEATHER_PROJECT_ID: process.env.QWEATHER_PROJECT_ID,
    QWEATHER_PRIVATE_KEY: process.env.QWEATHER_PRIVATE_KEY,
    QWEATHER_API_HOST: process.env.QWEATHER_API_HOST,
  };
  const { privateKey } = generateKeyPairSync("ed25519");
  const privatePem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
  delete process.env.QWEATHER_API_KEY;
  delete process.env.QWEATHER_KEY;
  delete process.env.QWEATHER_JWT_TOKEN;
  process.env.QWEATHER_JWT_KID = "test-kid";
  process.env.QWEATHER_PROJECT_ID = "test-project";
  process.env.QWEATHER_PRIVATE_KEY = `"${privatePem.replace(/\n/g, "\\n")}"`;
  process.env.QWEATHER_API_HOST = "https://abc123.qweatherapi.com";

  const qweatherPayloads = makeQWeatherPayloads();
  const authHeaders = [];
  const fetcher = async (url, init = {}) => {
    const href = String(url);
    if (href.includes("qweatherapi.com")) {
      authHeaders.push(init.headers?.Authorization);
      if (href.includes("/v7/weather/now")) return { ok: true, status: 200, json: async () => qweatherPayloads.now };
      if (href.includes("/v7/weather/7d")) return { ok: true, status: 200, json: async () => qweatherPayloads.daily };
      if (href.includes("/v7/weather/24h")) return { ok: true, status: 200, json: async () => qweatherPayloads.hourly };
    }
    return { ok: true, status: 200, json: async () => makeOpenMeteoPayload() };
  };

  try {
    const result = await service.getWeatherDashboardData({
      city: "31.95,118.63",
      unit: "c",
      providers: ["qweather"],
      fetcher,
      now: new Date("2026-04-27T01:00:00.000Z"),
    });

    assert.equal(result.sourceReports[0].status, "success");
    assert.equal(authHeaders.length, 3);
    assert.ok(authHeaders.every((header) => /^Bearer [^.]+\.[^.]+\.[^.]+$/.test(header)));
  } finally {
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

async function testMissingProviderKeysAreReported() {
  service.clearWeatherProviderRuntimeState?.();
  const originalEnv = {
    WEATHERAPI_KEY: process.env.WEATHERAPI_KEY,
    QWEATHER_API_KEY: process.env.QWEATHER_API_KEY,
    CAIYUN_API_TOKEN: process.env.CAIYUN_API_TOKEN,
    CAIYUN_APP_KEY: process.env.CAIYUN_APP_KEY,
    CAIYUN_APP_SECRET: process.env.CAIYUN_APP_SECRET,
  };
  delete process.env.WEATHERAPI_KEY;
  delete process.env.QWEATHER_API_KEY;
  delete process.env.CAIYUN_API_TOKEN;
  delete process.env.CAIYUN_APP_KEY;
  delete process.env.CAIYUN_APP_SECRET;

  try {
    const result = await service.getWeatherDashboardData({
      city: "南京市浦口区",
      unit: "c",
      fetcher: async () => ({ ok: true, status: 200, json: async () => makeOpenMeteoPayload() }),
      now: new Date("2026-04-27T01:00:00.000Z"),
    });

    assert.equal(result.sourceReports.find((report) => report.id === "weatherapi").status, "missing-key");
    assert.equal(result.sourceReports.find((report) => report.id === "qweather").status, "missing-key");
    assert.equal(result.sourceReports.find((report) => report.id === "caiyun").status, "missing-key");
  } finally {
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

async function testCaiyunRateLimitIsCooledDown() {
  service.clearWeatherProviderRuntimeState?.();
  const originalEnv = {
    CAIYUN_API_TOKEN: process.env.CAIYUN_API_TOKEN,
    CAIYUN_APP_KEY: process.env.CAIYUN_APP_KEY,
    CAIYUN_APP_SECRET: process.env.CAIYUN_APP_SECRET,
  };
  delete process.env.CAIYUN_API_TOKEN;
  process.env.CAIYUN_APP_KEY = "caiyun-rate-limit-key";
  process.env.CAIYUN_APP_SECRET = "caiyun-rate-limit-secret";

  let caiyunCalls = 0;
  const fetcher = async (url) => {
    const href = String(url);
    if (href.includes("caiyunapp.com")) {
      caiyunCalls += 1;
      return { ok: false, status: 429, json: async () => ({ status: "rate_limited" }) };
    }
    return { ok: true, status: 200, json: async () => makeOpenMeteoPayload() };
  };

  try {
    const first = await service.getWeatherDashboardData({
      city: "31.95,118.63",
      unit: "c",
      fetcher,
      now: new Date("2026-04-27T01:00:00.000Z"),
    });
    const second = await service.getWeatherDashboardData({
      city: "31.95,118.63",
      unit: "c",
      fetcher,
      now: new Date("2026-04-27T01:01:00.000Z"),
    });

    assert.equal(first.sourceReports.find((report) => report.id === "caiyun").status, "rate-limited");
    assert.equal(second.sourceReports.find((report) => report.id === "caiyun").status, "rate-limited");
    assert.equal(caiyunCalls, 1);
  } finally {
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

async function testProviderSelectionLimitsRequests() {
  service.clearWeatherProviderRuntimeState?.();
  const originalEnv = {
    CAIYUN_API_TOKEN: process.env.CAIYUN_API_TOKEN,
    CAIYUN_APP_KEY: process.env.CAIYUN_APP_KEY,
    CAIYUN_APP_SECRET: process.env.CAIYUN_APP_SECRET,
  };
  delete process.env.CAIYUN_API_TOKEN;
  process.env.CAIYUN_APP_KEY = "caiyun-selected-key";
  process.env.CAIYUN_APP_SECRET = "caiyun-selected-secret";

  const calls = [];
  const fetcher = async (url) => {
    const href = String(url);
    calls.push(href);
    if (href.includes("caiyunapp.com")) {
      return { ok: true, status: 200, json: async () => makeCaiyunPayload() };
    }
    throw new Error(`Unexpected provider request: ${href}`);
  };

  try {
    const result = await service.getWeatherDashboardData({
      city: "31.95,118.63",
      unit: "c",
      providers: ["caiyun"],
      fetcher,
      now: new Date("2026-04-27T01:00:00.000Z"),
    });

    assert.equal(calls.length, 1);
    assert.ok(calls[0].includes("api.caiyunapp.com/v2.6"));
    assert.equal(result.sourceReports.length, 1);
    assert.equal(result.sourceReports[0].id, "caiyun");
    assert.equal(result.sourceReports[0].status, "success");
  } finally {
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

async function testExplicitEmptyProviderSelectionDisablesProviderRequests() {
  service.clearWeatherProviderRuntimeState?.();
  let calls = 0;
  const result = await service.getWeatherDashboardData({
    city: "31.95,118.63",
    unit: "c",
    providers: [],
    fetcher: async () => {
      calls += 1;
      return { ok: true, status: 200, json: async () => makeOpenMeteoPayload() };
    },
    now: new Date("2026-04-27T01:00:00.000Z"),
  });

  assert.equal(calls, 0);
  assert.equal(result.mode, "mock");
  assert.equal(result.sourceReports.length, 0);
}

async function testSuccessfulProviderResultIsCachedBriefly() {
  service.clearWeatherProviderRuntimeState?.();
  const originalEnv = {
    CAIYUN_API_TOKEN: process.env.CAIYUN_API_TOKEN,
    CAIYUN_APP_KEY: process.env.CAIYUN_APP_KEY,
    CAIYUN_APP_SECRET: process.env.CAIYUN_APP_SECRET,
  };
  delete process.env.CAIYUN_API_TOKEN;
  process.env.CAIYUN_APP_KEY = "caiyun-cache-key";
  process.env.CAIYUN_APP_SECRET = "caiyun-cache-secret";

  let caiyunCalls = 0;
  const fetcher = async (url) => {
    const href = String(url);
    if (href.includes("caiyunapp.com")) {
      caiyunCalls += 1;
      return { ok: true, status: 200, json: async () => makeCaiyunPayload() };
    }
    throw new Error(`Unexpected provider request: ${href}`);
  };

  try {
    const first = await service.getWeatherDashboardData({
      city: "31.95,118.63",
      unit: "c",
      providers: ["caiyun"],
      fetcher,
      now: new Date("2026-04-27T01:00:00.000Z"),
    });
    const second = await service.getWeatherDashboardData({
      city: "31.95,118.63",
      unit: "c",
      providers: ["caiyun"],
      fetcher,
      now: new Date("2026-04-27T01:01:00.000Z"),
    });

    assert.equal(first.sourceReports[0].status, "success");
    assert.equal(second.sourceReports[0].status, "success");
    assert.match(second.sourceReports[0].message, /短时缓存/);
    assert.equal(caiyunCalls, 1);
  } finally {
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

async function testCaiyunMissingTimeFieldsDoNotFailNormalization() {
  service.clearWeatherProviderRuntimeState?.();
  const originalEnv = {
    CAIYUN_API_TOKEN: process.env.CAIYUN_API_TOKEN,
    CAIYUN_APP_KEY: process.env.CAIYUN_APP_KEY,
    CAIYUN_APP_SECRET: process.env.CAIYUN_APP_SECRET,
  };
  delete process.env.CAIYUN_API_TOKEN;
  process.env.CAIYUN_APP_KEY = "caiyun-missing-time-key";
  process.env.CAIYUN_APP_SECRET = "caiyun-missing-time-secret";

  const payload = makeCaiyunPayload();
  payload.result.hourly.temperature = payload.result.hourly.temperature.map(({ value }) => ({ value }));
  payload.result.daily.temperature = payload.result.daily.temperature.map(({ min, max }) => ({ min, max }));

  try {
    const result = await service.getWeatherDashboardData({
      city: "31.95,118.63",
      unit: "c",
      providers: ["caiyun"],
      fetcher: async () => ({ ok: true, status: 200, json: async () => payload }),
      now: new Date("2026-04-27T01:00:00.000Z"),
    });

    assert.equal(result.mode, "live");
    assert.equal(result.sourceReports[0].status, "success");
    assert.ok(result.hourly.every((point) => /^([01]\d|2[0-3])时$/.test(point.time)));
    assert.equal(result.days[0].date, "04/27 周一");
  } finally {
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

async function testCaiyunProbabilityNormalizationAcceptsPercentOrRatio() {
  service.clearWeatherProviderRuntimeState?.();
  const originalEnv = {
    CAIYUN_API_TOKEN: process.env.CAIYUN_API_TOKEN,
    CAIYUN_APP_KEY: process.env.CAIYUN_APP_KEY,
    CAIYUN_APP_SECRET: process.env.CAIYUN_APP_SECRET,
  };
  delete process.env.CAIYUN_API_TOKEN;
  process.env.CAIYUN_APP_KEY = "caiyun-probability-key";
  process.env.CAIYUN_APP_SECRET = "caiyun-probability-secret";

  const payload = makeCaiyunPayload();
  payload.result.hourly.precipitation[0].probability = 60;
  payload.result.hourly.precipitation[1].probability = 0.6;
  payload.result.daily.precipitation[0].probability = 60;
  payload.result.daily.precipitation[1].probability = 0.6;

  try {
    const result = await service.getWeatherDashboardData({
      city: "31.95,118.63",
      unit: "c",
      providers: ["caiyun"],
      fetcher: async () => ({ ok: true, status: 200, json: async () => payload }),
      now: new Date("2026-04-27T01:00:00.000Z"),
    });

    assert.equal(result.sourceReports[0].status, "success");
    assert.equal(result.hourly[0].rain, 60);
    assert.equal(result.days[0].rain, "降水 60%");
    assert.equal(result.days[1].rain, "降水 60%");
    assert.ok(result.metrics.rainMax <= 100);
  } finally {
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

async function testUnknownLocationUsesGeocodingBeforeForecastRequest() {
  service.clearWeatherProviderRuntimeState?.();
  const originalEnv = {
    QWEATHER_API_KEY: process.env.QWEATHER_API_KEY,
    QWEATHER_KEY: process.env.QWEATHER_KEY,
    QWEATHER_JWT_TOKEN: process.env.QWEATHER_JWT_TOKEN,
    QWEATHER_JWT_KID: process.env.QWEATHER_JWT_KID,
    QWEATHER_KEY_ID: process.env.QWEATHER_KEY_ID,
    QWEATHER_PROJECT_ID: process.env.QWEATHER_PROJECT_ID,
    QWEATHER_PRIVATE_KEY: process.env.QWEATHER_PRIVATE_KEY,
  };
  for (const key of Object.keys(originalEnv)) {
    delete process.env[key];
  }

  const calls = [];
  const fetcher = async (url) => {
    const href = String(url);
    calls.push(href);
    if (href.includes("geocoding-api.open-meteo.com")) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          results: [{ name: "杭州", admin1: "浙江省", country: "中国", latitude: 30.25, longitude: 120.16 }],
        }),
      };
    }
    if (href.includes("api.open-meteo.com/v1/forecast")) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ ...makeOpenMeteoPayload(), latitude: 30.25, longitude: 120.16 }),
      };
    }
    throw new Error(`Unexpected request: ${href}`);
  };

  try {
    const result = await service.getWeatherDashboardData({
      city: "杭州",
      unit: "c",
      providers: ["openmeteo"],
      fetcher,
      now: new Date("2026-04-27T01:00:00.000Z"),
    });

    assert.equal(result.mode, "live");
    assert.equal(result.city, "杭州 · 浙江省 · 中国");
    assert.deepEqual(result.coordinates, { latitude: 30.25, longitude: 120.16 });
    assert.ok(calls[0].includes("geocoding-api.open-meteo.com"));
    assert.ok(calls[1].includes("latitude=30.25"));
    assert.ok(calls[1].includes("longitude=120.16"));
  } finally {
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

async function testGeocodedLocationKeepsCoordinatesWhenProvidersFail() {
  service.clearWeatherProviderRuntimeState?.();
  const originalEnv = {
    QWEATHER_API_KEY: process.env.QWEATHER_API_KEY,
    QWEATHER_KEY: process.env.QWEATHER_KEY,
    QWEATHER_JWT_TOKEN: process.env.QWEATHER_JWT_TOKEN,
    QWEATHER_JWT_KID: process.env.QWEATHER_JWT_KID,
    QWEATHER_KEY_ID: process.env.QWEATHER_KEY_ID,
    QWEATHER_PROJECT_ID: process.env.QWEATHER_PROJECT_ID,
    QWEATHER_PRIVATE_KEY: process.env.QWEATHER_PRIVATE_KEY,
  };
  for (const key of Object.keys(originalEnv)) {
    delete process.env[key];
  }

  const fetcher = async (url) => {
    const href = String(url);
    if (href.includes("geocoding-api.open-meteo.com")) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          results: [{ name: "苏州", admin1: "江苏省", country: "中国", latitude: 31.3, longitude: 120.62 }],
        }),
      };
    }
    throw new Error("weather network down");
  };

  try {
    const result = await service.getWeatherDashboardData({
      city: "苏州",
      unit: "c",
      providers: ["openmeteo"],
      fetcher,
      now: new Date("2026-04-27T01:00:00.000Z"),
    });

    assert.equal(result.mode, "mock");
    assert.equal(result.city, "苏州 · 江苏省 · 中国");
    assert.deepEqual(result.coordinates, { latitude: 31.3, longitude: 120.62 });
    assert.match(result.error, /weather network down/);
  } finally {
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

async function testUnknownLocationDoesNotSilentlyFallbackToDefaultCoordinates() {
  service.clearWeatherProviderRuntimeState?.();
  const originalEnv = {
    QWEATHER_API_KEY: process.env.QWEATHER_API_KEY,
    QWEATHER_KEY: process.env.QWEATHER_KEY,
    QWEATHER_JWT_TOKEN: process.env.QWEATHER_JWT_TOKEN,
    QWEATHER_JWT_KID: process.env.QWEATHER_JWT_KID,
    QWEATHER_KEY_ID: process.env.QWEATHER_KEY_ID,
    QWEATHER_PROJECT_ID: process.env.QWEATHER_PROJECT_ID,
    QWEATHER_PRIVATE_KEY: process.env.QWEATHER_PRIVATE_KEY,
  };
  for (const key of Object.keys(originalEnv)) {
    delete process.env[key];
  }

  const calls = [];
  const fetcher = async (url) => {
    const href = String(url);
    calls.push(href);
    if (href.includes("geocoding-api.open-meteo.com")) {
      return { ok: true, status: 200, json: async () => ({ results: [] }) };
    }
    throw new Error(`Provider should not be requested without coordinates: ${href}`);
  };

  try {
    const result = await service.getWeatherDashboardData({
      city: "完全不存在的地址",
      unit: "c",
      providers: ["openmeteo"],
      fetcher,
      now: new Date("2026-04-27T01:00:00.000Z"),
    });

    assert.equal(calls.length, 1);
    assert.equal(result.mode, "mock");
    assert.equal(result.city, "完全不存在的地址");
    assert.deepEqual(result.coordinates, { latitude: 0, longitude: 0 });
    assert.equal(result.sourceReports.length, 0);
    assert.match(result.error, /无法解析/);
  } finally {
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

function testLocationParsing() {
  assert.deepEqual(service.resolveWeatherLocation("31.95,118.63"), {
    city: "31.95,118.63",
    latitude: 31.95,
    longitude: 118.63,
  });
  assert.deepEqual(service.resolveWeatherLocation("南京市浦口区"), {
    city: "南京市浦口区",
    latitude: 31.95,
    longitude: 118.63,
  });
}

await testLiveNormalization();
await testHourlyLabelsAreShanghaiTimezoneStable();
await testFallbackOnFailure();
await testAllConfiguredProvidersAreAttempted();
await testQWeatherJwtUsesAuthorizationHeaderAndApiHost();
await testQWeatherPrivateKeyAcceptsVercelEscapedPem();
await testMissingProviderKeysAreReported();
await testCaiyunRateLimitIsCooledDown();
await testProviderSelectionLimitsRequests();
await testExplicitEmptyProviderSelectionDisablesProviderRequests();
await testSuccessfulProviderResultIsCachedBriefly();
await testCaiyunMissingTimeFieldsDoNotFailNormalization();
await testCaiyunProbabilityNormalizationAcceptsPercentOrRatio();
await testUnknownLocationUsesGeocodingBeforeForecastRequest();
await testGeocodedLocationKeepsCoordinatesWhenProvidersFail();
await testUnknownLocationDoesNotSilentlyFallbackToDefaultCoordinates();
testLocationParsing();

console.log("Weather API verification passed.");
