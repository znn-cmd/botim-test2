"use client";

import * as React from "react";
import type { CallRecord, ObjectionType } from "@/types";
import { parseCsv } from "@/lib/data/parseCsv";
import { normalizeAll } from "@/lib/data/normalizeCall";

export interface Filters {
  search: string;
  dateFrom: string;
  dateTo: string;
  niche: string;
  status: string;
  endReason: string;
  stage: string; // reachedStage label or "all"
  outcome: string;
  lossPoint: string;
  objection: string;
  repeat: "all" | "first" | "repeat";
  technical: "all" | "with" | "without";
  hasText: "all" | "yes" | "no";
  hasReply: "all" | "yes" | "no";
}

export const DEFAULT_FILTERS: Filters = {
  search: "",
  dateFrom: "",
  dateTo: "",
  niche: "all",
  status: "all",
  endReason: "all",
  stage: "all",
  outcome: "all",
  lossPoint: "all",
  objection: "all",
  repeat: "all",
  technical: "all",
  hasText: "all",
  hasReply: "all",
};

interface DataState {
  loading: boolean;
  error: string | null;
  source: "google" | "upload" | null;
  allRecords: CallRecord[];
  filtered: CallRecord[];
  filters: Filters;
  setFilters: (f: Partial<Filters>) => void;
  resetFilters: () => void;
  reload: () => void;
  loadFromCsv: (csv: string) => void;
}

const DataCtx = React.createContext<DataState | null>(null);

export function useData() {
  const ctx = React.useContext(DataCtx);
  if (!ctx) throw new Error("useData must be used within DataProvider");
  return ctx;
}

function applyFilters(records: CallRecord[], f: Filters): CallRecord[] {
  return records.filter((r) => {
    if (f.search) {
      const q = f.search.toLowerCase();
      if (!r.transcript.toLowerCase().includes(q) && !r.phone.includes(q)) return false;
    }
    if (f.dateFrom && r.date && r.date < f.dateFrom) return false;
    if (f.dateTo && r.date && r.date > f.dateTo) return false;
    if (f.niche !== "all" && r.niche !== f.niche) return false;
    if (f.status !== "all" && r.status !== f.status) return false;
    if (f.endReason !== "all" && r.endReason !== f.endReason) return false;
    if (f.stage !== "all" && r.reachedStage !== f.stage) return false;
    if (f.outcome !== "all" && r.outcome !== f.outcome) return false;
    if (f.lossPoint !== "all" && r.lossPoint !== f.lossPoint) return false;
    if (f.objection !== "all" && !r.objections.includes(f.objection as ObjectionType)) return false;
    if (f.repeat === "first" && r.isRepeatedContact) return false;
    if (f.repeat === "repeat" && !r.isRepeatedContact) return false;
    if (f.technical === "with" && r.technicalFlags.length === 0) return false;
    if (f.technical === "without" && r.technicalFlags.length > 0) return false;
    if (f.hasText === "yes" && !r.hasTranscript) return false;
    if (f.hasText === "no" && r.hasTranscript) return false;
    if (f.hasReply === "yes" && !r.hasUserReply) return false;
    if (f.hasReply === "no" && r.hasUserReply) return false;
    return true;
  });
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [source, setSource] = React.useState<"google" | "upload" | null>(null);
  const [allRecords, setAllRecords] = React.useState<CallRecord[]>([]);
  const [filters, setFiltersState] = React.useState<Filters>(DEFAULT_FILTERS);

  const loadFromCsv = React.useCallback((csv: string) => {
    try {
      const raw = parseCsv(csv);
      const records = normalizeAll(raw);
      setAllRecords(records);
      setSource("upload");
      setError(null);
    } catch {
      setError("Не удалось разобрать CSV-файл. Проверьте формат.");
    }
  }, []);

  const reload = React.useCallback(() => {
    setLoading(true);
    setError(null);
    fetch("/api/calls")
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || `Ошибка загрузки (${res.status})`);
        }
        return res.text();
      })
      .then((csv) => {
        const raw = parseCsv(csv);
        const records = normalizeAll(raw);
        setAllRecords(records);
        setSource("google");
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  React.useEffect(() => {
    reload();
  }, [reload]);

  const setFilters = React.useCallback((f: Partial<Filters>) => {
    setFiltersState((prev) => ({ ...prev, ...f }));
  }, []);

  const resetFilters = React.useCallback(() => setFiltersState(DEFAULT_FILTERS), []);

  const filtered = React.useMemo(() => applyFilters(allRecords, filters), [allRecords, filters]);

  const value: DataState = {
    loading,
    error,
    source,
    allRecords,
    filtered,
    filters,
    setFilters,
    resetFilters,
    reload,
    loadFromCsv,
  };

  return <DataCtx.Provider value={value}>{children}</DataCtx.Provider>;
}
