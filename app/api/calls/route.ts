import { NextResponse } from "next/server";
import { fetchGoogleSheetCsv } from "@/lib/data/fetchGoogleSheet";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const csv = await fetchGoogleSheetCsv();
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Не удалось загрузить данные";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
