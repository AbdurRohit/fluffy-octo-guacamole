import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

export function StatTile({ label, value, hint, footer }: { label: string; value: ReactNode; hint?: ReactNode; footer?: ReactNode }) {
  return (
    <Card sx={{ height: "100%" }}>
      <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
        <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1.5 }}>
          {label}
        </Typography>
        <Stack direction="row" spacing={1} sx={{ alignItems: "baseline" }}>
          <Typography variant="h4" component="div">
            {value}
          </Typography>
          {hint && (
            <Typography variant="body2" component="div" color="text.secondary">
              {hint}
            </Typography>
          )}
        </Stack>
        {footer}
      </CardContent>
    </Card>
  );
}
