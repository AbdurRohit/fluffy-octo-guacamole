"use client";

import LoginRoundedIcon from "@mui/icons-material/LoginRounded";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useActionState, useState } from "react";
import { loginAction, type LoginState } from "@/actions/auth";

export type DemoAccount = { username: string; fullName: string; role: "manager" | "employee"; jobTitle: string };

export function LoginForm({ accounts, demoPassword, next }: { accounts: DemoAccount[]; demoPassword: string | null; next: string }) {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(loginAction, {});
  const [username, setUsername] = useState(state.username ?? "");
  const [password, setPassword] = useState("");

  const managers = accounts.filter((a) => a.role === "manager");
  const employees = accounts.filter((a) => a.role === "employee");

  const pick = (u: string) => {
    setUsername(u);
    if (demoPassword) setPassword(demoPassword);
  };

  return (
    <Stack spacing={2.5}>
      <Box>
        <Typography variant="h6" component="h2">
          Sign in
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Use your username. Managers score the team; employees see their own history.
        </Typography>
      </Box>

      <Box component="form" action={formAction} noValidate>
        <input type="hidden" name="next" value={next} />
        <Stack spacing={2}>
          {state.error && (
            <Alert severity="error" role="alert">
              {state.error}
            </Alert>
          )}
          <TextField
            name="username"
            label="Username"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            fullWidth
            autoFocus
          />
          <TextField
            name="password"
            label="Password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            fullWidth
          />
          <Button type="submit" variant="contained" size="large" loading={pending} startIcon={<LoginRoundedIcon />}>
            Sign in
          </Button>
        </Stack>
      </Box>

      {accounts.length > 0 && (
        <>
          <Divider>
            <Typography variant="caption" color="text.secondary">
              Demo accounts
            </Typography>
          </Divider>
          <Stack spacing={1.5}>
            {demoPassword && (
              <Typography variant="body2" color="text.secondary">
                Every demo account uses the password <b>{demoPassword}</b>. Click a name to fill the form.
              </Typography>
            )}
            <Box>
              <Typography variant="overline" color="text.secondary">
                Manager
              </Typography>
              <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap" }}>
                {managers.map((a) => (
                  <Chip key={a.username} label={`${a.fullName} · ${a.username}`} color="primary" onClick={() => pick(a.username)} />
                ))}
              </Stack>
            </Box>
            <Box>
              <Typography variant="overline" color="text.secondary">
                Employees
              </Typography>
              <Stack direction="row" useFlexGap spacing={0.75} sx={{ flexWrap: "wrap", maxHeight: 132, overflowY: "auto" }}>
                {employees.map((a) => (
                  <Chip key={a.username} size="small" variant="outlined" label={a.fullName} title={a.jobTitle} onClick={() => pick(a.username)} />
                ))}
              </Stack>
            </Box>
          </Stack>
        </>
      )}
    </Stack>
  );
}
