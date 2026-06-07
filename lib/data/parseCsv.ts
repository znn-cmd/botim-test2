import Papa from "papaparse";
import type { RawCall } from "@/types";

const COLUMN_ALIASES: Record<keyof RawCall, string[]> = {
  phone: ["телефон"],
  datetimeRaw: ["дата и время"],
  durationRaw: ["длительность мин:сек", "длительность"],
  status: ["статус"],
  audioUrl: ["запись аудио"],
  endReason: ["причина завершения"],
  transcript: ["история диалога юзер-бот", "история диалога"],
};

function normalizeHeader(h: string): string {
  return h.trim().toLowerCase().replace(/\s+/g, " ");
}

function buildHeaderMap(headers: string[]): Record<string, keyof RawCall> {
  const map: Record<string, keyof RawCall> = {};
  const normalized = headers.map(normalizeHeader);
  (Object.keys(COLUMN_ALIASES) as (keyof RawCall)[]).forEach((field) => {
    for (const alias of COLUMN_ALIASES[field]) {
      const idx = normalized.findIndex((h) => h === normalizeHeader(alias) || h.includes(normalizeHeader(alias)));
      if (idx !== -1) {
        map[headers[idx]] = field;
        break;
      }
    }
  });
  return map;
}

export function parseCsv(csv: string): RawCall[] {
  const result = Papa.parse<Record<string, string>>(csv, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });

  const headers = result.meta.fields ?? [];
  const headerMap = buildHeaderMap(headers);

  const rows: RawCall[] = [];
  for (const row of result.data) {
    const rec: RawCall = {
      phone: "",
      datetimeRaw: "",
      durationRaw: "",
      status: "",
      audioUrl: "",
      endReason: "",
      transcript: "",
    };
    for (const [header, field] of Object.entries(headerMap)) {
      rec[field] = (row[header] ?? "").toString().trim();
    }
    // пропускаем полностью пустые строки
    if (!rec.phone && !rec.datetimeRaw && !rec.transcript) continue;
    rows.push(rec);
  }
  return rows;
}
