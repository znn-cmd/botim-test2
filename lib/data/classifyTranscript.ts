import type {
  ConversationStage,
  LossPoint,
  ObjectionType,
  Outcome,
  RawCall,
  TechnicalFlag,
} from "@/types";
import {
  CONNECTION_PROBLEM_KEYWORDS,
  ENGAGEMENT_KEYWORDS,
  LPR_KEYWORDS,
  MATERIALS_KEYWORDS,
  MEETING_PITCH_KEYWORDS,
  NEXT_STEP_KEYWORDS,
  NICHE_PATTERNS,
  OBJECTION_KEYWORDS,
  OFFER_KEYWORDS,
  QUALIFICATION_BOT_QUESTIONS,
  QUALIFICATION_KEYWORDS,
  REFUSAL_KEYWORDS,
  REFUSAL_STEMS,
  STRONG_CONSENT_KEYWORDS,
  STAGE_LABELS,
  UNDEFINED_NICHE,
} from "@/lib/constants";

// ---------- helpers ----------

export function parseDurationToSeconds(value: string): number {
  if (!value) return 0;
  const v = value.trim();
  // формат «мин:сек» или «час:мин:сек»
  const parts = v.split(":").map((p) => parseInt(p, 10));
  if (parts.some((p) => isNaN(p))) {
    const num = parseInt(v, 10);
    return isNaN(num) ? 0 : num;
  }
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] || 0;
}

interface Turn {
  speaker: "user" | "bot";
  text: string;
}

export function parseTurns(transcript: string): Turn[] {
  if (!transcript) return [];
  const turns: Turn[] = [];
  // Реплики разделены переводами строк, начинаются с "user:" или "bot:"
  const regex = /(user|bot)\s*:/gi;
  const matches = [...transcript.matchAll(regex)];
  for (let i = 0; i < matches.length; i++) {
    const m = matches[i];
    const speaker = m[1].toLowerCase() as "user" | "bot";
    const start = (m.index ?? 0) + m[0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index ?? transcript.length : transcript.length;
    const text = transcript.slice(start, end).trim();
    turns.push({ speaker, text });
  }
  return turns;
}

export function countTurns(transcript: string): { userTurns: number; botTurns: number } {
  const turns = parseTurns(transcript);
  return {
    userTurns: turns.filter((t) => t.speaker === "user").length,
    botTurns: turns.filter((t) => t.speaker === "bot").length,
  };
}

/** Осмысленный ответ клиента: есть user-реплика, и это не только «...» */
export function hasMeaningfulUserReply(transcript: string): boolean {
  const turns = parseTurns(transcript);
  return turns.some((t) => {
    if (t.speaker !== "user") return false;
    const cleaned = t.text.replace(/[.\s…]/g, "");
    return cleaned.length > 0;
  });
}

function userText(transcript: string): string {
  return parseTurns(transcript)
    .filter((t) => t.speaker === "user")
    .map((t) => t.text)
    .join(" \n ")
    .toLowerCase();
}

function botText(transcript: string): string {
  return parseTurns(transcript)
    .filter((t) => t.speaker === "bot")
    .map((t) => t.text)
    .join(" \n ")
    .toLowerCase();
}

function includesAny(haystack: string, needles: string[]): boolean {
  return needles.some((n) => haystack.includes(n));
}

// ---------- niche ----------

export function extractNiche(transcript: string): string {
  if (!transcript) return UNDEFINED_NICHE;
  for (const { niche, pattern } of NICHE_PATTERNS) {
    if (pattern.test(transcript)) return niche;
  }
  return UNDEFINED_NICHE;
}

/** Признак пустой персонализации: «кейс по ,» или пустое имя «bot: , добрый день» */
export function hasEmptyPersonalization(transcript: string): boolean {
  if (!transcript) return false;
  if (/кейс по\s*,/i.test(transcript)) return true;
  if (/bot:\s*,\s*добрый/i.test(transcript)) return true;
  if (/по\s+,\s+хотела/i.test(transcript)) return true;
  return false;
}

// ---------- objections ----------

export function extractObjections(transcript: string): ObjectionType[] {
  const uText = userText(transcript);
  if (!uText) return [];
  const found: ObjectionType[] = [];
  for (const [type, keywords] of Object.entries(OBJECTION_KEYWORDS)) {
    if (includesAny(uText, keywords)) found.push(type as ObjectionType);
  }
  return found;
}

// ---------- technical flags ----------

export function extractTechnicalFlags(record: RawCall): TechnicalFlag[] {
  const flags: TechnicalFlag[] = [];
  const transcript = record.transcript || "";
  const turns = parseTurns(transcript);
  const hasUser = turns.some((t) => t.speaker === "user");
  const hasBot = turns.some((t) => t.speaker === "bot");
  const durationSec = parseDurationToSeconds(record.durationRaw);
  const lower = transcript.toLowerCase();
  const uText = userText(transcript);

  if (!transcript.trim()) flags.push("Нет текста диалога");
  if (transcript.trim() && hasBot && !hasUser) flags.push("Только реплика бота");

  // Много пауз "..."
  const dots = (transcript.match(/\.\.\.|…/g) || []).length;
  if (dots >= 2) flags.push("Много пауз ...");

  // Проблема связи
  if (includesAny(lower, CONNECTION_PROBLEM_KEYWORDS)) flags.push("Проблема связи");

  // Клиент не слышит бота (клиент переспрашивает алло/не слышно)
  if (includesAny(uText, ["не слышно", "не слышу", "алло", "вы здесь", "пропадает"])) {
    flags.push("Клиент не слышит бота");
  }
  // Бот не слышит клиента (бот переспрашивает)
  if (/слышно ли меня|вы меня слышите|вы на связи|слышу вас плохо|связь немножко пропада/i.test(transcript)) {
    flags.push("Бот не слышит клиента");
  }

  if (/elevenlabs/i.test(record.endReason)) flags.push("ElevenLabs hangup");

  // Статус не совпадает с текстом
  if (/no_answer/i.test(record.status) && hasMeaningfulUserReply(transcript)) {
    flags.push("Статус не совпадает с текстом");
  }

  if (hasEmptyPersonalization(transcript)) flags.push("Пустая персонализация");

  if (durationSec > 0 && durationSec <= 4 && transcript.trim()) flags.push("Очень короткий звонок");

  return Array.from(new Set(flags));
}

// ---------- stage ----------

interface StageContext {
  transcript: string;
  hasUserReply: boolean;
  botTurns: number;
  userTurns: number;
}

export function classifyStageIndex(ctx: StageContext): number {
  const { transcript } = ctx;
  // Без осмысленного ответа клиента диалог не вышел за стадию 0, даже если бот
  // успел проговорить весь питч (монолог в автоответчик/тишину). Это держит
  // воронку монотонной: каждый этап подразумевает предыдущий.
  if (!ctx.hasUserReply) return 0;

  const uText = userText(transcript);
  const bText = botText(transcript);
  let stage = 1;

  // 2: согласие / клиент не сбросил.
  // Сильное согласие — всегда стадия 2. Слабый сигнал (бот продолжил диалог,
  // botTurns>=2) засчитываем только если клиент НЕ отказал явно.
  const strongConsent = includesAny(uText, STRONG_CONSENT_KEYWORDS);
  const refused = includesAny(uText, REFUSAL_STEMS);
  if (ctx.hasUserReply && (strongConsent || (ctx.botTurns >= 2 && !refused))) {
    stage = Math.max(stage, 2);
  }

  // 3: оффер донесён (полный питч в речи бота)
  if (includesAny(bText, OFFER_KEYWORDS)) stage = Math.max(stage, 3);

  // 4: клиент вовлечён (вопросы/реакции клиента при продолжении диалога)
  if (ctx.hasUserReply && includesAny(uText, ENGAGEMENT_KEYWORDS) && ctx.botTurns >= 2) {
    stage = Math.max(stage, 4);
  }

  // 5: бот предложил встречу
  if (includesAny(bText, MEETING_PITCH_KEYWORDS)) stage = Math.max(stage, 5);

  // 6: клиент обсуждает слот / следующий шаг
  if (includesAny(uText, NEXT_STEP_KEYWORDS)) stage = Math.max(stage, 6);

  // 7: квалификация
  const botAsksQual = includesAny(bText, QUALIFICATION_BOT_QUESTIONS);
  const clientVolume = includesAny(uText, QUALIFICATION_KEYWORDS);
  if ((botAsksQual && ctx.hasUserReply) || (clientVolume && ctx.userTurns >= 2)) {
    stage = Math.max(stage, 7);
  }

  return stage;
}

export function stageLabel(index: number): ConversationStage {
  return STAGE_LABELS[Math.max(0, Math.min(7, index))];
}

// ---------- loss point ----------

interface LossContext {
  hasTranscript: boolean;
  hasUserReply: boolean;
  reachedStageIndex: number;
  endReason: string;
  status: string;
  durationSec: number;
  transcript: string;
  objections: ObjectionType[];
  technicalFlags: TechnicalFlag[];
}

export function classifyLossPoint(ctx: LossContext): LossPoint {
  const {
    hasTranscript,
    hasUserReply,
    reachedStageIndex,
    endReason,
    durationSec,
    transcript,
    objections,
    technicalFlags,
  } = ctx;

  const lower = transcript.toLowerCase();
  const connectionIssue =
    technicalFlags.includes("Проблема связи") ||
    technicalFlags.includes("Клиент не слышит бота") ||
    technicalFlags.includes("Бот не слышит клиента") ||
    technicalFlags.includes("ElevenLabs hangup");

  // Достигли результата (next step / квалификация / встреча)
  if (reachedStageIndex >= 6) return "Диалог дошёл до результата";

  // Нет диалога вовсе
  if (!hasTranscript) return "Нет диалога";

  // Только реплика бота, клиент не ответил
  if (!hasUserReply) {
    if (/no_answer/i.test(ctx.status)) return "Сброс до ответа";
    if (/client_hangup/i.test(endReason) && durationSec <= 6) return "Потеря на opening";
    return "Потеря на opening";
  }

  // Техническая проблема приоритетнее сценарной, если стадия низкая
  if (connectionIssue && reachedStageIndex <= 3) return "Техническая проблема / связь";

  // Возражение, оборвавшее диалог
  if (objections.includes("Не понял оффер")) {
    return reachedStageIndex >= 3 ? "Клиент не понял оффер" : "Клиент не понял, кто звонит";
  }

  // Потеря на встрече
  if (reachedStageIndex === 5) return "Потеря на предложении встречи";

  // Потеря на переводе к ЛПР
  if (reachedStageIndex >= 3 && /коммерческ|директор|к вам вопрос или|вам самому/i.test(lower)) {
    return "Потеря на переводе к ЛПР";
  }

  // Явное возражение не отработано
  if (
    objections.length > 0 &&
    (objections.includes("Неинтересно") ||
      objections.includes("Уже есть люди / менеджеры") ||
      objections.includes("Недоверие к роботу / ИИ"))
  ) {
    return "Возражение не отработано";
  }

  // Бот завершил слишком рано (клиент отвечал, бот сам положил трубку)
  if (/bot_hangup/i.test(endReason) && reachedStageIndex >= 1 && reachedStageIndex <= 4) {
    return "Бот завершил слишком рано";
  }

  if (reachedStageIndex >= 3) return "Потеря после оффера";
  return "Потеря на opening";
}

// ---------- outcome ----------

interface OutcomeContext {
  hasTranscript: boolean;
  hasUserReply: boolean;
  reachedStageIndex: number;
  endReason: string;
  status: string;
  durationSec: number;
  transcript: string;
  objections: ObjectionType[];
  technicalFlags: TechnicalFlag[];
}

export function classifyOutcome(ctx: OutcomeContext): Outcome {
  const { hasTranscript, hasUserReply, reachedStageIndex, endReason, durationSec, transcript, objections, technicalFlags } = ctx;
  const uText = userText(transcript);

  if (!hasTranscript) return "Нет контакта";

  if (!hasUserReply) {
    if (/client_hangup/i.test(endReason) && durationSec <= 6) return "Моментальный сброс";
    return "Нет контакта";
  }

  const connectionIssue =
    technicalFlags.includes("Проблема связи") ||
    technicalFlags.includes("Клиент не слышит бота") ||
    technicalFlags.includes("ElevenLabs hangup");

  // Квалификация
  if (reachedStageIndex >= 7) {
    const refused = includesAny(uText, REFUSAL_KEYWORDS) || objections.includes("Неинтересно");
    return refused ? "Квалифицирован, низкий потенциал" : "Квалифицирован, есть потенциал";
  }

  // Встреча / слот
  if (reachedStageIndex >= 6) {
    if (includesAny(uText, MATERIALS_KEYWORDS)) return "Попросил материалы";
    return "Обсуждение времени встречи";
  }

  // Переадресация к ЛПР
  if (includesAny(uText, ["к коммерческому", "это к директор", "передам", "не ко мне", "не я решаю", "к руководител"])) {
    return "Переадресация к ЛПР / коммерческому";
  }

  if (includesAny(uText, MATERIALS_KEYWORDS)) return "Попросил материалы";

  // Возражения → исходы
  if (objections.includes("Неинтересно")) return "Неинтересно";
  if (objections.includes("Неудобно говорить")) return "Неудобно говорить / перезвонить";
  if (objections.includes("Не понял оффер")) return "Клиент не понял";

  if (connectionIssue && reachedStageIndex <= 2) return "Техническая проблема";

  if (reachedStageIndex >= 3) return "Есть интерес, но нет встречи";
  if (durationSec <= 6) return "Моментальный сброс";
  return "Неудобно говорить / перезвонить";
}
