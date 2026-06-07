import type { CallRecord, RawCall } from "@/types";
import {
  classifyLossPoint,
  classifyOutcome,
  classifyStageIndex,
  countTurns,
  extractNiche,
  extractObjections,
  extractTechnicalFlags,
  hasMeaningfulUserReply,
  parseDurationToSeconds,
  stageLabel,
} from "./classifyTranscript";

function parseDateTime(raw: string): Date | null {
  if (!raw) return null;
  // формат «2026-05-29 18:00:49»
  const iso = raw.trim().replace(" ", "T");
  const d = new Date(iso);
  return isNaN(d.getTime()) ? null : d;
}

let counter = 0;

export function normalizeCall(raw: RawCall): CallRecord {
  const transcript = raw.transcript || "";
  const datetime = parseDateTime(raw.datetimeRaw);
  const durationSec = parseDurationToSeconds(raw.durationRaw);
  const { userTurns, botTurns } = countTurns(transcript);
  const hasTranscript = transcript.trim().length > 0;
  const hasUserReply = hasMeaningfulUserReply(transcript);

  const reachedStageIndex = classifyStageIndex({ transcript, hasUserReply, botTurns, userTurns });
  const objections = extractObjections(transcript);
  const technicalFlags = extractTechnicalFlags(raw);

  const lossPoint = classifyLossPoint({
    hasTranscript,
    hasUserReply,
    reachedStageIndex,
    endReason: raw.endReason,
    status: raw.status,
    durationSec,
    transcript,
    objections,
    technicalFlags,
  });

  const outcome = classifyOutcome({
    hasTranscript,
    hasUserReply,
    reachedStageIndex,
    endReason: raw.endReason,
    status: raw.status,
    durationSec,
    transcript,
    objections,
    technicalFlags,
  });

  const id = `${raw.phone || "anon"}-${raw.datetimeRaw || counter++}-${counter++}`;

  return {
    id,
    phone: raw.phone || "—",
    datetime,
    date: datetime ? datetime.toISOString().slice(0, 10) : "",
    hour: datetime ? datetime.getHours() : null,
    durationSec,
    status: raw.status || "",
    audioUrl: raw.audioUrl || "",
    endReason: raw.endReason || "",
    transcript,
    hasTranscript,
    hasUserReply,
    userTurns,
    botTurns,
    niche: extractNiche(transcript),
    attemptNumber: 1,
    totalAttemptsForContact: 1,
    isRepeatedContact: false,
    reachedStageIndex,
    reachedStage: stageLabel(reachedStageIndex),
    lossPoint,
    outcome,
    objections,
    technicalFlags,
    recommendationTags: [],
  };
}

/** Проставляет номер попытки и повторность по контакту (телефону) */
export function calculateAttemptNumbers(records: CallRecord[]): CallRecord[] {
  const byPhone = new Map<string, CallRecord[]>();
  for (const r of records) {
    if (!byPhone.has(r.phone)) byPhone.set(r.phone, []);
    byPhone.get(r.phone)!.push(r);
  }

  for (const [, group] of byPhone) {
    group.sort((a, b) => {
      const ta = a.datetime ? a.datetime.getTime() : 0;
      const tb = b.datetime ? b.datetime.getTime() : 0;
      return ta - tb;
    });
    const total = group.length;
    group.forEach((r, idx) => {
      r.attemptNumber = idx + 1;
      r.totalAttemptsForContact = total;
      r.isRepeatedContact = total > 1;
    });
  }

  return records;
}

export function normalizeAll(rows: RawCall[]): CallRecord[] {
  counter = 0;
  const records = rows.map(normalizeCall);
  return calculateAttemptNumbers(records);
}
