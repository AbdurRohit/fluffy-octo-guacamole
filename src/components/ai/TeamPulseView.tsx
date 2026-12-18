"use client";

import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import ErrorRoundedIcon from "@mui/icons-material/ErrorRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { regenerateTeamPulseAction } from "@/actions/reviews";
import type { TeamPulse } from "@/ai/schemas";
import { AiCard } from "./AiCard";

const KIND = {
  concern: { icon: <ErrorRoundedIcon color="error" />, label: "Concern" },
  watch: { icon: <VisibilityRoundedIcon color="warning" />, label: "Watch" },
  positive: { icon: <CheckCircleRoundedIcon color="success" />, label: "Positive" },
} as const;

export function TeamPulseView({
  period,
  pulse,
  meta,
  partial,
  reviewed,
  teamSize,
}: {
  period: string;
  pulse: TeamPulse;
  meta: { model: string; cached: boolean; generatedAt: string };
  partial: boolean;
  reviewed: number;
  teamSize: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const order = { concern: 0, watch: 1, positive: 2 };
  const observations = [...pulse.observations].sort((a, b) => order[a.kind] - order[b.kind]);

  return (
    <AiCard
      title="Team pulse"
      subtitle="What changed this month and who needs attention"
      meta={meta}
      testId="team-pulse"
      action={
        <Tooltip title="Regenerate">
          <span>
            <IconButton
              size="small"
              aria-label="Regenerate team pulse"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  await regenerateTeamPulseAction(period);
                  router.refresh();
                })
              }
            >
              <RefreshRoundedIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
      }
    >
      <Stack spacing={1.5} sx={{ opacity: pending ? 0.5 : 1, transition: "opacity .2s" }}>
        {partial && (
          <Alert severity="info" variant="outlined" sx={{ py: 0 }}>
            Partial month: {reviewed} of {teamSize} reviewed so far.
          </Alert>
        )}
        <Typography variant="body1" sx={{ fontWeight: 600 }}>
          {pulse.headline}
        </Typography>
        <List dense disablePadding>
          {observations.map((o, i) => (
            <ListItem key={i} alignItems="flex-start" disableGutters sx={{ py: 0.75 }}>
              <ListItemIcon sx={{ minWidth: 34, mt: 0.25 }}>{KIND[o.kind].icon}</ListItemIcon>
              <ListItemText
                primary={o.title}
                secondary={
                  <>
                    <Box component="span" sx={{ display: "block", color: "text.secondary" }}>
                      {o.detail}
                    </Box>
                    {o.people.length > 0 && (
                      <Stack component="span" direction="row" useFlexGap spacing={0.5} sx={{ flexWrap: "wrap", mt: 0.75 }}>
                        {o.people.map((p) => (
                          <Chip key={p} component="span" label={p} size="small" variant="outlined" />
                        ))}
                      </Stack>
                    )}
                  </>
                }
                slotProps={{ primary: { variant: "subtitle2" }, secondary: { component: "div" } }}
              />
            </ListItem>
          ))}
        </List>
        {pulse.suggestedActions.length > 0 && (
          <Box sx={{ bgcolor: "rgba(11,79,124,0.05)", borderRadius: 2, p: 1.5 }}>
            <Typography variant="overline" color="primary">
              Suggested next steps
            </Typography>
            <Box component="ol" sx={{ m: 0, pl: 2.5 }}>
              {pulse.suggestedActions.map((a, i) => (
                <Typography component="li" variant="body2" key={i} sx={{ mb: 0.5 }}>
                  {a}
                </Typography>
              ))}
            </Box>
          </Box>
        )}
      </Stack>
    </AiCard>
  );
}
