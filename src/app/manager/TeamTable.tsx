"use client";

import ArrowDownwardRoundedIcon from "@mui/icons-material/ArrowDownwardRounded";
import ArrowUpwardRoundedIcon from "@mui/icons-material/ArrowUpwardRounded";
import EditNoteRoundedIcon from "@mui/icons-material/EditNoteRounded";
import RateReviewRoundedIcon from "@mui/icons-material/RateReviewRounded";
import RemoveRoundedIcon from "@mui/icons-material/RemoveRounded";
import TrendingDownRoundedIcon from "@mui/icons-material/TrendingDownRounded";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Chip from "@mui/material/Chip";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Tabs from "@mui/material/Tabs";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import NextLink from "next/link";
import { useState } from "react";
import type { Scores } from "@db/queries/mappers";
import { LinkButton } from "@/components/LinkButton";
import { ScoreBadge, ScoreChips } from "@/components/ScoreChips";
import { DIMENSION_LABEL, type DimensionKey } from "@/lib/scores";

export type TeamRow = {
  id: string;
  fullName: string;
  jobTitle: string;
  review: { scores: Scores; overall: number } | null;
  previousOverall: number | null;
  declining: DimensionKey[];
};

function Delta({ current, previous }: { current: number; previous: number | null }) {
  if (previous === null) return null;
  const d = Math.round((current - previous) * 10) / 10;
  const icon =
    d > 0 ? <ArrowUpwardRoundedIcon fontSize="inherit" /> : d < 0 ? <ArrowDownwardRoundedIcon fontSize="inherit" /> : <RemoveRoundedIcon fontSize="inherit" />;
  const color = d > 0 ? "success.main" : d < 0 ? "error.main" : "text.secondary";
  return (
    <Tooltip title={`Previous review: ${previous.toFixed(1)}`}>
      <Stack direction="row" spacing={0.25} sx={{ alignItems: "center", color, fontSize: 13, fontWeight: 600 }}>
        {icon}
        <span>{d === 0 ? "0" : Math.abs(d).toFixed(1)}</span>
      </Stack>
    </Tooltip>
  );
}

export function TeamTable({ rows, period }: { rows: TeamRow[]; period: string }) {
  const [filter, setFilter] = useState<"all" | "pending" | "done">("all");
  const pendingCount = rows.filter((r) => !r.review).length;
  const shown = rows.filter((r) => (filter === "all" ? true : filter === "pending" ? !r.review : !!r.review));

  return (
    <Card>
      <Stack direction={{ xs: "column", sm: "row" }} sx={{ px: 2, pt: 1, alignItems: { sm: "center" }, justifyContent: "space-between" }}>
        <Typography variant="h6" component="h2" sx={{ pt: 1 }}>
          Team check-ins
        </Typography>
        <Tabs value={filter} onChange={(_, v) => setFilter(v)} aria-label="Filter team">
          <Tab value="all" label={`All (${rows.length})`} />
          <Tab value="pending" label={`To review (${pendingCount})`} />
          <Tab value="done" label={`Done (${rows.length - pendingCount})`} />
        </Tabs>
      </Stack>
      <TableContainer>
        <Table size="small" aria-label="Team check-ins">
          <TableHead>
            <TableRow>
              <TableCell>Employee</TableCell>
              <TableCell>Status</TableCell>
              <TableCell sx={{ display: { xs: "none", md: "table-cell" } }}>Scores</TableCell>
              <TableCell align="center">Overall</TableCell>
              <TableCell align="right">Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {shown.map((r) => (
              <TableRow key={r.id} hover data-testid={`team-row-${r.id}`}>
                <TableCell>
                  <Link component={NextLink} href={`/manager/employees/${r.id}`} underline="hover" sx={{ fontWeight: 600, color: "text.primary" }}>
                    {r.fullName}
                  </Link>
                  <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                    {r.jobTitle}
                  </Typography>
                  {r.declining.length > 0 && (
                    <Tooltip title={`Declining over recent reviews: ${r.declining.map((d) => DIMENSION_LABEL[d]).join(", ")}`}>
                      <Chip
                        icon={<TrendingDownRoundedIcon />}
                        label={`${r.declining.map((d) => DIMENSION_LABEL[d]).join(", ")} declining`}
                        size="small"
                        color="warning"
                        variant="outlined"
                        sx={{ mt: 0.5 }}
                      />
                    </Tooltip>
                  )}
                </TableCell>
                <TableCell>
                  {r.review ? <Chip label="Reviewed" size="small" color="success" variant="outlined" /> : <Chip label="To review" size="small" color="warning" />}
                </TableCell>
                <TableCell sx={{ display: { xs: "none", md: "table-cell" } }}>
                  {r.review ? <ScoreChips scores={r.review.scores} dense /> : <Typography color="text.disabled">–</Typography>}
                </TableCell>
                <TableCell align="center">
                  {r.review ? (
                    <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "center" }}>
                      <ScoreBadge score={r.review.overall} size={30} />
                      <Delta current={r.review.overall} previous={r.previousOverall} />
                    </Stack>
                  ) : (
                    <Typography color="text.disabled">–</Typography>
                  )}
                </TableCell>
                <TableCell align="right">
                  <LinkButton
                    href={`/manager/review/${r.id}?period=${period}`}
                    size="small"
                    variant={r.review ? "text" : "contained"}
                    startIcon={r.review ? <EditNoteRoundedIcon /> : <RateReviewRoundedIcon />}
                  >
                    {r.review ? "Edit" : "Review"}
                  </LinkButton>
                </TableCell>
              </TableRow>
            ))}
            {shown.length === 0 && (
              <TableRow>
                <TableCell colSpan={5}>
                  <Box sx={{ py: 3, textAlign: "center", color: "text.secondary" }}>Nothing here.</Box>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Card>
  );
}
