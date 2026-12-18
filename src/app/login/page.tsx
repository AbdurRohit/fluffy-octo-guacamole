import AcUnitRoundedIcon from "@mui/icons-material/AcUnitRounded";
import Alert from "@mui/material/Alert";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { Metadata } from "next";
import { listDemoAccounts } from "@db/queries/users";
import { LoginForm, type DemoAccount } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  let accounts: DemoAccount[] = [];
  let dbError = false;
  try {
    accounts = await listDemoAccounts();
  } catch (error) {
    console.error("[login] could not load demo accounts", error);
    dbError = true;
  }
  // Demo convenience: show the shared demo password on the sign-in page.
  const demoPassword = process.env.DEMO_LOGIN_HINT === "false" ? null : (process.env.DEMO_PASSWORD ?? null);

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        p: 2,
        background: "radial-gradient(1200px 600px at 10% -10%, rgba(14,140,140,0.18), transparent), #F3F6F9",
      }}
    >
      <Stack spacing={3} sx={{ width: "100%", maxWidth: 440 }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", justifyContent: "center" }}>
          <Avatar variant="rounded" sx={{ bgcolor: "primary.main" }}>
            <AcUnitRoundedIcon />
          </Avatar>
          <Box>
            <Typography variant="h5" component="h1">
              Crystal People
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Monthly performance check-ins
            </Typography>
          </Box>
        </Stack>
        <Card>
          <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
            {dbError ? (
              <Alert severity="error">
                The database is not reachable. Check NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env, then run npm run
                db:push and npm run db:seed.
              </Alert>
            ) : (
              <LoginForm accounts={accounts} demoPassword={demoPassword} next={next ?? ""} />
            )}
          </CardContent>
        </Card>
      </Stack>
    </Box>
  );
}
