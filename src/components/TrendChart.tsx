"use client";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { LineChart } from "@mui/x-charts/LineChart";
import { formatPeriod } from "@/lib/period";

export type TrendPoint = { period: string; outputQuality: number; attendance: number; teamwork: number };

const SERIES = [
  { key: "outputQuality", label: "Output Quality", color: "#0B4F7C" },
  { key: "attendance", label: "Attendance", color: "#0E8C8C" },
  { key: "teamwork", label: "Teamwork", color: "#C77700" },
] as const;

export function TrendChart({ points, height = 260 }: { points: TrendPoint[]; height?: number }) {
  if (points.length < 2) {
    return (
      <Box sx={{ height, display: "grid", placeItems: "center" }}>
        <Typography variant="body2" color="text.secondary">
          The trend appears after two monthly reviews.
        </Typography>
      </Box>
    );
  }
  return (
    <LineChart
      height={height}
      xAxis={[
        {
          scaleType: "point",
          data: points.map((p) => p.period),
          // Ticks: "Jun", plus the year on the first tick and on January
          // ("Jun 2026 … Dec"), so the last label never gets clipped.
          // Tooltips always get the full "Dec 2026".
          valueFormatter: (v: string, ctx) => {
            if (ctx.location !== "tick") return formatPeriod(v, "short");
            const withYear = v === points[0]!.period || v.endsWith("-01");
            return withYear ? formatPeriod(v, "short") : formatPeriod(v, "month");
          },
        },
      ]}
      yAxis={[{ min: 1, max: 5, tickNumber: 5 }]}
      series={SERIES.map((s) => ({
        id: s.key,
        label: s.label,
        color: s.color,
        data: points.map((p) => p[s.key]),
        curve: "linear" as const,
        showMark: true,
        valueFormatter: (v: number | null) => (v === null ? "–" : `${v} / 5`),
      }))}
      margin={{ left: 4, right: 20, top: 16, bottom: 4 }}
      slotProps={{ legend: { direction: "horizontal", position: { vertical: "top", horizontal: "center" } } }}
    />
  );
}
