"use client";

import * as React from "react";
import { useData } from "../DataContext";
import { SectionIntro } from "../shared";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { generateRecommendations } from "@/lib/data/recommendations";
import type { CallRecord, Recommendation, Severity } from "@/types";
import { FlaskConical, Database, ArrowRight, Target } from "lucide-react";

const sevLabel: Record<Severity, { label: string; variant: "danger" | "warning" | "muted" }> = {
  high: { label: "Высокий приоритет", variant: "danger" },
  medium: { label: "Средний приоритет", variant: "warning" },
  low: { label: "Низкий приоритет", variant: "muted" },
};

function RecCard({ rec, onOpenExamples }: { rec: Recommendation; onOpenExamples: (ids: string[]) => void }) {
  const sev = sevLabel[rec.severity];
  return (
    <Card>
      <CardContent className="space-y-3 p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            {rec.isDataQualityBug ? (
              <Database className="h-5 w-5 text-rose-500" />
            ) : (
              <FlaskConical className="h-5 w-5 text-primary" />
            )}
            <h3 className="font-semibold">{rec.title}</h3>
          </div>
          <div className="flex gap-1.5">
            <Badge variant={sev.variant}>{sev.label}</Badge>
            {rec.isDataQualityBug && <Badge variant="outline">Data quality bug</Badge>}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Проблема" text={rec.problem} />
          <Field label="Где видно в данных" text={rec.evidence} highlight />
          <Field label="Что изменить" text={rec.action} />
          <Field label="Ожидаемый эффект" text={rec.expectedEffect} />
        </div>

        {rec.affectedNiches.length > 0 && (
          <div>
            <p className="mb-1 text-xs font-semibold text-muted-foreground">Затронутые ниши</p>
            <div className="flex flex-wrap gap-1">
              {rec.affectedNiches.map((n) => (
                <Badge key={n} variant="secondary">
                  {n}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {rec.abTest && (
          <div className="rounded-lg border border-primary/20 bg-primary/[0.03] p-3">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-primary">
              <FlaskConical className="h-4 w-4" /> {rec.abTest.name}
            </p>
            <div className="mt-2 space-y-2">
              {rec.abTest.variantA && (
                <div className="rounded-md border bg-card p-2.5">
                  <p className="text-xs font-semibold text-muted-foreground">Вариант A (текущий)</p>
                  <p className="mt-1 text-xs italic">«{rec.abTest.variantA}»</p>
                </div>
              )}
              <div className="rounded-md border border-emerald-200 bg-emerald-50/50 p-2.5">
                <p className="text-xs font-semibold text-emerald-700">Вариант B (гипотеза)</p>
                <p className="mt-1 text-xs italic">«{rec.abTest.variantB}»</p>
              </div>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
              <span className="flex items-center gap-1 font-medium text-foreground">
                <Target className="h-3.5 w-3.5" /> Главная метрика:
              </span>
              <Badge variant="default">{rec.abTest.primaryMetric}</Badge>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-muted-foreground">Вторичные:</span>
              {rec.abTest.secondaryMetrics.map((s) => (
                <Badge key={s} variant="outline" className="text-[10px]">
                  {s}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {rec.exampleCallIds.length > 0 && (
          <Button variant="outline" size="sm" onClick={() => onOpenExamples(rec.exampleCallIds)}>
            Открыть примеры диалогов ({rec.exampleCallIds.length}) <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function Field({ label, text, highlight }: { label: string; text: string; highlight?: boolean }) {
  return (
    <div>
      <p className="text-xs font-semibold text-muted-foreground">{label}</p>
      <p className={`mt-0.5 text-sm leading-relaxed ${highlight ? "font-medium text-foreground" : "text-foreground/90"}`}>{text}</p>
    </div>
  );
}

export function RecommendationsPage({ onOpenExamples }: { onOpenExamples: (records: CallRecord[]) => void }) {
  const { filtered } = useData();
  const recs = React.useMemo(() => generateRecommendations(filtered), [filtered]);
  const byId = React.useMemo(() => new Map(filtered.map((r) => [r.id, r])), [filtered]);

  const openExamples = (ids: string[]) => {
    const records = ids.map((id) => byId.get(id)).filter((r): r is CallRecord => !!r);
    onOpenExamples(records);
  };

  return (
    <div className="space-y-5">
      <SectionIntro
        what="Автоматические рекомендации, привязанные к конкретным цифрам текущего среза данных."
        why="Рекомендации отсортированы по масштабу проблемы: сверху — то, что бьёт по конверсии сильнее всего."
        where="Каждая карточка показывает, сколько звонков вызвали рекомендацию, и какие ниши затронуты."
        action="Начните с верхней карточки: запустите её A/B-тест и отслеживайте главную метрику."
      />

      {recs.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            Под текущие фильтры рекомендаций нет — расширьте выборку.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {recs.map((rec) => (
            <RecCard key={rec.id} rec={rec} onOpenExamples={openExamples} />
          ))}
        </div>
      )}
    </div>
  );
}
