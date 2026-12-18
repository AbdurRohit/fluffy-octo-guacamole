import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { listReviewsForEmployee, listReviewsForEmployees } from "@db/queries/reviews";
import { getTeamMember, listTeam } from "@db/queries/users";
import { AiSkeleton } from "@/components/ai/AiCard";
import { ReviewBriefCard } from "@/components/ai/ReviewBriefCard";
import { LinkButton } from "@/components/LinkButton";
import { ScoreChips } from "@/components/ScoreChips";
import { requireRole } from "@/lib/auth";
import { currentPeriod, formatPeriod, isReviewablePeriod } from "@/lib/period";
import { ReviewForm } from "./ReviewForm";

export const metadata: Metadata = { title: "Write review" };

export default async function ReviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ employeeId: string }>;
  searchParams: Promise<{ period?: string }>;
}) {
  const manager = await requireRole("manager");
  const { employeeId } = await params;
  const { period: requested } = await searchParams;
  const period = requested && isReviewablePeriod(requested) ? requested : currentPeriod();

  if (!/^[0-9a-f-]{36}$/i.test(employeeId)) notFound();
  const employee = await getTeamMember(manager.id, employeeId);
  if (!employee) notFound();

  const [reviews, team] = await Promise.all([listReviewsForEmployee(employee.id), listTeam(manager.id)]);
  const existing = reviews.find((r) => r.period === period) ?? null;
  const earlier = reviews.filter((r) => r.period < period); // newest first

  const reviewedThisMonth = new Set(
    (await listReviewsForEmployees(team.map((p) => p.id))).filter((r) => r.period === period).map((r) => r.employeeId),
  );
  const next = team.find((p) => p.id !== employee.id && !reviewedThisMonth.has(p.id));

  return (
    <Stack spacing={2.5}>
      <Box>
        <LinkButton href={`/manager?period=${period}`} startIcon={<ArrowBackRoundedIcon />} size="small" color="inherit">
          Team
        </LinkButton>
        <Typography variant="h4" component="h1" sx={{ mt: 0.5 }}>
          {employee.fullName}
        </Typography>
        <Typography color="text.secondary">
          {employee.jobTitle} · {formatPeriod(period)} check-in
        </Typography>
      </Box>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, md: 5 }}>
          <Stack spacing={2.5}>
            <Suspense fallback={<AiSkeleton title="Before you write" lines={5} />}>
              <ReviewBriefCard employee={employee} period={period} reviews={reviews} />
            </Suspense>

            <Card>
              <CardContent>
                <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", mb: 1 }}>
                  <Typography variant="subtitle1">Recent reviews</Typography>
                  <LinkButton href={`/manager/employees/${employee.id}`} size="small">
                    Full history
                  </LinkButton>
                </Stack>
                {earlier.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    No earlier reviews.
                  </Typography>
                ) : (
                  <Stack spacing={1.5}>
                    {earlier.slice(0, 3).map((r, i) => (
                      <Box key={r.id} sx={i > 0 ? { borderTop: 1, borderColor: "divider", pt: 1.5 } : undefined}>
                        <Stack spacing={0.5} sx={{ mb: 0.75 }}>
                          <Typography variant="subtitle2">{formatPeriod(r.period)}</Typography>
                          <ScoreChips scores={r.scores} dense />
                        </Stack>
                        <Typography variant="body2" color="text.secondary" sx={{ display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                          {r.comment}
                        </Typography>
                        {r.focusItem && (
                          <Typography variant="caption" sx={{ display: "block", mt: 0.5 }}>
                            <b>Focus set:</b> {r.focusItem}
                          </Typography>
                        )}
                      </Box>
                    ))}
                  </Stack>
                )}
              </CardContent>
            </Card>
          </Stack>
        </Grid>

        <Grid size={{ xs: 12, md: 7 }}>
          <ReviewForm
            key={`${employee.id}:${period}`}
            employee={{ id: employee.id, firstName: employee.firstName }}
            period={period}
            nextPending={next ? { id: next.id, fullName: next.fullName } : null}
            initial={{
              exists: !!existing,
              scores: existing
                ? existing.scores
                : { outputQuality: null, attendance: null, teamwork: null },
              comment: existing?.comment ?? "",
              focusItem: existing?.focusItem ?? "",
              aiAssisted: existing?.aiAssisted ?? false,
            }}
          />
        </Grid>
      </Grid>
    </Stack>
  );
}
