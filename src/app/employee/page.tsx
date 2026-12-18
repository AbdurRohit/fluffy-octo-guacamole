import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { Metadata } from "next";
import { Suspense } from "react";
import { listReviewsForEmployee } from "@db/queries/reviews";
import { AiSkeleton } from "@/components/ai/AiCard";
import { SummaryCard } from "@/components/ai/SummaryCard";
import { EmployeeOverview } from "@/components/EmployeeOverview";
import { ReviewTimeline } from "@/components/ReviewTimeline";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "My check-ins" };

export default async function EmployeeDashboard() {
  const me = await requireRole("employee");
  const reviews = await listReviewsForEmployee(me.id);

  return (
    <Stack spacing={2.5}>
      <Box>
        <Typography variant="h4" component="h1">
          Hi {me.firstName}
        </Typography>
        <Typography color="text.secondary">Your monthly scores and your manager&apos;s feedback.</Typography>
      </Box>

      <EmployeeOverview reviews={reviews} audience="employee" />

      <Suspense fallback={<AiSkeleton title="Your progress so far" lines={5} />}>
        <SummaryCard employee={me} reviews={reviews} audience="employee" />
      </Suspense>

      <ReviewTimeline reviews={reviews} translatable preferredLanguage={me.preferredLanguage} />
    </Stack>
  );
}
