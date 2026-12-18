"use client";

import { createTheme } from "@mui/material/styles";

// Cold-chain palette: deep "reefer" blue + ice teal, on a cool neutral background.
export const theme = createTheme({
  cssVariables: true,
  palette: {
    mode: "light",
    primary: { main: "#0B4F7C", light: "#3A7AA8", dark: "#063654", contrastText: "#FFFFFF" },
    secondary: { main: "#0E8C8C", contrastText: "#FFFFFF" },
    success: { main: "#2E7D4F" },
    warning: { main: "#B26A00" },
    error: { main: "#C0392B" },
    info: { main: "#1D6FA5" },
    background: { default: "#F3F6F9", paper: "#FFFFFF" },
    text: { primary: "#14212B", secondary: "#51616E" },
    divider: "#E1E7ED",
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: "var(--font-inter), system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    h4: { fontWeight: 700, letterSpacing: "-0.01em" },
    h5: { fontWeight: 700, letterSpacing: "-0.01em" },
    h6: { fontWeight: 650 },
    subtitle1: { fontWeight: 600 },
    subtitle2: { fontWeight: 600 },
    button: { textTransform: "none", fontWeight: 600 },
    overline: { fontWeight: 700, letterSpacing: "0.08em" },
  },
  components: {
    MuiCard: {
      defaultProps: { variant: "outlined" },
      styleOverrides: { root: { borderRadius: 12 } },
    },
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
    MuiAppBar: { defaultProps: { elevation: 0 } },
    MuiTooltip: { defaultProps: { arrow: true } },
    MuiTableCell: { styleOverrides: { head: { fontWeight: 700, color: "#51616E" } } },
  },
});
