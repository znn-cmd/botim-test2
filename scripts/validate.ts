import { readFileSync } from "node:fs";
import { parseCsv } from "@/lib/data/parseCsv";
import { normalizeAll } from "@/lib/data/normalizeCall";
import {
  calculateFunnel,
  calculateTopMetrics,
  lossPointDistribution,
  objectionDistribution,
  outcomeDistribution,
} from "@/lib/data/metrics";
import { pct } from "@/lib/utils";

const csv = readFileSync("sheet_sample.csv", "utf-8");
const raw = parseCsv(csv);
const records = normalizeAll(raw);

console.log("=".repeat(70));
console.log(`ВСЕГО СТРОК: ${records.length}`);
const top = calculateTopMetrics(records);
console.log(
  `Уник.контакты: ${top.uniqueContacts} | С текстом: ${top.withTranscript} | С ответом клиента: ${top.withUserReply} (${pct(top.answerRate)}%)`
);
console.log(
  `client_hangup: ${pct(top.clientHangupRate)}% | bot_hangup: ${pct(top.botHangupRate)}% | tech: ${pct(top.technicalEndRate)}%`
);
console.log(`Пустая персонализация: ${pct(top.emptyPersonalizationRate)}% | Повторные: ${top.repeatedContacts}`);
console.log(`Главная точка потери: ${top.mainLossPoint}`);

console.log("\n--- ВОРОНКА ---");
for (const s of calculateFunnel(records)) {
  console.log(`${s.label.padEnd(36)} ${String(s.count).padStart(6)}  (${pct(s.pctOfTotal)}% от всех)`);
}

console.log("\n--- РАСПРЕДЕЛЕНИЕ ТОЧЕК ПОТЕРИ ---");
for (const l of lossPointDistribution(records).slice(0, 12)) {
  console.log(`${l.name.padEnd(34)} ${String(l.value).padStart(6)}`);
}

console.log("\n--- ИСХОДЫ ---");
for (const o of outcomeDistribution(records).slice(0, 13)) {
  console.log(`${o.name.padEnd(40)} ${String(o.value).padStart(6)}`);
}

console.log("\n--- ВОЗРАЖЕНИЯ ---");
for (const o of objectionDistribution(records)) {
  console.log(`${o.name.padEnd(34)} ${String(o.value).padStart(6)}`);
}

// 20 случайных диалогов С ТЕКСТОМ (интереснее проверять)
console.log("\n" + "=".repeat(70));
console.log("20 СЛУЧАЙНЫХ ДИАЛОГОВ С ТЕКСТОМ (проверка классификации)");
console.log("=".repeat(70));

const withText = records.filter((r) => r.hasTranscript);
const sample: typeof withText = [];
const seed = 12345;
let s = seed;
const rnd = () => {
  s = (s * 1103515245 + 12345) & 0x7fffffff;
  return s / 0x7fffffff;
};
const pool = [...withText];
for (let i = 0; i < 20 && pool.length; i++) {
  const idx = Math.floor(rnd() * pool.length);
  sample.push(pool.splice(idx, 1)[0]);
}

for (const r of sample) {
  console.log("\n" + "-".repeat(70));
  console.log(`ТЕЛ ${r.phone} | ${r.durationSec}s | status=${r.status} | end=${r.endReason}`);
  console.log(`Ниша: ${r.niche} | Этап: ${r.reachedStage} | Loss: ${r.lossPoint} | Outcome: ${r.outcome}`);
  console.log(`Возражения: [${r.objections.join(", ")}] | Tech: [${r.technicalFlags.join(", ")}]`);
  console.log("Диалог:");
  console.log(
    r.transcript
      .split("\n")
      .map((l) => "   " + l.trim())
      .join("\n")
      .slice(0, 900)
  );
}
