"use client";

import * as React from "react";
import { useData } from "../DataContext";
import { ChartCard, KpiCard, SectionIntro } from "../shared";
import { VBarChart } from "@/components/charts/Charts";
import {
  attemptsDistribution,
  bestStageByAttempt,
  calculateRepeatMetrics,
  conversionByAttempt,
} from "@/lib/data/metrics";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Repeat, Flame, TrendingUp, Users } from "lucide-react";

export function RepeatsPage({ onOpenContact }: { onOpenContact: (phone: string) => void }) {
  const { filtered } = useData();
  const repeats = React.useMemo(() => calculateRepeatMetrics(filtered), [filtered]);
  const dist = React.useMemo(() => attemptsDistribution(repeats), [repeats]);
  const conv = React.useMemo(() => conversionByAttempt(filtered), [filtered]);
  const stageByAttempt = React.useMemo(() => bestStageByAttempt(filtered), [filtered]);

  const buckets = dist.reduce((acc, d) => ({ ...acc, [d.bucket]: d.contacts }), {} as Record<string, number>);
  const avgAttempts = repeats.length ? filtered.length / repeats.length : 0;

  const fourPlus = repeats.filter((r) => r.attempts >= 4);
  const refusedThenCalled = repeats.filter((r) => r.refusedThenCalled);
  const escalated = repeats.filter((r) => r.escalated && r.attempts > 1);

  const fmtDate = (d: Date | null) => (d ? d.toLocaleDateString("ru-RU") : "—");

  return (
    <div className="space-y-5">
      <SectionIntro
        what="Анализ повторных дозвонов: сколько попыток уходит на контакт и есть ли от них толк."
        why="Лишние повторные звонки после отказа перегревают базу и портят отношение к бренду."
        where={`${fourPlus.length} контактов получили 4+ звонка, ${refusedThenCalled.length} — звонки после явного отказа.`}
        action="Контактам из таблицы «риск перегрева» добавьте suppression rules, чтобы не звонить после «неинтересно»."
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <KpiCard label="1 попытка" value={buckets["1"] ?? 0} icon={Users} />
        <KpiCard label="2 попытки" value={buckets["2"] ?? 0} icon={Repeat} />
        <KpiCard label="3 попытки" value={buckets["3"] ?? 0} icon={Repeat} tone="warning" />
        <KpiCard label="4+ попыток" value={buckets["4+"] ?? 0} icon={Flame} tone="danger" />
        <KpiCard label="Среднее попыток" value={avgAttempts.toFixed(2)} icon={TrendingUp} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard title="Распределение попыток" description="Сколько контактов с каким числом звонков">
          <VBarChart data={dist.map((d) => ({ name: d.bucket, value: d.contacts }))} />
        </ChartCard>
        <ChartCard title="Next step rate по попытке" description="Растёт ли конверсия с повторными звонками">
          <VBarChart data={conv.map((c) => ({ name: c.attempt, value: +c.nextStepRate.toFixed(1) }))} unit="%" color="#10b981" />
        </ChartCard>
        <ChartCard title="Средний достигнутый этап" description="По номеру попытки">
          <VBarChart data={stageByAttempt.map((c) => ({ name: c.attempt, value: +c.avgStage.toFixed(2) }))} color="#8b5cf6" />
        </ChartCard>
      </div>

      <ChartCard title="Контакты (отсортированы по числу попыток)" description="Риск перегрева, эскалация результата и переход к диалогам">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Телефон</TableHead>
              <TableHead className="text-right">Попыток</TableHead>
              <TableHead>Первый</TableHead>
              <TableHead>Последний</TableHead>
              <TableHead>Лучший этап</TableHead>
              <TableHead>Финальный результат</TableHead>
              <TableHead>Флаги</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {repeats.slice(0, 200).map((r) => (
              <TableRow key={r.phone}>
                <TableCell className="font-medium tabular-nums">{r.phone}</TableCell>
                <TableCell className="text-right tabular-nums">{r.attempts}</TableCell>
                <TableCell className="text-xs">{fmtDate(r.firstCall)}</TableCell>
                <TableCell className="text-xs">{fmtDate(r.lastCall)}</TableCell>
                <TableCell className="text-xs">{r.bestStage}</TableCell>
                <TableCell className="text-xs">{r.finalOutcome}</TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {r.overheatRisk && <Badge variant="danger">Перегрев</Badge>}
                    {r.refusedThenCalled && <Badge variant="warning">Звонки после отказа</Badge>}
                    {r.escalated && <Badge variant="success">Эскалация</Badge>}
                  </div>
                </TableCell>
                <TableCell>
                  <Button variant="ghost" size="sm" onClick={() => onOpenContact(r.phone)}>
                    Диалоги
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {repeats.length > 200 && <p className="mt-2 text-xs text-muted-foreground">Показаны первые 200 контактов из {repeats.length}.</p>}
      </ChartCard>

      {escalated.length > 0 && (
        <ChartCard title="Повторный звонок улучшил результат" description="Контакты, где после доп. попытки этап вырос">
          <div className="flex flex-wrap gap-2">
            {escalated.slice(0, 40).map((r) => (
              <button key={r.phone} onClick={() => onOpenContact(r.phone)}>
                <Badge variant="success" className="cursor-pointer tabular-nums">
                  {r.phone} → {r.bestStage}
                </Badge>
              </button>
            ))}
          </div>
        </ChartCard>
      )}
    </div>
  );
}
