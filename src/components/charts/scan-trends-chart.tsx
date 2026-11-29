"use client";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

export function ScanTrendsChart({
  data,
}: {
  data: Array<{ date: string; label: string; scans: number }>;
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart
        data={data}
        margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
      >
        <defs>
          <linearGradient id="scanGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#E15A2B" stopOpacity={0.22} />
            <stop offset="95%" stopColor="#E15A2B" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 12, fill: "#64748B" }}
          tickLine={false}
          axisLine={{ stroke: "#E2E8F0" }}
        />
        <YAxis
          allowDecimals={false}
          tick={{ fontSize: 12, fill: "#64748B" }}
          tickLine={false}
          axisLine={{ stroke: "#E2E8F0" }}
        />
        <Tooltip
          contentStyle={{
            borderRadius: "0.5rem",
            borderColor: "#E2E8F0",
            fontSize: "12px",
          }}
        />
        <Area
          type="monotone"
          dataKey="scans"
          name="Scans"
          stroke="#E15A2B"
          strokeWidth={2}
          fill="url(#scanGradient)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
