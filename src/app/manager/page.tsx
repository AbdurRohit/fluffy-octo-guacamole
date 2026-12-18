import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Grid from "@mui/material/Grid";
import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { Metadata } from "next";
import { Suspense } from "react";
import { listReviewsForEmployees } from "@db/queries/reviews";
import { listTeam } from "@db/queries/users";
import { AiSkeleton } from "@/components/ai/AiCard";
import { TeamPulseCard } from "@/components/ai/TeamPulseCard";
import { MonthSelect } from "@/components/MonthSelect";
import { StatTile } from "@/components/StatTile";
import { TrendChart } from "@/components/TrendChart";
import { requireRole } from "@/lib/auth";
import { currentPeriod, formatPeriod, isReviewablePeriod, recentPeriods } from "@/lib/period";
import { DIMENSIONS } from "@/lib/scores";
import { classifyTrend, teamStats } from "@/lib/stats";
import { TeamTable, type TeamRow } from "./TeamTable";

export const metadata: Metadata = { title: "Team dashboard" };

function DeltaText({ delta }: { delta: number | null }) {
  if (delta === null) return null;
  const color = delta > 0 ? "success.main" : delta < 0 ? "error.main" : "text.secondary";
  return (
    <Box component="span" sx={{ color, fontWeight: 600 }}>
      {delta > 0 ? "▲" : delta < 0 ? "▼" : "–"} {Math.abs(delta).toFixed(1)}
    </Box>
  );
}

export default async function ManagerDashboard({ searchParams }: { searchParams: Promise<{ period?: string }> }) {
  const manager = await requireRole("manager");
  const { period: requested } = await searchParams;
  const period = requested && isReviewablePeriod(requested) ? requested : currentPeriod();

  const team = await listTeam(manager.id);
  const reviews = await listReviewsForEmployees(team.map((p) => p.id));
  const stats = teamStats(team, reviews, period);

  const rows: TeamRow[] = team.map((p) => {
    const mine = reviews.filter((r) => r.employeeId === p.id && r.period <= period);
    const current = mine.find((r) => r.period === period) ?? null;
    const before = mine.filter((r) => r.period < period);
    return {
      id: p.id,
      fullName: p.fullName,
      jobTitle: p.jobTitle,
      review: current ? { scores: current.scores, overall: current.overall } : null,
      previousOverall: before.at(-1)?.overall ?? null,
      declining: DIMENSIONS.filter((d) => classifyTrend(mine.map((r) => r.scores[d.key])).direction === "declining").map((d) => d.key),
    };
  });
  // Pending first, then alphabetical.
  rows.sort((a, b) => Number(!!a.review) - Number(!!b.review) || a.fullName.localeCompare(b.fullName));

  const progress = stats.teamSize ? Math.round((stats.reviewedCount / stats.teamSize) * 100) : 0;

  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ justifyContent: "space-between", alignItems: { sm: "flex-end" } }}>
        <Box>
          <Typography variant="h4" component="h1">
            Team check-ins
          </Typography>
          <Typography color="text.secondary">
            {formatPeriod(period)} · {stats.teamSize} direct reports
          </Typography>
        </Box>
        <MonthSelect value={period} options={recentPeriods(7)} />
      </Stack>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatTile
            label="Reviewed"
            value={`${stats.reviewedCount}/${stats.teamSize}`}
            hint={`${progress}%`}
            footer={<LinearProgress variant="determinate" value={progress} sx={{ mt: 1.5, height: 6, borderRadius: 3 }} />}
          />
        </Grid>
        {DIMENSIONS.map((d) => (
          <Grid key={d.key} size={{ xs: 12, sm: 6, md: 3 }}>
            <StatTile
              label={`${d.label} avg`}
              value={stats.averages[d.key].current?.toFixed(1) ?? "–"}
              hint={<DeltaText delta={stats.averages[d.key].delta} />}
              footer={
                <Typography variant="caption" color="text.secondary">
                  {stats.averages[d.key].delta === null ? "No comparison yet" : `vs. same ${stats.comparedPeople} people last month`}
                </Typography>
              }
            />
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Suspense key={period} fallback={<AiSkeleton title="Team pulse" lines={6} />}>
            <TeamPulseCard managerId={manager.id} stats={stats} />
          </Suspense>
        </Grid>
        <Grid size={{ xs: 12, md: 5 }}>
          <Card sx={{ height: "100%" }}>
            <CardContent>
              <Typography variant="subtitle1">Team averages by month</Typography>
              <Typography variant="caption" color="text.secondary">
                Average score of everyone reviewed in each month
              </Typography>
              <TrendChart points={stats.monthlyAverages} height={280} />
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <TeamTable rows={rows} period={period} />
    </Stack>
  );
}
