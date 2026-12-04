"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { formatINR } from "@/lib/utils";
import { EmptyState } from "@/components/ui";

export type TrendPoint = { date: string; modal: number; min: number; max: number };

export function PriceTrendChart({ points, height = 280 }: { points: TrendPoint[]; height?: number }) {
  if (!points.length) {
    return (
      <EmptyState
        title="No trend points yet"
        description="Choose a crop with enough sample history to draw a series."
        className="border-forest/10 bg-canvas/40"
      />
    );
  }

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(23,77,43,0.08)" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={(value: string) => {
              const date = new Date(value);
              return `${date.getDate()} ${date.toLocaleString("en-IN", { month: "short" })}`;
            }}
            tickLine={false}
            axisLine={false}
            minTickGap={24}
          />
          <YAxis
            tickFormatter={(value: number) => `₹${Math.round(value / 100) / 10}k`}
            tickLine={false}
            axisLine={false}
            width={54}
          />
          <Tooltip
            formatter={(value: number, name: string) => [
              formatINR(value),
              name === "modal" ? "Modal price" : name === "min" ? "Minimum" : "Maximum"
            ]}
            labelFormatter={(label: string) =>
              new Date(label).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
            }
          />
          <Line type="monotone" dataKey="max" stroke="#F4C542" strokeWidth={1.5} dot={false} strokeDasharray="4 3" />
          <Line type="monotone" dataKey="modal" stroke="#174D2B" strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />
          <Line type="monotone" dataKey="min" stroke="#238B45" strokeWidth={1.5} dot={false} strokeDasharray="4 3" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
