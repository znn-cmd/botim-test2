"use client";

import * as React from "react";
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { useData } from "../DataContext";
import { ActiveFilterPills } from "../GlobalFilters";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatDuration } from "@/lib/utils";
import type { CallRecord } from "@/types";
import { ArrowUpDown, Download, ExternalLink, ChevronLeft, ChevronRight, Eye } from "lucide-react";

function exportCsv(records: CallRecord[]) {
  const headers = [
    "телефон",
    "дата и время",
    "длительность",
    "статус",
    "причина завершения",
    "ниша",
    "попытка",
    "этап",
    "точка потери",
    "результат",
    "возражения",
    "технические флаги",
    "аудио",
  ];
  const rows = records.map((r) => [
    r.phone,
    r.datetime ? r.datetime.toISOString() : "",
    formatDuration(r.durationSec),
    r.status,
    r.endReason,
    r.niche,
    r.attemptNumber,
    r.reachedStage,
    r.lossPoint,
    r.outcome,
    r.objections.join("; "),
    r.technicalFlags.join("; "),
    r.audioUrl,
  ]);
  const csv = [headers, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `botamin_dialogs_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function DialogsPage({ onOpenDialog }: { onOpenDialog: (r: CallRecord) => void }) {
  const { filtered } = useData();
  const [sorting, setSorting] = React.useState<SortingState>([]);

  const columns = React.useMemo<ColumnDef<CallRecord>[]>(
    () => [
      {
        accessorKey: "datetime",
        header: "Дата и время",
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-xs">
            {row.original.datetime ? row.original.datetime.toLocaleString("ru-RU") : "—"}
          </span>
        ),
        sortingFn: (a, b) => (a.original.datetime?.getTime() ?? 0) - (b.original.datetime?.getTime() ?? 0),
      },
      { accessorKey: "phone", header: "Телефон", cell: ({ row }) => <span className="tabular-nums text-xs">{row.original.phone}</span> },
      { accessorKey: "niche", header: "Ниша", cell: ({ row }) => <Badge variant="secondary">{row.original.niche}</Badge> },
      { accessorKey: "attemptNumber", header: "Поп.", cell: ({ row }) => <span className="tabular-nums">{row.original.attemptNumber}</span> },
      {
        accessorKey: "durationSec",
        header: "Длит.",
        cell: ({ row }) => <span className="tabular-nums text-xs">{formatDuration(row.original.durationSec)}</span>,
      },
      { accessorKey: "endReason", header: "Завершение", cell: ({ row }) => <span className="text-xs">{row.original.endReason}</span> },
      { accessorKey: "reachedStage", header: "Этап", cell: ({ row }) => <span className="text-xs">{row.original.reachedStage}</span> },
      {
        accessorKey: "lossPoint",
        header: "Точка потери",
        cell: ({ row }) => <span className="text-xs">{row.original.lossPoint}</span>,
      },
      { accessorKey: "outcome", header: "Результат", cell: ({ row }) => <span className="text-xs">{row.original.outcome}</span> },
      {
        id: "objections",
        header: "Возражения",
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-1">
            {row.original.objections.map((o) => (
              <Badge key={o} variant="warning" className="text-[10px]">
                {o}
              </Badge>
            ))}
          </div>
        ),
      },
      {
        id: "tech",
        header: "Тех. флаги",
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-1">
            {row.original.technicalFlags.map((o) => (
              <Badge key={o} variant="danger" className="text-[10px]">
                {o}
              </Badge>
            ))}
          </div>
        ),
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => (
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={() => onOpenDialog(row.original)}>
              <Eye className="h-3.5 w-3.5" /> Открыть
            </Button>
            {row.original.audioUrl && (
              <a href={row.original.audioUrl} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary">
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        ),
      },
    ],
    [onOpenDialog]
  );

  const table = useReactTable({
    data: filtered,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 25 } },
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <p className="text-sm text-muted-foreground">
            Найдено <span className="font-semibold text-foreground">{filtered.length.toLocaleString("ru-RU")}</span> диалогов
          </p>
          <ActiveFilterPills />
        </div>
        <Button variant="outline" size="sm" onClick={() => exportCsv(filtered)}>
          <Download className="h-4 w-4" /> Экспорт CSV
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((hg) => (
                <TableRow key={hg.id}>
                  {hg.headers.map((header) => (
                    <TableHead key={header.id}>
                      {header.column.getCanSort() && header.column.id !== "actions" ? (
                        <button
                          className="flex items-center gap-1 hover:text-foreground"
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          <ArrowUpDown className="h-3 w-3 opacity-50" />
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.length ? (
                table.getRowModel().rows.map((row) => (
                  <TableRow key={row.id}>
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={columns.length} className="h-32 text-center text-muted-foreground">
                    Нет диалогов под текущие фильтры.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          Стр. {table.getState().pagination.pageIndex + 1} из {table.getPageCount() || 1}
        </p>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>
            <ChevronLeft className="h-4 w-4" /> Назад
          </Button>
          <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
            Вперёд <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
