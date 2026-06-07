"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
  Legend,
} from "recharts";

export const CHART_COLORS = [
  "#2563eb",
  "#0ea5e9",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
  "#f97316",
  "#64748b",
  "#84cc16",
  "#06b6d4",
];

const axisProps = {
  tick: { fontSize: 11, fill: "#64748b" },
  stroke: "#e2e8f0",
};

interface BarDatum {
  name: string;
  value: number;
}

export function HBarChart({
  data,
  height = 320,
  color = "#2563eb",
  unit = "",
  onBarClick,
}: {
  data: BarDatum[];
  height?: number;
  color?: string;
  unit?: string;
  onBarClick?: (name: string) => void;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 24, top: 4, bottom: 4 }}>
        <CartesianGrid horizontal={false} stroke="#f1f5f9" />
        <XAxis type="number" {...axisProps} />
        <YAxis type="category" dataKey="name" width={190} {...axisProps} />
        <Tooltip
          formatter={(v: number) => [`${v}${unit}`, "Значение"]}
          contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 12 }}
        />
        <Bar dataKey="value" radius={[0, 6, 6, 0]} cursor={onBarClick ? "pointer" : "default"}>
          {data.map((d, i) => (
            <Cell key={i} fill={color} onClick={() => onBarClick?.(d.name)} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function VBarChart({
  data,
  height = 280,
  color = "#2563eb",
  unit = "",
}: {
  data: { name: string; value: number }[];
  height?: number;
  color?: string;
  unit?: string;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ left: 0, right: 8, top: 8, bottom: 4 }}>
        <CartesianGrid vertical={false} stroke="#f1f5f9" />
        <XAxis dataKey="name" {...axisProps} interval={0} angle={data.length > 6 ? -25 : 0} textAnchor={data.length > 6 ? "end" : "middle"} height={data.length > 6 ? 70 : 30} />
        <YAxis {...axisProps} />
        <Tooltip
          formatter={(v: number) => [`${v}${unit}`, "Значение"]}
          contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 12 }}
        />
        <Bar dataKey="value" radius={[6, 6, 0, 0]} fill={color} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function TrendChart({
  data,
  height = 300,
}: {
  data: { date: string; calls: number; nextStepRate: number }[];
  height?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ left: 0, right: 8, top: 8, bottom: 4 }}>
        <CartesianGrid vertical={false} stroke="#f1f5f9" />
        <XAxis dataKey="date" {...axisProps} />
        <YAxis yAxisId="left" {...axisProps} />
        <YAxis yAxisId="right" orientation="right" {...axisProps} unit="%" />
        <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 12 }} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Line yAxisId="left" type="monotone" dataKey="calls" name="Звонки" stroke="#2563eb" strokeWidth={2} dot={false} />
        <Line yAxisId="right" type="monotone" dataKey="nextStepRate" name="Next step %" stroke="#10b981" strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function DonutChart({
  data,
  height = 300,
  onSliceClick,
}: {
  data: BarDatum[];
  height?: number;
  onSliceClick?: (name: string) => void;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          innerRadius={60}
          outerRadius={100}
          paddingAngle={2}
          cursor={onSliceClick ? "pointer" : "default"}
        >
          {data.map((d, i) => (
            <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} onClick={() => onSliceClick?.(d.name)} />
          ))}
        </Pie>
        <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 12 }} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function NicheScatter({
  data,
  height = 340,
}: {
  data: { x: number; y: number; name: string }[];
  height?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <ScatterChart margin={{ left: 0, right: 16, top: 16, bottom: 16 }}>
        <CartesianGrid stroke="#f1f5f9" />
        <XAxis type="number" dataKey="x" name="Звонки" {...axisProps} label={{ value: "Объём звонков", position: "insideBottom", offset: -8, fontSize: 11, fill: "#64748b" }} />
        <YAxis type="number" dataKey="y" name="Next step %" unit="%" {...axisProps} />
        <ZAxis range={[80, 80]} />
        <Tooltip
          cursor={{ strokeDasharray: "3 3" }}
          contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 12 }}
          formatter={(v: number, n: string) => [n === "Next step %" ? `${v}%` : v, n]}
          labelFormatter={() => ""}
          content={({ payload }) => {
            if (!payload || !payload.length) return null;
            const p = payload[0].payload as { name: string; x: number; y: number };
            return (
              <div className="rounded-lg border bg-white p-2 text-xs shadow-sm">
                <div className="font-medium">{p.name}</div>
                <div>Звонки: {p.x}</div>
                <div>Next step: {p.y}%</div>
              </div>
            );
          }}
        />
        <Scatter data={data} fill="#2563eb" />
      </ScatterChart>
    </ResponsiveContainer>
  );
}
