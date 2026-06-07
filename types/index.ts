export type ConversationStage =
  | "0. Звонок"
  | "1. Есть ответ клиента"
  | "2. Получено согласие / клиент не сбросил"
  | "3. Оффер донесён"
  | "4. Клиент вовлечён"
  | "5. Встреча предложена"
  | "6. Обсуждается слот / следующий шаг"
  | "7. Квалификация";

export type LossPoint =
  | "Нет диалога"
  | "Сброс до ответа"
  | "Потеря на opening"
  | "Клиент не понял, кто звонит"
  | "Клиент не понял оффер"
  | "Потеря после оффера"
  | "Потеря на переводе к ЛПР"
  | "Потеря на предложении встречи"
  | "Возражение не отработано"
  | "Техническая проблема / связь"
  | "Бот завершил слишком рано"
  | "Диалог дошёл до результата"
  | "Не определено";

export type Outcome =
  | "Нет контакта"
  | "Моментальный сброс"
  | "Неинтересно"
  | "Неудобно говорить / перезвонить"
  | "Клиент не понял"
  | "Есть интерес, но нет встречи"
  | "Попросил материалы"
  | "Переадресация к ЛПР / коммерческому"
  | "Обсуждение времени встречи"
  | "Квалифицирован, низкий потенциал"
  | "Квалифицирован, есть потенциал"
  | "Встреча назначена"
  | "Техническая проблема";

export type ObjectionType =
  | "Неинтересно"
  | "Уже есть люди / менеджеры"
  | "Не понял оффер"
  | "Недоверие к роботу / ИИ"
  | "Цена"
  | "Не ЛПР"
  | "Неудобно говорить"
  | "Раздражение / негатив";

export type TechnicalFlag =
  | "Нет текста диалога"
  | "Только реплика бота"
  | "Много пауз ..."
  | "Проблема связи"
  | "Клиент не слышит бота"
  | "Бот не слышит клиента"
  | "ElevenLabs hangup"
  | "Статус не совпадает с текстом"
  | "Пустая персонализация"
  | "Очень короткий звонок";

export interface RawCall {
  phone: string;
  datetimeRaw: string;
  durationRaw: string;
  status: string;
  audioUrl: string;
  endReason: string;
  transcript: string;
}

export interface CallRecord {
  id: string;
  phone: string;
  datetime: Date | null;
  date: string;
  hour: number | null;
  durationSec: number;
  status: string;
  audioUrl: string;
  endReason: string;
  transcript: string;

  hasTranscript: boolean;
  hasUserReply: boolean;
  userTurns: number;
  botTurns: number;

  niche: string;
  attemptNumber: number;
  totalAttemptsForContact: number;
  isRepeatedContact: boolean;

  reachedStageIndex: number;
  reachedStage: ConversationStage;
  lossPoint: LossPoint;
  outcome: Outcome;
  objections: ObjectionType[];
  technicalFlags: TechnicalFlag[];
  recommendationTags: string[];
}

export interface FunnelStep {
  stageIndex: number;
  label: string;
  count: number;
  pctOfPrev: number;
  pctOfTotal: number;
  dropFromPrev: number;
}

export interface NicheMetric {
  niche: string;
  calls: number;
  uniqueContacts: number;
  answered: number;
  answerRate: number;
  offerRate: number;
  engagementRate: number;
  meetingPitchRate: number;
  nextStepRate: number;
  qualificationRate: number;
  avgDurationSec: number;
  repeatRate: number;
  topObjection: ObjectionType | "—";
  mainLossPoint: LossPoint;
  recommendationTag: string;
  smallSample: boolean;
}

export interface RepeatMetric {
  phone: string;
  attempts: number;
  firstCall: Date | null;
  lastCall: Date | null;
  bestStageIndex: number;
  bestStage: ConversationStage;
  finalOutcome: Outcome;
  escalated: boolean;
  refusedThenCalled: boolean;
  overheatRisk: boolean;
  niche: string;
}

export interface TopMetrics {
  totalCalls: number;
  uniqueContacts: number;
  withTranscript: number;
  withUserReply: number;
  answerRate: number;
  avgDurationSec: number;
  medianDurationSec: number;
  clientHangupRate: number;
  botHangupRate: number;
  technicalEndRate: number;
  repeatedContacts: number;
  avgAttemptsPerContact: number;
  emptyPersonalizationRate: number;
  mainLossPoint: LossPoint;
  bestOutcome: Outcome;
  offerRate: number;
  engagementRate: number;
  nextStepRate: number;
  qualificationRate: number;
  meetingPitchRate: number;
}

export type Severity = "high" | "medium" | "low";

export interface AbTest {
  name: string;
  variantA?: string;
  variantB: string;
  primaryMetric: string;
  secondaryMetrics: string[];
}

export interface Recommendation {
  id: string;
  title: string;
  problem: string;
  evidence: string;
  affectedNiches: string[];
  severity: Severity;
  action: string;
  abTest?: AbTest;
  expectedEffect: string;
  isDataQualityBug: boolean;
  exampleCallIds: string[];
  metricValue: number;
  metricCount: number;
}
