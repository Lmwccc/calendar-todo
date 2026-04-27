import React, { useMemo, useState } from "react";

function Icon({ name, size = 20, className = "" }) {
  const icons = {
    rain: "🌧️",
    cloudSun: "🌥️",
    sun: "☀️",
    drops: "💧",
    gauge: "◴",
    home: "⌂",
    info: "ⓘ",
    menu: "☰",
    refresh: "↻",
    settings: "⚙",
    star: "☆",
    wind: "〰",
    zap: "⚡",
    pin: "⌖",
    database: "◎",
    close: "×",
    plus: "+",
    key: "🔑",
    bell: "🔔",
    shield: "🛡️",
    chart: "▣",
    check: "✓",
    warn: "!",
    code: "</>",
  };

  return (
    <span
      className={`inline-flex items-center justify-center ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.9, lineHeight: 1 }}
    >
      {icons[name] || "•"}
    </span>
  );
}

const sources = [
  { name: "ECMWF IFS", tag: "内置模型", status: "成功", color: "#34d399", icon: "🌐", desc: ["今天: 小雨转晴 18~23°C", "降水: 50%（11–13时）"], by: "© ECMWF", enabled: true, apiKey: "系统内置", latency: "240ms" },
  { name: "NOAA GFS", tag: "内置模型", status: "分歧较大", color: "#fbbf24", icon: "🌊", desc: ["今天: 多云 17~22°C", "降水: 70%（11–14时，18–21时）"], by: "NOAA", enabled: true, apiKey: "系统内置", latency: "310ms" },
  { name: "CMA GRAPES", tag: "内置模型", status: "成功", color: "#34d399", icon: "🇨🇳", desc: ["今天: 小雨 18~24°C", "降水: 40%（12–14时）"], by: "中国气象局", enabled: true, apiKey: "系统内置", latency: "220ms" },
  { name: "WeatherAPI", tag: "扩展 API", status: "未配置", color: "#fbbf24", icon: "🟠", desc: ["请前往 设置→来源管理 中配置 API Key"], by: "weatherapi.com", enabled: false, apiKey: "未配置", latency: "--" },
  { name: "和风天气", tag: "扩展 API", status: "未配置", color: "#fbbf24", icon: "🌤️", desc: ["请前往 设置→来源管理 中配置 API Key"], by: "qweather.com", enabled: false, apiKey: "未配置", latency: "--" },
  { name: "彩云天气", tag: "扩展 API", status: "成功", color: "#34d399", icon: "🌈", desc: ["今天: 小雨 18~23°C", "降水: 45%（11–13时）"], by: "caiyun.com", enabled: true, apiKey: "ck_****_9a21", latency: "180ms" },
  { name: "墨迹天气", tag: "商业接入", status: "待接入", color: "#94a3b8", icon: "🔴", desc: ["预计 Q3 接入，敬请期待"], by: "moji.com", enabled: false, apiKey: "待接入", latency: "--" },
];

const days = [
  ["今天", "05/16 周四", "小雨", "17~24°C", "降水 60%", 82, "rain"],
  ["明天", "05/17 周五", "阴转多云", "16~23°C", "降水 30%", 88, "cloudSun"],
  ["周六", "05/18 周六", "多云", "15~25°C", "降水 10%", 90, "sun"],
  ["周日", "05/19 周日", "小雨", "18~22°C", "降水 60%", 78, "rain"],
  ["周一", "05/20 周一", "中雨", "17~21°C", "降水 70%", 70, "rain"],
  ["周二", "05/21 周二", "阴", "16~22°C", "降水 30%", 85, "cloudSun"],
  ["周三", "05/22 周三", "多云", "15~24°C", "降水 20%", 88, "cloudSun"],
];

const hourly = [
  { t: "00时", temp: 18, rain: 10, icon: "rain" },
  { t: "02时", temp: 17, rain: 10, icon: "rain" },
  { t: "04时", temp: 16.5, rain: 20, icon: "rain" },
  { t: "06时", temp: 18, rain: 30, icon: "rain" },
  { t: "07时", temp: 21, rain: 40, icon: "rain", active: true },
  { t: "08时", temp: 21.5, rain: 60, icon: "rain" },
  { t: "10时", temp: 21, rain: 70, icon: "rain" },
  { t: "12时", temp: 24, rain: 50, icon: "rain" },
  { t: "14时", temp: 21, rain: 30, icon: "cloudSun" },
  { t: "16时", temp: 20, rain: 20, icon: "cloudSun" },
  { t: "18时", temp: 19, rain: 20, icon: "cloudSun" },
  { t: "20时", temp: 17, rain: 30, icon: "cloudSun" },
  { t: "22时", temp: 18, rain: 40, icon: "cloudSun" },
];

const navItems = [
  { key: "overview", label: "概览", icon: "gauge" },
  { key: "sources", label: "来源管理", icon: "database" },
  { key: "settings", label: "设置", icon: "settings" },
  { key: "about", label: "关于", icon: "info" },
];

function PageHeader({ title, subtitle, right }) {
  return (
    <div className="flex items-center justify-between min-w-[1080px]">
      <div>
        <h1 className="text-2xl font-bold text-white">{title}</h1>
        <p className="mt-1 text-sm text-slate-400">{subtitle}</p>
      </div>
      <div className="flex items-center gap-3">{right}</div>
    </div>
  );
}

function Sidebar({ section, onNavigate, onBackToCalendar }) {
  return (
    <aside className="w-[150px] shrink-0 bg-[#0f1a25] border-r border-white/10 min-h-screen flex flex-col justify-between text-slate-300">
      <div>
        <div className="h-20 flex items-center gap-3 px-5 border-b border-white/10">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-400 via-violet-500 to-emerald-400" />
          <div>
            <div className="font-bold text-white tracking-wide">多源天气聚合</div>
            <div className="text-[10px] text-slate-500">v1.0.0</div>
          </div>
        </div>

        <nav className="p-2 space-y-1">
          {navItems.map((item) => {
            const active = section === item.key;
            return (
              <button
                key={item.key}
                onClick={() => onNavigate(item.key)}
                className={active
                  ? "w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-sky-500/15 text-sky-200 border-l-4 border-sky-400"
                  : "w-full flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-white/5 text-slate-400"}
              >
                <Icon name={item.icon} size={17} /> {item.label}
              </button>
            );
          })}

          <div className="pt-5">
            <button onClick={onBackToCalendar} className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300">
              <Icon name="home" size={17} /> 返回日历
            </button>
          </div>
        </nav>
      </div>

      <div className="p-5 text-xs text-slate-400 space-y-2">
        <div className="flex items-center justify-between">
          <span>自动刷新</span>
          <span className="w-9 h-5 rounded-full bg-emerald-500 relative"><span className="absolute right-0.5 top-0.5 w-4 h-4 rounded-full bg-white" /></span>
        </div>
        <div>30 分钟</div>
        <div>上次刷新<br /><span className="text-slate-300">07:45</span></div>
      </div>
    </aside>
  );
}

function StatCard() {
  return (
    <div className="rounded-xl bg-[#172432] border border-white/10 p-5 shadow-xl shadow-black/10">
      <div className="text-lg font-semibold text-white">南京市浦口区</div>
      <div className="text-sm text-slate-400">31.95°N, 118.63°E</div>
      <div className="mt-4 flex items-center justify-between">
        <div className="text-7xl font-semibold tracking-tight text-white">22<span className="text-2xl align-top">°C</span></div>
        <div className="text-center">
          <Icon name="rain" className="mx-auto text-sky-300" size={58} />
          <div className="mt-1 text-white">小雨</div>
          <div className="text-sm text-slate-400">体感 21°C</div>
        </div>
      </div>
      <div className="mt-3 text-sm text-slate-400">综合更新时间：07:45</div>
    </div>
  );
}

function ScoreCard() {
  return (
    <div className="rounded-xl bg-[#172432] border border-white/10 p-5">
      <div className="text-lg font-semibold text-white">一致性评分</div>
      <div className="mt-4 flex items-center gap-8">
        <div className="relative w-24 h-24 rounded-full grid place-items-center" style={{ background: "conic-gradient(#87d96b 0 82%, #2a3948 82% 100%)" }}>
          <div className="w-16 h-16 rounded-full bg-[#172432] grid place-items-center text-white font-bold leading-tight">82<br /><span className="text-[10px] font-normal text-slate-400">/100</span></div>
        </div>
        <div>
          <div className="text-2xl font-bold text-lime-300">较一致</div>
          <div className="mt-2 text-slate-400">可信度：<span className="text-lime-300">高</span></div>
        </div>
      </div>
    </div>
  );
}

function TipsCard() {
  return (
    <div className="rounded-xl bg-[#172432] border border-white/10 p-5">
      <div className="text-lg font-semibold text-white">今日重点提示</div>
      <div className="mt-4 space-y-3 text-sm text-slate-300">
        <div className="flex justify-between"><span>◎ 降水重点时段</span><span><b className="badge">11–13时</b> <b className="badge">18–20时</b></span></div>
        <div className="flex justify-between"><span>◎ 最高气温</span><span className="text-orange-300">24°C</span></div>
        <div className="flex justify-between"><span>◎ 最低气温</span><span className="text-sky-300">17°C</span></div>
        <div className="flex justify-between"><span>◎ 最大风速</span><span>18 km/h ↑</span></div>
        <div className="flex justify-between"><span>↗ 风向</span><span>东南风</span></div>
      </div>
      <div className="mt-5 rounded-lg bg-amber-400/10 text-amber-300 px-3 py-2 text-sm">建议：上午携带雨具，晚间降水概率较高 ⓘ</div>
    </div>
  );
}

function DiagnosisCard() {
  return (
    <div className="rounded-xl bg-[#172432] border border-white/10 p-5 min-h-[250px]">
      <div className="text-lg font-semibold text-white">关键诊断</div>
      <ul className="mt-4 text-sm text-slate-400 space-y-2 list-disc pl-4">
        <li>主要分歧来源：NOAA GFS（降水偏多）</li>
        <li>降水分歧：中等（变异系数 0.38）</li>
        <li>温度分歧：较小（变异系数 0.12）</li>
        <li>风速分歧：中等（变异系数 0.31）</li>
      </ul>
    </div>
  );
}

function ChartCard() {
  const points = useMemo(() => hourly.map((h, i) => `${(i / (hourly.length - 1)) * 100},${100 - (h.temp - 14) * 7}`), []);

  return (
    <div className="rounded-xl bg-[#172432] border border-white/10 p-4 shadow-2xl shadow-black/10">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-xl font-semibold text-white">今日逐小时预报 <span className="text-sm text-slate-400">（综合）</span></h2>
        <div className="flex items-center gap-4 text-xs text-slate-400">
          <label className="flex items-center gap-2"><span className="w-4 h-4 rounded bg-sky-500 grid place-items-center text-white">✓</span>显示置信区间</label>
          <label className="flex items-center gap-2"><span className="w-4 h-4 rounded border border-slate-600" />显示次要坐标</label>
          <span>⛶</span>
        </div>
      </div>

      <div className="mt-4 rounded-xl bg-[#13202c] border border-white/5 p-4">
        <div className="flex rounded-xl bg-[#1b2a39] p-1 w-fit mb-6">
          <button className="px-10 py-2 rounded-lg bg-sky-500 text-white font-semibold">温度</button>
          <button className="px-10 py-2 rounded-lg text-slate-400">降水</button>
          <button className="px-10 py-2 rounded-lg text-slate-400">风速</button>
        </div>

        <div className="h-80 relative overflow-hidden">
          <div className="absolute inset-0 grid grid-rows-6 text-xs text-slate-500">
            {[30, 25, 20, 15, 10].map((n) => <div key={n} className="border-t border-dashed border-white/10"><span>{n}</span></div>)}
          </div>
          <svg className="absolute left-10 right-0 top-8 h-44 w-[calc(100%-60px)] overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
            <polyline points={points.join(" ")} fill="none" stroke="#79aefa" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <polyline points={points.map((p) => { const parts = p.split(",").map(Number); return `${parts[0]},${parts[1] + 8}`; }).join(" ")} fill="none" stroke="#567092" strokeWidth="1.4" strokeDasharray="2 2" />
            <polyline points={points.map((p) => { const parts = p.split(",").map(Number); return `${parts[0]},${parts[1] - 8}`; }).join(" ")} fill="none" stroke="#567092" strokeWidth="1.4" strokeDasharray="2 2" />
            <line x1="33" x2="33" y1="0" y2="100" stroke="#3b82f6" strokeDasharray="2 2" />
          </svg>
          <div className="absolute left-10 right-0 bottom-0 grid gap-2" style={{ gridTemplateColumns: "repeat(13, minmax(0, 1fr))" }}>
            {hourly.map((h) => (
              <div key={h.t} className="text-center text-xs text-slate-400">
                <div className={h.active ? "mx-auto mb-2 rounded bg-blue-500 px-1 text-white w-fit" : "mb-2"}>{h.t}</div>
                <Icon name={h.icon} className="mx-auto text-slate-300" size={28} />
                <div className="mt-2 text-sky-300">{h.rain}%</div>
                <div className="mt-1 mx-auto bg-sky-400/80 rounded-t w-7" style={{ height: `${Math.max(8, h.rain / 2)}px` }} />
              </div>
            ))}
          </div>
          <div className="absolute left-10 top-14 text-sm text-white">17°C</div>
          <div className="absolute left-[58%] top-4 text-sm text-white">24°C</div>
          <div className="absolute right-4 top-20 text-sm text-white">18°C</div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-4 gap-3 rounded-xl bg-[#13202c] border border-white/5 p-4">
        <Metric title="温度" value="17 ~ 24°C" sub="温差 7°C" icon={<Icon name="gauge" size={28} />} />
        <Metric title="降水" value="60%" sub="最大概率 13时" icon={<Icon name="drops" size={28} />} />
        <Metric title="风速" value="18 km/h" sub="最大风速 15时" icon={<Icon name="wind" size={28} />} />
        <Metric title="风向" value="东南风" sub="" icon={<div className="w-14 h-14 rounded-full border border-white/10 grid place-items-center">↘</div>} />
      </div>
    </div>
  );
}

function Metric({ title, value, sub, icon }) {
  return (
    <div className="border-r border-white/10 last:border-none px-3 flex items-center justify-between">
      <div>
        <div className="text-slate-400 text-sm">{title}</div>
        <div className="text-2xl text-white font-semibold mt-1">{value}</div>
        <div className="text-xs text-slate-500 mt-1">{sub}</div>
      </div>
      <div className="text-slate-500">{icon}</div>
    </div>
  );
}

function SevenDays() {
  return (
    <div className="rounded-xl bg-[#172432] border border-white/10 p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-white">未来 7 天综合预报</h2>
        <span className="text-sm text-slate-400">一致性评分说明 ?</span>
      </div>
      <div className="grid grid-cols-7 gap-3">
        {days.map(([d, date, weather, temp, rain, score, iconName]) => (
          <div key={date} className="rounded-lg bg-[#1b2a39] border border-white/10 p-3 text-center text-slate-300">
            <div className="font-semibold text-white">{d}</div>
            <div className="text-xs text-slate-400 mt-1">{date}</div>
            <Icon name={iconName} className="mx-auto mt-3 text-slate-200" size={34} />
            <div className="mt-2 text-sm">{weather}</div>
            <div className="font-semibold text-white">{temp}</div>
            <div className="text-xs text-slate-400">{rain}</div>
            <div className={score < 75 ? "mx-auto mt-2 w-fit rounded-full border border-amber-400 text-amber-300 px-2 text-xs" : "mx-auto mt-2 w-fit rounded-full border border-emerald-400 text-emerald-300 px-2 text-xs"}>{score}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SourcePanel({ onAddSource }) {
  return (
    <aside className="w-[330px] shrink-0 rounded-xl bg-[#172432] border border-white/10 p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-white">来源状态 <span className="text-xs text-slate-500">?</span></h2>
      </div>
      <div className="space-y-3">
        {sources.map((s) => (
          <div key={s.name} className="rounded-lg bg-[#1d2b3a] border border-white/10 p-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-white font-semibold min-w-0">
                <span>{s.icon}</span>
                <span className="truncate">{s.name}</span>
                <span className="text-[10px] rounded bg-white/10 text-slate-300 px-2 py-0.5 shrink-0">{s.tag}</span>
              </div>
              <div className="text-sm font-bold shrink-0" style={{ color: s.color }}>{s.status}</div>
            </div>
            <div className="mt-2 text-sm text-slate-400">
              {s.desc.map((line) => <div key={line}>{line}</div>)}
            </div>
            <div className="text-right text-xs text-slate-500 mt-1">{s.by}</div>
          </div>
        ))}
      </div>
      <button onClick={onAddSource} className="mt-4 w-full rounded-lg bg-[#243546] border border-white/10 py-3 text-slate-300 hover:bg-[#2b4055]">＋ 添加更多来源</button>
    </aside>
  );
}

function OverviewPage({ onAddSource }) {
  return (
    <>
      <div className="flex items-center justify-between min-w-[1280px]">
        <div className="flex items-center gap-3">
          <div className="relative w-[420px]">
            <Icon name="pin" className="absolute left-4 top-3 text-slate-400" size={18} />
            <input defaultValue="南京 浦口" className="w-full bg-[#1a2836] border border-white/10 rounded-lg py-3 pl-11 pr-10 outline-none text-white" />
            <Icon name="close" className="absolute right-3 top-3 text-slate-400" size={18} />
          </div>
          <button className="px-6 py-3 rounded-lg bg-[#1b2a39] border border-white/10 flex items-center gap-2"><Icon name="refresh" size={18} />刷新数据</button>
          <button className="px-6 py-3 rounded-lg bg-[#1b2a39] border border-white/10 flex items-center gap-2 text-amber-300"><Icon name="star" size={18} />设为默认区域</button>
        </div>
        <div className="flex items-center gap-6 text-sm text-slate-400">
          <span>数据更新时间：2024-05-16 07:45</span>
          <span className="w-3 h-3 rounded-full bg-emerald-400 shadow-lg shadow-emerald-400/50" />
          <Icon name="settings" size={18} />
          <Icon name="menu" size={20} />
        </div>
      </div>

      <div className="text-xs text-slate-500 pl-2 min-w-[1280px]">示例： <span className="chip">南京 浦口</span> <span className="chip">南京市浦口区</span> <span className="chip">31.43,118.63</span></div>
      <div className="grid gap-5 min-w-[1280px]" style={{ gridTemplateColumns: "290px minmax(620px, 1fr) 330px" }}>
        <div className="space-y-3"><StatCard /><ScoreCard /><TipsCard /><DiagnosisCard /></div>
        <div className="space-y-5"><ChartCard /><SevenDays /></div>
        <SourcePanel onAddSource={onAddSource} />
      </div>
      <div className="text-center text-slate-500 text-sm pb-3 min-w-[1280px]">☁️ 多源比较 · 综合判断 · 理性决策</div>
    </>
  );
}

function SourcesPage({ onAddSource }) {
  return (
    <div className="space-y-5 min-w-[1080px]">
      <PageHeader
        title="来源管理"
        subtitle="管理模型源、扩展 API、商业天气服务，以及每个来源的状态、权重和密钥。"
        right={<button onClick={onAddSource} className="rounded-lg bg-sky-500 px-5 py-3 text-white font-semibold hover:bg-sky-400"><Icon name="plus" size={18} /> 添加更多来源</button>}
      />

      <div className="grid grid-cols-4 gap-4">
        <MiniStat label="启用来源" value="4" sub="共 7 个来源" />
        <MiniStat label="平均延迟" value="238ms" sub="近 30 分钟" />
        <MiniStat label="异常来源" value="2" sub="需配置 API Key" />
        <MiniStat label="聚合权重" value="自动" sub="一致性优先" />
      </div>

      <div className="rounded-xl bg-[#172432] border border-white/10 overflow-hidden">
        <div className="grid grid-cols-[1.4fr_0.8fr_0.8fr_0.8fr_1fr] px-5 py-3 text-xs uppercase tracking-wider text-slate-500 border-b border-white/10">
          <span>来源</span><span>状态</span><span>API Key</span><span>延迟</span><span>操作</span>
        </div>
        {sources.map((s) => (
          <div key={s.name} className="grid grid-cols-[1.4fr_0.8fr_0.8fr_0.8fr_1fr] items-center px-5 py-4 border-b border-white/5 last:border-none">
            <div className="flex items-center gap-3">
              <span className="text-2xl">{s.icon}</span>
              <div>
                <div className="font-semibold text-white">{s.name}</div>
                <div className="text-xs text-slate-500">{s.tag} · {s.by}</div>
              </div>
            </div>
            <div><span className="rounded-full px-3 py-1 text-xs font-semibold" style={{ color: s.color, background: `${s.color}22` }}>{s.status}</span></div>
            <div className="text-sm text-slate-300">{s.apiKey}</div>
            <div className="text-sm text-slate-400">{s.latency}</div>
            <div className="flex gap-2">
              <button className="rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-sm text-slate-300 hover:bg-white/10">测试</button>
              <button className="rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-sm text-slate-300 hover:bg-white/10">编辑</button>
              <button className={s.enabled ? "rounded-lg bg-emerald-400/10 text-emerald-300 px-3 py-2 text-sm" : "rounded-lg bg-slate-500/10 text-slate-400 px-3 py-2 text-sm"}>{s.enabled ? "已启用" : "未启用"}</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SettingsPage() {
  return (
    <div className="space-y-5 min-w-[1080px]">
      <PageHeader title="设置" subtitle="配置天气聚合策略、刷新频率、默认城市、通知和界面显示。" />

      <div className="grid grid-cols-2 gap-5">
        <SettingCard title="基础设置" icon="settings">
          <FormRow label="默认区域"><input defaultValue="南京市浦口区" className="input" /></FormRow>
          <FormRow label="刷新频率"><select className="input"><option>每 30 分钟</option><option>每 15 分钟</option><option>每 1 小时</option></select></FormRow>
          <FormRow label="温度单位"><select className="input"><option>摄氏度 °C</option><option>华氏度 °F</option></select></FormRow>
          <ToggleRow label="启动时自动刷新" checked />
        </SettingCard>

        <SettingCard title="聚合策略" icon="chart">
          <FormRow label="综合算法"><select className="input"><option>一致性优先</option><option>权重平均</option><option>保守预警</option></select></FormRow>
          <FormRow label="低可信阈值"><input defaultValue="70" className="input" /></FormRow>
          <ToggleRow label="显示置信区间" checked />
          <ToggleRow label="分歧较大时高亮提醒" checked />
        </SettingCard>

        <SettingCard title="通知提醒" icon="bell">
          <ToggleRow label="降雨提醒" checked />
          <ToggleRow label="高温 / 低温提醒" />
          <ToggleRow label="大风提醒" checked />
          <FormRow label="提前提醒"><select className="input"><option>提前 2 小时</option><option>提前 1 小时</option><option>提前 30 分钟</option></select></FormRow>
        </SettingCard>

        <SettingCard title="隐私与缓存" icon="shield">
          <FormRow label="缓存保留"><select className="input"><option>7 天</option><option>30 天</option><option>不保留</option></select></FormRow>
          <ToggleRow label="仅保存模糊位置" checked />
          <ToggleRow label="允许导出诊断日志" />
          <button className="mt-3 rounded-lg bg-red-500/10 border border-red-400/20 text-red-300 px-4 py-2 text-sm">清空本地缓存</button>
        </SettingCard>
      </div>

      <div className="flex justify-end gap-3">
        <button className="rounded-lg bg-white/5 border border-white/10 px-5 py-3 text-slate-300">恢复默认</button>
        <button className="rounded-lg bg-sky-500 px-5 py-3 text-white font-semibold">保存设置</button>
      </div>
    </div>
  );
}

function AboutPage() {
  return (
    <div className="space-y-5 min-w-[1080px]">
      <PageHeader title="关于" subtitle="多源天气聚合用于比较不同天气来源，输出更稳健的综合判断。" />

      <div className="grid grid-cols-[1.2fr_0.8fr] gap-5">
        <div className="rounded-xl bg-[#172432] border border-white/10 p-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-sky-400 via-violet-500 to-emerald-400" />
            <div>
              <h2 className="text-2xl font-bold text-white">多源天气聚合</h2>
              <p className="text-slate-400">版本 v1.0.0 · Prototype UI</p>
            </div>
          </div>
          <p className="mt-6 leading-8 text-slate-300">
            本页面复刻了天气聚合面板的主要视觉风格，并补充了来源管理、设置、关于、添加来源等二级页面。它可以作为 Calendar 左侧天气入口的独立模块，也可以拆分为路由页面集成到现有项目中。
          </p>
          <div className="mt-6 grid grid-cols-3 gap-4">
            <Feature icon="database" title="多来源比较" text="支持模型、API、商业源统一管理。" />
            <Feature icon="chart" title="一致性评分" text="对温度、降水、风速进行分歧诊断。" />
            <Feature icon="bell" title="场景提醒" text="聚合后输出更明确的出行建议。" />
          </div>
        </div>

        <div className="rounded-xl bg-[#172432] border border-white/10 p-6">
          <h3 className="text-xl font-semibold text-white">开发信息</h3>
          <div className="mt-4 space-y-3 text-sm">
            <InfoLine label="前端框架" value="React + Tailwind" />
            <InfoLine label="外部依赖" value="无图标 CDN 依赖" />
            <InfoLine label="页面状态" value="本地 useState 模拟路由" />
            <InfoLine label="当前城市" value="南京市浦口区" />
            <InfoLine label="更新时间" value="2024-05-16 07:45" />
          </div>
          <div className="mt-6 rounded-xl bg-sky-400/10 border border-sky-300/20 p-4 text-sm text-sky-200">
            下一步可以把这些页面拆成 React Router 路由，并把来源配置接入真实后端 API。
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-[#172432] border border-white/10 p-6">
        <h3 className="text-xl font-semibold text-white">更新日志</h3>
        <div className="mt-4 space-y-4 text-sm text-slate-300">
          <Timeline date="v1.0.0" text="完成天气概览页面、二级页面、添加来源流程与 Calendar 入口联动。" />
          <Timeline date="v0.9.0" text="完成天气卡片、逐小时折线图、未来 7 天预报与来源状态侧栏。" />
          <Timeline date="v0.8.0" text="移除外部图标依赖，避免预览环境 CDN 拉取失败。" />
        </div>
      </div>
    </div>
  );
}

function AddSourcePage({ onBack }) {
  const [type, setType] = useState("api");

  return (
    <div className="space-y-5 min-w-[1080px]">
      <PageHeader
        title="添加更多来源"
        subtitle="创建新的天气数据来源，并设置来源类型、API Key、权重和刷新策略。"
        right={<button onClick={onBack} className="rounded-lg bg-white/5 border border-white/10 px-5 py-3 text-slate-300 hover:bg-white/10">返回来源管理</button>}
      />

      <div className="grid grid-cols-[0.8fr_1.2fr] gap-5">
        <div className="rounded-xl bg-[#172432] border border-white/10 p-5">
          <h2 className="text-xl font-semibold text-white">选择来源类型</h2>
          <div className="mt-4 space-y-3">
            <SourceType active={type === "api"} icon="key" title="扩展 API" text="适合 WeatherAPI、和风天气、彩云天气等 API 服务。" onClick={() => setType("api")} />
            <SourceType active={type === "model"} icon="database" title="模型数据源" text="适合 ECMWF、GFS、GRAPES 等模型数据。" onClick={() => setType("model")} />
            <SourceType active={type === "business"} icon="shield" title="商业接入" text="适合墨迹天气、企业合同源或私有天气服务。" onClick={() => setType("business")} />
          </div>
        </div>

        <div className="rounded-xl bg-[#172432] border border-white/10 p-5">
          <h2 className="text-xl font-semibold text-white">来源配置</h2>
          <div className="mt-5 grid grid-cols-2 gap-4">
            <FormRow label="来源名称"><input className="input" defaultValue={type === "api" ? "新天气 API" : type === "model" ? "新模型源" : "商业天气源"} /></FormRow>
            <FormRow label="来源标识"><input className="input" defaultValue="custom_weather_source" /></FormRow>
            <FormRow label="服务商"><input className="input" placeholder="例如 qweather.com" /></FormRow>
            <FormRow label="来源权重"><input className="input" defaultValue="1.0" /></FormRow>
            <FormRow label="API Key"><input className="input" placeholder="请输入 API Key / Token" /></FormRow>
            <FormRow label="刷新频率"><select className="input"><option>每 30 分钟</option><option>每 15 分钟</option><option>每 1 小时</option></select></FormRow>
          </div>

          <div className="mt-5">
            <label className="block text-sm text-slate-400 mb-2">接口地址</label>
            <input className="input w-full" placeholder="https://api.example.com/v1/weather" />
          </div>

          <div className="mt-5 rounded-xl bg-[#13202c] border border-white/10 p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-semibold text-white">连接测试</div>
                <div className="text-sm text-slate-500 mt-1">保存前建议先验证接口连通性与返回格式。</div>
              </div>
              <button className="rounded-lg bg-emerald-500/15 border border-emerald-400/20 text-emerald-300 px-4 py-2">测试连接</button>
            </div>
          </div>

          <div className="mt-6 flex justify-end gap-3">
            <button onClick={onBack} className="rounded-lg bg-white/5 border border-white/10 px-5 py-3 text-slate-300">取消</button>
            <button className="rounded-lg bg-sky-500 px-5 py-3 text-white font-semibold">保存来源</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function MiniStat({ label, value, sub }) {
  return (
    <div className="rounded-xl bg-[#172432] border border-white/10 p-5">
      <div className="text-sm text-slate-400">{label}</div>
      <div className="mt-2 text-3xl font-bold text-white">{value}</div>
      <div className="mt-1 text-xs text-slate-500">{sub}</div>
    </div>
  );
}

function SettingCard({ title, icon, children }) {
  return (
    <div className="rounded-xl bg-[#172432] border border-white/10 p-5">
      <div className="flex items-center gap-3 mb-5">
        <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-300 grid place-items-center"><Icon name={icon} size={20} /></div>
        <h2 className="text-xl font-semibold text-white">{title}</h2>
      </div>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

function FormRow({ label, children }) {
  return (
    <label className="block">
      <span className="block text-sm text-slate-400 mb-2">{label}</span>
      {children}
    </label>
  );
}

function ToggleRow({ label, checked = false }) {
  return (
    <div className="flex items-center justify-between rounded-lg bg-[#13202c] border border-white/5 px-4 py-3">
      <span className="text-sm text-slate-300">{label}</span>
      <span className={checked ? "w-10 h-5 rounded-full bg-emerald-500 relative" : "w-10 h-5 rounded-full bg-slate-600 relative"}>
        <span className={checked ? "absolute right-0.5 top-0.5 w-4 h-4 rounded-full bg-white" : "absolute left-0.5 top-0.5 w-4 h-4 rounded-full bg-white"} />
      </span>
    </div>
  );
}

function Feature({ icon, title, text }) {
  return (
    <div className="rounded-xl bg-[#13202c] border border-white/10 p-4">
      <Icon name={icon} className="text-sky-300" size={26} />
      <div className="mt-3 font-semibold text-white">{title}</div>
      <div className="mt-1 text-sm text-slate-400">{text}</div>
    </div>
  );
}

function InfoLine({ label, value }) {
  return (
    <div className="flex items-center justify-between border-b border-white/5 pb-3">
      <span className="text-slate-500">{label}</span>
      <span className="text-slate-200">{value}</span>
    </div>
  );
}

function Timeline({ date, text }) {
  return (
    <div className="flex gap-4">
      <div className="w-20 text-sky-300 font-semibold">{date}</div>
      <div className="flex-1 border-l border-white/10 pl-4">{text}</div>
    </div>
  );
}

function SourceType({ active, icon, title, text, onClick }) {
  return (
    <button onClick={onClick} className={active ? "w-full text-left rounded-xl bg-sky-500/15 border border-sky-400/40 p-4" : "w-full text-left rounded-xl bg-[#13202c] border border-white/10 p-4 hover:bg-white/5"}>
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-white/10 grid place-items-center"><Icon name={icon} size={20} /></div>
        <div>
          <div className="font-semibold text-white">{title}</div>
          <div className="text-sm text-slate-400 mt-1">{text}</div>
        </div>
      </div>
    </button>
  );
}

function WeatherPage({ onBackToCalendar }) {
  const [section, setSection] = useState("overview");

  return (
    <div className="min-h-screen bg-[#0d1822] text-slate-200 flex font-sans">
      <Sidebar section={section} onNavigate={setSection} onBackToCalendar={onBackToCalendar} />
      <main className="flex-1 p-5 space-y-5 overflow-x-auto">
        {section === "overview" && <OverviewPage onAddSource={() => setSection("add-source")} />}
        {section === "sources" && <SourcesPage onAddSource={() => setSection("add-source")} />}
        {section === "settings" && <SettingsPage />}
        {section === "about" && <AboutPage />}
        {section === "add-source" && <AddSourcePage onBack={() => setSection("sources")} />}
      </main>
      <style>{`
        .badge{background:#1d4f8d55;color:#93c5fd;border-radius:4px;padding:2px 7px;margin-left:3px;font-weight:600}
        .chip{background:#243546;border-radius:999px;padding:4px 14px;margin-right:8px;color:#94a3b8}
        .input{background:#13202c;border:1px solid rgba(255,255,255,.10);border-radius:10px;padding:12px 14px;color:white;outline:none;width:100%}
        .input::placeholder{color:#64748b}
      `}</style>
    </div>
  );
}

function CalendarShell({ onOpenWeather }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#eef5ff] to-[#e8f1fb] p-8 flex gap-8 text-[#111a33]">
      <aside className="w-32 bg-white/70 rounded-3xl p-4 flex flex-col items-center gap-8 shadow-sm">
        <div className="w-16 h-16 rounded-full bg-[#071226] text-white grid place-items-center text-2xl font-bold">记</div>
        <div className="text-center"><b>Calendar</b><br /><span className="tracking-[0.3em] text-slate-400">TODO</span></div>
        <button className="w-full h-20 rounded-3xl bg-[#071226] text-white flex flex-col items-center justify-center gap-1"><Icon name="home" size={24} /><span>主页</span></button>
        <button onClick={onOpenWeather} className="w-full h-20 rounded-3xl bg-white text-[#071226] hover:bg-[#071226] hover:text-white transition flex flex-col items-center justify-center gap-1 shadow-sm"><Icon name="rain" size={24} /><span>天气</span></button>
        <button className="w-full h-20 rounded-3xl bg-white text-slate-500 flex flex-col items-center justify-center gap-1"><Icon name="zap" size={24} /><span>提示词</span></button>
      </aside>
      <section className="flex-1 grid grid-cols-3 gap-8 min-w-0">
        <div className="rounded-[2rem] bg-white p-8 shadow-sm">
          <div className="text-orange-700 tracking-[0.25em] border rounded-full px-5 py-2 w-fit">CALENDAR</div>
          <h1 className="mt-6 text-2xl font-bold">4 2026</h1>
          <div className="mt-10 grid grid-cols-7 gap-6 text-center text-slate-500">
            {Array.from({ length: 35 }).map((_, i) => <div key={i} className={i === 22 ? "rounded-2xl border-2 border-blue-400 text-blue-500 p-2" : "p-2"}>{i + 1 <= 30 ? i + 1 : ""}</div>)}
          </div>
        </div>
        <div className="rounded-[2rem] bg-white p-8 shadow-sm">
          <h2 className="text-2xl font-bold">4/22 待办事项</h2>
          <div className="mt-8 flex gap-3"><input placeholder="添加待办" className="flex-1 rounded-full border p-4 min-w-0" /><button className="w-20 h-20 rounded-full bg-[#071226] text-white shrink-0">添加</button></div>
          <div className="mt-24 flex gap-3 items-center"><span className="w-4 h-4 rounded bg-blue-500" />申论 10 讲 <span className="bg-blue-100 text-blue-500 px-3 rounded-full text-sm">排课</span></div>
        </div>
        <div className="rounded-[2rem] bg-white p-8 shadow-sm">
          <div className="text-orange-700 tracking-[0.25em] border rounded-full px-5 py-2 w-fit">DAILY RHYTHM</div>
          <h2 className="mt-6 text-2xl font-bold">每日日程表</h2>
          <div className="mt-8 rounded-3xl border p-6"><b>上午</b><p className="mt-8">07:45 - 08:45 | 就业准备</p><p className="mt-8">08:55 - 09:55 | 就业准备</p></div>
          <div className="mt-6 rounded-3xl border p-6"><b>下午</b><p className="mt-8">13:30 - 17:00 | 申论 10 讲</p></div>
        </div>
      </section>
    </div>
  );
}

export default function App() {
  const [page, setPage] = useState("calendar");

  return (
    <div className="animate-[fadeIn_0.25s_ease-out]">
      {page === "calendar" ? <CalendarShell onOpenWeather={() => setPage("weather")} /> : <WeatherPage onBackToCalendar={() => setPage("calendar")} />}
      <style>{`@keyframes fadeIn{from{opacity:0}to{opacity:1}}`}</style>
    </div>
  );
}
