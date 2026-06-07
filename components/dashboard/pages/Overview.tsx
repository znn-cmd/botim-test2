"use client";

import * as React from "react";
import { useData } from "../DataContext";
import { KpiCard, InsightItem, ChartCard, SectionIntro } from "../shared";
import { FunnelView } from "../FunnelView";
import { TrendChart, DonutChart } from "@/components/charts/Charts";
import {
  calculateFunnel,
  calculateTopMetrics,
  callsByDay,
  endReasonDistribution,
} from "@/lib/data/metrics";
import { generateInsights } from "@/lib/data/recommendations";
import { formatDuration, formatNumber, pct } from "@/lib/utils";
import {
  PhoneCall,
  Users,
  MessageCircle,
  Megaphone,
  Sparkles,
  CalendarCheck,
  CheckCircle2,
  Repeat,
  TriangleAlert,
} from "lucide-react";

export function Overview() {
  const { filtered } = useData();
  const m = React.useMemo(() => calculateTopMetrics(filtered), [filtered]);
  const funnel = React.useMemo(() => calculateFunnel(filtered), [filtered]);
  const trend = React.useMemo(() => callsByDay(filtered), [filtered]);
  const endReasons = React.useMemo(() => endReasonDistribution(filtered), [filtered]);
  const insights = React.useMemo(() => generateInsights(filtered), [filtered]);

  return (
    <div className="space-y-5">
      <SectionIntro
        what={`Загружено ${formatNumber(m.totalCalls)} звонков по ${formatNumber(m.uniqueContacts)} контактам, реальных разговоров с ответом — ${pct(m.answerRate)}%.`}
        why="Большая часть звонков — недозвоны и моментальные сбросы. Оценивать сценарий нужно только на разговорах с ответом клиента."
        where={`Главная точка потери — «${m.mainLossPoint}». Начинайте разбор отсюда.`}
        action="Запустите A/B-тест по самой частой точке потери на вкладке «Рекомендации»."
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <KpiCard label="Всего звонков" value={formatNumber(m.totalCalls)} icon={PhoneCall} />
        <KpiCard label="Уникальные контакты" value={formatNumber(m.uniqueContacts)} icon={Users} />
        <KpiCard
          label="Ответили"
          value={formatNumber(m.withUserReply)}
          sub={`${pct(m.answerRate)}% от всех`}
          icon={MessageCircle}
          tone={m.answerRate < 15 ? "warning" : "default"}
        />
        <KpiCard label="Дошли до оффера" value={`${pct(m.offerRate)}%`} sub={`${formatNumber(Math.round((m.offerRate / 100) * m.totalCalls))} звонков`} icon={Megaphone} />
        <KpiCard label="Вовлечённые" value={`${pct(m.engagementRate)}%`} icon={Sparkles} />
        <KpiCard label="Встреча / след. шаг" value={`${pct(m.nextStepRate)}%`} icon={CalendarCheck} tone="good" />
        <KpiCard label="Квалификация" value={`${pct(m.qualificationRate)}%`} icon={CheckCircle2} tone="good" />
        <KpiCard label="Повторные контакты" value={formatNumber(m.repeatedContacts)} sub={`avg ${m.avgAttemptsPerContact.toFixed(2)} попыток`} icon={Repeat} />
        <KpiCard label="Средняя длительность" value={formatDuration(m.avgDurationSec)} sub={`медиана ${formatDuration(m.medianDurationSec)}`} icon={PhoneCall} />
        <KpiCard label="Главная точка потери" value={<span className="text-base">{m.mainLossPoint}</span>} icon={TriangleAlert} tone="danger" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Воронка диалога" description="Сколько звонков доходит до каждого этапа цепочки">
          <FunnelView steps={funnel} />
        </ChartCard>
        <ChartCard title="Причины завершения" description="Технический исход звонка">
          <DonutChart data={endReasons.slice(0, 8)} />
        </ChartCard>
      </div>

      <ChartCard
        title="Динамика по дням"
        description="Объём звонков и доля доведённых до следующего шага (next step rate)"
      >
        {trend.length > 0 ? <TrendChart data={trend} /> : <p className="text-sm text-muted-foreground">Нет данных по датам.</p>}
      </ChartCard>

      <div>
        <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
          <Sparkles className="h-4 w-4 text-primary" /> Что важно сейчас
        </h3>
        <div className="grid gap-2 md:grid-cols-2">
          {insights.map((ins, i) => (
            <InsightItem key={i} text={ins.text} tone={ins.tone} />
          ))}
        </div>
      </div>
    </div>
  );
}
