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
    <div className="h-56 w-full min-w-0 sm:h-72">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 8, right: 10, left: -16, bottom: 0 }}
        >
          <defs>
            <linearGradient id="scanGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#E15A2B" stopOpacity={0.22} />
              <stop offset="95%" stopColor="#E15A2B" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#E7E2DD" vertical={false} />
          <XAxis
            dataKey="label"
            interval="preserveStartEnd"
            minTickGap={24}
            tick={{ fontSize: 11, fill: "#78716C" }}
            tickLine={false}
            axisLine={{ stroke: "#E7E2DD" }}
          />
          <YAxis
            allowDecimals={false}
            width={38}
            tick={{ fontSize: 11, fill: "#78716C" }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            contentStyle={{
              borderRadius: "0.75rem",
              borderColor: "#E7E2DD",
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
    </div>
  );
}
