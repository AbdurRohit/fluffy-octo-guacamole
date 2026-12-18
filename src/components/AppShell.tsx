"use client";

import AcUnitRoundedIcon from "@mui/icons-material/AcUnitRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import AppBar from "@mui/material/AppBar";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Toolbar from "@mui/material/Toolbar";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import NextLink from "next/link";
import type { ReactNode } from "react";
import { logoutAction } from "@/actions/auth";

type Props = {
  user: { fullName: string; jobTitle: string; role: "manager" | "employee" };
  children: ReactNode;
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function AppShell({ user, children }: Props) {
  const home = user.role === "manager" ? "/manager" : "/employee";
  return (
    <Box sx={{ minHeight: "100vh", display: "flex", flexDirection: "column", bgcolor: "background.default" }}>
      <AppBar position="sticky" color="inherit" sx={{ borderBottom: 1, borderColor: "divider", bgcolor: "background.paper" }}>
        <Toolbar sx={{ gap: 2 }}>
          <Stack
            direction="row"
            spacing={1.25}
            sx={{ alignItems: "center", color: "inherit", textDecoration: "none" }}
            component={NextLink}
            href={home}
          >
            <Avatar sx={{ bgcolor: "primary.main", width: 34, height: 34 }} variant="rounded">
              <AcUnitRoundedIcon fontSize="small" />
            </Avatar>
            <Box>
              <Typography variant="subtitle1" sx={{ lineHeight: 1.1 }}>
                Crystal People
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1 }}>
                {user.role === "manager" ? "Manager workspace" : "My check-ins"}
              </Typography>
            </Box>
          </Stack>
          <Box sx={{ flexGrow: 1 }} />
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
            <Box sx={{ textAlign: "right", display: { xs: "none", sm: "block" } }}>
              <Typography variant="subtitle2" sx={{ lineHeight: 1.2 }} data-testid="current-user">
                {user.fullName}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {user.jobTitle}
              </Typography>
            </Box>
            <Avatar sx={{ bgcolor: "secondary.main", width: 36, height: 36, fontSize: 15 }}>{initials(user.fullName)}</Avatar>
            <form action={logoutAction}>
              <Tooltip title="Sign out">
                <IconButton type="submit" aria-label="Sign out" sx={{ display: { xs: "inline-flex", md: "none" } }}>
                  <LogoutRoundedIcon />
                </IconButton>
              </Tooltip>
              <Button type="submit" color="inherit" startIcon={<LogoutRoundedIcon />} sx={{ display: { xs: "none", md: "inline-flex" } }}>
                Sign out
              </Button>
            </form>
          </Stack>
        </Toolbar>
      </AppBar>
      <Container component="main" maxWidth="lg" sx={{ py: { xs: 2.5, md: 4 }, flexGrow: 1 }}>
        {children}
      </Container>
    </Box>
  );
}
