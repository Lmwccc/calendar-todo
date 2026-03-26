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

export type SizeChartIssue = {
  type: "header" | "size" | "cell";
  severity: "warning" | "error";
  message: string;
  columnName?: string;
  rowId?: string;
  suggestedValue?: string;
};

export type ParsedSizeChart = {
  rawText: string;
  columns: string[];
  rows: SizeChartRow[];
  warnings: string[];
  issues: SizeChartIssue[];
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

export type StructuredSizeChartInput = {
  headerCells: string[];
  rows: Array<{ size: string; values: string[] }>;
  mode?: "segmented" | "fulltext";
};

export type ParseSizeChartOptions = {
  categoryName?: string;
  expectedColumns?: string[];
  structuredTable?: StructuredSizeChartInput | null;
};

const SIZE_LABEL_ORDER = ["xxs", "xs", "s", "m", "l", "xl", "xxl", "xxxl", "4xl", "5xl", "6xl"];

const METRIC_DEFINITIONS: Array<{
  key: string;
  label: string;
  weight: number;
  aliases: string[];
  range: [number, number];
  hints: string[];
}> = [
  { key: "shoulder", label: "肩宽", weight: 2.4, aliases: ["肩宽", "肩", "shoulder", "shoulderwidth", "shouder", "shouldwidth"], range: [35, 80], hints: ["肩", "should"] },
  { key: "chest", label: "胸围", weight: 3.4, aliases: ["胸围", "胸宽", "胸", "bust", "chest", "chestcircumference"], range: [70, 180], hints: ["胸", "chest", "bust"] },
  { key: "length", label: "衣长", weight: 2.1, aliases: ["衣长", "长度", "长", "衣服长度", "length", "bodylength", "toplength"], range: [40, 120], hints: ["衣", "长", "length"] },
  { key: "sleeve", label: "袖长", weight: 1.6, aliases: ["袖长", "袖", "sleeve", "sleevength", "sleevelength"], range: [10, 90], hints: ["袖", "sleeve"] },
  { key: "waist", label: "腰围", weight: 3.4, aliases: ["腰围", "腰", "waist", "waistline"], range: [50, 140], hints: ["腰", "waist"] },
  { key: "hip", label: "臀围", weight: 3.0, aliases: ["臀围", "臀", "hip", "hips"], range: [70, 160], hints: ["臀", "hip"] },
  { key: "thigh", label: "大腿围", weight: 1.8, aliases: ["大腿围", "腿围", "thigh", "thighcircumference"], range: [20, 90], hints: ["腿", "thigh"] },
  { key: "rise", label: "前裆", weight: 1.2, aliases: ["前裆", "前档", "rise", "frontrise", "front rise"], range: [15, 45], hints: ["裆", "rise"] },
  { key: "inseam", label: "内长", weight: 1.7, aliases: ["内长", "裤内长", "inseam"], range: [40, 110], hints: ["内", "inseam"] },
  { key: "outseam", label: "裤长", weight: 2.0, aliases: ["裤长", "总长", "外长", "outseam", "pantslength", "trouserlength"], range: [50, 130], hints: ["裤", "外", "outseam"] },
  { key: "hem", label: "下摆", weight: 1.0, aliases: ["下摆", "脚口", "裤口", "hem", "legopening"], range: [10, 60], hints: ["摆", "口", "hem"] },
];

const HEADER_STOP_WORDS = new Set(["部位数据", "部位", "数据", "单位", "cm", "c.m", "尺码表", "sizechart", "size"]);
const SIZE_HEADER_ALIASES = ["尺码", "码数", "size", "sizes", "型号"];
const GENERIC_HEADER_PREFIX = "字段";

function createLocalId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `row_${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeTextToken(value: string) {
  const safeValue = String(value ?? "");
  return safeValue
    .toLowerCase()
    .replace(/\([^)]*\)/g, "")
    .replace(/（[^）]*）/g, "")
    .replace(/厘米|公分|cm/gi, "")
    .replace(/[\s/\\|:：,_-]/g, "");
}

function normalizeChartText(rawText: string) {
  const safeText = String(rawText ?? "");
  return safeText
    .replace(/\u3000/g, " ")
    .replace(/[|¦]/g, " ")
    .replace(/[：]/g, ":")
    .replace(/[，]/g, ",")
    .replace(/\t/g, " ")
    .replace(/\r/g, "\n")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

function levenshteinDistance(a: string, b: string) {
  const matrix = Array.from({ length: a.length + 1 }, (_, row) =>
    Array.from({ length: b.length + 1 }, (_, column) => {
      if (row === 0) return column;
      if (column === 0) return row;
      return 0;
    })
  );

  for (let row = 1; row <= a.length; row += 1) {
    for (let column = 1; column <= b.length; column += 1) {
      const cost = a[row - 1] === b[column - 1] ? 0 : 1;
      matrix[row][column] = Math.min(
        matrix[row - 1][column] + 1,
        matrix[row][column - 1] + 1,
        matrix[row - 1][column - 1] + cost
      );
    }
  }

  return matrix[a.length][b.length];
}

function tokenizeLine(line: string) {
  return line
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 0 && !HEADER_STOP_WORDS.has(normalizeTextToken(token)));
}

function normalizeSizeToken(token: string) {
  const cleaned = String(token ?? "").trim().toUpperCase().replace(/\s+/g, "");
  if (!cleaned) return "";

  const directReplacements: Record<string, string> = {
    $: "S",
    "5": "S",
    X: "XL",
    XX: "XXL",
    XXX: "XXXL",
    "×L": "XL",
    ONE: "ONE",
    ONESIZE: "ONESIZE",
    FREE: "FREE",
    F: "F",
  };

  const replaced = directReplacements[cleaned] ?? cleaned.replace(/\$/g, "S");
  return replaced
    .replace(/[^A-Z0-9]/g, "")
    .replace(/^2XL$/, "XXL")
    .replace(/^3XL$/, "XXXL")
    .replace(/^4XL$/, "4XL")
    .replace(/^5XL$/, "5XL")
    .replace(/^6XL$/, "6XL");
}

function isSizeToken(token: string) {
  const normalized = normalizeSizeToken(token);
  return /^(XXS|XS|S|M|L|XL|XXL|XXXL|XXXXL|2XL|3XL|4XL|5XL|6XL|ONE|ONESIZE|FREE|F|均码)$/.test(normalized);
}

function sanitizeHeaderToken(token: string) {
  return String(token ?? "").replace(/[():：]/g, "").trim();
}

function sanitizeNumericToken(token: string) {
  return String(token ?? "")
    .replace(/[。·]/g, ".")
    .replace(/[OoQＤＯ]/g, "0")
    .replace(/[lI|！]/g, "1")
    .replace(/[，,]/g, ".")
    .replace(/厘米|公分|cm/gi, "")
    .replace(/[^\d.-]/g, "")
    .trim();
}

function parseNumericValue(token: string) {
  const parsed = Number(sanitizeNumericToken(token));
  return Number.isFinite(parsed) ? parsed : null;
}

function isNumericLike(token: string) {
  return /^-?\d+(?:\.\d+)?$/.test(sanitizeNumericToken(token));
}

function getHeaderMetricMatchCount(tokens: string[]) {
  return tokens.filter((token) => Boolean(getCanonicalMetricKey(token)) || SIZE_HEADER_ALIASES.includes(normalizeTextToken(token)))
    .length;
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
        rows.push({ size: currentRow[0], values: currentRow.slice(1, columnCount + 1) });
      }
      currentRow = [token];
      return;
    }

    if (currentRow.length > 0) {
      currentRow.push(token);
    }
  });

  if (currentRow.length > 0) {
    rows.push({ size: currentRow[0], values: currentRow.slice(1, columnCount + 1) });
  }

  return rows
    .map((row) => ({ size: row.size, values: row.values.slice(0, columnCount) }))
    .filter((row) => row.values.length > 0);
}

function buildGenericHeaders(columnCount: number) {
  return Array.from({ length: columnCount }, (_, index) => `${GENERIC_HEADER_PREFIX}${index + 1}`);
}

function getMetricDefinition(metricKey: string | null) {
  return METRIC_DEFINITIONS.find((item) => item.key === metricKey) ?? null;
}

function getMedian(values: number[]) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle];
}

function getExpectedColumns(categoryName?: string, expectedColumns?: string[]) {
  if (expectedColumns && expectedColumns.length > 0) return expectedColumns;
  if (!categoryName) return [];
  return getSuggestedColumnsForCategory(categoryName);
}

function resolveMetricByHints(header: string) {
  const normalized = normalizeTextToken(header);
  if (!normalized) return null;

  const exactMatch = METRIC_DEFINITIONS.find((item) =>
    item.aliases.some((alias) => normalizeTextToken(alias) === normalized)
  );
  if (exactMatch) return exactMatch.key;

  const containsMatch = METRIC_DEFINITIONS.find((item) =>
    item.aliases.some((alias) => {
      const normalizedAlias = normalizeTextToken(alias);
      return normalized.includes(normalizedAlias) || normalizedAlias.includes(normalized);
    })
  );
  if (containsMatch) return containsMatch.key;

  const hintMatch = METRIC_DEFINITIONS.find((item) => item.hints.some((hint) => normalized.includes(hint)));
  if (hintMatch) return hintMatch.key;

  let bestKey: string | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  METRIC_DEFINITIONS.forEach((item) => {
    item.aliases.forEach((alias) => {
      const distance = levenshteinDistance(normalized, normalizeTextToken(alias));
      if (distance < bestDistance) {
        bestDistance = distance;
        bestKey = item.key;
      }
    });
  });

  const tolerance = normalized.length <= 3 ? 1 : 2;
  return bestDistance <= tolerance ? bestKey : null;
}

function normalizeColumnsByTemplate(
  rawColumns: string[],
  categoryName?: string,
  expectedColumns?: string[]
) {
  const issues: SizeChartIssue[] = [];
  const templateColumns = getExpectedColumns(categoryName, expectedColumns);
  const usedMetricKeys = new Set<string>();

  const normalizedColumns = rawColumns.map((rawColumn, index) => {
    const cleaned = sanitizeHeaderToken(rawColumn) || `${GENERIC_HEADER_PREFIX}${index + 1}`;
    const metricKey = resolveMetricByHints(cleaned);
    const definition = getMetricDefinition(metricKey);

    if (definition && !usedMetricKeys.has(definition.key)) {
      usedMetricKeys.add(definition.key);
      if (cleaned !== definition.label) {
        issues.push({
          type: "header",
          severity: "warning",
          message: `列名“${cleaned}”已按常见部位映射为“${definition.label}”。`,
          columnName: definition.label,
          suggestedValue: definition.label,
        });
      }
      return definition.label;
    }

    const templateColumn = templateColumns[index];
    if (templateColumn) {
      if (cleaned !== templateColumn) {
        issues.push({
          type: "header",
          severity: "warning",
          message: `列名“${cleaned}”不够明确，已按当前类别模板补齐为“${templateColumn}”。`,
          columnName: templateColumn,
          suggestedValue: templateColumn,
        });
      }
      return templateColumn;
    }

    if (cleaned.startsWith(GENERIC_HEADER_PREFIX)) {
      issues.push({
        type: "header",
        severity: "warning",
        message: `列名“${cleaned}”仍然较模糊，建议改成肩宽、胸围、衣长等标准部位名。`,
        columnName: cleaned,
      });
    }

    return cleaned;
  });

  const seenColumns = new Set<string>();
  normalizedColumns.forEach((columnName, index) => {
    if (seenColumns.has(columnName)) {
      const fallbackName = `${columnName}${index + 1}`;
      issues.push({
        type: "header",
        severity: "warning",
        message: `检测到重复列名“${columnName}”，已临时改为“${fallbackName}”避免覆盖数据。`,
        columnName: fallbackName,
        suggestedValue: fallbackName,
      });
      normalizedColumns[index] = fallbackName;
      seenColumns.add(fallbackName);
      return;
    }
    seenColumns.add(columnName);
  });

  return { columns: normalizedColumns, issues };
}

function buildNumericCandidates(rawValue: string) {
  const cleaned = sanitizeNumericToken(rawValue);
  const digitsOnly = cleaned.replace(/[^\d]/g, "");
  const candidates = new Set<number>();

  const direct = Number(cleaned);
  if (Number.isFinite(direct)) candidates.add(direct);

  if (digitsOnly) {
    const asInteger = Number(digitsOnly);
    if (Number.isFinite(asInteger)) {
      candidates.add(asInteger);
      candidates.add(asInteger / 10);
      candidates.add(asInteger / 100);
      candidates.add(asInteger * 10);
    }
    if (digitsOnly.length >= 2) {
      candidates.add(Number(`${digitsOnly.slice(0, -1)}.${digitsOnly.slice(-1)}`));
    }
    if (digitsOnly.length >= 3) {
      candidates.add(Number(`${digitsOnly.slice(0, -2)}.${digitsOnly.slice(-2)}`));
    }
  }

  return [...candidates].filter((value) => Number.isFinite(value) && value >= 0);
}

function chooseBestNumericCandidate(rawValue: string, metricKey: string | null, median: number | null) {
  const directValue = parseNumericValue(rawValue);
  const definition = getMetricDefinition(metricKey);
  const range = definition?.range ?? [1, 300];
  const center = median ?? (range[0] + range[1]) / 2;
  const candidates = buildNumericCandidates(rawValue);

  if (candidates.length === 0) return { value: rawValue.trim(), changed: false };

  const ranked = candidates
    .map((candidate) => {
      const inRange = candidate >= range[0] && candidate <= range[1];
      const rangePenalty = inRange ? 0 : Math.min(Math.abs(candidate - range[0]), Math.abs(candidate - range[1])) * 3;
      const medianPenalty = Math.abs(candidate - center);
      const decimalPenalty = Number.isInteger(candidate) ? 0.4 : 0;
      return { candidate, score: rangePenalty + medianPenalty + decimalPenalty };
    })
    .sort((a, b) => a.score - b.score);

  const best = ranked[0]?.candidate;
  if (typeof best !== "number" || !Number.isFinite(best)) {
    return { value: rawValue.trim(), changed: false };
  }

  const formatted = Number.isInteger(best) ? String(best) : String(Number(best.toFixed(1)));
  return {
    value: formatted,
    changed: directValue === null || Math.abs(best - directValue) > 0.001 || formatted !== rawValue.trim(),
    previousValue: rawValue.trim(),
  };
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

function validateAndRepairRows(columns: string[], rows: SizeChartRow[]) {
  const issues: SizeChartIssue[] = [];
  const metricKeys = columns.map((column) => getCanonicalMetricKey(column));
  const columnMedians = columns.map((column, index) => {
    const definition = getMetricDefinition(metricKeys[index]);
    const numericValues = rows
      .map((row) => parseNumericValue(row.values[column]))
      .filter((value): value is number => typeof value === "number" && Number.isFinite(value))
      .filter((value) => {
        if (!definition) return value > 0;
        return value >= definition.range[0] && value <= definition.range[1];
      });
    return getMedian(numericValues);
  });

  const repairedRows = rows.map((row) => {
    const normalizedSize = normalizeSizeToken(row.size);
    const nextValues: Record<string, string> = {};

    if (!isSizeToken(normalizedSize)) {
      issues.push({
        type: "size",
        severity: "error",
        message: `尺码“${row.size || "空值"}”无法稳定识别，建议手动确认这一行。`,
        rowId: row.id,
      });
    } else if (normalizedSize !== row.size.trim().toUpperCase()) {
      issues.push({
        type: "size",
        severity: "warning",
        message: `尺码“${row.size}”已自动修正为“${normalizedSize}”。`,
        rowId: row.id,
        suggestedValue: normalizedSize,
      });
    }

    columns.forEach((column, index) => {
      const rawValue = row.values[column] ?? "";
      const repairedValue = chooseBestNumericCandidate(rawValue, metricKeys[index], columnMedians[index]);
      nextValues[column] = repairedValue.value;

      if (!repairedValue.value) {
        issues.push({
          type: "cell",
          severity: "error",
          message: `“${column}”这一格为空，推荐结果可能不稳定。`,
          rowId: row.id,
          columnName: column,
        });
        return;
      }

      if (!isNumericLike(repairedValue.value)) {
        issues.push({
          type: "cell",
          severity: "error",
          message: `“${column}”中的值“${rawValue || repairedValue.value}”不是有效数字。`,
          rowId: row.id,
          columnName: column,
        });
        return;
      }

      if (repairedValue.changed && repairedValue.previousValue && repairedValue.previousValue !== repairedValue.value) {
        issues.push({
          type: "cell",
          severity: "warning",
          message: `“${column}”中的“${repairedValue.previousValue}”已自动修正为“${repairedValue.value}”。`,
          rowId: row.id,
          columnName: column,
          suggestedValue: repairedValue.value,
        });
      }

      const numericValue = Number(repairedValue.value);
      const definition = getMetricDefinition(metricKeys[index]);
      if (definition && (numericValue < definition.range[0] || numericValue > definition.range[1])) {
        issues.push({
          type: "cell",
          severity: "warning",
          message: `“${column}”中的值“${repairedValue.value}”超出了常见范围，请重点检查。`,
          rowId: row.id,
          columnName: column,
        });
      }
    });

    return {
      ...row,
      size: isSizeToken(normalizedSize) ? normalizedSize : row.size.trim().toUpperCase(),
      values: nextValues,
    };
  });

  columns.forEach((column, index) => {
    const definition = getMetricDefinition(metricKeys[index]);
    const orderedRows = [...repairedRows].sort((a, b) => compareSizeLabels(a.size, b.size));
    for (let rowIndex = 1; rowIndex < orderedRows.length; rowIndex += 1) {
      const previous = Number(orderedRows[rowIndex - 1].values[column]);
      const current = Number(orderedRows[rowIndex].values[column]);
      if (!Number.isFinite(previous) || !Number.isFinite(current)) continue;
      const tolerance = definition?.key === "sleeve" ? 3 : 2;
      if (current + tolerance < previous) {
        issues.push({
          type: "cell",
          severity: "warning",
          message: `“${column}”在尺码递增时出现回落，${orderedRows[rowIndex].size} 这一格建议复核。`,
          rowId: orderedRows[rowIndex].id,
          columnName: column,
        });
      }
    }
  });

  return { rows: repairedRows, issues };
}

function dedupeIssues(issues: SizeChartIssue[]) {
  const seen = new Set<string>();
  return issues.filter((issue) => {
    const key = [issue.type, issue.severity, issue.rowId ?? "", issue.columnName ?? "", issue.message].join("|");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function getSuggestedColumnsForCategory(categoryName: string) {
  const normalized = categoryName.trim().toLowerCase();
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

export function inspectSizeChart(columns: string[], rows: SizeChartRow[], options: Omit<ParseSizeChartOptions, "structuredTable"> = {}) {
  const normalizedRows = normalizeChartRows(columns, rows);
  const { columns: normalizedColumns, issues: headerIssues } = normalizeColumnsByTemplate(
    columns,
    options.categoryName,
    options.expectedColumns
  );
  const { issues: cellIssues } = validateAndRepairRows(normalizedColumns, normalizedRows);
  return {
    issues: dedupeIssues([...headerIssues, ...cellIssues]),
  };
}

export function parseSizeChartText(rawText: string, options: ParseSizeChartOptions = {}): ParsedSizeChart {
  const normalizedText = normalizeChartText(rawText);
  const templateColumns = getExpectedColumns(options.categoryName, options.expectedColumns);

  if (!normalizedText && !options.structuredTable) {
    return {
      rawText,
      columns: [],
      rows: [],
      warnings: ["请先上传图片，或粘贴尺码表文字。"],
      issues: [],
    };
  }

  let rawColumns: string[] = [];
  let rawRows: Array<{ size: string; values: string[] }> = [];
  const issues: SizeChartIssue[] = [];

  if (options.structuredTable && options.structuredTable.rows.length > 0) {
    rawColumns = options.structuredTable.headerCells.filter(Boolean);
    rawRows = options.structuredTable.rows.map((row) => ({ size: row.size, values: row.values }));
  } else {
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

    const derivedColumnCount = headerWithoutSize.length || columnCountFromRows || templateColumns.length || 4;
    rawColumns = headerWithoutSize.length > 0 ? headerWithoutSize : buildGenericHeaders(derivedColumnCount);

    const flattenedDataTokens = lines
      .filter((line) => line !== headerTokens?.join(" "))
      .flatMap((line) => tokenizeLine(line))
      .filter((token) => !HEADER_STOP_WORDS.has(normalizeTextToken(token)));

    rawRows = buildRowsFromTokens(flattenedDataTokens, rawColumns.length);

    if (!headerTokens) {
      issues.push({
        type: "header",
        severity: "warning",
        message: "没有稳定识别出表头，已尝试按类别模板补全列名。",
      });
    }
  }

  const { columns, issues: headerIssues } = normalizeColumnsByTemplate(rawColumns, options.categoryName, options.expectedColumns);
  const seedRows = rawRows.map((row) => ({
    id: createLocalId(),
    size: row.size,
    values: Object.fromEntries(columns.map((column, index) => [column, row.values[index] ?? ""])),
  }));

  const repaired = validateAndRepairRows(columns, seedRows);
  const finalIssues = dedupeIssues([...issues, ...headerIssues, ...repaired.issues]);
  const warnings: string[] = [];

  if (repaired.rows.length === 0) warnings.push("没有自动识别出完整尺码行，请检查 OCR 结果或手动录入。");
  if (finalIssues.some((issue) => issue.type === "header")) warnings.push("部分列名已按类别模板或常见部位自动修正。");
  if (finalIssues.some((issue) => issue.type === "cell" || issue.type === "size")) {
    warnings.push("部分数值可能已被自动修正或仍存在异常，保存前建议重点核对高亮单元格。");
  }

  return {
    rawText,
    columns,
    rows: normalizeChartRows(columns, repaired.rows),
    warnings,
    issues: finalIssues,
  };
}

export function getCanonicalMetricKey(header: string) {
  return resolveMetricByHints(header);
}

export function getMetricLabel(metricKey: string) {
  return getMetricDefinition(metricKey)?.label ?? metricKey;
}

export function extractMetricsFromRow(columns: string[], row: SizeChartRow) {
  const metrics: Record<string, number> = {};

  columns.forEach((column) => {
    const metricKey = getCanonicalMetricKey(column);
    if (!metricKey) return;
    const numeric = parseNumericValue(row.values[column]);
    if (typeof numeric === "number" && Number.isFinite(numeric)) {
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
      const maxCoverage = weightedMetrics.reduce((sum, item) => sum + item.weight, 0) || 1;
      const coveragePenalty = 1 - coverageWeight / maxCoverage;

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
    summary: `推荐 ${best.row.size}，它和你的参考款 ${referenceSize} 在 ${closestMetrics
      .map((item) => item.metricLabel)
      .join(" / ")} 上最接近。`,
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
            ? Object.fromEntries(chartColumns.map((column) => [column, String(row.values[column] ?? "")]))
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
            Object.entries(record.preferred_metrics).filter((entry): entry is [string, number] => typeof entry[1] === "number")
          )
        : {},
    is_default: Boolean(record.is_default),
    notes: record.notes ? String(record.notes) : null,
    created_at: String(record.created_at ?? ""),
    updated_at: String(record.updated_at ?? ""),
  };
}
