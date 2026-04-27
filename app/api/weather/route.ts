import { NextResponse } from "next/server";
import weatherService from "@/lib/weather-hub/weatherService";

const { getWeatherDashboardData } = weatherService as {
  getWeatherDashboardData: (options: {
    city?: string;
    unit?: string;
    providers?: string[];
    fetcher?: typeof fetch;
    now?: Date;
  }) => Promise<Record<string, unknown>>;
};

export const dynamic = "force-dynamic";

function timeoutFetch(timeoutMs: number): typeof fetch {
  return async (input, init) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(input, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const city = searchParams.get("city") || undefined;
  const unit = searchParams.get("unit") || "c";
  const providers = searchParams
    .get("providers")
    ?.split(",")
    .map((provider) => provider.trim())
    .filter(Boolean);

  const data = await getWeatherDashboardData({
    city,
    unit,
    providers,
    fetcher: timeoutFetch(8000),
  });

  return NextResponse.json({
    ok: true,
    data,
  });
}
