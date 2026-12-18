"use client";

import AutoAwesomeRoundedIcon from "@mui/icons-material/AutoAwesomeRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { checkReviewAction, draftReviewAction, saveReviewAction } from "@/actions/reviews";
import type { ReviewCheck } from "@/ai/schemas";
import { LinkButton } from "@/components/LinkButton";
import { formatPeriod } from "@/lib/period";
import { DIMENSIONS, type DimensionKey } from "@/lib/scores";
import { CheckDialog } from "./CheckDialog";
import { ScoreInput } from "./ScoreInput";

type ScoreState = Record<DimensionKey, number | null>;

export type ReviewFormProps = {
  employee: { id: string; firstName: string };
  period: string;
  initial: { scores: ScoreState; comment: string; focusItem: string; aiAssisted: boolean; exists: boolean };
  nextPending: { id: string; fullName: string } | null;
};

type Phase = "idle" | "drafting" | "checking" | "saving";

export function ReviewForm({ employee, period, initial, nextPending }: ReviewFormProps) {
  const router = useRouter();
  const [scores, setScores] = useState<ScoreState>(initial.scores);
  const [notes, setNotes] = useState("");
  const [comment, setComment] = useState(initial.comment);
  const [focusItem, setFocusItem] = useState(initial.focusItem);
  const [aiAssisted, setAiAssisted] = useState(initial.aiAssisted);
  const [phase, setPhase] = useState<Phase>("idle");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<{ severity: "error" | "info" | "warning"; text: string } | null>(null);
  const [check, setCheck] = useState<ReviewCheck | null>(null);
  const [checkOpen, setCheckOpen] = useState(false);
  const [undo, setUndo] = useState<{ comment: string; focusItem: string } | null>(null);
  const [saved, setSaved] = useState<{ updated: boolean; aiCheck: string } | null>(null);
  const [, startTransition] = useTransition();

  const busy = phase !== "idle";
  const allScored = DIMENSIONS.every((d) => scores[d.key] !== null);
  const scoreValues = () => ({
    outputQuality: scores.outputQuality ?? 0,
    attendance: scores.attendance ?? 0,
    teamwork: scores.teamwork ?? 0,
  });

  function validateLocally(): boolean {
    const next: Record<string, string> = {};
    for (const d of DIMENSIONS) if (scores[d.key] === null) next[`scores.${d.key}`] = "Pick a score from 1 to 5";
    if (comment.trim().length < 20) next.comment = "Write at least a couple of sentences (20+ characters).";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onDraft() {
    setBanner(null);
    if (!allScored) {
      setErrors(Object.fromEntries(DIMENSIONS.filter((d) => scores[d.key] === null).map((d) => [`scores.${d.key}`, "Score this first"])));
      setBanner({ severity: "warning", text: "Set all three scores first. The draft has to match them." });
      return;
    }
    setPhase("drafting");
    const result = await draftReviewAction({ employeeId: employee.id, period, scores: scoreValues(), notes });
    setPhase("idle");
    if (!result.ok) {
      setBanner({ severity: "info", text: result.message });
      return;
    }
    setUndo({ comment, focusItem });
    setComment(result.data.comment);
    setFocusItem(result.data.focusItem);
    setAiAssisted(true);
    setErrors({});
  }

  async function save(aiCheck: "passed" | "overridden" | "unavailable") {
    setPhase("saving");
    const result = await saveReviewAction({
      employeeId: employee.id,
      period,
      scores: scoreValues(),
      comment,
      focusItem,
      aiAssisted,
      aiCheck,
    });
    setPhase("idle");
    if (!result.ok) {
      setErrors("fieldErrors" in result && result.fieldErrors ? result.fieldErrors : {});
      setBanner({ severity: "error", text: result.message });
      setCheckOpen(false);
      return;
    }
    setCheckOpen(false);
    setSaved({ updated: result.updated, aiCheck });
    startTransition(() => router.refresh());
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBanner(null);
    if (!validateLocally()) return;
    setPhase("checking");
    const result = await checkReviewAction({ employeeId: employee.id, period, scores: scoreValues(), comment, focusItem: focusItem || null });
    if (!result.ok) {
      if (result.reason === "forbidden" || result.reason === "invalid_input") {
        setPhase("idle");
        setBanner({ severity: "error", text: result.message });
        return;
      }
      // AI is down: never block the manager. Save and record that no check ran.
      await save("unavailable");
      return;
    }
    if (result.data.verdict === "ready") {
      setCheck(result.data);
      await save("passed");
      return;
    }
    setPhase("idle");
    setCheck(result.data);
    setCheckOpen(true);
  }

  if (saved) {
    return (
      <Card data-testid="review-saved">
        <CardContent sx={{ p: 3 }}>
          <Stack spacing={2} sx={{ alignItems: "flex-start" }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              <CheckCircleRoundedIcon color="success" />
              <Typography variant="h6">
                Review {saved.updated ? "updated" : "submitted"} for {employee.firstName}
              </Typography>
            </Stack>
            <Typography color="text.secondary">
              {formatPeriod(period)}.{" "}
              {saved.aiCheck === "passed" && "The AI check found nothing that needs changing."}
              {saved.aiCheck === "overridden" && "Submitted without applying the AI check's suggestions."}
              {saved.aiCheck === "unavailable" && "The AI check was unavailable, so the review was saved without it."}{" "}
              {employee.firstName} can see it on their timeline now.
            </Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
              {nextPending && (
                <LinkButton href={`/manager/review/${nextPending.id}?period=${period}`} variant="contained">
                  Next: review {nextPending.fullName}
                </LinkButton>
              )}
              <LinkButton href={`/manager?period=${period}`} variant={nextPending ? "outlined" : "contained"}>
                Back to team
              </LinkButton>
              <Button onClick={() => setSaved(null)}>Keep editing</Button>
            </Stack>
          </Stack>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card component="form" onSubmit={onSubmit} noValidate data-testid="review-form">
      <CardContent sx={{ p: { xs: 2, md: 3 } }}>
        <Stack spacing={2.5}>
          <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}>
            <Typography variant="h6" component="h2">
              {formatPeriod(period)} review
            </Typography>
            {initial.exists && <Chip size="small" label="Editing submitted review" color="info" variant="outlined" />}
          </Stack>

          {banner && (
            <Alert severity={banner.severity} onClose={() => setBanner(null)}>
              {banner.text}
            </Alert>
          )}

          <Stack spacing={2}>
            {DIMENSIONS.map((d) => (
              <ScoreInput
                key={d.key}
                id={d.key}
                label={d.label}
                help={d.help}
                value={scores[d.key]}
                disabled={busy}
                error={errors[`scores.${d.key}`]}
                onChange={(v) => setScores((s) => ({ ...s, [d.key]: v }))}
              />
            ))}
          </Stack>

          <Divider />

          <Box>
            <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
              Your rough notes <Typography component="span" variant="caption" color="text.secondary">(not saved, only used for the AI draft)</Typography>
            </Typography>
            <TextField
              multiline
              minRows={2}
              fullWidth
              placeholder="e.g. late 3 times early in the month, fixed the freezer alarm issue on 12th, helped train the new loader"
              value={notes}
              disabled={busy}
              onChange={(e) => setNotes(e.target.value)}
              slotProps={{ htmlInput: { maxLength: 2000, "data-testid": "notes" } }}
            />
            <Stack direction="row" spacing={1} sx={{ mt: 1, alignItems: "center" }}>
              <Button
                variant="outlined"
                color="secondary"
                startIcon={<AutoAwesomeRoundedIcon />}
                onClick={onDraft}
                loading={phase === "drafting"}
                loadingPosition="start"
                disabled={busy}
                data-testid="draft-button"
                sx={{ flexShrink: 0, whiteSpace: "nowrap" }}
              >
                {phase === "drafting" ? "Drafting…" : "Draft with AI"}
              </Button>
              <Typography variant="caption" color="text.secondary">
                Uses your scores, notes and {employee.firstName}&apos;s last reviews. You edit before submitting.
              </Typography>
            </Stack>
          </Box>

          <TextField
            label="Comment for the employee"
            multiline
            minRows={5}
            fullWidth
            required
            value={comment}
            disabled={busy}
            onChange={(e) => setComment(e.target.value)}
            error={!!errors.comment}
            helperText={errors.comment ?? `${comment.trim().length} characters. Be specific: what happened, why it mattered, what next.`}
            slotProps={{ htmlInput: { maxLength: 4000, "data-testid": "comment" } }}
          />

          <TextField
            label="Focus for next month"
            fullWidth
            value={focusItem}
            disabled={busy}
            onChange={(e) => setFocusItem(e.target.value)}
            error={!!errors.focusItem}
            helperText={errors.focusItem ?? "One concrete, checkable goal. Next month's review follows up on it."}
            slotProps={{ htmlInput: { maxLength: 500, "data-testid": "focus-item" } }}
          />

          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ alignItems: { sm: "center" }, justifyContent: "space-between" }}>
            <Typography variant="caption" color="text.secondary">
              On submit, AI checks that the comment matches the scores and is specific and fair. You can always submit anyway.
            </Typography>
            <Button
              type="submit"
              variant="contained"
              size="large"
              endIcon={<SendRoundedIcon />}
              loading={phase === "checking" || phase === "saving"}
              loadingPosition="end"
              disabled={busy}
              data-testid="submit-review"
              sx={{ flexShrink: 0 }}
            >
              {phase === "checking" ? "Checking…" : phase === "saving" ? "Saving…" : initial.exists ? "Update review" : "Submit review"}
            </Button>
          </Stack>
        </Stack>
      </CardContent>

      <CheckDialog
        open={checkOpen}
        check={check}
        saving={phase === "saving"}
        onClose={() => setCheckOpen(false)}
        onUseRewrite={(text) => {
          setUndo({ comment, focusItem });
          setComment(text);
          setAiAssisted(true);
          setCheckOpen(false);
        }}
        onSubmitAnyway={() => save("overridden")}
      />

      <Snackbar
        open={!!undo}
        autoHideDuration={8000}
        onClose={() => setUndo(null)}
        message="AI text inserted. Review and edit it before submitting."
        action={
          <Button
            color="secondary"
            size="small"
            onClick={() => {
              if (undo) {
                setComment(undo.comment);
                setFocusItem(undo.focusItem);
              }
              setUndo(null);
            }}
          >
            Undo
          </Button>
        }
      />
    </Card>
  );
}
