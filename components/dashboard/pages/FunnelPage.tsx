"use client";

import * as React from "react";
import { useData } from "../DataContext";
import { ChartCard, SectionIntro } from "../shared";
import { FunnelView } from "../FunnelView";
import { HBarChart } from "@/components/charts/Charts";
import { calculateFunnel, lossPointDistribution } from "@/lib/data/metrics";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { pct } from "@/lib/utils";

export function FunnelPage({ onGoToDialogs }: { onGoToDialogs: () => void }) {
  const { filtered, setFilters } = useData();
  const funnel = React.useMemo(() => calculateFunnel(filtered), [filtered]);
  const losses = React.useMemo(() => lossPointDistribution(filtered), [filtered]);
  const total = filtered.length || 1;

  // waterfall: потери между этапами воронки (без первых двух строк-контекста)
  const waterfall = funnel
    .slice(2)
    .map((s) => ({ name: s.label, value: s.dropFromPrev }))
    .filter((s) => s.value > 0);

  const handleLossClick = (lossPoint: string) => {
    setFilters({ lossPoint });
    onGoToDialogs();
  };

  const topLoss = losses.find((l) => l.name !== "Диалог дошёл до результата" && l.name !== "Нет диалога");

  return (
    <div className="space-y-5">
      <SectionIntro
        what="Воронка показывает, какая доля звонков доходит до каждого этапа цепочки диалога."
        why="Самый большой обрыв между этапами — это место, где теряется максимум потенциальных клиентов."
        where={`Крупнейшая сценарная потеря: «${topLoss?.name ?? "—"}» (${topLoss?.value ?? 0} звонков).`}
        action="Кликните по точке потери ниже, чтобы открыть соответствующие диалоги и понять причину."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Основная воронка" description="От звонка до квалификации">
          <FunnelView steps={funnel} />
        </ChartCard>
        <ChartCard title="Waterfall потерь" description="Сколько клиентов теряется между этапами">
          <HBarChart data={waterfall} color="#ef4444" height={320} />
        </ChartCard>
      </div>

      <ChartCard
        title="Распределение точек потери"
        description="Кликните по столбцу, чтобы открыть эти диалоги"
      >
        <HBarChart data={losses.map((l) => ({ name: l.name, value: l.value }))} onBarClick={handleLossClick} height={380} />
      </ChartCard>

      <ChartCard title="Топ-этапов потерь" description="Абсолютные значения и доля от всех звонков">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Точка потери</TableHead>
              <TableHead className="text-right">Звонков</TableHead>
              <TableHead className="text-right">% от всех</TableHead>
              <TableHead className="text-right">Действие</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {losses.map((l) => (
              <TableRow key={l.name}>
                <TableCell className="font-medium">{l.name}</TableCell>
                <TableCell className="text-right tabular-nums">{l.value.toLocaleString("ru-RU")}</TableCell>
                <TableCell className="text-right tabular-nums">{pct((l.value / total) * 100)}%</TableCell>
                <TableCell className="text-right">
                  <button onClick={() => handleLossClick(l.name)} className="text-xs font-medium text-primary hover:underline">
                    Открыть диалоги
                  </button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </ChartCard>
    </div>
  );
}
