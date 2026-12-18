import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { Scores } from "@db/queries/mappers";
import { DIMENSIONS, SCORE_LABELS, scoreTone } from "@/lib/scores";
import { HintTooltip } from "./HintTooltip";

const TONE_BG: Record<ReturnType<typeof scoreTone>, string> = {
  success: "success.main",
  info: "info.main",
  warning: "warning.main",
  error: "error.main",
};

/** A compact 1-5 score badge. */
export function ScoreBadge({ score, size = 28 }: { score: number; size?: number }) {
  return (
    <Box
      sx={{
        width: size,
        height: size,
        borderRadius: 1.5,
        bgcolor: TONE_BG[scoreTone(score)],
        color: "common.white",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        fontWeight: 700,
        fontSize: size * 0.5,
        flexShrink: 0,
      }}
    >
      {Number.isInteger(score) ? score : score.toFixed(1)}
    </Box>
  );
}

/** Three labelled scores in a row. */
export function ScoreChips({ scores, dense = false }: { scores: Scores; dense?: boolean }) {
  return (
    <Stack direction="row" spacing={dense ? 1.5 : 2} useFlexGap sx={{ flexWrap: "wrap" }}>
      {DIMENSIONS.map((d) => (
        <HintTooltip
          key={d.key}
          title={`${d.label}: ${scores[d.key]} – ${SCORE_LABELS[scores[d.key]]}`}
          sx={{ display: "flex", alignItems: "center", gap: 0.75 }}
        >
          <ScoreBadge score={scores[d.key]} size={dense ? 24 : 28} />
          <Typography variant={dense ? "caption" : "body2"} color="text.secondary">
            {d.short}
          </Typography>
        </HintTooltip>
      ))}
    </Stack>
  );
}
