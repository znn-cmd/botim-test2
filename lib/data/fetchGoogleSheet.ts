export const SHEET_ID = "18lZSxc5G6lhj9hoDgVZKMtrYDYzr2tJ692txym3L7oI";
export const SHEET_GID = "1903196005";

export function buildSheetCsvUrl(sheetId = SHEET_ID, gid = SHEET_GID): string {
  return `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&gid=${gid}`;
}

/** Серверная загрузка CSV из Google Sheets (избегаем CORS на клиенте). */
export async function fetchGoogleSheetCsv(): Promise<string> {
  const url = buildSheetCsvUrl();
  const res = await fetch(url, {
    redirect: "follow",
    headers: { "User-Agent": "Mozilla/5.0 (Botamin-Dashboard)" },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Google Sheet вернул статус ${res.status}`);
  }

  const text = await res.text();
  // Если вместо CSV пришла HTML-страница логина — это значит, что доступ закрыт.
  if (text.trim().startsWith("<!DOCTYPE html") || text.includes("<html")) {
    throw new Error("Google Sheet недоступен (получен HTML вместо CSV). Проверьте доступ к таблице.");
  }
  return text;
}
