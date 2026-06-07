"use client";

import * as React from "react";
import { useData } from "../DataContext";
import { ChartCard, SectionIntro, SmallSampleBadge } from "../shared";
import { HBarChart, NicheScatter } from "@/components/charts/Charts";
import { calculateNicheMetrics, nicheStageHeatmap } from "@/lib/data/metrics";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { STAGE_LABELS } from "@/lib/constants";
import { formatDuration, pct } from "@/lib/utils";

function heatColor(v: number, max: number): string {
  if (max === 0) return "rgba(37,99,235,0.04)";
  const t = v / max;
  return `rgba(37,99,235,${(0.06 + t * 0.85).toFixed(3)})`;
}

export function NichesPage() {
  const { filtered, setFilters } = useData();
  const metrics = React.useMemo(() => calculateNicheMetrics(filtered), [filtered]);
  const heatmap = React.useMemo(() => nicheStageHeatmap(filtered), [filtered]);

  const barData = metrics
    .filter((m) => !m.smallSample)
    .slice(0, 15)
    .map((m) => ({ name: m.niche, value: +m.nextStepRate.toFixed(1) }));

  const scatterData = metrics
    .filter((m) => m.niche !== "Не определено")
    .map((m) => ({ x: m.calls, y: +m.nextStepRate.toFixed(1), name: m.niche }));

  const worst = [...metrics].filter((m) => !m.smallSample && m.answered >= 5).sort((a, b) => a.nextStepRate - b.nextStepRate)[0];

  return (
    <div className="space-y-5">
      <SectionIntro
        what="Разрез по 33 нишам: где бот работает лучше, а где проседает."
        why="Разные отрасли по-разному реагируют на оффер. Слабые ниши тянут вниз общую конверсию."
        where={worst ? `Самая слабая ниша с достаточной выборкой: «${worst.niche}» (next step ${pct(worst.nextStepRate)}%).` : "Недостаточно данных по нишам."}
        action="Сравните топ-возражение и главную проблему по нишам — это подсказывает, какой скрипт менять адресно."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Next step rate по нишам" description="Доля доведённых до следующего шага (без малых выборок)">
          {barData.length ? <HBarChart data={barData} unit="%" height={420} color="#10b981" /> : <p className="text-sm text-muted-foreground">Недостаточно данных.</p>}
        </ChartCard>
        <ChartCard title="Объём × конверсия" description="Где много звонков, но низкий next step rate — приоритет на улучшение">
          {scatterData.length ? <NicheScatter data={scatterData} height={420} /> : <p className="text-sm text-muted-foreground">Недостаточно данных.</p>}
        </ChartCard>
      </div>

      <ChartCard title="Heatmap: ниши × этапы воронки" description="Доля звонков ниши, дошедших до этапа (темнее = выше)">
        <div className="overflow-x-auto">
          <table className="w-full border-separate border-spacing-0.5 text-xs">
            <thead>
              <tr>
                <th className="sticky left-0 bg-card p-1.5 text-left font-medium text-muted-foreground">Ниша</th>
                {STAGE_LABELS.map((s, i) => (
                  <th key={i} className="p-1.5 text-center font-medium text-muted-foreground">
                    {i}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {heatmap.map((row) => {
                const max = row.stages[0] || 1;
                return (
                  <tr key={row.niche}>
                    <td className="sticky left-0 bg-card p-1.5 font-medium">{row.niche}</td>
                    {row.stages.map((v, i) => (
                      <td
                        key={i}
                        className="rounded p-1.5 text-center tabular-nums"
                        style={{ backgroundColor: heatColor(v, max), color: v / max > 0.6 ? "#fff" : "#334155" }}
                        title={`${row.niche} · этап ${i}: ${v} из ${row.total}`}
                      >
                        {v}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-muted-foreground">Столбцы 0–7 = этапы воронки. Показаны ниши с ≥5 звонками.</p>
        </div>
      </ChartCard>

      <ChartCard title="Таблица по нишам" description="Кликните по нише, чтобы отфильтровать весь дашборд">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ниша</TableHead>
              <TableHead className="text-right">Звонки</TableHead>
              <TableHead className="text-right">Контакты</TableHead>
              <TableHead className="text-right">Ответили %</TableHead>
              <TableHead className="text-right">Оффер %</TableHead>
              <TableHead className="text-right">Вовлеч. %</TableHead>
              <TableHead className="text-right">Next step %</TableHead>
              <TableHead className="text-right">Квал. %</TableHead>
              <TableHead className="text-right">Повторы %</TableHead>
              <TableHead className="text-right">Ср. длит.</TableHead>
              <TableHead>Топ-возражение</TableHead>
              <TableHead>Главная проблема</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {metrics.map((m) => (
              <TableRow key={m.niche} className="cursor-pointer" onClick={() => setFilters({ niche: m.niche })}>
                <TableCell className="font-medium">
                  {m.niche}
                  {m.smallSample && <SmallSampleBadge />}
                </TableCell>
                <TableCell className="text-right tabular-nums">{m.calls}</TableCell>
                <TableCell className="text-right tabular-nums">{m.uniqueContacts}</TableCell>
                <TableCell className="text-right tabular-nums">{pct(m.answerRate)}</TableCell>
                <TableCell className="text-right tabular-nums">{pct(m.offerRate)}</TableCell>
                <TableCell className="text-right tabular-nums">{pct(m.engagementRate)}</TableCell>
                <TableCell className="text-right font-medium tabular-nums text-emerald-600">{pct(m.nextStepRate)}</TableCell>
                <TableCell className="text-right tabular-nums">{pct(m.qualificationRate)}</TableCell>
                <TableCell className="text-right tabular-nums">{pct(m.repeatRate)}</TableCell>
                <TableCell className="text-right tabular-nums">{formatDuration(m.avgDurationSec)}</TableCell>
                <TableCell>
                  {m.topObjection !== "—" ? <Badge variant="warning">{m.topObjection}</Badge> : <span className="text-muted-foreground">—</span>}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">{m.mainLossPoint}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </ChartCard>
    </div>
  );
}
