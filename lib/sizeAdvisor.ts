export type SizeAdvisorCategory = {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
};

export type SizeChartRow = {
  id: string;
  size: string;
  values: Record<string, string>;
};

export type SizeAdvisorProfile = {
  id: string;
  user_id: string;
  category_id: string;
  title: string;
  image_name: string | null;
  raw_ocr_text: string | null;
  preferred_size: string;
  chart_columns: string[];
  chart_rows: SizeChartRow[];
  preferred_metrics: Record<string, number>;
  is_default: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type ParsedSizeChart = {
  rawText: string;
  columns: string[];
  rows: SizeChartRow[];
  warnings: string[];
};

export type RecommendationComparison = {
  metricKey: string;
  metricLabel: string;
  referenceValue: number;
  candidateValue: number;
  delta: number;
  absDelta: number;
};

export type RecommendationResult = {
  recommendedSize: string;
  confidence: "高" | "中" | "低";
  confidenceScore: number;
  matchedMetricCount: number;
  summary: string;
  reasoning: string[];
  comparisons: RecommendationComparison[];
  alternativeFitNotes: string[];
  comparedReferenceSize: string;
};

const SIZE_LABEL_ORDER = [
  "xxs",
  "xs",
  "s",
  "m",
  "l",
  "xl",
  "xxl",
  "xxxl",
  "4xl",
  "5xl",
  "6xl",
];

const METRIC_DEFINITIONS: Array<{
  key: string;
  label: string;
  weight: number;
  aliases: string[];
}> = [
  { key: "shoulder", label: "肩宽", weight: 2.4, aliases: ["肩宽", "肩", "shoulder", "shoulderwidth"] },
  { key: "chest", label: "胸围", weight: 3.4, aliases: ["胸围", "胸宽", "胸", "bust", "chest", "chestcircumference"] },
  { key: "length", label: "衣长", weight: 2.1, aliases: ["衣长", "衣服长度", "着长", "length", "bodylength", "toplength"] },
  { key: "sleeve", label: "袖长", weight: 1.6, aliases: ["袖长", "袖", "sleeve", "sleevength"] },
  { key: "waist", label: "腰围", weight: 3.4, aliases: ["腰围", "腰", "waist", "waistline"] },
  { key: "hip", label: "臀围", weight: 3.0, aliases: ["臀围", "臀", "hip", "hips"] },
  { key: "thigh", label: "大腿围", weight: 1.8, aliases: ["大腿围", "腿围", "thigh", "thighcircumference"] },
  { key: "rise", label: "前裆", weight: 1.2, aliases: ["前裆", "裆", "rise", "front rise", "frontrise"] },
  { key: "inseam", label: "内长", weight: 1.7, aliases: ["内长", "裤内长", "inseam"] },
  { key: "outseam", label: "裤长", weight: 2.0, aliases: ["裤长", "总长", "外长", "outseam", "pantslength", "trouserlength"] },
  { key: "hem", label: "下摆", weight: 1.0, aliases: ["下摆", "脚口", "裤口", "hem", "legopening"] },
];

const HEADER_STOP_WORDS = new Set([
  "部位数据",
  "部位",
  "数据",
  "单位",
  "cm",
  "c.m",
  "尺码表",
  "sizechart",
  "size",
]);

const SIZE_HEADER_ALIASES = ["尺码", "码数", "size", "sizes", "型号"];

function createLocalId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `row_${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeTextToken(value: string) {
  return value
    .toLowerCase()
    .replace(/[（(].*?[)）]/g, "")
    .replace(/厘米|公分|cm/gi, "")
    .replace(/[\s/\\|:：,，._-]/g, "");
}

function normalizeChartText(rawText: string) {
  return rawText
    .replace(/\u3000/g, " ")
    .replace(/[|｜]/g, " ")
    .replace(/[：]/g, ":")
    .replace(/[，]/g, ",")
    .replace(/\t/g, " ")
    .replace(/\r/g, "\n")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

function tokenizeLine(line: string) {
  return line
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 0 && !HEADER_STOP_WORDS.has(normalizeTextToken(token)));
}

function isSizeToken(token: string) {
  const normalized = token.trim().toUpperCase();
  return /^(XXS|XS|S|M|L|XL|XXL|XXXL|XXXXL|2XL|3XL|4XL|5XL|6XL|ONE|ONESIZE|FREE|F|均码)$/.test(normalized);
}

function sanitizeHeaderToken(token: string) {
  return token.replace(/[():：]/g, "").trim();
}

function sanitizeNumericToken(token: string) {
  return token
    .replace(/[，,]/g, ".")
    .replace(/厘米|公分|cm/gi, "")
    .replace(/[^\d.-]/g, "")
    .trim();
}

function isNumericLike(token: string) {
  return /^-?\d+(?:\.\d+)?$/.test(sanitizeNumericToken(token));
}

function getHeaderMetricMatchCount(tokens: string[]) {
  return tokens.filter((token) => Boolean(getCanonicalMetricKey(token)) || SIZE_HEADER_ALIASES.includes(normalizeTextToken(token))).length;
}

function guessHeaderTokens(lines: string[]) {
  for (const line of lines) {
    const tokens = tokenizeLine(line);
    if (tokens.length >= 3 && getHeaderMetricMatchCount(tokens) >= 2) {
      return tokens;
    }
  }
  return null;
}

function buildRowsFromTokens(dataTokens: string[], columnCount: number) {
  const rows: Array<{ size: string; values: string[] }> = [];
  let currentRow: string[] = [];

  dataTokens.forEach((token) => {
    if (isSizeToken(token)) {
      if (currentRow.length > 0) {
        rows.push({
          size: currentRow[0],
          values: currentRow.slice(1, columnCount + 1),
        });
      }
      currentRow = [token];
      return;
    }

    if (currentRow.length > 0) {
      currentRow.push(token);
    }
  });

  if (currentRow.length > 0) {
    rows.push({
      size: currentRow[0],
      values: currentRow.slice(1, columnCount + 1),
    });
  }

  return rows
    .map((row) => ({
      size: row.size,
      values: row.values.slice(0, columnCount),
    }))
    .filter((row) => row.values.length > 0);
}

function buildGenericHeaders(columnCount: number) {
  return Array.from({ length: columnCount }, (_, index) => `字段${index + 1}`);
}

export function getSuggestedColumnsForCategory(categoryName: string) {
  const normalized = categoryName.trim();
  if (/裤|短裤|长裤|牛仔|西裤|卫裤|半裙|裙/.test(normalized)) {
    if (/裙/.test(normalized)) return ["腰围", "臀围", "裙长"];
    return ["腰围", "臀围", "裤长", "大腿围"];
  }
  return ["肩宽", "胸围", "衣长", "袖长"];
}

export function createEmptyChartRows(columns: string[]) {
  return [
    { id: createLocalId(), size: "S", values: Object.fromEntries(columns.map((column) => [column, ""])) },
    { id: createLocalId(), size: "M", values: Object.fromEntries(columns.map((column) => [column, ""])) },
    { id: createLocalId(), size: "L", values: Object.fromEntries(columns.map((column) => [column, ""])) },
  ];
}

export function normalizeChartRows(columns: string[], rows: SizeChartRow[]) {
  return rows.map((row) => ({
    id: row.id || createLocalId(),
    size: row.size,
    values: Object.fromEntries(columns.map((column) => [column, row.values?.[column] ?? ""])),
  }));
}

export function parseSizeChartText(rawText: string): ParsedSizeChart {
  const normalizedText = normalizeChartText(rawText);
  if (!normalizedText) {
    return { rawText, columns: [], rows: [], warnings: ["请先上传图片，或粘贴尺码表文字。"] };
  }

  const lines = normalizedText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const headerTokens = guessHeaderTokens(lines);
  const rawHeaderTokens = (headerTokens ?? []).map(sanitizeHeaderToken);
  const headerWithoutSize = rawHeaderTokens.filter(
    (token) => !SIZE_HEADER_ALIASES.includes(normalizeTextToken(token))
  );

  const columnCountFromRows = lines
    .map((line) => tokenizeLine(line))
    .filter((tokens) => tokens.length > 1 && isSizeToken(tokens[0]))
    .reduce((max, tokens) => Math.max(max, tokens.length - 1), 0);

  const derivedColumnCount = headerWithoutSize.length || columnCountFromRows || 4;
  const columns = headerWithoutSize.length > 0 ? headerWithoutSize : buildGenericHeaders(derivedColumnCount);

  const flattenedDataTokens = lines
    .filter((line) => line !== headerTokens?.join(" "))
    .flatMap((line) => tokenizeLine(line))
    .filter((token) => !HEADER_STOP_WORDS.has(normalizeTextToken(token)));

  const rows = buildRowsFromTokens(flattenedDataTokens, columns.length).map((row) => ({
    id: createLocalId(),
    size: row.size.replace(/\s+/g, "").toUpperCase(),
    values: Object.fromEntries(
      columns.map((column, index) => [column, row.values[index] ?? ""])
    ),
  }));

  const warnings: string[] = [];
  if (!headerTokens) warnings.push("没有稳定识别到表头，建议你检查并手动修正列名。");
  if (rows.length === 0) warnings.push("没有自动识别出完整尺码行，请检查 OCR 结果或手动录入。");
  if (rows.some((row) => Object.values(row.values).some((value) => !value || !isNumericLike(value)))) {
    warnings.push("部分数值可能识别不完整，保存前建议手动校对。");
  }

  return {
    rawText,
    columns,
    rows: normalizeChartRows(columns, rows),
    warnings,
  };
}

export function getCanonicalMetricKey(header: string) {
  const normalized = normalizeTextToken(header);
  const match = METRIC_DEFINITIONS.find((item) =>
    item.aliases.some((alias) => normalizeTextToken(alias) === normalized)
  );
  return match?.key ?? null;
}

export function getMetricLabel(metricKey: string) {
  return METRIC_DEFINITIONS.find((item) => item.key === metricKey)?.label ?? metricKey;
}

export function extractMetricsFromRow(columns: string[], row: SizeChartRow) {
  const metrics: Record<string, number> = {};

  columns.forEach((column) => {
    const metricKey = getCanonicalMetricKey(column);
    if (!metricKey) return;
    const rawValue = row.values[column];
    const numeric = Number(sanitizeNumericToken(rawValue));
    if (Number.isFinite(numeric)) {
      metrics[metricKey] = numeric;
    }
  });

  return metrics;
}

export function buildPreferredMetrics(columns: string[], rows: SizeChartRow[], preferredSize: string) {
  const matchedRow = rows.find(
    (row) => row.size.trim().toUpperCase() === preferredSize.trim().toUpperCase()
  );
  if (!matchedRow) return {};
  return extractMetricsFromRow(columns, matchedRow);
}

function compareSizeLabels(a: string, b: string) {
  const normalizedA = a.toLowerCase();
  const normalizedB = b.toLowerCase();
  const indexA = SIZE_LABEL_ORDER.indexOf(normalizedA);
  const indexB = SIZE_LABEL_ORDER.indexOf(normalizedB);

  if (indexA >= 0 && indexB >= 0) return indexA - indexB;
  if (indexA >= 0) return -1;
  if (indexB >= 0) return 1;

  const numericA = Number(normalizedA.replace(/[^\d.]/g, ""));
  const numericB = Number(normalizedB.replace(/[^\d.]/g, ""));
  if (Number.isFinite(numericA) && Number.isFinite(numericB)) return numericA - numericB;

  return normalizedA.localeCompare(normalizedB);
}

function getNeighborNotes(rows: SizeChartRow[], targetSize: string) {
  const ordered = [...rows].sort((a, b) => compareSizeLabels(a.size, b.size));
  const index = ordered.findIndex((row) => row.size === targetSize);
  const notes: string[] = [];
  if (index > 0) notes.push(`偏修身可以参考 ${ordered[index - 1].size}`);
  if (index >= 0 && index < ordered.length - 1) notes.push(`偏宽松可以参考 ${ordered[index + 1].size}`);
  return notes;
}

export function recommendSize(input: {
  referenceMetrics: Record<string, number>;
  referenceSize: string;
  candidateColumns: string[];
  candidateRows: SizeChartRow[];
}) {
  const { referenceMetrics, referenceSize, candidateColumns, candidateRows } = input;
  const weightedMetrics = METRIC_DEFINITIONS.filter((item) => item.key in referenceMetrics);

  const scoredRows = candidateRows
    .map((row) => {
      const candidateMetrics = extractMetricsFromRow(candidateColumns, row);
      const comparisons: RecommendationComparison[] = [];
      let weightedDistance = 0;
      let totalWeight = 0;

      weightedMetrics.forEach((metric) => {
        const referenceValue = referenceMetrics[metric.key];
        const candidateValue = candidateMetrics[metric.key];
        if (typeof candidateValue !== "number") return;

        const delta = candidateValue - referenceValue;
        const absDelta = Math.abs(delta);
        const normalizedDelta = absDelta / Math.max(referenceValue, 1);
        weightedDistance += normalizedDelta * metric.weight;
        totalWeight += metric.weight;
        comparisons.push({
          metricKey: metric.key,
          metricLabel: metric.label,
          referenceValue,
          candidateValue,
          delta,
          absDelta,
        });
      });

      if (comparisons.length === 0 || totalWeight === 0) return null;

      const coverageWeight = comparisons.reduce((sum, item) => {
        const definition = METRIC_DEFINITIONS.find((metric) => metric.key === item.metricKey);
        return sum + (definition?.weight ?? 1);
      }, 0);
      const coveragePenalty = 1 - coverageWeight / weightedMetrics.reduce((sum, item) => sum + item.weight, 0);

      return {
        row,
        comparisons: comparisons.sort((a, b) => a.absDelta - b.absDelta),
        score: weightedDistance / totalWeight + coveragePenalty * 0.08,
      };
    })
    .filter(Boolean) as Array<{ row: SizeChartRow; comparisons: RecommendationComparison[]; score: number }>;

  if (scoredRows.length === 0) return null;

  scoredRows.sort((a, b) => a.score - b.score);
  const best = scoredRows[0];
  const second = scoredRows[1];
  const margin = second ? second.score - best.score : 0.08;
  const matchedMetricCount = best.comparisons.length;
  const confidenceScore = Math.max(
    35,
    Math.min(98, Math.round(88 - best.score * 1000 + margin * 240 + matchedMetricCount * 4))
  );
  const confidence =
    confidenceScore >= 80 && matchedMetricCount >= 3
      ? "高"
      : confidenceScore >= 62 && matchedMetricCount >= 2
        ? "中"
        : "低";

  const closestMetrics = best.comparisons.slice(0, 3);
  const reasoning = closestMetrics.map((item) => {
    const deltaPrefix = item.delta > 0 ? "+" : "";
    return `${item.metricLabel}最接近，目标尺码与参考尺码相差 ${deltaPrefix}${item.delta.toFixed(1)} cm`;
  });

  return {
    recommendedSize: best.row.size,
    confidence,
    confidenceScore,
    matchedMetricCount,
    summary: `推荐 ${best.row.size}，它和你参考款的 ${referenceSize} 在 ${closestMetrics.map((item) => item.metricLabel).join(" / ")} 上最接近。`,
    reasoning,
    comparisons: best.comparisons,
    alternativeFitNotes: getNeighborNotes(candidateRows, best.row.size),
    comparedReferenceSize: referenceSize,
  } satisfies RecommendationResult;
}

export function sanitizeProfileRecord(record: any): SizeAdvisorProfile {
  const chartColumns = Array.isArray(record?.chart_columns)
    ? record.chart_columns.map((item: unknown) => String(item))
    : [];
  const chartRows = Array.isArray(record?.chart_rows)
    ? record.chart_rows.map((row: any) => ({
        id: typeof row?.id === "string" ? row.id : createLocalId(),
        size: typeof row?.size === "string" ? row.size : "",
        values:
          row && typeof row.values === "object" && row.values
            ? Object.fromEntries(
                chartColumns.map((column) => [column, String(row.values[column] ?? "")])
              )
            : Object.fromEntries(chartColumns.map((column) => [column, ""])),
      }))
    : [];

  return {
    id: String(record.id),
    user_id: String(record.user_id),
    category_id: String(record.category_id),
    title: String(record.title ?? ""),
    image_name: record.image_name ? String(record.image_name) : null,
    raw_ocr_text: record.raw_ocr_text ? String(record.raw_ocr_text) : null,
    preferred_size: String(record.preferred_size ?? ""),
    chart_columns: chartColumns,
    chart_rows: normalizeChartRows(chartColumns, chartRows),
    preferred_metrics:
      record && typeof record.preferred_metrics === "object" && record.preferred_metrics
        ? Object.fromEntries(
            Object.entries(record.preferred_metrics).filter((entry): entry is [string, number] =>
              typeof entry[1] === "number"
            )
          )
        : {},
    is_default: Boolean(record.is_default),
    notes: record.notes ? String(record.notes) : null,
    created_at: String(record.created_at ?? ""),
    updated_at: String(record.updated_at ?? ""),
  };
}
