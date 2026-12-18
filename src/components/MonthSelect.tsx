"use client";

import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { formatPeriod } from "@/lib/period";

export function MonthSelect({ value, options }: { value: string; options: string[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  return (
    <TextField
      select
      size="small"
      label="Month"
      value={value}
      disabled={pending}
      sx={{ minWidth: 180 }}
      onChange={(e) => {
        const next = new URLSearchParams(params);
        next.set("period", e.target.value);
        startTransition(() => router.push(`${pathname}?${next.toString()}`));
      }}
      slotProps={{ htmlInput: { "data-testid": "month-select" } }}
    >
      {options.map((p) => (
        <MenuItem key={p} value={p}>
          {formatPeriod(p)}
        </MenuItem>
      ))}
    </TextField>
  );
}
