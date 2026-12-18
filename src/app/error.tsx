"use client";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Box sx={{ minHeight: "60vh", display: "grid", placeItems: "center", p: 2 }}>
      <Stack spacing={2} sx={{ maxWidth: 480 }}>
        <Typography variant="h5">Something went wrong</Typography>
        <Alert severity="error">
          The page could not be loaded. This is usually a temporary database or network problem.
          {error.digest ? ` (ref ${error.digest})` : ""}
        </Alert>
        <Stack direction="row" spacing={1}>
          <Button variant="contained" onClick={reset}>
            Try again
          </Button>
          <Button href="/">Home</Button>
        </Stack>
      </Stack>
    </Box>
  );
}
