"use client";

import AutoAwesomeRoundedIcon from "@mui/icons-material/AutoAwesomeRounded";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { ReviewCheck, ReviewIssue } from "@/ai/schemas";
import { DIMENSION_LABEL } from "@/lib/scores";

const ISSUE_LABEL: Record<ReviewIssue["type"], string> = {
  score_mismatch: "Score and comment disagree",
  vague: "Too vague to act on",
  personality: "Judges personality, not behaviour",
  harsh: "Harsh tone",
  no_example: "Low score without an example",
  missing_focus: "Focus item missing or unclear",
  bias: "Mentions a personal characteristic",
};

const SEVERITY_COLOR = { high: "error", medium: "warning", low: "default" } as const;

export function CheckDialog({
  open,
  check,
  saving,
  onClose,
  onUseRewrite,
  onSubmitAnyway,
}: {
  open: boolean;
  check: ReviewCheck | null;
  saving: boolean;
  onClose: () => void;
  onUseRewrite: (text: string) => void;
  onSubmitAnyway: () => void;
}) {
  if (!check) return null;
  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} maxWidth="sm" fullWidth aria-labelledby="check-title">
      <DialogTitle id="check-title" sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        <AutoAwesomeRoundedIcon color="secondary" />
        Review check: a few things to look at
      </DialogTitle>
      <DialogContent dividers>
        <Stack spacing={1.5} data-testid="check-issues">
          {check.issues.map((issue, i) => (
            <Paper key={i} variant="outlined" sx={{ p: 1.5 }}>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 0.75, flexWrap: "wrap" }} useFlexGap>
                <Chip size="small" label={issue.severity} color={SEVERITY_COLOR[issue.severity]} />
                <Typography variant="subtitle2">{ISSUE_LABEL[issue.type]}</Typography>
                {issue.dimension && <Chip size="small" variant="outlined" label={DIMENSION_LABEL[issue.dimension]} />}
              </Stack>
              {issue.quote && (
                <Typography variant="body2" sx={{ fontStyle: "italic", color: "text.secondary", mb: 0.5 }}>
                  &ldquo;{issue.quote}&rdquo;
                </Typography>
              )}
              <Typography variant="body2">{issue.explanation}</Typography>
              <Typography variant="body2" color="secondary.dark" sx={{ mt: 0.5 }}>
                Try: {issue.suggestion}
              </Typography>
            </Paper>
          ))}
          {check.suggestedComment && (
            <Box>
              <Typography variant="overline" color="text.secondary">
                Suggested rewrite (your facts, clearer wording)
              </Typography>
              <Paper variant="outlined" sx={{ p: 1.5, bgcolor: "rgba(14,140,140,0.05)", whiteSpace: "pre-wrap" }} data-testid="suggested-rewrite">
                <Typography variant="body2">{check.suggestedComment}</Typography>
              </Paper>
              {check.suggestedComment.includes("[") && (
                <Alert severity="info" sx={{ mt: 1 }}>
                  Replace the [bracketed] parts with real examples before submitting.
                </Alert>
              )}
            </Box>
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ flexWrap: "wrap", gap: 1, px: 3, py: 1.5 }}>
        <Button onClick={onSubmitAnyway} color="inherit" disabled={saving} loading={saving}>
          Submit anyway
        </Button>
        <Box sx={{ flexGrow: 1 }} />
        <Button onClick={onClose} disabled={saving}>
          Edit myself
        </Button>
        {check.suggestedComment && (
          <Button variant="contained" onClick={() => onUseRewrite(check.suggestedComment!)} disabled={saving}>
            Use rewrite
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
