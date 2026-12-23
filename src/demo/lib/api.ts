import {
  mockAntigravityDetails,
  mockAntigravityUsage,
  mockBalanceHistory,
  mockClaudeDetails,
  mockClaudeUsage,
  mockCodexDetails,
  mockCodexUsage,
  mockCopilotBalanceHistory,
  mockCopilotCreditSnapshot,
  mockCopilotDetails,
  mockCopilotUsage,
  mockCoreSnapshot,
  mockDayUsageDetail,
  mockDeleteModelData,
  mockGeminiDetails,
  mockGeminiUsage,
  mockMergeModels,
  mockModelCatalog,
  mockModelPerformance,
  mockModelUsageRange,
  mockMistralBalanceHistory,
  mockMistralDetails,
  mockMistralUsage,
  mockOpenCodeBalanceHistory,
  mockOpenCodeCreditSnapshot,
  mockOpenCodeDetails,
  mockOpenCodeUsage,
  mockOpenRouterBalanceHistory,
  mockOpenRouterStatus,
  mockSpeedSummary,
  mockRequestFilterOptions,
  mockCountRequests,
  mockExportRequests,
} from "./mock";
import type {
  AntigravityDetails,
  AntigravityUsageRange,
  BalanceSnapshot,
  ClaudeDetails,
  ClaudeDetailsTab,
  ClaudeUsageRange,
  CodexDetails,
  CodexUsageRange,
  CopilotCreditSnapshot,
  CopilotDetails,
  CopilotUsageRange,
  DashboardSummary,
  DayUsageDetail,
  GeminiDetails,
  GeminiUsageRange,
  LogExportResult,
  ModelCatalogEntry,
  ModelMutationResult,
  ModelPerformance,
  ModelRef,
  ModelUsage,
  MistralDetails,
  MistralUsageRange,
  OpenCodeCreditSnapshot,
  OpenCodeDetails,
  OpenCodeUsageRange,
  OpenRouterSnapshot,
  RefreshResult,
  RequestCount,
  RequestExportResult,
  RequestFilterOptions,
  RequestFilters,
  RequestSource,
  SpeedSummary,
} from "./types";

const wait = (ms: number) =>
  new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/**
 * Website-only data adapter. It mirrors the async surface used by the
 * dashboard, but every call resolves from the local deterministic mock. There
 * is no Tauri, proxy, network, or persistence layer here.
 */
export async function getCoreSnapshot(): Promise<DashboardSummary> {
  await wait(120);
  return mockCoreSnapshot();
}

export async function refreshCore(): Promise<RefreshResult> {
  await wait(500);
  return {
    snapshot: mockCoreSnapshot(),
    deepseekError: null,
    copilotBillingError: null,
    opencodeError: null,
    opencodeBillingError: null,
    openrouterError: null,
    mistralError: null,
  };
}

export async function getDayUsageDetail(date: string): Promise<DayUsageDetail> {
  await wait(120);
  return mockDayUsageDetail(date);
}

export async function getBalanceHistory({
  currency,
  since,
  until,
}: {
  currency: string;
  since: number;
  until: number;
}): Promise<BalanceSnapshot[]> {
  await wait(120);
  return mockBalanceHistory(since, until, currency);
}

export async function getModelCatalog(): Promise<ModelCatalogEntry[]> {
  await wait(80);
  return mockModelCatalog();
}

export async function getModelPerformance(
  since?: number,
  until?: number,
): Promise<ModelPerformance> {
  await wait(120);
  return mockModelPerformance(since, until);
}

/** Per-model usage scoped to an arbitrary `[since, until)` window. */
export async function getModelUsageRange(
  since: number,
  until: number,
): Promise<ModelUsage[]> {
  await wait(120);
  return mockModelUsageRange(since, until);
}

export async function getSpeedSummary(
  since: number,
  until: number,
): Promise<SpeedSummary> {
  await wait(120);
  return mockSpeedSummary(since, until);
}

export async function getClaudeUsage({
  since,
  until,
  bucket,
}: {
  since: number;
  until: number;
  bucket: "hour" | "day";
}): Promise<ClaudeUsageRange> {
  await wait(100);
  return mockClaudeUsage(since, until, bucket);
}

export async function getClaudeDetails({
  since,
  until,
  tab,
}: {
  since: number;
  until: number;
  tab: ClaudeDetailsTab;
}): Promise<ClaudeDetails> {
  await wait(100);
  return mockClaudeDetails(since, until, tab);
}

export async function exportClaudeDetails({
  since,
  until,
  tab,
}: {
  since: number;
  until: number;
  tab: ClaudeDetailsTab;
}): Promise<RequestExportResult> {
  await wait(200);
  const details = mockClaudeDetails(since, until, tab);
  const header =
    "tab,label,sublabel,total_tokens,cache_hit_rate,api_value_usd,turns,sessions";
  const lines = details.rows.map((r) =>
    [
      tab,
      JSON.stringify(r.label),
      JSON.stringify(r.sublabel ?? ""),
      r.totalTokens,
      r.cacheHitRate.toFixed(4),
      r.apiValueUsd.toFixed(6),
      r.turns,
      r.sessions,
    ].join(","),
  );
  const fileName = `claude-${tab}.csv`;
  triggerBlobDownload([header, ...lines].join("\n"), fileName);
  return { path: fileName, fileName, rows: details.rows.length, since, until };
}

export async function getCodexUsage({
  since,
  until,
  bucket,
}: {
  since: number;
  until: number;
  bucket: "hour" | "day";
}): Promise<CodexUsageRange> {
  await wait(100);
  return mockCodexUsage(since, until, bucket);
}

export async function getCodexDetails({
  since,
  until,
  tab,
}: {
  since: number;
  until: number;
  tab: ClaudeDetailsTab;
}): Promise<CodexDetails> {
  await wait(100);
  return mockCodexDetails(since, until, tab);
}

export async function exportCodexDetails({
  since,
  until,
  tab,
}: {
  since: number;
  until: number;
  tab: ClaudeDetailsTab;
}): Promise<RequestExportResult> {
  await wait(200);
  const details = mockCodexDetails(since, until, tab);
  const header =
    "tab,label,sublabel,total_tokens,reasoning_tokens,cache_hit_rate,api_value_usd,turns,sessions";
  const lines = details.rows.map((r) =>
    [
      tab,
      JSON.stringify(r.label),
      JSON.stringify(r.sublabel ?? ""),
      r.totalTokens,
      r.reasoningTokens,
      r.cacheHitRate.toFixed(4),
      r.apiValueUsd.toFixed(6),
      r.turns,
      r.sessions,
    ].join(","),
  );
  const fileName = `codex-${tab}.csv`;
  triggerBlobDownload([header, ...lines].join("\n"), fileName);
  return { path: fileName, fileName, rows: details.rows.length, since, until };
}

export async function getCopilotUsage({
  since,
  until,
  bucket,
}: {
  since: number;
  until: number;
  bucket: "hour" | "day";
}): Promise<CopilotUsageRange> {
  await wait(100);
  return mockCopilotUsage(since, until, bucket);
}

export async function getCopilotDetails({
  since,
  until,
  tab,
}: {
  since: number;
  until: number;
  tab: ClaudeDetailsTab;
}): Promise<CopilotDetails> {
  await wait(100);
  return mockCopilotDetails(since, until, tab);
}

export async function exportCopilotDetails({
  since,
  until,
  tab,
}: {
  since: number;
  until: number;
  tab: ClaudeDetailsTab;
}): Promise<RequestExportResult> {
  await wait(200);
  const details = mockCopilotDetails(since, until, tab);
  const header =
    "tab,label,sublabel,source_kinds,total_tokens,reasoning_tokens,cache_hit_rate,api_value_usd,turns,sessions";
  const lines = details.rows.map((r) =>
    [
      tab,
      JSON.stringify(r.label),
      JSON.stringify(r.sublabel ?? ""),
      JSON.stringify(r.sourceKind ?? ""),
      r.totalTokens,
      r.reasoningTokens,
      r.cacheHitRate.toFixed(4),
      r.apiValueUsd.toFixed(6),
      r.turns,
      r.sessions,
    ].join(","),
  );
  const fileName = `copilot-${tab}.csv`;
  triggerBlobDownload([header, ...lines].join("\n"), fileName);
  return { path: fileName, fileName, rows: details.rows.length, since, until };
}

/** Copilot credit balance history for the shared BalanceChart. */
export async function getCopilotBalanceHistory({
  since,
  until,
}: {
  since: number;
  until: number;
}): Promise<BalanceSnapshot[]> {
  await wait(120);
  return mockCopilotBalanceHistory(since, until);
}

/** Forces an immediate Copilot billing poll (manual refresh). */
export async function refreshCopilotBilling(): Promise<CopilotCreditSnapshot | null> {
  await wait(400);
  return mockCopilotCreditSnapshot();
}

export async function getAntigravityUsage({
  since,
  until,
  bucket,
}: {
  since: number;
  until: number;
  bucket: "hour" | "day";
}): Promise<AntigravityUsageRange> {
  await wait(100);
  return mockAntigravityUsage(since, until, bucket);
}

export async function getAntigravityDetails({
  since,
  until,
  tab,
}: {
  since: number;
  until: number;
  tab: ClaudeDetailsTab;
}): Promise<AntigravityDetails> {
  await wait(100);
  return mockAntigravityDetails(since, until, tab);
}

export async function exportAntigravityDetails({
  since,
  until,
  tab,
}: {
  since: number;
  until: number;
  tab: ClaudeDetailsTab;
}): Promise<RequestExportResult> {
  await wait(200);
  const details = mockAntigravityDetails(since, until, tab);
  const header =
    "tab,label,sublabel,source_kinds,total_tokens,reasoning_tokens,cache_hit_rate,api_value_usd,turns,sessions";
  const lines = details.rows.map((r) =>
    [
      tab,
      JSON.stringify(r.label),
      JSON.stringify(r.sublabel ?? ""),
      JSON.stringify(r.sourceKind ?? ""),
      r.totalTokens,
      r.reasoningTokens,
      r.cacheHitRate.toFixed(4),
      r.apiValueUsd.toFixed(6),
      r.turns,
      r.sessions,
    ].join(","),
  );
  const fileName = `antigravity-${tab}.csv`;
  triggerBlobDownload([header, ...lines].join("\n"), fileName);
  return { path: fileName, fileName, rows: details.rows.length, since, until };
}

export async function getGeminiUsage({
  since,
  until,
  bucket,
}: {
  since: number;
  until: number;
  bucket: "hour" | "day";
}): Promise<GeminiUsageRange> {
  await wait(100);
  return mockGeminiUsage(since, until, bucket);
}

export async function getGeminiDetails({
  since,
  until,
  tab,
}: {
  since: number;
  until: number;
  tab: ClaudeDetailsTab;
}): Promise<GeminiDetails> {
  await wait(100);
  return mockGeminiDetails(since, until, tab);
}

export async function exportGeminiDetails({
  since,
  until,
  tab,
}: {
  since: number;
  until: number;
  tab: ClaudeDetailsTab;
}): Promise<RequestExportResult> {
  await wait(200);
  const details = mockGeminiDetails(since, until, tab);
  const header =
    "tab,label,sublabel,source_kinds,total_tokens,reasoning_tokens,cache_hit_rate,api_value_usd,turns,sessions";
  const lines = details.rows.map((r) =>
    [
      tab,
      JSON.stringify(r.label),
      JSON.stringify(r.sublabel ?? ""),
      JSON.stringify(r.sourceKind ?? ""),
      r.totalTokens,
      r.reasoningTokens,
      r.cacheHitRate.toFixed(4),
      r.apiValueUsd.toFixed(6),
      r.turns,
      r.sessions,
    ].join(","),
  );
  const fileName = `gemini-${tab}.csv`;
  triggerBlobDownload([header, ...lines].join("\n"), fileName);
  return { path: fileName, fileName, rows: details.rows.length, since, until };
}

export async function getOpenCodeUsage({
  since,
  until,
  bucket,
}: {
  since: number;
  until: number;
  bucket: "hour" | "day";
}): Promise<OpenCodeUsageRange> {
  await wait(100);
  return mockOpenCodeUsage(since, until, bucket);
}

export async function getOpenCodeDetails({
  since,
  until,
  tab,
}: {
  since: number;
  until: number;
  tab: ClaudeDetailsTab;
}): Promise<OpenCodeDetails> {
  await wait(100);
  return mockOpenCodeDetails(since, until, tab);
}

export async function exportOpenCodeDetails({
  since,
  until,
  tab,
}: {
  since: number;
  until: number;
  tab: ClaudeDetailsTab;
}): Promise<RequestExportResult> {
  await wait(200);
  const details = mockOpenCodeDetails(since, until, tab);
  const header =
    "tab,label,sublabel,source_kinds,total_tokens,reasoning_tokens,cache_hit_rate,api_value_usd,turns,sessions";
  const lines = details.rows.map((r) =>
    [
      tab,
      JSON.stringify(r.label),
      JSON.stringify(r.sublabel ?? ""),
      JSON.stringify(r.sourceKind ?? ""),
      r.totalTokens,
      r.reasoningTokens,
      r.cacheHitRate.toFixed(4),
      r.apiValueUsd.toFixed(6),
      r.turns,
      r.sessions,
    ].join(","),
  );
  const fileName = `opencode-${tab}.csv`;
  triggerBlobDownload([header, ...lines].join("\n"), fileName);
  return { path: fileName, fileName, rows: details.rows.length, since, until };
}

/** OpenCode Zen credit balance history for the shared BalanceChart. */
export async function getOpenCodeBalanceHistory({
  since,
  until,
}: {
  since: number;
  until: number;
}): Promise<BalanceSnapshot[]> {
  await wait(120);
  return mockOpenCodeBalanceHistory(since, until);
}

/** Forces an immediate OpenCode Zen credit balance poll (manual refresh). */
export async function refreshOpenCodeBilling(): Promise<OpenCodeCreditSnapshot | null> {
  await wait(300);
  return mockOpenCodeCreditSnapshot();
}

/** OpenRouter credit balance history for the shared BalanceChart. */
export async function getOpenRouterBalanceHistory({
  since,
  until,
}: {
  since: number;
  until: number;
}): Promise<BalanceSnapshot[]> {
  await wait(120);
  return mockOpenRouterBalanceHistory(since, until);
}

/** Forces an immediate OpenRouter balance poll (manual refresh). */
export async function refreshOpenRouterBalance(): Promise<OpenRouterSnapshot | null> {
  await wait(300);
  return mockOpenRouterStatus().latest;
}

/** Unthrottled manual refresh of Mistral billing/limits. Always succeeds in
 * the demo; resolves null like the app does on a successful poll. */
export async function refreshMistral(): Promise<string | null> {
  await wait(300);
  return null;
}

/** Mistral included-API-budget history for the shared BalanceChart. */
export async function getMistralBalanceHistory({
  since,
  until,
}: {
  since: number;
  until: number;
}): Promise<BalanceSnapshot[]> {
  await wait(120);
  return mockMistralBalanceHistory(since, until);
}

export async function getMistralUsage({
  since,
  until,
  bucket,
}: {
  since: number;
  until: number;
  bucket: "hour" | "day";
}): Promise<MistralUsageRange> {
  await wait(100);
  return mockMistralUsage(since, until, bucket);
}

export async function getMistralDetails({
  since,
  until,
}: {
  since: number;
  until: number;
}): Promise<MistralDetails> {
  await wait(100);
  return mockMistralDetails(since, until);
}

export async function exportMistralDetails({
  since,
  until,
  tab,
}: {
  since: number;
  until: number;
  tab: "sessions" | "projects" | "models";
}): Promise<RequestExportResult> {
  await wait(200);
  const details = mockMistralDetails(since, until);
  let header: string;
  let lines: string[];
  if (tab === "sessions") {
    header =
      "tab,session_id,title,model,project,total_tokens,cost_usd,updated_at";
    lines = details.sessions.map((s) =>
      [
        tab,
        s.sessionId,
        JSON.stringify(s.title ?? ""),
        JSON.stringify(s.model),
        JSON.stringify(s.projectLabel ?? ""),
        s.totalTokens,
        s.costUsd.toFixed(6),
        s.updatedAt,
      ].join(","),
    );
  } else if (tab === "projects") {
    header =
      "tab,label,sublabel,source_kinds,total_tokens,cache_hit_rate,api_value_usd,turns,sessions";
    lines = details.projects.map((r) =>
      [
        tab,
        JSON.stringify(r.label),
        JSON.stringify(r.sublabel ?? ""),
        JSON.stringify(r.sourceKind ?? ""),
        r.totalTokens,
        r.cacheHitRate.toFixed(4),
        r.apiValueUsd.toFixed(6),
        r.turns,
        r.sessions,
      ].join(","),
    );
  } else {
    header = "tab,model,total_tokens,cache_hit_rate,requests";
    lines = details.models.map((m) =>
      [
        tab,
        JSON.stringify(m.model),
        m.totalTokens,
        m.cacheHitRate.toFixed(4),
        m.requests,
      ].join(","),
    );
  }
  const fileName = `mistral-${tab}.csv`;
  triggerBlobDownload([header, ...lines].join("\n"), fileName);
  return { path: fileName, fileName, rows: lines.length, since, until };
}

export async function deleteModelData(
  models: ModelRef[],
): Promise<ModelMutationResult> {
  await wait(180);
  return mockDeleteModelData(models);
}

export async function mergeModels(
  sources: ModelRef[],
  targetModel: ModelRef,
): Promise<ModelMutationResult> {
  await wait(180);
  return mockMergeModels(sources, targetModel);
}

/** Distinct models and endpoints for the export filter dropdowns. */
export async function getRequestFilterOptions(
  source: RequestSource = "ollama",
): Promise<RequestFilterOptions> {
  await wait(80);
  return mockRequestFilterOptions(source);
}

/** Live match count for the export dialog, with the resolved window. */
export async function countRequests(
  filters: RequestFilters,
): Promise<RequestCount> {
  await wait(120);
  return mockCountRequests(filters);
}

/**
 * Exports the filtered request history to CSV. The demo has no backend, so
 * the CSV is built in memory and downloaded via a Blob, returning a synthetic
 * result so the success UI renders identically.
 */
export async function exportRequests(
  filters: RequestFilters,
): Promise<RequestExportResult> {
  await wait(250);
  const { csv, result } = mockExportRequests(filters);
  triggerBlobDownload(csv, result.fileName);
  return result;
}

/**
 * The demo has no client-side log file, so log export always fails with the
 * same "desktop app only" error the app throws outside Tauri; the UI renders
 * its error banner instead of pretending to succeed.
 */
export async function exportLogs(_minutes: number): Promise<LogExportResult> {
  throw new Error("Log export is only available in the desktop app.");
}

function triggerBlobDownload(csv: string, fileName: string): void {
  // A UTF-8 BOM so spreadsheet apps read non-ASCII model names correctly.
  const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Opens a URL in the user's default browser. The demo has no Tauri shell, so
 * this is a plain window open; callers already guard with their own fallback.
 */
export async function openExternal(url: string): Promise<void> {
  window.open(url, "_blank", "noopener,noreferrer");
}

export async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = value;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const copied = document.execCommand("copy");
    textarea.remove();
    return copied;
  }
}
