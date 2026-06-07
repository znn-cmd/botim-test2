"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Filter,
  Building2,
  Repeat,
  MessageSquareWarning,
  Table2,
  Lightbulb,
  PhoneCall,
} from "lucide-react";

export type PageId =
  | "overview"
  | "funnel"
  | "niches"
  | "repeats"
  | "objections"
  | "dialogs"
  | "recommendations";

export const NAV: { id: PageId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "overview", label: "Обзор проекта", icon: LayoutDashboard },
  { id: "funnel", label: "Воронка и потери", icon: Filter },
  { id: "niches", label: "Ниши / отрасли", icon: Building2 },
  { id: "repeats", label: "Повторные контакты", icon: Repeat },
  { id: "objections", label: "Возражения и сценарий", icon: MessageSquareWarning },
  { id: "dialogs", label: "Диалоги", icon: Table2 },
  { id: "recommendations", label: "Рекомендации и A/B", icon: Lightbulb },
];

export function Sidebar({
  active,
  onSelect,
}: {
  active: PageId;
  onSelect: (id: PageId) => void;
}) {
  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r bg-card lg:flex">
      <div className="flex h-16 items-center gap-2.5 border-b px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <PhoneCall className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-semibold leading-tight">Botamin</p>
          <p className="text-xs text-muted-foreground">Аналитика звонков</p>
        </div>
      </div>
      <nav className="flex-1 space-y-1 p-3">
        {NAV.map((item) => (
          <button
            key={item.id}
            onClick={() => onSelect(item.id)}
            className={cn(
              "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active === item.id
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            )}
          >
            <item.icon className="h-4 w-4 shrink-0" />
            {item.label}
          </button>
        ))}
      </nav>
      <div className="border-t p-4 text-xs text-muted-foreground">
        Инструмент аналитика: где бот теряет клиента и что делать дальше.
      </div>
    </aside>
  );
}

export function MobileNav({ active, onSelect }: { active: PageId; onSelect: (id: PageId) => void }) {
  return (
    <div className="flex gap-1 overflow-x-auto border-b bg-card p-2 lg:hidden">
      {NAV.map((item) => (
        <button
          key={item.id}
          onClick={() => onSelect(item.id)}
          className={cn(
            "flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium",
            active === item.id ? "bg-primary/10 text-primary" : "text-muted-foreground"
          )}
        >
          <item.icon className="h-3.5 w-3.5" />
          {item.label}
        </button>
      ))}
    </div>
  );
}
