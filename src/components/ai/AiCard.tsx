import AutoAwesomeRoundedIcon from "@mui/icons-material/AutoAwesomeRounded";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

/** Frame for every AI output: clearly labelled, with source and freshness. */
export function AiCard({
  title,
  subtitle,
  children,
  action,
  meta,
  testId,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  action?: ReactNode;
  meta?: { model: string; cached: boolean; generatedAt: string } | null;
  testId?: string;
}) {
  return (
    <Card
      data-testid={testId}
      sx={{
        borderColor: "rgba(14,140,140,0.35)",
        background: "linear-gradient(180deg, rgba(14,140,140,0.06) 0%, rgba(255,255,255,1) 120px)",
      }}
    >
      <CardContent sx={{ p: { xs: 2, md: 2.5 }, "&:last-child": { pb: { xs: 2, md: 2.5 } } }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 1.5 }}>
          <AutoAwesomeRoundedIcon sx={{ color: "secondary.main" }} fontSize="small" />
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography variant="subtitle1" sx={{ lineHeight: 1.25 }}>
              {title}
            </Typography>
            {subtitle && (
              <Typography variant="caption" color="text.secondary">
                {subtitle}
              </Typography>
            )}
          </Box>
          <Chip label="AI" size="small" color="secondary" variant="outlined" />
          {action}
        </Stack>
        {children}
        {meta && (
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1.5 }}>
            AI-generated with {meta.model}
            {meta.cached ? " · saved " : " · "}
            {new Date(meta.generatedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })}. Check it against your own
            judgement.
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}

export function AiUnavailable({ message }: { message: string }) {
  return (
    <Alert severity="info" variant="outlined" sx={{ bgcolor: "background.paper" }}>
      {message} Everything else keeps working without it.
    </Alert>
  );
}

export function AiSkeleton({ title, lines = 4 }: { title: string; lines?: number }) {
  return (
    <AiCard title={title} subtitle="Thinking…">
      <Stack spacing={1}>
        {Array.from({ length: lines }, (_, i) => (
          <Skeleton key={i} variant="text" width={`${90 - i * 12}%`} />
        ))}
      </Stack>
    </AiCard>
  );
}
