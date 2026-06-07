"use client";

import * as React from "react";
import { useData } from "../DataContext";
import { ChartCard, KpiCard, SectionIntro } from "../shared";
import { HBarChart } from "@/components/charts/Charts";
import { objectionDistribution } from "@/lib/data/metrics";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { pct } from "@/lib/utils";
import type { CallRecord, ObjectionType } from "@/types";
import { MessageSquareWarning, ShieldCheck, HelpCircle, Bot, Wrench } from "lucide-react";

const OBJECTIONS: ObjectionType[] = [
  "Неинтересно",
  "Уже есть люди / менеджеры",
  "Не понял оффер",
  "Недоверие к роботу / ИИ",
  "Цена",
  "Не ЛПР",
  "Неудобно говорить",
  "Раздражение / негатив",
];

function isRecovered(r: CallRecord): boolean {
  // диалог продолжился после возражения: дошёл до следующего шага/квалификации
  return r.reachedStageIndex >= 6;
}

export function ObjectionsPage({ onOpenDialog }: { onOpenDialog: (r: CallRecord) => void }) {
  const { filtered } = useData();
  const dist = React.useMemo(() => objectionDistribution(filtered), [filtered]);
  const withReply = filtered.filter((r) => r.hasUserReply);
  const total = withReply.length || 1;

  const confusion = withReply.filter((r) => r.objections.includes("Не понял оффер")).length;
  const humanReq = withReply.filter((r) => r.objections.includes("Недоверие к роботу / ИИ")).length;
  const techIssue = filtered.filter((r) =>
    r.technicalFlags.some((f) => f.includes("связи") || f.includes("слышит") || f === "ElevenLabs hangup")
  ).length;

  const allObjectionCalls = withReply.filter((r) => r.objections.length > 0);
  const recovered = allObjectionCalls.filter(isRecovered).length;
  const recoveryRate = pct((recovered / (allObjectionCalls.length || 1)) * 100);

  const topObjection = dist[0]?.name ?? "—";

  const recoveryByObjection = OBJECTIONS.map((o) => {
    const calls = withReply.filter((r) => r.objections.includes(o));
    const rec = calls.filter(isRecovered).length;
    return { name: o, value: +pct((rec / (calls.length || 1)) * 100), count: calls.length };
  }).filter((x) => x.count > 0);

  const examples = (o: ObjectionType) =>
    withReply.filter((r) => r.objections.includes(o)).sort((a, b) => b.durationSec - a.durationSec)[0];

  return (
    <div className="space-y-5">
      <SectionIntro
        what="Какие возражения чаще всего ломают диалог и насколько хорошо бот их отрабатывает."
        why="Возражение — это ещё не отказ. Если бот умеет его обработать, клиент остаётся в воронке."
        where={`Топ-возражение: «${topObjection}». Общий objection recovery rate: ${recoveryRate}%.`}
        action="Для возражений с низким recovery rate внедрите готовые ответы-скрипты (см. A/B-тест 3)."
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <KpiCard label="Топ-возражение" value={<span className="text-base">{topObjection}</span>} icon={MessageSquareWarning} tone="warning" />
        <KpiCard label="Objection recovery" value={`${recoveryRate}%`} sub={`${recovered} из ${allObjectionCalls.length}`} icon={ShieldCheck} tone="good" />
        <KpiCard label="Confusion rate" value={`${pct((confusion / total) * 100)}%`} sub={`${confusion} диалогов`} icon={HelpCircle} tone="warning" />
        <KpiCard label="Human request rate" value={`${pct((humanReq / total) * 100)}%`} sub={`${humanReq} диалогов`} icon={Bot} />
        <KpiCard label="Technical issue rate" value={`${pct((techIssue / (filtered.length || 1)) * 100)}%`} sub={`${techIssue} звонков`} icon={Wrench} tone="danger" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Частота возражений" description="Сколько диалогов содержит каждое возражение">
          <HBarChart data={dist.map((d) => ({ name: d.name, value: d.value }))} color="#f59e0b" height={320} />
        </ChartCard>
        <ChartCard title="Recovery rate по возражению" description="Доля диалогов, продолжившихся до след. шага после возражения">
          <HBarChart data={recoveryByObjection} unit="%" color="#10b981" height={320} />
        </ChartCard>
      </div>

      <ChartCard title="Примеры диалогов по возражениям" description="Открыть самый показательный диалог для каждого возражения">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Возражение</TableHead>
              <TableHead className="text-right">Диалогов</TableHead>
              <TableHead className="text-right">Recovery</TableHead>
              <TableHead>Пример</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {recoveryByObjection.map((o) => {
              const ex = examples(o.name as ObjectionType);
              return (
                <TableRow key={o.name}>
                  <TableCell className="font-medium">{o.name}</TableCell>
                  <TableCell className="text-right tabular-nums">{o.count}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    <Badge variant={o.value >= 30 ? "success" : o.value >= 10 ? "warning" : "danger"}>{o.value}%</Badge>
                  </TableCell>
                  <TableCell className="max-w-[280px] truncate text-xs text-muted-foreground">
                    {ex ? `${ex.phone} · ${ex.niche}` : "—"}
                  </TableCell>
                  <TableCell>
                    {ex && (
                      <Button variant="ghost" size="sm" onClick={() => onOpenDialog(ex)}>
                        Открыть
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </ChartCard>
    </div>
  );
}
