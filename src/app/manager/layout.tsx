import type { ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { requireRole } from "@/lib/auth";

export default async function ManagerLayout({ children }: { children: ReactNode }) {
  const user = await requireRole("manager");
  return <AppShell user={{ fullName: user.fullName, jobTitle: user.jobTitle, role: user.role }}>{children}</AppShell>;
}
