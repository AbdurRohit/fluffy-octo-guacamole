"use client";

import Box from "@mui/material/Box";
import FormHelperText from "@mui/material/FormHelperText";
import Stack from "@mui/material/Stack";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import { SCORE_LABELS, scoreTone } from "@/lib/scores";

export function ScoreInput({
  id,
  label,
  help,
  value,
  onChange,
  error,
  disabled,
}: {
  id: string;
  label: string;
  help: string;
  value: number | null;
  onChange: (v: number) => void;
  error?: string;
  disabled?: boolean;
}) {
  return (
    <Box>
      <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "baseline", mb: 0.75 }}>
        <Typography id={`${id}-label`} variant="subtitle2">
          {label}
        </Typography>
        <Typography variant="caption" color={value ? `${scoreTone(value)}.main` : "text.secondary"} sx={{ fontWeight: 600 }}>
          {value ? SCORE_LABELS[value] : "Not scored"}
        </Typography>
      </Stack>
      <ToggleButtonGroup
        exclusive
        fullWidth
        size="small"
        value={value}
        disabled={disabled}
        onChange={(_, v: number | null) => v !== null && onChange(v)}
        aria-labelledby={`${id}-label`}
        data-testid={`score-${id}`}
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <ToggleButton
            key={n}
            value={n}
            aria-label={`${label} ${n}: ${SCORE_LABELS[n]}`}
            color={scoreTone(n) === "error" ? "error" : scoreTone(n) === "warning" ? "warning" : scoreTone(n) === "success" ? "success" : "info"}
            sx={{ fontWeight: 700, py: 0.75 }}
          >
            {n}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
      <FormHelperText error={!!error}>{error ?? help}</FormHelperText>
    </Box>
  );
}
