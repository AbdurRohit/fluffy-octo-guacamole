import CheckCircleOutlineRoundedIcon from "@mui/icons-material/CheckCircleOutlineRounded";
import HelpOutlineRoundedIcon from "@mui/icons-material/HelpOutlineRounded";
import RadioButtonUncheckedRoundedIcon from "@mui/icons-material/RadioButtonUncheckedRounded";
import TimelapseRoundedIcon from "@mui/icons-material/TimelapseRounded";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { Person, Review } from "@db/queries/mappers";
import { performanceSummary } from "@/ai/features";
import { HintTooltip } from "@/components/HintTooltip";
import { formatPeriod } from "@/lib/period";
import { AiCard, AiUnavailable } from "./AiCard";

const TRAJECTORY = {
  improving: { label: "Improving", color: "success" },
  steady: { label: "Steady", color: "info" },
  declining: { label: "Declining", color: "error" },
  mixed: { label: "Mixed", color: "warning" },
} as const;

const OUTCOME = {
  achieved: { icon: <CheckCircleOutlineRoundedIcon color="success" fontSize="small" />, label: "Achieved" },
  partly: { icon: <TimelapseRoundedIcon color="warning" fontSize="small" />, label: "Partly achieved" },
  not_yet: { icon: <RadioButtonUncheckedRoundedIcon color="error" fontSize="small" />, label: "Not yet" },
  unclear: { icon: <HelpOutlineRoundedIcon color="disabled" fontSize="small" />, label: "Unclear" },
} as const;

export async function SummaryCard({ employee, reviews, audience }: { employee: Person; reviews: Review[]; audience: "manager" | "employee" }) {
  const title = audience === "employee" ? "Your progress so far" : `${employee.firstName}'s progress summary`;
  const subtitle = `Summary of ${reviews.length} monthly review${reviews.length === 1 ? "" : "s"}`;
  const result = await performanceSummary({ employee, reviews, audience });

  if (result === null) {
    return (
      <AiCard title={title} subtitle={subtitle} testId="summary">
        <Typography variant="body2" color="text.secondary">
          A summary appears after two monthly reviews.
        </Typography>
      </AiCard>
    );
  }
  if (!result.ok) {
    return (
      <AiCard title={title} subtitle={subtitle} testId="summary">
        <AiUnavailable message={result.message} />
      </AiCard>
    );
  }

  const s = result.data;
  return (
    <AiCard
      title={title}
      subtitle={subtitle}
      meta={result}
      testId="summary"
      action={<Chip size="small" label={TRAJECTORY[s.trajectory].label} color={TRAJECTORY[s.trajectory].color} />}
    >
      <Stack spacing={2}>
        <Typography variant="body1">{s.overview}</Typography>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Typography variant="overline" color="success.main">
              Strengths
            </Typography>
            <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
              {s.strengths.map((x, i) => (
                <Typography component="li" variant="body2" key={i} sx={{ mb: 0.5 }}>
                  {x}
                </Typography>
              ))}
            </Box>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Typography variant="overline" color="warning.main">
              Growth areas
            </Typography>
            <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
              {s.growthAreas.map((x, i) => (
                <Typography component="li" variant="body2" key={i} sx={{ mb: 0.5 }}>
                  {x}
                </Typography>
              ))}
            </Box>
          </Grid>
        </Grid>
        {s.focusFollowThrough.length > 0 && (
          <Box>
            <Typography variant="overline" color="text.secondary">
              Did the focus items happen?
            </Typography>
            <Stack spacing={1}>
              {s.focusFollowThrough.map((f, i) => (
                <Stack key={i} direction="row" spacing={1} sx={{ alignItems: "flex-start" }}>
                  <HintTooltip title={OUTCOME[f.outcome].label} sx={{ mt: 0.25, display: "flex" }}>
                    {OUTCOME[f.outcome].icon}
                  </HintTooltip>
                  <Box>
                    <Typography variant="body2">
                      <b>{/^\d{4}-\d{2}$/.test(f.period) ? formatPeriod(f.period, "short") : f.period}:</b> {f.focusItem}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {OUTCOME[f.outcome].label}: {f.evidence}
                    </Typography>
                  </Box>
                </Stack>
              ))}
            </Stack>
          </Box>
        )}
      </Stack>
    </AiCard>
  );
}
