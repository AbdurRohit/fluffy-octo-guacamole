"use client";

import Button, { type ButtonProps } from "@mui/material/Button";
import NextLink from "next/link";

/** MUI Button that navigates with Next.js client-side routing. */
export function LinkButton({ href, ...props }: Omit<ButtonProps<typeof NextLink>, "component"> & { href: string }) {
  return <Button component={NextLink} href={href} {...props} />;
}
