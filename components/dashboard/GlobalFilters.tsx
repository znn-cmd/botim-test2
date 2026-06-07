"use client";

import * as React from "react";
import { useData } from "./DataContext";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { STAGE_LABELS } from "@/lib/constants";
import { Search, RotateCcw, X } from "lucide-react";
import type { Filters } from "./DataContext";

function uniqueValues(records: { [k: string]: unknown }[], key: string): string[] {
  const set = new Set<string>();
  for (const r of records) {
    const v = r[key];
    if (typeof v === "string" && v) set.add(v);
  }
  return [...set].sort();
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="min-w-[150px] flex-1">
      <label className="mb-1 block text-[11px] font-medium text-muted-foreground">{label}</label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="h-8 text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value} className="text-xs">
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function GlobalFilters() {
  const { allRecords, filters, setFilters, resetFilters } = useData();

  const niches = React.useMemo(() => uniqueValues(allRecords as never, "niche"), [allRecords]);
  const statuses = React.useMemo(() => uniqueValues(allRecords as never, "status"), [allRecords]);
  const endReasons = React.useMemo(() => uniqueValues(allRecords as never, "endReason"), [allRecords]);
  const outcomes = React.useMemo(() => uniqueValues(allRecords as never, "outcome"), [allRecords]);
  const lossPoints = React.useMemo(() => uniqueValues(allRecords as never, "lossPoint"), [allRecords]);

  const objections = ["Неинтересно", "Уже есть люди / менеджеры", "Не понял оффер", "Недоверие к роботу / ИИ", "Цена", "Не ЛПР", "Неудобно говорить", "Раздражение / негатив"];

  const all = (arr: string[]) => [{ value: "all", label: "Все" }, ...arr.map((v) => ({ value: v, label: v }))];

  const activeCount = Object.entries(filters).filter(([k, v]) => {
    if (k === "search") return v !== "";
    if (k === "dateFrom" || k === "dateTo") return v !== "";
    return v !== "all";
  }).length;

  const set = (patch: Partial<Filters>) => setFilters(patch);

  return (
    <div className="space-y-3 border-b bg-card/60 px-4 py-3 backdrop-blur sm:px-6">
      <div className="flex flex-wrap items-end gap-2">
        <div className="relative min-w-[200px] flex-1">
          <label className="mb-1 block text-[11px] font-medium text-muted-foreground">Поиск по тексту / телефону</label>
          <Search className="pointer-events-none absolute left-2.5 top-[30px] h-4 w-4 text-muted-foreground" />
          <Input
            value={filters.search}
            onChange={(e) => set({ search: e.target.value })}
            placeholder="Например: робот, встреча, 7999..."
            className="h-8 pl-8 text-xs"
          />
        </div>
        <div className="min-w-[120px]">
          <label className="mb-1 block text-[11px] font-medium text-muted-foreground">Период с</label>
          <Input type="date" value={filters.dateFrom} onChange={(e) => set({ dateFrom: e.target.value })} className="h-8 text-xs" />
        </div>
        <div className="min-w-[120px]">
          <label className="mb-1 block text-[11px] font-medium text-muted-foreground">по</label>
          <Input type="date" value={filters.dateTo} onChange={(e) => set({ dateTo: e.target.value })} className="h-8 text-xs" />
        </div>
        {activeCount > 0 && (
          <Button variant="outline" size="sm" onClick={resetFilters} className="h-8">
            <RotateCcw className="h-3.5 w-3.5" /> Сбросить
            <Badge variant="default" className="ml-1">
              {activeCount}
            </Badge>
          </Button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <FilterSelect label="Ниша" value={filters.niche} onChange={(v) => set({ niche: v })} options={all(niches)} />
        <FilterSelect label="Статус" value={filters.status} onChange={(v) => set({ status: v })} options={all(statuses)} />
        <FilterSelect label="Причина завершения" value={filters.endReason} onChange={(v) => set({ endReason: v })} options={all(endReasons)} />
        <FilterSelect
          label="Достигнутый этап"
          value={filters.stage}
          onChange={(v) => set({ stage: v })}
          options={all([...STAGE_LABELS])}
        />
        <FilterSelect label="Результат" value={filters.outcome} onChange={(v) => set({ outcome: v })} options={all(outcomes)} />
        <FilterSelect label="Точка потери" value={filters.lossPoint} onChange={(v) => set({ lossPoint: v })} options={all(lossPoints)} />
        <FilterSelect label="Возражение" value={filters.objection} onChange={(v) => set({ objection: v })} options={all(objections)} />
        <FilterSelect
          label="Контакт"
          value={filters.repeat}
          onChange={(v) => set({ repeat: v as Filters["repeat"] })}
          options={[
            { value: "all", label: "Все" },
            { value: "first", label: "Первый звонок" },
            { value: "repeat", label: "Повторный" },
          ]}
        />
        <FilterSelect
          label="Тех. проблема"
          value={filters.technical}
          onChange={(v) => set({ technical: v as Filters["technical"] })}
          options={[
            { value: "all", label: "Все" },
            { value: "with", label: "Есть флаги" },
            { value: "without", label: "Без флагов" },
          ]}
        />
      </div>
    </div>
  );
}

export function ActiveFilterPills() {
  const { filters, setFilters } = useData();
  const pills: { key: keyof Filters; label: string; reset: Partial<Filters> }[] = [];
  if (filters.lossPoint !== "all") pills.push({ key: "lossPoint", label: `Потеря: ${filters.lossPoint}`, reset: { lossPoint: "all" } });
  if (filters.outcome !== "all") pills.push({ key: "outcome", label: `Результат: ${filters.outcome}`, reset: { outcome: "all" } });
  if (filters.objection !== "all") pills.push({ key: "objection", label: `Возражение: ${filters.objection}`, reset: { objection: "all" } });
  if (filters.niche !== "all") pills.push({ key: "niche", label: `Ниша: ${filters.niche}`, reset: { niche: "all" } });
  if (filters.stage !== "all") pills.push({ key: "stage", label: `Этап: ${filters.stage}`, reset: { stage: "all" } });
  if (!pills.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {pills.map((p) => (
        <button key={p.key} onClick={() => setFilters(p.reset)}>
          <Badge variant="secondary" className="gap-1">
            {p.label} <X className="h-3 w-3" />
          </Badge>
        </button>
      ))}
    </div>
  );
}
