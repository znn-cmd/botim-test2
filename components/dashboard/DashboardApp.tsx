"use client";

import * as React from "react";
import { DataProvider, useData } from "./DataContext";
import { Sidebar, MobileNav, type PageId } from "./Sidebar";
import { GlobalFilters } from "./GlobalFilters";
import { Overview } from "./pages/Overview";
import { FunnelPage } from "./pages/FunnelPage";
import { NichesPage } from "./pages/NichesPage";
import { RepeatsPage } from "./pages/RepeatsPage";
import { ObjectionsPage } from "./pages/ObjectionsPage";
import { DialogsPage } from "./pages/DialogsPage";
import { RecommendationsPage } from "./pages/RecommendationsPage";
import { DialogDrawer } from "@/components/dialogs/DialogDrawer";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { CallRecord } from "@/types";
import { NAV } from "./Sidebar";
import { AlertCircle, RefreshCw, Upload, Inbox } from "lucide-react";

function LoadingSkeleton() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-28 w-full" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {Array.from({ length: 10 }).map((_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-80" />
        <Skeleton className="h-80" />
      </div>
    </div>
  );
}

function CsvUpload() {
  const { loadFromCsv } = useData();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => loadFromCsv(String(reader.result));
    reader.readAsText(file, "utf-8");
  };
  return (
    <>
      <input ref={inputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={onFile} />
      <Button variant="default" onClick={() => inputRef.current?.click()}>
        <Upload className="h-4 w-4" /> Загрузить CSV вручную
      </Button>
    </>
  );
}

function ErrorState() {
  const { error, reload } = useData();
  return (
    <Card className="mx-auto mt-10 max-w-xl border-rose-200">
      <CardContent className="space-y-4 p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100">
          <AlertCircle className="h-6 w-6 text-rose-600" />
        </div>
        <div>
          <h2 className="text-lg font-semibold">Не удалось загрузить данные из Google Sheets</h2>
          <p className="mt-1 text-sm text-muted-foreground">{error}</p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="outline" onClick={reload}>
            <RefreshCw className="h-4 w-4" /> Повторить
          </Button>
          <CsvUpload />
        </div>
        <p className="text-xs text-muted-foreground">
          Скачайте CSV из таблицы (Файл → Скачать → CSV) и загрузите вручную как fallback.
        </p>
      </CardContent>
    </Card>
  );
}

function DashboardInner() {
  const { loading, error, allRecords, source, setFilters } = useData();
  const [page, setPage] = React.useState<PageId>("overview");
  const [drawerRecord, setDrawerRecord] = React.useState<CallRecord | null>(null);
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  const openDialog = React.useCallback((r: CallRecord) => {
    setDrawerRecord(r);
    setDrawerOpen(true);
  }, []);

  const openContact = React.useCallback(
    (phone: string) => {
      setFilters({ search: phone });
      setPage("dialogs");
    },
    [setFilters]
  );

  const openExamples = React.useCallback(
    (records: CallRecord[]) => {
      if (records[0]) openDialog(records[0]);
    },
    [openDialog]
  );

  const activeLabel = NAV.find((n) => n.id === page)?.label ?? "";

  let content: React.ReactNode;
  if (loading) content = <LoadingSkeleton />;
  else if (error && allRecords.length === 0) content = <ErrorState />;
  else if (allRecords.length === 0)
    content = (
      <div className="flex h-72 flex-col items-center justify-center gap-3 rounded-xl border border-dashed">
        <Inbox className="h-8 w-8 text-muted-foreground" />
        <p className="text-sm font-medium">Данных пока нет</p>
        <CsvUpload />
      </div>
    );
  else {
    switch (page) {
      case "overview":
        content = <Overview />;
        break;
      case "funnel":
        content = <FunnelPage onGoToDialogs={() => setPage("dialogs")} />;
        break;
      case "niches":
        content = <NichesPage />;
        break;
      case "repeats":
        content = <RepeatsPage onOpenContact={openContact} />;
        break;
      case "objections":
        content = <ObjectionsPage onOpenDialog={openDialog} />;
        break;
      case "dialogs":
        content = <DialogsPage onOpenDialog={openDialog} />;
        break;
      case "recommendations":
        content = <RecommendationsPage onOpenExamples={openExamples} />;
        break;
    }
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar active={page} onSelect={setPage} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-16 shrink-0 items-center justify-between border-b bg-card px-4 sm:px-6">
          <div>
            <h1 className="text-lg font-semibold">{activeLabel}</h1>
            <p className="text-xs text-muted-foreground">
              {source === "google" ? "Источник: Google Sheets (live)" : source === "upload" ? "Источник: загруженный CSV" : "Botamin"}
              {allRecords.length > 0 && ` · ${allRecords.length.toLocaleString("ru-RU")} строк`}
            </p>
          </div>
        </header>
        <MobileNav active={page} onSelect={setPage} />
        {allRecords.length > 0 && <GlobalFilters />}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">{content}</main>
      </div>
      <DialogDrawer record={drawerRecord} open={drawerOpen} onOpenChange={setDrawerOpen} />
    </div>
  );
}

export function DashboardApp() {
  return (
    <DataProvider>
      <DashboardInner />
    </DataProvider>
  );
}
