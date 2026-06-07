"use client";

import * as React from "react";
import type { CallRecord } from "@/types";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDuration } from "@/lib/utils";
import { parseTurns } from "@/lib/data/classifyTranscript";
import { ExternalLink, Bot, User, Phone } from "lucide-react";

function perDialogTips(r: CallRecord): string[] {
  const tips: string[] = [];
  if (r.lossPoint === "Потеря на opening") tips.push("Тестировать более прикладной первый хук (см. A/B-тест 1).");
  if (r.lossPoint === "Клиент не понял оффер" || r.lossPoint === "Клиент не понял, кто звонит")
    tips.push("Упростить объяснение оффера через результат, а не технологию.");
  if (r.lossPoint === "Потеря на переводе к ЛПР") tips.push("Сначала дать ценность, потом спрашивать про ЛПР.");
  if (r.lossPoint === "Бот завершил слишком рано") tips.push("Бот сам завершил диалог — проверить логику завершения и таймауты.");
  if (r.objections.includes("Уже есть люди / менеджеры"))
    tips.push("Отработать возражение: ИИ как фильтр базы, а не замена менеджеров (A/B-тест 3).");
  if (r.technicalFlags.includes("Пустая персонализация")) tips.push("Data quality: не подставилась отрасль/имя.");
  if (r.technicalFlags.some((f) => f.includes("связи") || f.includes("слышит")))
    tips.push("Технический звонок: проверять телефонию/ASR, не относить к сценарным провалам.");
  if (!tips.length) tips.push("Открыть аудио и сверить разметку вручную.");
  return tips;
}

export function DialogDrawer({
  record,
  open,
  onOpenChange,
}: {
  record: CallRecord | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  if (!record) return null;
  const turns = parseTurns(record.transcript);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex flex-col gap-0 p-0">
        <div className="border-b p-5">
          <DialogTitle className="flex items-center gap-2">
            <Phone className="h-4 w-4 text-primary" /> {record.phone}
          </DialogTitle>
          <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
            <Badge variant="secondary">{record.niche}</Badge>
            <Badge variant="outline">Попытка #{record.attemptNumber}</Badge>
            <Badge variant="outline">{formatDuration(record.durationSec)}</Badge>
            <Badge variant="outline">{record.endReason || "—"}</Badge>
            {record.date && <Badge variant="outline">{record.date}</Badge>}
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Карточка разметки */}
          <div className="grid grid-cols-2 gap-2 rounded-lg border bg-muted/30 p-3 text-xs">
            <div>
              <span className="text-muted-foreground">Достигнутый этап</span>
              <p className="font-medium">{record.reachedStage}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Точка потери</span>
              <p className="font-medium">{record.lossPoint}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Результат</span>
              <p className="font-medium">{record.outcome}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Реплик (бот/клиент)</span>
              <p className="font-medium">
                {record.botTurns} / {record.userTurns}
              </p>
            </div>
            {record.objections.length > 0 && (
              <div className="col-span-2">
                <span className="text-muted-foreground">Возражения</span>
                <div className="mt-1 flex flex-wrap gap-1">
                  {record.objections.map((o) => (
                    <Badge key={o} variant="warning">
                      {o}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            {record.technicalFlags.length > 0 && (
              <div className="col-span-2">
                <span className="text-muted-foreground">Технические флаги</span>
                <div className="mt-1 flex flex-wrap gap-1">
                  {record.technicalFlags.map((o) => (
                    <Badge key={o} variant="danger">
                      {o}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Рекомендации */}
          <div className="rounded-lg border border-primary/20 bg-primary/[0.03] p-3">
            <p className="text-xs font-semibold text-primary">Рекомендации по этому диалогу</p>
            <ul className="mt-1.5 space-y-1">
              {perDialogTips(record).map((t, i) => (
                <li key={i} className="text-xs text-foreground">
                  • {t}
                </li>
              ))}
            </ul>
          </div>

          {/* Расшифровка */}
          <div>
            <p className="mb-2 text-xs font-semibold text-muted-foreground">Полная расшифровка</p>
            {turns.length === 0 ? (
              <p className="text-sm text-muted-foreground">Расшифровки нет.</p>
            ) : (
              <div className="space-y-2">
                {turns.map((t, i) => (
                  <div key={i} className={`flex gap-2 ${t.speaker === "bot" ? "" : "flex-row-reverse"}`}>
                    <div
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                        t.speaker === "bot" ? "bg-primary/10 text-primary" : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      {t.speaker === "bot" ? <Bot className="h-4 w-4" /> : <User className="h-4 w-4" />}
                    </div>
                    <div
                      className={`max-w-[80%] rounded-xl px-3 py-2 text-sm ${
                        t.speaker === "bot"
                          ? "rounded-tl-sm bg-muted text-foreground"
                          : "rounded-tr-sm bg-emerald-50 text-foreground"
                      }`}
                    >
                      {t.text || <span className="italic text-muted-foreground">…</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {record.audioUrl && (
          <div className="border-t p-4">
            <Button asChild variant="outline" className="w-full">
              <a href={record.audioUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-4 w-4" /> Открыть аудиозапись
              </a>
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
