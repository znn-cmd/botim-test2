import type {
  CallRecord,
  ConversationStage,
  FunnelStep,
  LossPoint,
  NicheMetric,
  ObjectionType,
  Outcome,
  RepeatMetric,
  TopMetrics,
} from "@/types";
import { NICHES, STAGE_LABELS } from "@/lib/constants";
import { ratio } from "@/lib/utils";
import { stageLabel } from "./classifyTranscript";

const SMALL_SAMPLE_THRESHOLD = 30;

function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function avg(values: number[]): number {
  if (!values.length) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function countBy<T extends string>(items: T[]): Record<string, number> {
  const map: Record<string, number> = {};
  for (const it of items) map[it] = (map[it] ?? 0) + 1;
  return map;
}

function topKey<T extends string>(items: T[]): T | null {
  const counts = countBy(items);
  let best: T | null = null;
  let bestVal = -1;
  for (const [k, v] of Object.entries(counts)) {
    if (v > bestVal) {
      bestVal = v;
      best = k as T;
    }
  }
  return best;
}

export function uniqueContacts(records: CallRecord[]): number {
  return new Set(records.map((r) => r.phone)).size;
}

// ---------- funnel ----------

const FUNNEL_DEFS: { stageIndex: number; label: string }[] = [
  { stageIndex: -2, label: "Всего звонков" },
  { stageIndex: -1, label: "Уникальные контакты" },
  { stageIndex: 1, label: "Есть ответ клиента" },
  { stageIndex: 2, label: "Получено согласие / не сбросил" },
  { stageIndex: 3, label: "Оффер донесён" },
  { stageIndex: 4, label: "Клиент вовлечён" },
  { stageIndex: 5, label: "Встреча предложена" },
  { stageIndex: 6, label: "Обсуждается слот / след. шаг" },
  { stageIndex: 7, label: "Квалификация" },
];

export function calculateFunnel(records: CallRecord[]): FunnelStep[] {
  const total = records.length;
  const steps: FunnelStep[] = [];
  let prev = total;

  for (const def of FUNNEL_DEFS) {
    let count: number;
    if (def.stageIndex === -2) count = total;
    else if (def.stageIndex === -1) count = uniqueContacts(records);
    else count = records.filter((r) => r.reachedStageIndex >= def.stageIndex).length;

    steps.push({
      stageIndex: def.stageIndex,
      label: def.label,
      count,
      pctOfPrev: ratio(count, prev),
      pctOfTotal: ratio(count, total),
      dropFromPrev: prev - count,
    });
    prev = count;
  }
  return steps;
}

// ---------- niche metrics ----------

export function calculateNicheMetrics(records: CallRecord[]): NicheMetric[] {
  const result: NicheMetric[] = [];

  for (const niche of [...NICHES, "Не определено"]) {
    const group = records.filter((r) => r.niche === niche);
    if (!group.length) continue;

    const answered = group.filter((r) => r.hasUserReply).length;
    const objections = group.flatMap((r) => r.objections);
    const lossPoints = group.map((r) => r.lossPoint).filter((l) => l !== "Диалог дошёл до результата");

    const top = topKey<ObjectionType>(objections as ObjectionType[]);
    const mainLoss = topKey<LossPoint>(lossPoints as LossPoint[]) ?? "Не определено";

    result.push({
      niche,
      calls: group.length,
      uniqueContacts: uniqueContacts(group),
      answered,
      answerRate: ratio(answered, group.length),
      offerRate: ratio(group.filter((r) => r.reachedStageIndex >= 3).length, group.length),
      engagementRate: ratio(group.filter((r) => r.reachedStageIndex >= 4).length, group.length),
      meetingPitchRate: ratio(group.filter((r) => r.reachedStageIndex >= 5).length, group.length),
      nextStepRate: ratio(group.filter((r) => r.reachedStageIndex >= 6).length, group.length),
      qualificationRate: ratio(group.filter((r) => r.reachedStageIndex >= 7).length, group.length),
      avgDurationSec: avg(group.map((r) => r.durationSec)),
      repeatRate: ratio(group.filter((r) => r.isRepeatedContact).length, group.length),
      topObjection: top ?? "—",
      mainLossPoint: mainLoss,
      recommendationTag: buildNicheTag(mainLoss, top),
      smallSample: group.length < SMALL_SAMPLE_THRESHOLD,
    });
  }

  return result.sort((a, b) => b.calls - a.calls);
}

function buildNicheTag(loss: LossPoint, objection: ObjectionType | null): string {
  if (loss === "Техническая проблема / связь") return "Проверить телефонию / ASR";
  if (loss === "Клиент не понял оффер") return "Упростить оффер";
  if (loss === "Потеря на opening") return "Тестировать хук";
  if (loss === "Потеря на переводе к ЛПР") return "Позже спрашивать ЛПР";
  if (objection === "Уже есть люди / менеджеры") return "Позиционировать как фильтр базы";
  if (objection === "Неинтересно") return "Усилить ценность оффера";
  return "Наблюдать";
}

// ---------- repeat metrics ----------

export function calculateRepeatMetrics(records: CallRecord[]): RepeatMetric[] {
  const byPhone = new Map<string, CallRecord[]>();
  for (const r of records) {
    if (!byPhone.has(r.phone)) byPhone.set(r.phone, []);
    byPhone.get(r.phone)!.push(r);
  }

  const result: RepeatMetric[] = [];
  for (const [phone, group] of byPhone) {
    const sorted = [...group].sort((a, b) => (a.datetime?.getTime() ?? 0) - (b.datetime?.getTime() ?? 0));
    const bestStageIndex = Math.max(...sorted.map((r) => r.reachedStageIndex));
    const finalRec = sorted[sorted.length - 1];
    const firstStage = sorted[0].reachedStageIndex;

    const refusedThenCalled = sorted.some(
      (r, i) =>
        i < sorted.length - 1 &&
        (r.outcome === "Неинтересно" || r.objections.includes("Неинтересно") || r.objections.includes("Раздражение / негатив"))
    );

    // эскалация результата: лучший этап позже первого
    const escalated = sorted.some((r) => r.reachedStageIndex > firstStage);

    const overheatRisk = group.length >= 4 || (refusedThenCalled && group.length >= 2);

    result.push({
      phone,
      attempts: group.length,
      firstCall: sorted[0].datetime,
      lastCall: finalRec.datetime,
      bestStageIndex,
      bestStage: stageLabel(bestStageIndex),
      finalOutcome: finalRec.outcome,
      escalated,
      refusedThenCalled,
      overheatRisk,
      niche: sorted.find((r) => r.niche !== "Не определено")?.niche ?? "Не определено",
    });
  }

  return result.sort((a, b) => b.attempts - a.attempts);
}

// ---------- top metrics ----------

const POSITIVE_OUTCOMES: Outcome[] = [
  "Встреча назначена",
  "Квалифицирован, есть потенциал",
  "Обсуждение времени встречи",
  "Переадресация к ЛПР / коммерческому",
  "Попросил материалы",
  "Есть интерес, но нет встречи",
];

export function calculateTopMetrics(records: CallRecord[]): TopMetrics {
  const total = records.length;
  const durations = records.map((r) => r.durationSec).filter((d) => d > 0);
  const withTranscript = records.filter((r) => r.hasTranscript).length;
  const withUserReply = records.filter((r) => r.hasUserReply).length;
  const uniq = uniqueContacts(records);
  const repeated = records.filter((r) => r.isRepeatedContact).length;

  const technicalEnds = records.filter(
    (r) => /elevenlabs/i.test(r.endReason) || r.technicalFlags.includes("Проблема связи")
  ).length;

  const emptyPersonalization = records.filter((r) => r.technicalFlags.includes("Пустая персонализация")).length;

  const lossPoints = records.map((r) => r.lossPoint).filter((l) => l !== "Диалог дошёл до результата" && l !== "Нет диалога");
  const mainLoss = topKey<LossPoint>(lossPoints as LossPoint[]) ?? "Не определено";

  const positiveOutcomes = records.map((r) => r.outcome).filter((o) => POSITIVE_OUTCOMES.includes(o));
  const bestOutcome = topKey<Outcome>(positiveOutcomes as Outcome[]) ?? "Нет контакта";

  return {
    totalCalls: total,
    uniqueContacts: uniq,
    withTranscript,
    withUserReply,
    answerRate: ratio(withUserReply, total),
    avgDurationSec: avg(durations),
    medianDurationSec: median(durations),
    clientHangupRate: ratio(records.filter((r) => /client_hangup/i.test(r.endReason)).length, total),
    botHangupRate: ratio(records.filter((r) => /bot_hangup/i.test(r.endReason)).length, total),
    technicalEndRate: ratio(technicalEnds, total),
    repeatedContacts: repeated,
    avgAttemptsPerContact: uniq ? total / uniq : 0,
    emptyPersonalizationRate: ratio(emptyPersonalization, total),
    mainLossPoint: mainLoss,
    bestOutcome,
    offerRate: ratio(records.filter((r) => r.reachedStageIndex >= 3).length, total),
    engagementRate: ratio(records.filter((r) => r.reachedStageIndex >= 4).length, total),
    meetingPitchRate: ratio(records.filter((r) => r.reachedStageIndex >= 5).length, total),
    nextStepRate: ratio(records.filter((r) => r.reachedStageIndex >= 6).length, total),
    qualificationRate: ratio(records.filter((r) => r.reachedStageIndex >= 7).length, total),
  };
}

// ---------- distributions ----------

export function lossPointDistribution(records: CallRecord[]): { name: LossPoint; value: number }[] {
  const counts = countBy(records.map((r) => r.lossPoint));
  return Object.entries(counts)
    .map(([name, value]) => ({ name: name as LossPoint, value }))
    .sort((a, b) => b.value - a.value);
}

export function endReasonDistribution(records: CallRecord[]): { name: string; value: number }[] {
  const counts = countBy(records.map((r) => r.endReason || "—"));
  return Object.entries(counts)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

export function outcomeDistribution(records: CallRecord[]): { name: Outcome; value: number }[] {
  const counts = countBy(records.map((r) => r.outcome));
  return Object.entries(counts)
    .map(([name, value]) => ({ name: name as Outcome, value }))
    .sort((a, b) => b.value - a.value);
}

export function objectionDistribution(records: CallRecord[]): { name: ObjectionType; value: number }[] {
  const counts = countBy(records.flatMap((r) => r.objections));
  return Object.entries(counts)
    .map(([name, value]) => ({ name: name as ObjectionType, value }))
    .sort((a, b) => b.value - a.value);
}

export function callsByDay(records: CallRecord[]): { date: string; calls: number; nextStepRate: number }[] {
  const byDay = new Map<string, CallRecord[]>();
  for (const r of records) {
    if (!r.date) continue;
    if (!byDay.has(r.date)) byDay.set(r.date, []);
    byDay.get(r.date)!.push(r);
  }
  return [...byDay.entries()]
    .map(([date, group]) => ({
      date,
      calls: group.length,
      nextStepRate: ratio(group.filter((r) => r.reachedStageIndex >= 6).length, group.length),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function attemptsDistribution(repeats: RepeatMetric[]): { bucket: string; contacts: number }[] {
  const buckets = { "1": 0, "2": 0, "3": 0, "4+": 0 };
  for (const r of repeats) {
    if (r.attempts === 1) buckets["1"]++;
    else if (r.attempts === 2) buckets["2"]++;
    else if (r.attempts === 3) buckets["3"]++;
    else buckets["4+"]++;
  }
  return Object.entries(buckets).map(([bucket, contacts]) => ({ bucket, contacts }));
}

export function conversionByAttempt(records: CallRecord[]): { attempt: string; nextStepRate: number; calls: number }[] {
  const byAttempt = new Map<number, CallRecord[]>();
  for (const r of records) {
    const a = Math.min(r.attemptNumber, 5);
    if (!byAttempt.has(a)) byAttempt.set(a, []);
    byAttempt.get(a)!.push(r);
  }
  return [...byAttempt.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([attempt, group]) => ({
      attempt: attempt >= 5 ? "5+" : String(attempt),
      nextStepRate: ratio(group.filter((r) => r.reachedStageIndex >= 6).length, group.length),
      calls: group.length,
    }));
}

export function bestStageByAttempt(records: CallRecord[]): { attempt: string; avgStage: number; calls: number }[] {
  const byAttempt = new Map<number, CallRecord[]>();
  for (const r of records) {
    const a = Math.min(r.attemptNumber, 5);
    if (!byAttempt.has(a)) byAttempt.set(a, []);
    byAttempt.get(a)!.push(r);
  }
  return [...byAttempt.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([attempt, group]) => ({
      attempt: attempt >= 5 ? "5+" : String(attempt),
      avgStage: avg(group.map((r) => r.reachedStageIndex)),
      calls: group.length,
    }));
}

export function nicheStageHeatmap(records: CallRecord[]): {
  niche: string;
  stages: number[];
  total: number;
}[] {
  const result: { niche: string; stages: number[]; total: number }[] = [];
  for (const niche of NICHES) {
    const group = records.filter((r) => r.niche === niche);
    if (group.length < 5) continue;
    const stages = STAGE_LABELS.map(
      (_, idx) => group.filter((r) => r.reachedStageIndex >= idx).length
    );
    result.push({ niche, stages, total: group.length });
  }
  return result.sort((a, b) => b.total - a.total).slice(0, 15);
}

export { SMALL_SAMPLE_THRESHOLD };
