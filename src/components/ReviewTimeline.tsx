"use client";

import AutoAwesomeRoundedIcon from "@mui/icons-material/AutoAwesomeRounded";
import FlagRoundedIcon from "@mui/icons-material/FlagRounded";
import TranslateRoundedIcon from "@mui/icons-material/TranslateRounded";
import Timeline from "@mui/lab/Timeline";
import TimelineConnector from "@mui/lab/TimelineConnector";
import TimelineContent from "@mui/lab/TimelineContent";
import TimelineDot from "@mui/lab/TimelineDot";
import TimelineItem from "@mui/lab/TimelineItem";
import TimelineOppositeContent, { timelineOppositeContentClasses } from "@mui/lab/TimelineOppositeContent";
import TimelineSeparator from "@mui/lab/TimelineSeparator";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import FormControlLabel from "@mui/material/FormControlLabel";
import LinearProgress from "@mui/material/LinearProgress";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import type { LanguageCode, Review } from "@db/queries/mappers";
import { translateMyReviewsAction } from "@/actions/reviews";
import { ScoreBadge, ScoreChips } from "@/components/ScoreChips";
import { LANGUAGES } from "@/lib/languages";
import { formatPeriod } from "@/lib/period";
import { scoreTone } from "@/lib/scores";

type Translated = Record<string, { comment: string; focusItem: string | null }>;

export function ReviewTimeline({
  reviews,
  translatable = false,
  preferredLanguage = "en",
  showAiFlags = false,
}: {
  reviews: Review[];
  translatable?: boolean;
  preferredLanguage?: LanguageCode;
  showAiFlags?: boolean;
}) {
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [cache, setCache] = useState<Partial<Record<LanguageCode, Translated>>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showOriginal, setShowOriginal] = useState(false);

  const translated = language === "en" || showOriginal ? null : (cache[language] ?? null);

  async function choose(lang: LanguageCode) {
    setLanguage(lang);
    setError(null);
    setShowOriginal(false);
    if (lang === "en" || cache[lang]) return;
    setLoading(true);
    const result = await translateMyReviewsAction(lang);
    setLoading(false);
    if (result.ok) setCache((c) => ({ ...c, [lang]: result.data }));
    else {
      setError(result.message);
      setLanguage("en");
    }
  }

  const preferred = LANGUAGES.find((l) => l.code === preferredLanguage);

  return (
    <Card>
      <CardContent sx={{ p: { xs: 1.5, md: 2.5 } }}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ justifyContent: "space-between", alignItems: { sm: "center" }, mb: 1, px: 1 }}>
          <Box>
            <Typography variant="h6" component="h2">
              Feedback timeline
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {reviews.length} monthly review{reviews.length === 1 ? "" : "s"}, newest first
            </Typography>
          </Box>
          {translatable && reviews.length > 0 && (
            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              {preferred && preferred.code !== "en" && language !== preferred.code && (
                <Chip
                  icon={<TranslateRoundedIcon />}
                  label={`Read in ${preferred.native}`}
                  color="secondary"
                  variant="outlined"
                  onClick={() => choose(preferred.code)}
                  disabled={loading}
                />
              )}
              <TextField
                select
                size="small"
                label="Language"
                value={language}
                disabled={loading}
                onChange={(e) => choose(e.target.value as LanguageCode)}
                sx={{ minWidth: 150 }}
                slotProps={{ htmlInput: { "data-testid": "language-select" } }}
              >
                {LANGUAGES.map((l) => (
                  <MenuItem key={l.code} value={l.code}>
                    {l.native}
                    {l.code !== "en" ? ` · ${l.english}` : ""}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
          )}
        </Stack>

        {loading && <LinearProgress color="secondary" sx={{ mx: 1, mb: 1 }} />}
        {error && (
          <Alert severity="info" sx={{ mx: 1, mb: 1 }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}
        {language !== "en" && cache[language] && (
          <Alert
            icon={<AutoAwesomeRoundedIcon fontSize="inherit" />}
            severity="info"
            variant="outlined"
            sx={{ mx: 1, mb: 1 }}
            data-testid="translation-notice"
            action={
              <FormControlLabel
                control={<Switch size="small" checked={showOriginal} onChange={(e) => setShowOriginal(e.target.checked)} />}
                label="Original"
              />
            }
          >
            Machine-translated by AI. The English original is the official record.
          </Alert>
        )}

        {reviews.length === 0 ? (
          <Typography color="text.secondary" sx={{ p: 2 }}>
            No reviews yet. Your first monthly check-in will appear here.
          </Typography>
        ) : (
          <Timeline
            sx={{
              p: 0,
              m: 0,
              [`& .${timelineOppositeContentClasses.root}`]: { flex: 0.18, display: { xs: "none", sm: "block" }, pt: 2 },
            }}
          >
            {reviews.map((r, i) => {
              const text = translated?.[r.id];
              return (
                <TimelineItem key={r.id} data-testid="timeline-item">
                  <TimelineOppositeContent color="text.secondary">
                    <Typography variant="subtitle2" color="text.primary">
                      {formatPeriod(r.period, "short")}
                    </Typography>
                  </TimelineOppositeContent>
                  <TimelineSeparator>
                    <TimelineDot color={scoreTone(r.overall) === "error" ? "error" : scoreTone(r.overall) === "warning" ? "warning" : scoreTone(r.overall) === "success" ? "success" : "info"} />
                    {i < reviews.length - 1 && <TimelineConnector />}
                  </TimelineSeparator>
                  <TimelineContent sx={{ pb: 3, pr: 0 }}>
                    <Paper variant="outlined" sx={{ p: { xs: 1.5, md: 2 } }}>
                      <Stack direction="row" spacing={1.5} sx={{ justifyContent: "space-between", alignItems: "flex-start", mb: 1.25, flexWrap: "wrap" }} useFlexGap>
                        <Box>
                          <Typography variant="subtitle1" sx={{ lineHeight: 1.3 }}>
                            {formatPeriod(r.period)}
                          </Typography>
                          <Box sx={{ mt: 0.75 }}>
                            <ScoreChips scores={r.scores} dense />
                          </Box>
                        </Box>
                        <Tooltip title="Overall: average of the three scores">
                          <Stack sx={{ alignItems: "center" }}>
                            <ScoreBadge score={r.overall} size={40} />
                            <Typography variant="caption" color="text.secondary">
                              overall
                            </Typography>
                          </Stack>
                        </Tooltip>
                      </Stack>
                      <Typography variant="body2" sx={{ whiteSpace: "pre-wrap" }} lang={text ? language : "en"}>
                        {text?.comment ?? r.comment}
                      </Typography>
                      {r.focusItem && (
                        <Stack direction="row" spacing={1} sx={{ mt: 1.5, p: 1.25, borderRadius: 1.5, bgcolor: "rgba(14,140,140,0.07)", alignItems: "flex-start" }}>
                          <FlagRoundedIcon fontSize="small" color="secondary" sx={{ mt: 0.25 }} />
                          <Box>
                            <Typography variant="overline" color="secondary.main" sx={{ lineHeight: 1.4 }}>
                              Focus for next month
                            </Typography>
                            <Typography variant="body2" lang={text ? language : "en"}>
                              {text?.focusItem ?? r.focusItem}
                            </Typography>
                          </Box>
                        </Stack>
                      )}
                      {showAiFlags && (r.aiAssisted || r.aiCheck !== "not_run") && (
                        <Stack direction="row" spacing={0.75} sx={{ mt: 1.25 }}>
                          {r.aiAssisted && <Chip size="small" variant="outlined" label="AI-assisted draft" />}
                          {r.aiCheck === "passed" && <Chip size="small" variant="outlined" color="success" label="AI check passed" />}
                          {r.aiCheck === "overridden" && <Chip size="small" variant="outlined" color="warning" label="AI check overridden" />}
                          {r.aiCheck === "unavailable" && <Chip size="small" variant="outlined" label="AI check unavailable" />}
                        </Stack>
                      )}
                    </Paper>
                  </TimelineContent>
                </TimelineItem>
              );
            })}
          </Timeline>
        )}
      </CardContent>
    </Card>
  );
}
