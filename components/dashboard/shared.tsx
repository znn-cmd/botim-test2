"use client";

import * as React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { AlertTriangle, Info, Lightbulb, TrendingUp } from "lucide-react";

export function KpiCard({
  label,
  value,
  sub,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  tone?: "default" | "good" | "warning" | "danger";
}) {
  const toneColor = {
    default: "text-primary bg-primary/10",
    good: "text-emerald-600 bg-emerald-100",
    warning: "text-amber-600 bg-amber-100",
    danger: "text-rose-600 bg-rose-100",
  }[tone];

  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-3 p-4">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className="mt-1 truncate text-2xl font-semibold tracking-tight">{value}</p>
          {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
        </div>
        {Icon && (
          <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", toneColor)}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function SectionIntro({
  what,
  why,
  where,
  action,
}: {
  what: string;
  why: string;
  where: string;
  action: string;
}) {
  const rows: { label: string; text: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { label: "Что происходит", text: what, icon: Info },
    { label: "Почему это важно", text: why, icon: AlertTriangle },
    { label: "Куда смотреть", text: where, icon: TrendingUp },
    { label: "Что предложить", text: action, icon: Lightbulb },
  ];
  return (
    <Card className="border-primary/20 bg-primary/[0.03]">
      <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        {rows.map((r) => (
          <div key={r.label} className="flex gap-2.5">
            <r.icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div>
              <p className="text-xs font-semibold text-foreground">{r.label}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{r.text}</p>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function InsightItem({ text, tone }: { text: string; tone: "warning" | "info" | "good" }) {
  const map = {
    warning: { icon: AlertTriangle, cls: "text-amber-600", badge: "warning" as const },
    info: { icon: Info, cls: "text-sky-600", badge: "default" as const },
    good: { icon: TrendingUp, cls: "text-emerald-600", badge: "success" as const },
  }[tone];
  return (
    <div className="flex items-start gap-3 rounded-lg border bg-card p-3">
      <map.icon className={cn("mt-0.5 h-4 w-4 shrink-0", map.cls)} />
      <p className="text-sm leading-relaxed text-foreground">{text}</p>
    </div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed bg-card text-center">
      <p className="text-sm font-medium text-foreground">{title}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function SmallSampleBadge() {
  return (
    <Badge variant="warning" className="ml-1">
      Малая выборка
    </Badge>
  );
}

export function ChartCard({
  title,
  description,
  children,
  right,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  right?: React.ReactNode;
}) {
  return (
    <Card>
      <div className="flex items-start justify-between gap-2 p-5 pb-2">
        <div>
          <h3 className="font-semibold leading-none tracking-tight">{title}</h3>
          {description && <p className="mt-1 text-xs text-muted-foreground">{description}</p>}
        </div>
        {right}
      </div>
      <CardContent className="pt-2">{children}</CardContent>
    </Card>
  );
}
