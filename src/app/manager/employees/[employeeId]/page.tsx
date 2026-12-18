import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import RateReviewRoundedIcon from "@mui/icons-material/RateReviewRounded";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { listReviewsForEmployee } from "@db/queries/reviews";
import { getTeamMember } from "@db/queries/users";
import { AiSkeleton } from "@/components/ai/AiCard";
import { SummaryCard } from "@/components/ai/SummaryCard";
import { EmployeeOverview } from "@/components/EmployeeOverview";
import { LinkButton } from "@/components/LinkButton";
import { ReviewTimeline } from "@/components/ReviewTimeline";
import { requireRole } from "@/lib/auth";
import { currentPeriod } from "@/lib/period";

export const metadata: Metadata = { title: "Employee history" };

export default async function EmployeeProfilePage({ params }: { params: Promise<{ employeeId: string }> }) {
  const manager = await requireRole("manager");
  const { employeeId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(employeeId)) notFound();
  const employee = await getTeamMember(manager.id, employeeId);
  if (!employee) notFound();

  const reviews = await listReviewsForEmployee(employee.id);
  const period = currentPeriod();
  const reviewedNow = reviews.some((r) => r.period === period);

  return (
    <Stack spacing={2.5}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ justifyContent: "space-between", alignItems: { sm: "flex-end" } }}>
        <Box>
          <LinkButton href="/manager" startIcon={<ArrowBackRoundedIcon />} size="small" color="inherit">
            Team
          </LinkButton>
          <Typography variant="h4" component="h1" sx={{ mt: 0.5 }}>
            {employee.fullName}
          </Typography>
          <Typography color="text.secondary">
            {employee.jobTitle} · joined{" "}
            {new Date(employee.joinedOn).toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" })}
          </Typography>
        </Box>
        <LinkButton href={`/manager/review/${employee.id}?period=${period}`} variant="contained" startIcon={<RateReviewRoundedIcon />}>
          {reviewedNow ? "Edit this month's review" : "Review this month"}
        </LinkButton>
      </Stack>

      <EmployeeOverview reviews={reviews} audience="manager" />

      <Suspense fallback={<AiSkeleton title={`${employee.firstName}'s progress summary`} lines={5} />}>
        <SummaryCard employee={employee} reviews={reviews} audience="manager" />
      </Suspense>

      <ReviewTimeline reviews={reviews} showAiFlags />
    </Stack>
  );
}
