import FlagRoundedIcon from "@mui/icons-material/FlagRounded";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { Review } from "@db/queries/mappers";
import { ScoreBadge } from "@/components/ScoreChips";
import { StatTile } from "@/components/StatTile";
import { TrendChart } from "@/components/TrendChart";
import { formatPeriod } from "@/lib/period";
import { DIMENSIONS } from "@/lib/scores";
import { employeeTrend } from "@/lib/stats";

/** Latest scores, current focus item and score trend for one person. */
export function EmployeeOverview({ reviews, audience }: { reviews: Review[]; audience: "manager" | "employee" }) {
  const latest = reviews[0] ?? null; // newest first
  const trend = employeeTrend(reviews);
  const points = [...reviews].reverse().map((r) => ({ period: r.period, ...r.scores }));

  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, md: 5 }}>
        <Stack spacing={2} sx={{ height: "100%" }}>
          <StatTile
            label={latest ? `Latest overall · ${formatPeriod(latest.period, "short")}` : "Latest overall"}
            value={latest ? <ScoreBadge score={latest.overall} size={44} /> : "–"}
            hint={
              trend.overallPrevious !== null && trend.overallLatest !== null
                ? `${trend.overallLatest >= trend.overallPrevious ? "▲" : "▼"} ${Math.abs(trend.overallLatest - trend.overallPrevious).toFixed(1)} vs previous month`
                : undefined
            }
            footer={
              latest && (
                <Stack direction="row" spacing={2} sx={{ mt: 1.5 }}>
                  {DIMENSIONS.map((d) => (
                    <Box key={d.key}>
                      <Typography variant="caption" color="text.secondary">
                        {d.short}
                      </Typography>
                      <Typography variant="h6">{latest.scores[d.key]}</Typography>
                    </Box>
                  ))}
                </Stack>
              )
            }
          />
          {latest?.focusItem && (
            <Card sx={{ borderColor: "secondary.main", flexGrow: 1 }}>
              <CardContent>
                <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 0.5 }}>
                  <FlagRoundedIcon color="secondary" fontSize="small" />
                  <Typography variant="overline" color="secondary.main">
                    {audience === "employee" ? "Your focus this month" : "Current focus item"}
                  </Typography>
                </Stack>
                <Typography variant="body1" sx={{ fontWeight: 600 }} data-testid="current-focus">
                  {latest.focusItem}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Set in the {formatPeriod(latest.period)} review
                </Typography>
              </CardContent>
            </Card>
          )}
        </Stack>
      </Grid>
      <Grid size={{ xs: 12, md: 7 }}>
        <Card sx={{ height: "100%" }}>
          <CardContent>
            <Typography variant="subtitle1">Scores over time</Typography>
            <TrendChart points={points} height={250} />
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );
}
