import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { LinkButton } from "@/components/LinkButton";

export default function NotFound() {
  return (
    <Box sx={{ minHeight: "60vh", display: "grid", placeItems: "center", p: 2 }}>
      <Stack spacing={2} sx={{ alignItems: "center", textAlign: "center" }}>
        <Typography variant="h5">Not found</Typography>
        <Typography color="text.secondary">This page does not exist, or you don&apos;t have access to it.</Typography>
        <LinkButton href="/" variant="contained">
          Go home
        </LinkButton>
      </Stack>
    </Box>
  );
}
