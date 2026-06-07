import type { CallRecord, LossPoint, ObjectionType, Recommendation } from "@/types";
import { pct } from "@/lib/utils";

function nichesForFilter(records: CallRecord[], filter: (r: CallRecord) => boolean, limit = 4): string[] {
  const counts = new Map<string, number>();
  for (const r of records) {
    if (!filter(r)) continue;
    if (r.niche === "Не определено") continue;
    counts.set(r.niche, (counts.get(r.niche) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([n]) => n);
}

function exampleIds(records: CallRecord[], filter: (r: CallRecord) => boolean, limit = 5): string[] {
  return records
    .filter(filter)
    .sort((a, b) => b.durationSec - a.durationSec)
    .slice(0, limit)
    .map((r) => r.id);
}

function severityFor(rate: number): "high" | "medium" | "low" {
  if (rate >= 25) return "high";
  if (rate >= 12) return "medium";
  return "low";
}

export function generateRecommendations(records: CallRecord[]): Recommendation[] {
  const total = records.length || 1;
  const recs: Recommendation[] = [];

  const lossCount = (lp: LossPoint) => records.filter((r) => r.lossPoint === lp).length;
  const objCount = (o: ObjectionType) => records.filter((r) => r.objections.includes(o)).length;

  // 1. Потеря на opening
  {
    const c = lossCount("Потеря на opening");
    const rate = (c / total) * 100;
    if (c > 0) {
      recs.push({
        id: "opening",
        title: "Высокая потеря на opening — слабый первый хук",
        problem: "Клиенты обрываются на первой фразе, не дослушав суть предложения.",
        evidence: `${c} звонков (${pct(rate)}% от всех) теряются на этапе opening.`,
        affectedNiches: nichesForFilter(records, (r) => r.lossPoint === "Потеря на opening"),
        severity: severityFor(rate),
        action: "Заменить абстрактный хук про «искусственный интеллект» на конкретную боль и выгоду в первой фразе.",
        abTest: {
          name: "A/B-тест 1. Opening",
          variantA:
            "Добрый день. Звоню насчёт искусственного интеллекта в вашем отделе продаж — у нас есть кейс по [отрасли], хотела показать. Тридцать секунд займет, ладно?",
          variantB:
            "Добрый день. Мы помогаем отделам продаж автоматически прозванивать базу и передавать менеджерам только тех, кто готов обсуждать сделку. По [отрасли] есть короткий кейс. За 30 секунд скажу суть?",
          primaryMetric: "permission rate (доля согласий после opening)",
          secondaryMetrics: [
            "offer delivered rate",
            "engagement rate",
            "confusion rate",
            "client hangup after opening",
            "meeting pitch rate",
          ],
        },
        expectedEffect: "Рост доли согласий и доли донесённого оффера за счёт прикладной формулировки.",
        isDataQualityBug: false,
        exampleCallIds: exampleIds(records, (r) => r.lossPoint === "Потеря на opening"),
        metricValue: rate,
        metricCount: c,
      });
    }
  }

  // 2. Клиент не понял оффер
  {
    const c = lossCount("Клиент не понял оффер") + lossCount("Клиент не понял, кто звонит");
    const rate = (c / total) * 100;
    if (c > 0) {
      recs.push({
        id: "confusion",
        title: "Клиент не понимает оффер",
        problem: "Часть клиентов не понимает, кто звонит и зачем — оффер сложен для восприятия за первые секунды.",
        evidence: `${c} звонков (${pct(rate)}%) с признаком непонимания оффера/звонящего.`,
        affectedNiches: nichesForFilter(
          records,
          (r) => r.lossPoint === "Клиент не понял оффер" || r.lossPoint === "Клиент не понял, кто звонит"
        ),
        severity: severityFor(rate),
        action: "Упростить объяснение оффера в первые 5–7 секунд: говорить через результат, а не через технологию.",
        abTest: {
          name: "A/B-тест. Объяснение через результат",
          variantB:
            "Смысл простой: наш сервис сам прозванивает вашу базу и отдаёт менеджерам только тех, кто готов разговаривать. По [отрасли] есть короткий кейс.",
          primaryMetric: "confusion rate (доля «не понял»)",
          secondaryMetrics: ["engagement rate", "offer delivered rate"],
        },
        expectedEffect: "Снижение confusion rate и рост вовлечения.",
        isDataQualityBug: false,
        exampleCallIds: exampleIds(
          records,
          (r) => r.lossPoint === "Клиент не понял оффер" || r.lossPoint === "Клиент не понял, кто звонит"
        ),
        metricValue: rate,
        metricCount: c,
      });
    }
  }

  // 3. Потеря на переводе к ЛПР
  {
    const c = lossCount("Потеря на переводе к ЛПР");
    const rate = (c / total) * 100;
    if (c > 0) {
      recs.push({
        id: "lpr",
        title: "Потеря на переводе к ЛПР",
        problem: "Бот слишком рано спрашивает про коммерческого директора, до того как донёс ценность.",
        evidence: `${c} звонков (${pct(rate)}%) теряются на вопросе про ЛПР/коммерческого директора.`,
        affectedNiches: nichesForFilter(records, (r) => r.lossPoint === "Потеря на переводе к ЛПР"),
        severity: severityFor(rate),
        action: "Сначала дать ценность и короткий кейс, и только потом уточнять, кто принимает решение.",
        abTest: {
          name: "A/B-тест 2. ЛПР не слишком рано",
          variantB:
            "Смысл простой: бот сам прозванивает вашу базу, задаёт первые вопросы и отдаёт менеджерам уже тёплых клиентов. Это обычно интересно руководителю продаж или коммерческому. У вас это кто смотрит?",
          primaryMetric: "engagement rate",
          secondaryMetrics: ["next step rate", "meeting pitch rate"],
        },
        expectedEffect: "Рост вовлечения и next step rate за счёт отложенного вопроса про ЛПР.",
        isDataQualityBug: false,
        exampleCallIds: exampleIds(records, (r) => r.lossPoint === "Потеря на переводе к ЛПР"),
        metricValue: rate,
        metricCount: c,
      });
    }
  }

  // 4. Возражение «уже есть люди»
  {
    const c = objCount("Уже есть люди / менеджеры");
    const rate = (c / total) * 100;
    if (c > 0) {
      recs.push({
        id: "have-people",
        title: "Возражение «у нас уже есть люди / менеджеры»",
        problem: "Клиенты воспринимают ИИ как замену менеджеров и отказываются.",
        evidence: `${c} звонков (${pct(rate)}%) содержат возражение «уже есть люди / менеджеры».`,
        affectedNiches: nichesForFilter(records, (r) => r.objections.includes("Уже есть люди / менеджеры")),
        severity: severityFor(rate),
        action: "Позиционировать ИИ не как замену менеджеров, а как фильтр холодной базы.",
        abTest: {
          name: "A/B-тест 3. Возражение «у нас уже есть люди»",
          variantB:
            "Да, как раз в таких отделах это и работает лучше всего. ИИ не заменяет менеджеров, а снимает с них первый холодный слой: дозвон, первичный интерес, отсеивание нецелевых. Менеджеры получают уже тех, с кем есть смысл говорить. Сколько контактов в месяц у вас обычно уходит на прозвон?",
          primaryMetric: "objection recovery rate по «Уже есть люди / менеджеры»",
          secondaryMetrics: ["engagement rate", "next step rate"],
        },
        expectedEffect: "Рост recovery rate по возражению и удержание диалога после него.",
        isDataQualityBug: false,
        exampleCallIds: exampleIds(records, (r) => r.objections.includes("Уже есть люди / менеджеры")),
        metricValue: rate,
        metricCount: c,
      });
    }
  }

  // 5. Пустая персонализация (data quality)
  {
    const c = records.filter((r) => r.technicalFlags.includes("Пустая персонализация")).length;
    const rate = (c / total) * 100;
    if (c > 0) {
      recs.push({
        id: "empty-personalization",
        title: "Пустая персонализация (подстановка отрасли/имени)",
        problem: "В части звонков отрасль или имя не подставились: «кейс по ,» или пустое обращение.",
        evidence: `${c} звонков (${pct(rate)}%) с пустой персонализацией. Это data quality bug, а не сценарная проблема.`,
        affectedNiches: [],
        severity: severityFor(rate),
        action: "Починить подстановку отрасли и имени в шаблоне opening. Проверить полноту данных в базе.",
        expectedEffect: "Корректная персонализация повысит доверие и релевантность оффера.",
        isDataQualityBug: true,
        exampleCallIds: exampleIds(records, (r) => r.technicalFlags.includes("Пустая персонализация")),
        metricValue: rate,
        metricCount: c,
      });
    }
  }

  // 6. Проблема связи (не сценарный провал)
  {
    const c = records.filter(
      (r) =>
        r.technicalFlags.includes("Проблема связи") ||
        r.technicalFlags.includes("Клиент не слышит бота") ||
        r.technicalFlags.includes("Бот не слышит клиента") ||
        r.technicalFlags.includes("ElevenLabs hangup")
    ).length;
    const rate = (c / total) * 100;
    if (c > 0) {
      recs.push({
        id: "connection",
        title: "Технические проблемы связи / ASR / TTS",
        problem: "Заметная доля звонков обрывается из-за качества связи, а не из-за сценария.",
        evidence: `${c} звонков (${pct(rate)}%) с признаками технических проблем. Эти звонки нельзя считать сценарными провалами.`,
        affectedNiches: [],
        severity: severityFor(rate),
        action: "Отдельно проверить телефонию, ASR/TTS, задержки и качество аудио. Исключить эти звонки из оценки сценария.",
        expectedEffect: "Чистая оценка сценария и снижение технического оттока.",
        isDataQualityBug: true,
        exampleCallIds: exampleIds(
          records,
          (r) =>
            r.technicalFlags.includes("Проблема связи") ||
            r.technicalFlags.includes("Клиент не слышит бота") ||
            r.technicalFlags.includes("Бот не слышит клиента")
        ),
        metricValue: rate,
        metricCount: c,
      });
    }
  }

  // 7. Повторные звонки после отказа
  {
    const byPhone = new Map<string, CallRecord[]>();
    for (const r of records) {
      if (!byPhone.has(r.phone)) byPhone.set(r.phone, []);
      byPhone.get(r.phone)!.push(r);
    }
    let overheated = 0;
    const overheatedIds: string[] = [];
    for (const [, group] of byPhone) {
      const sorted = [...group].sort((a, b) => (a.datetime?.getTime() ?? 0) - (b.datetime?.getTime() ?? 0));
      for (let i = 0; i < sorted.length - 1; i++) {
        if (
          sorted[i].outcome === "Неинтересно" ||
          sorted[i].objections.includes("Неинтересно") ||
          sorted[i].objections.includes("Раздражение / негатив")
        ) {
          overheated++;
          overheatedIds.push(sorted[i + 1].id);
          break;
        }
      }
    }
    const rate = (overheated / (byPhone.size || 1)) * 100;
    if (overheated > 0) {
      recs.push({
        id: "overheat",
        title: "Повторные звонки после явного отказа (риск перегрева базы)",
        problem: "Контактам, которые уже сказали «неинтересно», система звонит повторно.",
        evidence: `${overheated} контактов (${pct(rate)}% от уникальных) получили повторный звонок после отказа/негатива.`,
        affectedNiches: [],
        severity: severityFor(rate),
        action: "Добавить suppression rules: не звонить повторно после явного «неинтересно» без отдельного основания.",
        expectedEffect: "Снижение негатива и сохранение репутации, экономия ресурсов на бесперспективных контактах.",
        isDataQualityBug: false,
        exampleCallIds: overheatedIds.slice(0, 5),
        metricValue: rate,
        metricCount: overheated,
      });
    }
  }

  return recs.sort((a, b) => b.metricValue - a.metricValue);
}

/** Короткие инсайты «Что важно сейчас» */
export function generateInsights(records: CallRecord[]): { text: string; tone: "warning" | "info" | "good" }[] {
  const total = records.length || 1;
  const insights: { text: string; tone: "warning" | "info" | "good" }[] = [];

  const answered = records.filter((r) => r.hasUserReply).length;
  const answerRate = (answered / total) * 100;
  insights.push({
    text: `Реальных разговоров с ответом клиента — ${answered} (${pct(answerRate)}% от всех звонков). Остальное — недозвоны и моментальные сбросы.`,
    tone: answerRate < 15 ? "warning" : "info",
  });

  const lossCounts = new Map<string, number>();
  for (const r of records) {
    if (r.lossPoint === "Диалог дошёл до результата" || r.lossPoint === "Нет диалога") continue;
    lossCounts.set(r.lossPoint, (lossCounts.get(r.lossPoint) ?? 0) + 1);
  }
  const topLoss = [...lossCounts.entries()].sort((a, b) => b[1] - a[1])[0];
  if (topLoss) {
    insights.push({
      text: `Главная точка потери — «${topLoss[0]}»: ${topLoss[1]} звонков (${pct((topLoss[1] / total) * 100)}%). Сюда смотреть в первую очередь.`,
      tone: "warning",
    });
  }

  const emptyPers = records.filter((r) => r.technicalFlags.includes("Пустая персонализация")).length;
  if (emptyPers > 0) {
    insights.push({
      text: `Пустая персонализация в ${emptyPers} звонках (${pct((emptyPers / total) * 100)}%) — это data quality bug, чините подстановку отрасли/имени, не сценарий.`,
      tone: "warning",
    });
  }

  const tech = records.filter(
    (r) =>
      r.technicalFlags.includes("Проблема связи") ||
      r.technicalFlags.includes("Клиент не слышит бота") ||
      r.technicalFlags.includes("Бот не слышит клиента")
  ).length;
  if (tech > 0) {
    insights.push({
      text: `${tech} звонков (${pct((tech / total) * 100)}%) с техническими проблемами связи — не относите их к провалам сценария.`,
      tone: "info",
    });
  }

  const nextStep = records.filter((r) => r.reachedStageIndex >= 6).length;
  insights.push({
    text: `До следующего шага (слот/материалы/квалификация) дошли ${nextStep} звонков (${pct((nextStep / total) * 100)}%). Это диалоги, которые стоит открыть первыми.`,
    tone: nextStep > 0 ? "good" : "info",
  });

  return insights.slice(0, 5);
}
