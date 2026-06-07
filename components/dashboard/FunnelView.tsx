"use client";

import * as React from "react";
import type { FunnelStep } from "@/types";
import { pct } from "@/lib/utils";
import { CHART_COLORS } from "@/components/charts/Charts";

export function FunnelView({ steps }: { steps: FunnelStep[] }) {
  const max = steps[0]?.count || 1;
  return (
    <div className="space-y-2">
      {steps.map((s, i) => {
        const width = Math.max((s.count / max) * 100, 1.5);
        return (
          <div key={s.label} className="group">
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-medium text-foreground">{s.label}</span>
              <span className="tabular-nums text-muted-foreground">
                {s.count.toLocaleString("ru-RU")}
                <span className="ml-2 text-foreground/70">{pct(s.pctOfTotal)}% от всех</span>
                {i > 1 && <span className="ml-2 text-foreground/70">· {pct(s.pctOfPrev)}% от пред.</span>}
              </span>
            </div>
            <div className="relative h-7 w-full overflow-hidden rounded-md bg-muted">
              <div
                className="flex h-full items-center rounded-md px-2 text-xs font-medium text-white transition-all"
                style={{ width: `${width}%`, backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}
              />
              {i > 1 && s.dropFromPrev > 0 && (
                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-rose-500">
                  −{s.dropFromPrev.toLocaleString("ru-RU")}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
