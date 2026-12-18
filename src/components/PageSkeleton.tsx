import Grid from "@mui/material/Grid";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";

export function PageSkeleton() {
  return (
    <Stack spacing={3} aria-busy="true" aria-label="Loading">
      <Stack spacing={1}>
        <Skeleton variant="text" width={260} height={44} />
        <Skeleton variant="text" width={180} />
      </Stack>
      <Grid container spacing={2}>
        {[0, 1, 2, 3].map((i) => (
          <Grid key={i} size={{ xs: 12, sm: 6, md: 3 }}>
            <Skeleton variant="rounded" height={110} />
          </Grid>
        ))}
      </Grid>
      <Skeleton variant="rounded" height={280} />
      <Skeleton variant="rounded" height={360} />
    </Stack>
  );
}
