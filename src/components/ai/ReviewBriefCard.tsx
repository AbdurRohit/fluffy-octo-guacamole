import FlagRoundedIcon from "@mui/icons-material/FlagRounded";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { Person, Review } from "@db/queries/mappers";
import { reviewBrief } from "@/ai/features";
import { DIMENSION_LABEL } from "@/lib/scores";
import { AiCard, AiUnavailable } from "./AiCard";

const TITLE = "Before you write";
const SUBTITLE = "Brief from this person's recent reviews";

export async function ReviewBriefCard({ employee, period, reviews }: { employee: Person; period: string; reviews: Review[] }) {
  const result = await reviewBrief({ employee, period, reviews });

  if (result === null) {
    return (
      <AiCard title={TITLE} subtitle={SUBTITLE} testId="review-brief">
        <Typography variant="body2" color="text.secondary">
          This is {employee.firstName}&apos;s first review, so there is no history to brief you on yet.
        </Typography>
      </AiCard>
    );
  }
  if (!result.ok) {
    return (
      <AiCard title={TITLE} subtitle={SUBTITLE} testId="review-brief">
        <AiUnavailable message={result.message} />
      </AiCard>
    );
  }

  const brief = result.data;
  return (
    <AiCard title={TITLE} subtitle={SUBTITLE} meta={result} testId="review-brief">
      <Stack spacing={1.75}>
        <Typography variant="body1" sx={{ fontWeight: 600 }}>
          {brief.headline}
        </Typography>

        {brief.lastFocus && (
          <Box sx={{ borderLeft: 3, borderColor: "secondary.main", pl: 1.5, py: 0.5, bgcolor: "rgba(14,140,140,0.06)", borderRadius: 1 }}>
            <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
              <FlagRoundedIcon fontSize="small" color="secondary" />
              <Typography variant="overline" color="secondary.main">
                Last month&apos;s focus
              </Typography>
            </Stack>
            <Typography variant="body2" sx={{ fontStyle: "italic" }}>
              &ldquo;{brief.lastFocus.item}&rdquo;
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {brief.lastFocus.whatToCheck}
            </Typography>
          </Box>
        )}

        {brief.trends.length > 0 && (
          <Box>
            <Typography variant="overline" color="text.secondary">
              Trends
            </Typography>
            <Stack spacing={0.75}>
              {brief.trends.map((t, i) => (
                <Typography key={i} variant="body2">
                  <b>{DIMENSION_LABEL[t.dimension]}:</b> {t.note}
                </Typography>
              ))}
            </Stack>
          </Box>
        )}

        {brief.talkingPoints.length > 0 && (
          <Box>
            <Typography variant="overline" color="text.secondary">
              Talking points
            </Typography>
            <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
              {brief.talkingPoints.map((p, i) => (
                <Typography component="li" variant="body2" key={i} sx={{ mb: 0.5 }}>
                  {p}
                </Typography>
              ))}
            </Box>
          </Box>
        )}
      </Stack>
    </AiCard>
  );
}
