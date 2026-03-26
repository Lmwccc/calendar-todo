"use client";

import { useDeferredValue, useEffect, useMemo, useState } from "react";
import Sidebar from "@/components/Sidebar";
import { supabase } from "@/lib/supabaseClient";
import {
  buildPreferredMetrics,
  createEmptyChartRows,
  getMetricLabel,
  getSuggestedColumnsForCategory,
  inspectSizeChart,
  normalizeChartRows,
  parseSizeChartText,
  recommendSize,
  sanitizeProfileRecord,
  type RecommendationResult,
  type SizeAdvisorCategory,
  type SizeAdvisorProfile,
  type SizeChartIssue,
  type SizeChartRow,
} from "@/lib/sizeAdvisor";
import { recognizeSizeChartImage } from "@/lib/sizeAdvisorOcr";

type ProfileDraft = {
  title: string;
  preferredSize: string;
  notes: string;
  rawText: string;
  columns: string[];
  rows: SizeChartRow[];
  imageName: string;
  previewUrl: string | null;
  isDefault: boolean;
};

type AnalyzerDraft = {
  rawText: string;
  columns: string[];
  rows: SizeChartRow[];
  imageName: string;
  previewUrl: string | null;
  referenceId: string;
};

type ChartEditorProps = {
  heading: string;
  hint: string;
  rawText: string;
  imageName: string;
  previewUrl: string | null;
  columns: string[];
  rows: SizeChartRow[];
  warnings: string[];
  issues: SizeChartIssue[];
  busy: boolean;
  onRawTextChange: (value: string) => void;
  onParseAgain: () => void;
  onUpload: (file: File) => void;
  onColumnChange: (index: number, value: string) => void;
  onAddColumn: () => void;
  onRemoveColumn: (index: number) => void;
  onRowSizeChange: (rowId: string, value: string) => void;
  onCellChange: (rowId: string, columnName: string, value: string) => void;
  onAddRow: () => void;
  onRemoveRow: (rowId: string) => void;
};

function makeProfileDraft(categoryName: string, profile?: SizeAdvisorProfile): ProfileDraft {
  const columns = profile?.chart_columns ?? getSuggestedColumnsForCategory(categoryName);
  return {
    title: profile?.title ?? "",
    preferredSize: profile?.preferred_size ?? "L",
    notes: profile?.notes ?? "",
    rawText: profile?.raw_ocr_text ?? "",
    columns,
    rows: normalizeChartRows(columns, profile?.chart_rows ?? createEmptyChartRows(columns)),
    imageName: profile?.image_name ?? "",
    previewUrl: null,
    isDefault: profile?.is_default ?? true,
  };
}

function makeAnalyzerDraft(referenceId = ""): AnalyzerDraft {
  return {
    rawText: "",
    columns: [],
    rows: [],
    imageName: "",
    previewUrl: null,
    referenceId,
  };
}

function makeManualRow(columns: string[]) {
  return {
    id: `row_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    size: "",
    values: Object.fromEntries(columns.map((column) => [column, ""])),
  };
}

function renameColumn(columns: string[], rows: SizeChartRow[], index: number, nextName: string) {
  const previousName = columns[index];
  const safeName = nextName.trim() || `字段${index + 1}`;
  const nextColumns = columns.map((column, columnIndex) => (columnIndex === index ? safeName : column));
  const nextRows = rows.map((row) => {
    const nextValues: Record<string, string> = {};
    nextColumns.forEach((column, columnIndex) => {
      nextValues[column] = columnIndex === index ? row.values[previousName] ?? "" : row.values[column] ?? "";
    });
    return { ...row, values: nextValues };
  });
  return { columns: nextColumns, rows: nextRows };
}

function insertColumn(columns: string[], rows: SizeChartRow[]) {
  const nextColumn = `字段${columns.length + 1}`;
  return {
    columns: [...columns, nextColumn],
    rows: rows.map((row) => ({ ...row, values: { ...row.values, [nextColumn]: "" } })),
  };
}

function dropColumnAtIndex(columns: string[], rows: SizeChartRow[], columnIndex: number) {
  const columnName = columns[columnIndex];
  const nextColumns = columns.filter((_, index) => index !== columnIndex);
  const nextRows = rows.map((row) => {
    const values = { ...row.values };
    delete values[columnName];
    return {
      ...row,
      values: Object.fromEntries(nextColumns.map((column) => [column, values[column] ?? ""])),
    };
  });
  return { columns: nextColumns, rows: nextRows };
}

function removeIssuesForColumn(issues: SizeChartIssue[], columnName: string) {
  return issues.filter((issue) => issue.columnName !== columnName);
}

function removeIssuesForRow(issues: SizeChartIssue[], rowId: string) {
  return issues.filter((issue) => issue.rowId !== rowId);
}

function removeIssuesForCell(issues: SizeChartIssue[], rowId: string, columnName: string) {
  return issues.filter((issue) => !(issue.rowId === rowId && issue.columnName === columnName));
}

function metricSummary(profile: SizeAdvisorProfile) {
  const entries = Object.entries(profile.preferred_metrics);
  if (entries.length === 0) return "还没有稳定可比的维度";
  return entries
    .slice(0, 4)
    .map(([key, value]) => `${getMetricLabel(key)} ${value}`)
    .join(" / ");
}

function ChartEditor(props: ChartEditorProps) {
  const {
    heading,
    hint,
    rawText,
    imageName,
    previewUrl,
    columns,
    rows,
    warnings,
    issues,
    busy,
    onRawTextChange,
    onParseAgain,
    onUpload,
    onColumnChange,
    onAddColumn,
    onRemoveColumn,
    onRowSizeChange,
    onCellChange,
    onAddRow,
    onRemoveRow,
  } = props;
  const [columnInputs, setColumnInputs] = useState(columns);
  const [activeHeader, setActiveHeader] = useState<string | null>(null);
  const [activeSizeRowId, setActiveSizeRowId] = useState<string | null>(null);
  const [activeCell, setActiveCell] = useState<string | null>(null);
  const headerIssueMap = useMemo(() => {
    const next = new Map<string, SizeChartIssue[]>();
    issues
      .filter((issue) => issue.type === "header" && issue.columnName)
      .forEach((issue) => {
        const key = issue.columnName as string;
        next.set(key, [...(next.get(key) ?? []), issue]);
      });
    return next;
  }, [issues]);
  const sizeIssueMap = useMemo(() => {
    const next = new Map<string, SizeChartIssue[]>();
    issues
      .filter((issue) => issue.type === "size" && issue.rowId)
      .forEach((issue) => {
        const key = issue.rowId as string;
        next.set(key, [...(next.get(key) ?? []), issue]);
      });
    return next;
  }, [issues]);
  const cellIssueMap = useMemo(() => {
    const next = new Map<string, SizeChartIssue[]>();
    issues
      .filter((issue) => issue.type === "cell" && issue.rowId && issue.columnName)
      .forEach((issue) => {
        const key = `${issue.rowId}_${issue.columnName}`;
        next.set(key, [...(next.get(key) ?? []), issue]);
      });
    return next;
  }, [issues]);

  useEffect(() => {
    setColumnInputs(columns);
  }, [columns]);

  function commitColumnName(index: number) {
    onColumnChange(index, columnInputs[index] ?? "");
  }

  function getHeaderIssueKey(columnName: string, index: number) {
    return `${columnName}_${index}`;
  }

  return (
    <section className="rounded-[2rem] bg-white p-6 shadow-sm">
      <div className="mb-4 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h3 className="text-xl font-bold text-slate-800">{heading}</h3>
          <p className="text-sm text-slate-500">{hint}</p>
        </div>
        <label className="inline-flex cursor-pointer items-center justify-center rounded-xl bg-black px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800">
          {busy ? "识别中..." : "上传尺码表图片"}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            disabled={busy}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) onUpload(file);
            }}
          />
        </label>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-3">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="mb-2 flex items-center justify-between gap-3">
              <span className="text-sm font-semibold text-slate-700">OCR 原文</span>
              <button
                type="button"
                onClick={onParseAgain}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100"
              >
                重新解析
              </button>
            </div>
            <textarea
              value={rawText}
              onChange={(event) => onRawTextChange(event.target.value)}
              placeholder="上传图片后这里会出现识别结果，你也可以直接粘贴尺码表文字再重新解析。"
              className="h-40 w-full resize-none rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition-colors focus:border-blue-400"
            />
            {warnings.length > 0 && (
              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-700">
                {warnings.map((warning) => (
                  <p key={warning}>{warning}</p>
                ))}
              </div>
            )}
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-slate-700">可编辑尺码表</p>
                <p className="text-xs text-slate-500">保存参考款或做推荐前，建议先把列名和数值校正好。</p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onAddColumn}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100"
                >
                  加列
                </button>
                <button
                  type="button"
                  onClick={onAddRow}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100"
                >
                  加行
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-white">
                  <tr className="border-b border-slate-200">
                    <th className="min-w-[110px] px-3 py-3 text-left text-xs font-semibold text-slate-500">尺码</th>
                    {columns.map((column, index) => (
                      <th key={index} className="min-w-[120px] px-3 py-3 text-left text-xs font-semibold text-slate-500">
                        <div className="flex items-center gap-2">
                          <input
                            onFocus={() => setActiveHeader(getHeaderIssueKey(column, index))}
                            value={columnInputs[index] ?? ""}
                            onChange={(event) =>
                              setColumnInputs((prev) =>
                                prev.map((item, itemIndex) => (itemIndex === index ? event.target.value : item))
                              )
                            }
                            onBlur={() => {
                              setActiveHeader(null);
                              commitColumnName(index);
                            }}
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                event.currentTarget.blur();
                              }
                            }}
                            placeholder={`字段${index + 1}`}
                            className={`w-full rounded-lg border px-2 py-1 text-xs text-slate-700 outline-none ${
                              headerIssueMap.has(column) && activeHeader !== getHeaderIssueKey(column, index)
                                ? "border-amber-300 bg-amber-50 focus:border-amber-400"
                                : "border-slate-200 bg-slate-50 focus:border-blue-400"
                            }`}
                          />
                          {columns.length > 1 && (
                            <button
                              type="button"
                              onClick={() => onRemoveColumn(index)}
                              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-300 transition-colors hover:bg-red-50 hover:text-red-500"
                              title="删除这一列"
                            >
                              x
                            </button>
                          )}
                        </div>
                      </th>
                    ))}
                    <th className="w-10 px-3 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id} className="border-b border-slate-100 last:border-b-0">
                      <td className="px-3 py-3 align-top">
                        <input
                          onFocus={() => setActiveSizeRowId(row.id)}
                          value={row.size}
                          onChange={(event) => onRowSizeChange(row.id, event.target.value.toUpperCase())}
                          onBlur={() => setActiveSizeRowId(null)}
                          placeholder="L"
                          className={`w-full rounded-lg border px-2 py-2 text-sm text-slate-700 outline-none ${
                            sizeIssueMap.has(row.id) && activeSizeRowId !== row.id
                              ? "border-amber-300 bg-amber-50 focus:border-amber-400"
                              : "border-slate-200 bg-slate-50 focus:border-blue-400"
                          }`}
                        />
                      </td>
                      {columns.map((column, columnIndex) => (
                        <td key={`${row.id}_${columnIndex}`} className="px-3 py-3 align-top">
                          <input
                            onFocus={() => setActiveCell(`${row.id}_${column}`)}
                            value={row.values[column] ?? ""}
                            onChange={(event) => onCellChange(row.id, column, event.target.value)}
                            onBlur={() => setActiveCell(null)}
                          placeholder="数值"
                            className={`w-full rounded-lg border px-2 py-2 text-sm text-slate-700 outline-none ${
                              cellIssueMap.has(`${row.id}_${column}`) && activeCell !== `${row.id}_${column}`
                                ? "border-amber-300 bg-amber-50 focus:border-amber-400"
                                : "border-slate-200 bg-slate-50 focus:border-blue-400"
                            }`}
                          />
                        </td>
                      ))}
                      <td className="px-3 py-3 align-top">
                        {rows.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onRemoveRow(row.id)}
                            className="text-slate-300 transition-colors hover:text-red-500"
                            title="删除这一行"
                          >
                            x
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {issues.length > 0 && (
              <div className="border-t border-amber-100 bg-amber-50/70 px-4 py-3">
                <div className="space-y-1 text-xs text-amber-800">
                  {issues.slice(0, 8).map((issue, index) => (
                    <p key={`${issue.type}_${issue.rowId ?? "global"}_${issue.columnName ?? "none"}_${index}`}>
                      {issue.message}
                    </p>
                  ))}
                  {issues.length > 8 && <p>还有 {issues.length - 8} 条待检查项，可继续在表格中逐项修正。</p>}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-3">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-700">图片预览</p>
            <p className="mt-1 text-xs text-slate-500">{imageName || "还没有上传图片"}</p>
            <div className="mt-3 flex min-h-[280px] items-center justify-center overflow-hidden rounded-2xl border border-dashed border-slate-200 bg-white">
              {previewUrl ? (
                <img src={previewUrl} alt="尺码表预览" className="h-full w-full object-contain" />
              ) : (
                <p className="px-6 text-center text-sm text-slate-400">上传图片后，这里会显示预览，方便你边看边校对。</p>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-700">使用建议</p>
            <div className="mt-2 space-y-2 text-xs leading-5 text-slate-500">
              <p>尽量把列名改成清晰的部位名称，例如肩宽、胸围、衣长、袖长、腰围、臀围。</p>
              <p>如果 OCR 把数字识别错了，直接在表格里改，推荐会立刻按修正后的数据更新。</p>
              <p>通常至少有 2 个重叠维度时，推荐会更稳定；3 个以上通常更可信。</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function SizeAdvisorPage() {
  const [session, setSession] = useState<any>(null);
  const [categories, setCategories] = useState<SizeAdvisorCategory[]>([]);
  const [profiles, setProfiles] = useState<SizeAdvisorProfile[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState("");

  const [categoryName, setCategoryName] = useState("");
  const [categoryDescription, setCategoryDescription] = useState("");

  const [profileEditorOpen, setProfileEditorOpen] = useState(false);
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null);
  const [profileDraft, setProfileDraft] = useState<ProfileDraft>(makeProfileDraft("短袖"));
  const [profileWarnings, setProfileWarnings] = useState<string[]>([]);
  const [profileIssues, setProfileIssues] = useState<SizeChartIssue[]>([]);
  const [profileHasManualEdits, setProfileHasManualEdits] = useState(false);

  const [analyzerDraft, setAnalyzerDraft] = useState<AnalyzerDraft>(makeAnalyzerDraft());
  const [analysisWarnings, setAnalysisWarnings] = useState<string[]>([]);
  const [analysisIssues, setAnalysisIssues] = useState<SizeChartIssue[]>([]);
  const [analyzerHasManualEdits, setAnalyzerHasManualEdits] = useState(false);

  const [isSavingCategory, setIsSavingCategory] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isRecognizingProfile, setIsRecognizingProfile] = useState(false);
  const [isRecognizingAnalyzer, setIsRecognizingAnalyzer] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session?.user?.id) return;

    const run = async () => {
      const [{ data: categoryRows }, { data: profileRows }] = await Promise.all([
        supabase.from("size_advisor_categories").select("*").order("updated_at", { ascending: false }),
        supabase.from("size_advisor_profiles").select("*").order("updated_at", { ascending: false }),
      ]);

      setCategories((categoryRows as SizeAdvisorCategory[] | null) ?? []);
      setProfiles(((profileRows as any[] | null) ?? []).map(sanitizeProfileRecord));
      setSelectedCategoryId((current) => {
        const nextCategories = (categoryRows as SizeAdvisorCategory[] | null) ?? [];
        if (current && nextCategories.some((category) => category.id === current)) return current;
        return nextCategories[0]?.id ?? "";
      });
    };

    run();
  }, [session?.user?.id]);

  useEffect(() => {
    return () => {
      if (profileDraft.previewUrl) URL.revokeObjectURL(profileDraft.previewUrl);
      if (analyzerDraft.previewUrl) URL.revokeObjectURL(analyzerDraft.previewUrl);
    };
  }, [analyzerDraft.previewUrl, profileDraft.previewUrl]);

  useEffect(() => {
    if (!statusMessage) return;
    const timer = setTimeout(() => setStatusMessage(""), 2800);
    return () => clearTimeout(timer);
  }, [statusMessage]);

  const selectedCategory = useMemo(
    () => categories.find((category) => category.id === selectedCategoryId) ?? null,
    [categories, selectedCategoryId]
  );

  const categoryProfiles = useMemo(
    () =>
      profiles
        .filter((profile) => profile.category_id === selectedCategoryId)
        .sort((a, b) => Number(b.is_default) - Number(a.is_default) || b.updated_at.localeCompare(a.updated_at)),
    [profiles, selectedCategoryId]
  );

  const defaultProfile = categoryProfiles.find((profile) => profile.is_default) ?? categoryProfiles[0] ?? null;

  useEffect(() => {
    if (!selectedCategory) return;
    if (!profileEditorOpen && !editingProfileId) {
      setProfileDraft(makeProfileDraft(selectedCategory.name));
      setProfileWarnings([]);
      setProfileIssues([]);
      setProfileHasManualEdits(false);
    }
  }, [editingProfileId, profileEditorOpen, selectedCategory]);

  useEffect(() => {
    const nextReferenceId =
      analyzerDraft.referenceId && categoryProfiles.some((profile) => profile.id === analyzerDraft.referenceId)
        ? analyzerDraft.referenceId
        : defaultProfile?.id ?? "";

    setAnalyzerDraft((current) => ({ ...current, referenceId: nextReferenceId }));
  }, [analyzerDraft.referenceId, categoryProfiles, defaultProfile?.id]);

  const selectedReferenceProfile = useMemo(
    () => categoryProfiles.find((profile) => profile.id === analyzerDraft.referenceId) ?? defaultProfile ?? null,
    [analyzerDraft.referenceId, categoryProfiles, defaultProfile]
  );

  const deferredProfileColumns = useDeferredValue(profileDraft.columns);
  const deferredProfileRows = useDeferredValue(profileDraft.rows);
  const deferredAnalyzerColumns = useDeferredValue(analyzerDraft.columns);
  const deferredAnalyzerRows = useDeferredValue(analyzerDraft.rows);

  const profileLiveIssues = useMemo(
    () =>
      inspectSizeChart(deferredProfileColumns, deferredProfileRows, {
        categoryName: selectedCategory?.name,
      }).issues,
    [deferredProfileColumns, deferredProfileRows, selectedCategory?.name]
  );

  const analyzerLiveIssues = useMemo(
    () =>
      inspectSizeChart(deferredAnalyzerColumns, deferredAnalyzerRows, {
        categoryName: selectedCategory?.name,
        expectedColumns: selectedReferenceProfile?.chart_columns,
      }).issues,
    [deferredAnalyzerColumns, deferredAnalyzerRows, selectedCategory?.name, selectedReferenceProfile?.chart_columns]
  );

  const recommendation = useMemo<RecommendationResult | null>(() => {
    if (!selectedReferenceProfile) return null;
    if (analyzerDraft.columns.length === 0 || analyzerDraft.rows.length === 0) return null;
    if (Object.keys(selectedReferenceProfile.preferred_metrics).length === 0) return null;

    return recommendSize({
      referenceMetrics: selectedReferenceProfile.preferred_metrics,
      referenceSize: selectedReferenceProfile.preferred_size,
      candidateColumns: analyzerDraft.columns,
      candidateRows: analyzerDraft.rows.filter((row) => row.size.trim().length > 0),
    });
  }, [analyzerDraft.columns, analyzerDraft.rows, selectedReferenceProfile]);

  async function createCategory() {
    if (!session?.user?.id || !categoryName.trim()) return;
    if (categories.some((category) => category.name.trim() === categoryName.trim())) {
      alert("这个类别已经存在了。");
      return;
    }

    setIsSavingCategory(true);
    const { data, error } = await supabase
      .from("size_advisor_categories")
      .insert({
        user_id: session.user.id,
        name: categoryName.trim(),
        description: categoryDescription.trim() || null,
      })
      .select("*")
      .single();
    setIsSavingCategory(false);

    if (error) {
      alert(error.message);
      return;
    }

    const nextCategory = data as SizeAdvisorCategory;
    setCategories((prev) => [nextCategory, ...prev]);
    setSelectedCategoryId(nextCategory.id);
    setCategoryName("");
    setCategoryDescription("");
    setProfileEditorOpen(false);
    setEditingProfileId(null);
    setProfileDraft(makeProfileDraft(nextCategory.name));
    setAnalyzerDraft(makeAnalyzerDraft());
    setStatusMessage(`已创建类别：${nextCategory.name}`);
  }

  async function deleteCategory(category: SizeAdvisorCategory) {
    if (!confirm(`确定删除类别“${category.name}”以及该类别下的全部参考款吗？`)) return;
    const { error } = await supabase.from("size_advisor_categories").delete().eq("id", category.id);
    if (error) {
      alert(error.message);
      return;
    }

    setCategories((prev) => prev.filter((item) => item.id !== category.id));
    setProfiles((prev) => prev.filter((profile) => profile.category_id !== category.id));
    setSelectedCategoryId((current) => (current === category.id ? "" : current));
  }

  function startCreateProfile() {
    if (!selectedCategory) return;
    setEditingProfileId(null);
    setProfileWarnings([]);
    setProfileDraft(makeProfileDraft(selectedCategory.name));
    setProfileEditorOpen(true);
  }

  function startEditProfile(profile: SizeAdvisorProfile) {
    if (!selectedCategory) return;
    setEditingProfileId(profile.id);
    setProfileWarnings([]);
    setProfileDraft(makeProfileDraft(selectedCategory.name, profile));
    setProfileEditorOpen(true);
  }

  async function saveProfile() {
    if (!session?.user?.id || !selectedCategory) return;
    if (!profileDraft.title.trim()) {
      alert("请先填写参考款名称。");
      return;
    }

    const cleanedRows = normalizeChartRows(
      profileDraft.columns,
      profileDraft.rows.filter(
        (row) =>
          row.size.trim().length > 0 &&
          Object.values(row.values).some((value) => String(value).trim().length > 0)
      )
    );

    if (cleanedRows.length === 0) {
      alert("请至少保留一行有效尺码数据。");
      return;
    }

    const preferredMetrics = buildPreferredMetrics(profileDraft.columns, cleanedRows, profileDraft.preferredSize);
    if (Object.keys(preferredMetrics).length === 0) {
      alert("当前“最合适尺码”还没有可用于比对的有效维度，请检查列名和数值。");
      return;
    }

    setIsSavingProfile(true);
    if (profileDraft.isDefault) {
      await supabase.from("size_advisor_profiles").update({ is_default: false }).eq("category_id", selectedCategory.id);
    }

    const payload = {
      user_id: session.user.id,
      category_id: selectedCategory.id,
      title: profileDraft.title.trim(),
      image_name: profileDraft.imageName || null,
      raw_ocr_text: profileDraft.rawText || null,
      preferred_size: profileDraft.preferredSize.trim().toUpperCase(),
      chart_columns: profileDraft.columns,
      chart_rows: cleanedRows,
      preferred_metrics: preferredMetrics,
      is_default: profileDraft.isDefault || categoryProfiles.length === 0,
      notes: profileDraft.notes.trim() || null,
    };

    if (editingProfileId) {
      const { data, error } = await supabase
        .from("size_advisor_profiles")
        .update(payload)
        .eq("id", editingProfileId)
        .select("*")
        .single();
      setIsSavingProfile(false);
      if (error) {
        alert(error.message);
        return;
      }

      const nextProfile = sanitizeProfileRecord(data);
      setProfiles((prev) =>
        [nextProfile, ...prev.filter((profile) => profile.id !== nextProfile.id)].map((profile) =>
          nextProfile.is_default && profile.category_id === nextProfile.category_id && profile.id !== nextProfile.id
            ? { ...profile, is_default: false }
            : profile
        )
      );
      setStatusMessage("参考款已更新。");
    } else {
      const { data, error } = await supabase.from("size_advisor_profiles").insert(payload).select("*").single();
      setIsSavingProfile(false);
      if (error) {
        alert(error.message);
        return;
      }

      const nextProfile = sanitizeProfileRecord(data);
      setProfiles((prev) =>
        [nextProfile, ...prev].map((profile) =>
          nextProfile.is_default && profile.category_id === nextProfile.category_id && profile.id !== nextProfile.id
            ? { ...profile, is_default: false }
            : profile
        )
      );
      setStatusMessage("参考款已保存。");
    }

    setProfileEditorOpen(false);
    setEditingProfileId(null);
    setProfileDraft(makeProfileDraft(selectedCategory.name));
    setProfileWarnings([]);
  }

  async function deleteProfile(profile: SizeAdvisorProfile) {
    if (!confirm(`确定删除参考款“${profile.title}”吗？`)) return;
    const { error } = await supabase.from("size_advisor_profiles").delete().eq("id", profile.id);
    if (error) {
      alert(error.message);
      return;
    }

    const remaining = categoryProfiles.filter((item) => item.id !== profile.id);
    if (profile.is_default && remaining.length > 0) {
      await supabase.from("size_advisor_profiles").update({ is_default: true }).eq("id", remaining[0].id);
    }

    setProfiles((prev) =>
      prev
        .filter((item) => item.id !== profile.id)
        .map((item) =>
          profile.is_default && item.id === remaining[0]?.id ? { ...item, is_default: true } : item
        )
    );
  }

  async function setDefaultProfile(profile: SizeAdvisorProfile) {
    await supabase.from("size_advisor_profiles").update({ is_default: false }).eq("category_id", profile.category_id);
    const { data, error } = await supabase
      .from("size_advisor_profiles")
      .update({ is_default: true })
      .eq("id", profile.id)
      .select("*")
      .single();

    if (error) {
      alert(error.message);
      return;
    }

    const nextProfile = sanitizeProfileRecord(data);
    setProfiles((prev) =>
      prev.map((item) =>
        item.category_id !== profile.category_id
          ? item
          : item.id === nextProfile.id
            ? nextProfile
            : { ...item, is_default: false }
      )
    );
    setStatusMessage(`默认参考已切换为：${nextProfile.title}`);
  }

  function setProfileChart(columns: string[], rows: SizeChartRow[]) {
    setProfileIssues([]);
    setProfileHasManualEdits(true);
    setProfileDraft((prev) => ({ ...prev, columns, rows }));
  }

  function setAnalyzerChart(columns: string[], rows: SizeChartRow[]) {
    setAnalysisIssues([]);
    setAnalyzerHasManualEdits(true);
    setAnalyzerDraft((prev) => ({ ...prev, columns, rows }));
  }

  async function handleProfileImage(file: File) {
    if (!selectedCategory) return;
    setIsRecognizingProfile(true);

    try {
      const recognition = await recognizeSizeChartImage(file);
      const text = recognition.rawText;
      const parsed = parseSizeChartText(text, {
        categoryName: selectedCategory.name,
        structuredTable: recognition.structuredTable,
      });
      const nextColumns = parsed.columns.length > 0 ? parsed.columns : getSuggestedColumnsForCategory(selectedCategory.name);
      const nextRows = parsed.rows.length > 0 ? parsed.rows : createEmptyChartRows(nextColumns);

      if (profileDraft.previewUrl) URL.revokeObjectURL(profileDraft.previewUrl);

      setProfileDraft((prev) => ({
        ...prev,
        rawText: text,
        columns: nextColumns,
        rows: normalizeChartRows(nextColumns, nextRows),
        imageName: file.name,
        previewUrl: URL.createObjectURL(file),
      }));
      setProfileWarnings(parsed.warnings);
      setProfileIssues(parsed.issues);
      setProfileHasManualEdits(false);
    } catch (error) {
      const message =
        error && typeof error === "object" && "message" in error && typeof error.message === "string"
          ? error.message
          : "图片识别失败，请稍后重试。";
      alert(message);
    } finally {
      setIsRecognizingProfile(false);
    }
  }

  function parseProfileTextAgain() {
    const parsed = parseSizeChartText(profileDraft.rawText, {
      categoryName: selectedCategory?.name,
      expectedColumns: profileDraft.columns,
    });
    const nextColumns =
      parsed.columns.length > 0
        ? parsed.columns
        : profileDraft.columns.length > 0
          ? profileDraft.columns
          : ["肩宽", "胸围", "衣长", "袖长"];
    const nextRows = parsed.rows.length > 0 ? parsed.rows : createEmptyChartRows(nextColumns);
    setProfileDraft((prev) => ({ ...prev, columns: nextColumns, rows: normalizeChartRows(nextColumns, nextRows) }));
    setProfileWarnings(parsed.warnings);
    setProfileIssues(parsed.issues);
    setProfileHasManualEdits(false);
  }

  async function handleAnalyzerImage(file: File) {
    if (!selectedCategory) return;
    setIsRecognizingAnalyzer(true);

    try {
      const recognition = await recognizeSizeChartImage(file);
      const text = recognition.rawText;
      const parsed = parseSizeChartText(text, {
        categoryName: selectedCategory.name,
        expectedColumns: selectedReferenceProfile?.chart_columns,
        structuredTable: recognition.structuredTable,
      });
      const nextColumns = parsed.columns.length > 0 ? parsed.columns : getSuggestedColumnsForCategory(selectedCategory.name);
      const nextRows = parsed.rows.length > 0 ? parsed.rows : createEmptyChartRows(nextColumns);

      if (analyzerDraft.previewUrl) URL.revokeObjectURL(analyzerDraft.previewUrl);

      setAnalyzerDraft((prev) => ({
        ...prev,
        rawText: text,
        columns: nextColumns,
        rows: normalizeChartRows(nextColumns, nextRows),
        imageName: file.name,
        previewUrl: URL.createObjectURL(file),
      }));
      setAnalysisWarnings(parsed.warnings);
      setAnalysisIssues(parsed.issues);
      setAnalyzerHasManualEdits(false);
    } catch (error) {
      const message =
        error && typeof error === "object" && "message" in error && typeof error.message === "string"
          ? error.message
          : "图片识别失败，请稍后重试。";
      alert(message);
    } finally {
      setIsRecognizingAnalyzer(false);
    }
  }

  function parseAnalyzerTextAgain() {
    const parsed = parseSizeChartText(analyzerDraft.rawText, {
      categoryName: selectedCategory?.name,
      expectedColumns: selectedReferenceProfile?.chart_columns ?? analyzerDraft.columns,
    });
    const nextColumns =
      parsed.columns.length > 0
        ? parsed.columns
        : analyzerDraft.columns.length > 0
          ? analyzerDraft.columns
          : ["肩宽", "胸围", "衣长", "袖长"];
    const nextRows = parsed.rows.length > 0 ? parsed.rows : createEmptyChartRows(nextColumns);
    setAnalyzerDraft((prev) => ({ ...prev, columns: nextColumns, rows: normalizeChartRows(nextColumns, nextRows) }));
    setAnalysisWarnings(parsed.warnings);
    setAnalysisIssues(parsed.issues);
    setAnalyzerHasManualEdits(false);
  }

  function saveAnalyzerAsReference() {
    if (!selectedCategory) return;
    setEditingProfileId(null);
    setProfileEditorOpen(true);
    setProfileDraft({
      title: `${selectedCategory.name} 待选款`,
      preferredSize: recommendation?.recommendedSize ?? "L",
      notes: selectedReferenceProfile ? `由待选尺码表转存，参考基准：${selectedReferenceProfile.title}` : "由待选尺码表转存",
      rawText: analyzerDraft.rawText,
      columns: analyzerDraft.columns,
      rows: normalizeChartRows(analyzerDraft.columns, analyzerDraft.rows),
      imageName: analyzerDraft.imageName,
      previewUrl: analyzerDraft.previewUrl,
      isDefault: false,
    });
    setAnalyzerDraft((prev) => ({ ...prev, previewUrl: null }));
  }

  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#EAF1FB] p-6">
        <div className="max-w-lg rounded-[2rem] bg-white p-8 text-center shadow-xl">
          <h1 className="text-2xl font-bold text-slate-800">尺码推荐中心</h1>
          <p className="mt-3 text-sm leading-6 text-slate-500">
            请先在主页登录。登录后，这个页面会保存你的合身参考款，并根据新尺码表给出推荐尺码。
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#EAF1FB]">
      <Sidebar />
      <main className="custom-scrollbar flex-1 overflow-y-auto p-4 md:p-8">
        <div className="mx-auto flex w-full max-w-[1480px] flex-col gap-6">
          {false && (
            <header className="rounded-[2rem] bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="max-w-3xl">
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-500">智能尺码推荐</p>
                <h1 className="mt-2 text-3xl font-bold text-slate-800">根据你现有的合身衣服，为新款自动推荐最该买的尺码</h1>
                <p className="mt-3 text-sm leading-7 text-slate-500">
                  先创建类别，再保存一件你已经确认穿着合适的参考款尺码表。之后上传同类别的新尺码表，系统会自动对齐可比维度，给出推荐尺码、置信度和解释。
                </p>
              </div>
              <div className="grid min-w-[280px] gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold text-slate-500">类别数</p>
                  <p className="mt-2 text-3xl font-bold text-slate-800">{categories.length}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold text-slate-500">参考款数</p>
                  <p className="mt-2 text-3xl font-bold text-slate-800">{profiles.length}</p>
                </div>
              </div>
            </div>
            {statusMessage && (
              <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
                {statusMessage}
              </div>
            )}
            <div className="mt-5 grid gap-3 md:grid-cols-3">
              <div className="rounded-2xl bg-slate-50 px-4 py-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">步骤一</p>
                <p className="mt-2 text-sm font-semibold text-slate-800">创建类别</p>
                <p className="mt-1 text-xs leading-5 text-slate-500">例如短袖、卫衣、衬衫、牛仔裤，先把不同类型衣服分开管理。</p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-4 py-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">步骤二</p>
                <p className="mt-2 text-sm font-semibold text-slate-800">保存参考款</p>
                <p className="mt-1 text-xs leading-5 text-slate-500">上传你穿着合适的尺码表，并标记哪一个尺码最适合你。</p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-4 py-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">步骤三</p>
                <p className="mt-2 text-sm font-semibold text-slate-800">上传待选款</p>
                <p className="mt-1 text-xs leading-5 text-slate-500">系统会自动比对重叠维度，给出推荐尺码和偏宽松/偏修身建议。</p>
              </div>
            </div>
            </header>
          )}

          {statusMessage && (
            <div className="rounded-[2rem] border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-medium text-emerald-700 shadow-sm">
              {statusMessage}
            </div>
          )}

          <div className="grid gap-6 xl:grid-cols-[320px_minmax(0,1fr)]">
            <aside className="space-y-6">
              <section className="rounded-[2rem] bg-white p-6 shadow-sm">
                <h2 className="text-lg font-bold text-slate-800">新增类别</h2>
                <p className="mt-1 text-sm text-slate-500">例如：短袖、衬衫、卫衣、牛仔裤。</p>
                <div className="mt-4 space-y-3">
                  <input
                    value={categoryName}
                    onChange={(event) => setCategoryName(event.target.value)}
                    placeholder="类别名称"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition-colors focus:border-blue-400"
                  />
                  <textarea
                    value={categoryDescription}
                    onChange={(event) => setCategoryDescription(event.target.value)}
                    placeholder="可选：记录版型偏宽松、品牌偏大偏小、面料特征等"
                    className="h-24 w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition-colors focus:border-blue-400"
                  />
                  <button
                    type="button"
                    onClick={createCategory}
                    disabled={isSavingCategory}
                    className={`w-full rounded-xl px-4 py-3 text-sm font-semibold text-white transition-colors ${
                      isSavingCategory ? "cursor-not-allowed bg-slate-300" : "bg-black hover:bg-slate-800"
                    }`}
                  >
                    {isSavingCategory ? "创建中..." : "创建类别"}
                  </button>
                </div>
              </section>

              <section className="rounded-[2rem] bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-800">类别列表</h2>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500">{categories.length}</span>
                </div>
                <div className="space-y-3">
                  {categories.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-400">
                      先创建第一个类别，开始搭建你的个人尺码参考库。
                    </div>
                  ) : (
                    categories.map((category) => {
                      const active = category.id === selectedCategoryId;
                      const count = profiles.filter((profile) => profile.category_id === category.id).length;
                      return (
                        <button
                          key={category.id}
                          type="button"
                          onClick={() => setSelectedCategoryId(category.id)}
                          className={`w-full rounded-2xl border px-4 py-4 text-left transition-all ${
                            active
                              ? "border-blue-300 bg-blue-50 shadow-sm"
                              : "border-slate-100 bg-slate-50 hover:border-slate-200 hover:bg-white"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className={`font-semibold ${active ? "text-blue-700" : "text-slate-700"}`}>{category.name}</p>
                              <p className="mt-1 text-xs text-slate-500">{category.description || "还没有填写类别说明"}</p>
                              <p className="mt-2 text-xs font-semibold text-slate-400">参考款 {count} 个</p>
                            </div>
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                deleteCategory(category);
                              }}
                              className="text-slate-300 transition-colors hover:text-red-500"
                              title="删除类别"
                            >
                              x
                            </button>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </section>
            </aside>

            <section className="space-y-6">
              {!selectedCategory ? (
                <div className="rounded-[2rem] bg-white p-10 text-center shadow-sm">
                  <h2 className="text-2xl font-bold text-slate-800">先选一个类别</h2>
                  <p className="mt-3 text-sm leading-6 text-slate-500">
                    建议从“短袖”这种你最常买的品类开始，先保存一件合身参考款，再去比对新的尺码表。
                  </p>
                </div>
              ) : (
                <>
                  <section className="rounded-[2rem] bg-white p-6 shadow-sm">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                      <div>
                        <p className="text-sm font-semibold text-blue-500">当前类别</p>
                        <h2 className="mt-1 text-2xl font-bold text-slate-800">{selectedCategory.name}</h2>
                        <p className="mt-2 text-sm text-slate-500">{selectedCategory.description || "还没有填写类别说明。"}</p>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="rounded-2xl bg-slate-50 p-4">
                          <p className="text-xs font-semibold text-slate-500">默认参考款</p>
                          <p className="mt-2 text-lg font-bold text-slate-800">{defaultProfile?.title || "还未设置"}</p>
                        </div>
                        <div className="rounded-2xl bg-slate-50 p-4">
                          <p className="text-xs font-semibold text-slate-500">默认参考尺码</p>
                          <p className="mt-2 text-lg font-bold text-slate-800">{defaultProfile?.preferred_size || "-"}</p>
                        </div>
                      </div>
                    </div>
                  </section>

                  <section className="rounded-[2rem] bg-white p-6 shadow-sm">
                    <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                      <div>
                        <h2 className="text-xl font-bold text-slate-800">参考款管理</h2>
                        <p className="text-sm text-slate-500">这里只保存你已经确认穿着合适的衣服，推荐会优先基于这些参考款计算。</p>
                      </div>
                      <div className="flex gap-2">
                        {profileEditorOpen && (
                          <button
                            type="button"
                            onClick={() => {
                              setProfileEditorOpen(false);
                              setEditingProfileId(null);
                              setProfileDraft(makeProfileDraft(selectedCategory.name));
                              setProfileWarnings([]);
                            }}
                            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-100"
                          >
                            取消编辑
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={startCreateProfile}
                          className="rounded-xl bg-black px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
                        >
                          新建参考款
                        </button>
                      </div>
                    </div>

                    <div className="grid gap-4 lg:grid-cols-2">
                      {categoryProfiles.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-slate-200 px-5 py-10 text-center text-sm text-slate-400 lg:col-span-2">
                          这个类别还没有参考款。先上传一张你确认合身的尺码表，并标记最适合你的尺码。
                        </div>
                      ) : (
                        categoryProfiles.map((profile) => (
                          <div key={profile.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-5">
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <div className="flex items-center gap-2">
                                  <h3 className="text-lg font-bold text-slate-800">{profile.title}</h3>
                                  {profile.is_default && (
                                    <span className="rounded-full bg-blue-100 px-2.5 py-1 text-[11px] font-semibold text-blue-700">默认参考</span>
                                  )}
                                </div>
                                <p className="mt-2 text-sm text-slate-500">最合适尺码：{profile.preferred_size}</p>
                                <p className="mt-2 text-xs text-slate-500">{metricSummary(profile)}</p>
                                {profile.notes && <p className="mt-2 text-xs leading-5 text-slate-500">{profile.notes}</p>}
                              </div>
                              <div className="flex gap-2">
                                {!profile.is_default && (
                                  <button
                                    type="button"
                                    onClick={() => setDefaultProfile(profile)}
                                    className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100"
                                  >
                                    设为默认
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => startEditProfile(profile)}
                                  className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100"
                                >
                                  编辑
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteProfile(profile)}
                                  className="rounded-lg border border-rose-200 bg-white px-3 py-1 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50"
                                >
                                  删除
                                </button>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </section>

                  {profileEditorOpen && (
                    <section className="rounded-[2rem] bg-white p-6 shadow-sm">
                      <div className="mb-4 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                        <div>
                          <h2 className="text-xl font-bold text-slate-800">{editingProfileId ? "编辑参考款" : "新增参考款"}</h2>
                          <p className="text-sm text-slate-500">这里填写你确认穿着合适的参考款，它会作为后续推荐的基准。</p>
                        </div>
                        <div className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                          当前类别：<span className="font-semibold text-slate-800">{selectedCategory.name}</span>
                        </div>
                      </div>

                      <div className="mb-5 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
                        <div className="space-y-3">
                          <div>
                            <label className="mb-2 block text-sm font-semibold text-slate-700">参考款名称</label>
                            <input
                              value={profileDraft.title}
                              onChange={(event) => setProfileDraft((prev) => ({ ...prev, title: event.target.value }))}
                              placeholder="例如：基础纯棉短袖"
                              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition-colors focus:border-blue-400"
                            />
                          </div>
                          <div className="grid gap-3 sm:grid-cols-[0.9fr_1.1fr]">
                            <div>
                              <label className="mb-2 block text-sm font-semibold text-slate-700">最合适尺码</label>
                              <input
                                value={profileDraft.preferredSize}
                                onChange={(event) =>
                                  setProfileDraft((prev) => ({ ...prev, preferredSize: event.target.value.toUpperCase() }))
                                }
                                placeholder="L"
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition-colors focus:border-blue-400"
                              />
                            </div>
                            <div className="flex items-end">
                              <label className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700">
                                <input
                                  type="checkbox"
                                  checked={profileDraft.isDefault}
                                  onChange={(event) => setProfileDraft((prev) => ({ ...prev, isDefault: event.target.checked }))}
                                />
                                保存后设为默认参考款
                              </label>
                            </div>
                          </div>
                        </div>
                        <div>
                          <label className="mb-2 block text-sm font-semibold text-slate-700">备注</label>
                          <textarea
                            value={profileDraft.notes}
                            onChange={(event) => setProfileDraft((prev) => ({ ...prev, notes: event.target.value }))}
                            placeholder="例如：版型偏宽松，L 码的肩宽和衣长刚好合适"
                            className="h-full min-h-[132px] w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition-colors focus:border-blue-400"
                          />
                        </div>
                      </div>

                      <ChartEditor
                        heading="参考款尺码表"
                        hint="上传你信任的参考尺码表，OCR 识别后可直接在表格里修正。"
                        rawText={profileDraft.rawText}
                        imageName={profileDraft.imageName}
                        previewUrl={profileDraft.previewUrl}
                        columns={profileDraft.columns}
                        rows={profileDraft.rows}
                        warnings={profileWarnings}
                        issues={profileHasManualEdits ? profileLiveIssues : profileIssues}
                        busy={isRecognizingProfile}
                        onRawTextChange={(value) => setProfileDraft((prev) => ({ ...prev, rawText: value }))}
                        onParseAgain={parseProfileTextAgain}
                        onUpload={handleProfileImage}
                        onColumnChange={(index, value) => {
                          setProfileHasManualEdits(true);
                          const previousColumn = profileDraft.columns[index];
                          setProfileIssues((prev) => removeIssuesForColumn(prev, previousColumn));
                          const next = renameColumn(profileDraft.columns, profileDraft.rows, index, value);
                          setProfileChart(next.columns, next.rows);
                        }}
                        onAddColumn={() => {
                          const next = insertColumn(profileDraft.columns, profileDraft.rows);
                          setProfileChart(next.columns, next.rows);
                        }}
                        onRemoveColumn={(columnIndex) => {
                          setProfileHasManualEdits(true);
                          const removedColumn = profileDraft.columns[columnIndex];
                          setProfileIssues((prev) => removeIssuesForColumn(prev, removedColumn));
                          const next = dropColumnAtIndex(profileDraft.columns, profileDraft.rows, columnIndex);
                          setProfileChart(next.columns, next.rows);
                        }}
                        onRowSizeChange={(rowId, value) =>
                          (setProfileHasManualEdits(true),
                          setProfileIssues((prev) => removeIssuesForRow(prev, rowId)),
                          setProfileDraft((prev) => ({
                            ...prev,
                            rows: prev.rows.map((row) => (row.id === rowId ? { ...row, size: value } : row)),
                          })))
                        }
                        onCellChange={(rowId, columnName, value) =>
                          (setProfileHasManualEdits(true),
                          setProfileIssues((prev) => removeIssuesForCell(prev, rowId, columnName)),
                          setProfileDraft((prev) => ({
                            ...prev,
                            rows: prev.rows.map((row) =>
                              row.id === rowId ? { ...row, values: { ...row.values, [columnName]: value } } : row
                            ),
                          })))
                        }
                        onAddRow={() =>
                          (setProfileHasManualEdits(true),
                          setProfileIssues((prev) => prev),
                          setProfileDraft((prev) => ({ ...prev, rows: [...prev.rows, makeManualRow(prev.columns)] })))
                        }
                        onRemoveRow={(rowId) =>
                          (setProfileHasManualEdits(true),
                          setProfileIssues((prev) => removeIssuesForRow(prev, rowId)),
                          setProfileDraft((prev) => ({ ...prev, rows: prev.rows.filter((row) => row.id !== rowId) })))
                        }
                      />

                      <div className="mt-5 flex justify-end">
                        <button
                          type="button"
                          onClick={saveProfile}
                          disabled={isSavingProfile}
                          className={`rounded-xl px-5 py-3 text-sm font-semibold text-white transition-colors ${
                            isSavingProfile ? "cursor-not-allowed bg-slate-300" : "bg-black hover:bg-slate-800"
                          }`}
                        >
                          {isSavingProfile ? "保存中..." : editingProfileId ? "保存修改" : "保存参考款"}
                        </button>
                      </div>
                    </section>
                  )}

                  <section className="rounded-[2rem] bg-white p-6 shadow-sm">
                    <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                      <div>
                        <h2 className="text-xl font-bold text-slate-800">上传待选款并开始推荐</h2>
                        <p className="text-sm text-slate-500">上传同类别的新尺码表，系统会用你保存的参考款自动做对比推荐。</p>
                      </div>
                      <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                        当前参考：<span className="font-semibold text-slate-800">{selectedReferenceProfile?.title || "还未设置"}</span>
                      </div>
                    </div>

                    <div className="mb-5 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
                      <div>
                        <label className="mb-2 block text-sm font-semibold text-slate-700">选择对比参考款</label>
                        <select
                          value={analyzerDraft.referenceId}
                          onChange={(event) => setAnalyzerDraft((prev) => ({ ...prev, referenceId: event.target.value }))}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition-colors focus:border-blue-400"
                        >
                          {categoryProfiles.length === 0 ? (
                            <option value="">请先保存参考款</option>
                          ) : (
                            categoryProfiles.map((profile) => (
                              <option key={profile.id} value={profile.id}>
                                {profile.title} | {profile.preferred_size}
                                {profile.is_default ? " | 默认" : ""}
                              </option>
                            ))
                          )}
                        </select>
                      </div>
                      <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4">
                        <p className="text-sm font-semibold text-slate-700">推荐逻辑</p>
                        <p className="mt-2 text-sm leading-6 text-slate-500">
                          系统会先归一化列名，再计算新尺码表与参考款之间的重叠维度差值，最后按加权距离给出最接近的推荐尺码。
                        </p>
                      </div>
                    </div>

                    <ChartEditor
                      heading="待选款尺码表"
                      hint="上传准备购买的款式，识别后先校对表格，再看推荐结果会更稳。"
                      rawText={analyzerDraft.rawText}
                      imageName={analyzerDraft.imageName}
                      previewUrl={analyzerDraft.previewUrl}
                      columns={analyzerDraft.columns}
                      rows={analyzerDraft.rows}
                      warnings={analysisWarnings}
                      issues={analyzerHasManualEdits ? analyzerLiveIssues : analysisIssues}
                      busy={isRecognizingAnalyzer}
                      onRawTextChange={(value) => setAnalyzerDraft((prev) => ({ ...prev, rawText: value }))}
                      onParseAgain={parseAnalyzerTextAgain}
                      onUpload={handleAnalyzerImage}
                      onColumnChange={(index, value) => {
                        setAnalyzerHasManualEdits(true);
                        const previousColumn = analyzerDraft.columns[index];
                        setAnalysisIssues((prev) => removeIssuesForColumn(prev, previousColumn));
                        const next = renameColumn(analyzerDraft.columns, analyzerDraft.rows, index, value);
                        setAnalyzerChart(next.columns, next.rows);
                      }}
                      onAddColumn={() => {
                        const next = insertColumn(analyzerDraft.columns, analyzerDraft.rows);
                        setAnalyzerChart(next.columns, next.rows);
                      }}
                      onRemoveColumn={(columnIndex) => {
                        setAnalyzerHasManualEdits(true);
                        const removedColumn = analyzerDraft.columns[columnIndex];
                        setAnalysisIssues((prev) => removeIssuesForColumn(prev, removedColumn));
                        const next = dropColumnAtIndex(analyzerDraft.columns, analyzerDraft.rows, columnIndex);
                        setAnalyzerChart(next.columns, next.rows);
                      }}
                      onRowSizeChange={(rowId, value) =>
                        (setAnalyzerHasManualEdits(true),
                        setAnalysisIssues((prev) => removeIssuesForRow(prev, rowId)),
                        setAnalyzerDraft((prev) => ({
                          ...prev,
                          rows: prev.rows.map((row) => (row.id === rowId ? { ...row, size: value } : row)),
                        })))
                      }
                      onCellChange={(rowId, columnName, value) =>
                        (setAnalyzerHasManualEdits(true),
                        setAnalysisIssues((prev) => removeIssuesForCell(prev, rowId, columnName)),
                        setAnalyzerDraft((prev) => ({
                          ...prev,
                          rows: prev.rows.map((row) =>
                            row.id === rowId ? { ...row, values: { ...row.values, [columnName]: value } } : row
                          ),
                        })))
                      }
                      onAddRow={() =>
                        (setAnalyzerHasManualEdits(true),
                        setAnalysisIssues((prev) => prev),
                        setAnalyzerDraft((prev) => ({ ...prev, rows: [...prev.rows, makeManualRow(prev.columns)] })))
                      }
                      onRemoveRow={(rowId) =>
                        (setAnalyzerHasManualEdits(true),
                        setAnalysisIssues((prev) => removeIssuesForRow(prev, rowId)),
                        setAnalyzerDraft((prev) => ({ ...prev, rows: prev.rows.filter((row) => row.id !== rowId) })))
                      }
                    />
                  </section>

                  <section className="rounded-[2rem] bg-white p-6 shadow-sm">
                    <div className="mb-4 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                      <div>
                        <h2 className="text-xl font-bold text-slate-800">推荐结果</h2>
                        <p className="text-sm text-slate-500">你修改表格后，这里的推荐结果会即时刷新。</p>
                      </div>
                      {recommendation && analyzerDraft.columns.length > 0 && (
                        <button
                          type="button"
                          onClick={saveAnalyzerAsReference}
                          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-100"
                        >
                          将当前表格转存为参考款
                        </button>
                      )}
                    </div>

                    {!selectedReferenceProfile ? (
                      <div className="rounded-2xl border border-dashed border-slate-200 px-5 py-10 text-center text-sm text-slate-400">
                        先在这个类别里保存至少一个参考款，推荐功能才会开始工作。
                      </div>
                    ) : !recommendation ? (
                      <div className="rounded-2xl border border-dashed border-slate-200 px-5 py-10 text-center text-sm text-slate-400">
                        上传并校正待选款尺码表后，这里会显示推荐尺码、置信度和原因解释。
                      </div>
                    ) : (
                      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
                        <div className="rounded-2xl bg-slate-50 p-5">
                          <div className="flex items-end justify-between gap-3">
                            <div>
                              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-500">推荐尺码</p>
                              <h3 className="mt-3 text-5xl font-bold text-slate-800">{recommendation.recommendedSize}</h3>
                            </div>
                            <div className="rounded-2xl bg-white px-4 py-3 text-right shadow-sm">
                              <p className="text-xs font-semibold text-slate-500">置信度</p>
                              <p className="mt-1 text-2xl font-bold text-slate-800">{recommendation.confidence}</p>
                              <p className="text-xs text-slate-500">{recommendation.confidenceScore} / 100</p>
                            </div>
                          </div>
                          <p className="mt-4 text-sm leading-6 text-slate-600">{recommendation.summary}</p>
                          <div className="mt-4 rounded-2xl bg-white px-4 py-4 shadow-sm">
                            <p className="text-sm font-semibold text-slate-700">推荐基准</p>
                            <p className="mt-2 text-sm text-slate-500">
                              以 {selectedReferenceProfile.title} 的 {recommendation.comparedReferenceSize} 码为基准，本次共匹配到 {recommendation.matchedMetricCount} 个重叠维度。
                            </p>
                          </div>
                          {recommendation.alternativeFitNotes.length > 0 && (
                            <div className="mt-4 rounded-2xl bg-white px-4 py-4 shadow-sm">
                              <p className="text-sm font-semibold text-slate-700">版型偏好建议</p>
                              <div className="mt-2 space-y-1 text-sm text-slate-500">
                                {recommendation.alternativeFitNotes.map((note) => (
                                  <p key={note}>{note}</p>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="space-y-4">
                          <div className="rounded-2xl bg-slate-50 p-5">
                            <p className="text-sm font-semibold text-slate-700">为什么推荐这个尺码</p>
                            <div className="mt-3 space-y-2 text-sm text-slate-500">
                              {recommendation.reasoning.map((item) => (
                                <p key={item}>{item}</p>
                              ))}
                            </div>
                          </div>

                          <div className="overflow-hidden rounded-2xl border border-slate-200">
                            <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
                              <p className="text-sm font-semibold text-slate-700">关键维度对比</p>
                            </div>
                            <div className="overflow-x-auto">
                              <table className="min-w-full text-sm">
                                <thead className="bg-white">
                                  <tr className="border-b border-slate-200 text-left text-xs font-semibold text-slate-500">
                                    <th className="px-4 py-3">维度</th>
                                    <th className="px-4 py-3">参考值</th>
                                    <th className="px-4 py-3">待选值</th>
                                    <th className="px-4 py-3">差值</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {recommendation.comparisons.map((comparison) => (
                                    <tr key={comparison.metricKey} className="border-b border-slate-100 last:border-b-0">
                                      <td className="px-4 py-3 text-slate-700">{comparison.metricLabel}</td>
                                      <td className="px-4 py-3 text-slate-500">{comparison.referenceValue}</td>
                                      <td className="px-4 py-3 text-slate-500">{comparison.candidateValue}</td>
                                      <td className="px-4 py-3 text-slate-500">
                                        {comparison.delta > 0 ? "+" : ""}
                                        {comparison.delta.toFixed(1)} cm
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </section>
                </>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
