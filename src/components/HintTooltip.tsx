"use client";

import Box from "@mui/material/Box";
import type { SxProps, Theme } from "@mui/material/styles";
import Tooltip from "@mui/material/Tooltip";
import type { ReactNode } from "react";

/**
 * A Tooltip that is safe to use from Server Components.
 *
 * MUI's Tooltip clones its child element to attach listeners. When that child
 * element is created in a Server Component, the server-rendered HTML does not
 * match the browser's (hydration error). Here the element the Tooltip clones
 * is created on the client, and the server-provided content sits inside it.
 */
export function HintTooltip({ title, children, sx }: { title: string; children: ReactNode; sx?: SxProps<Theme> }) {
  return (
    <Tooltip title={title}>
      <Box sx={sx}>{children}</Box>
    </Tooltip>
  );
}
