// Fast, optimistic route guard: checks the signed session cookie only (no DB).
// Pages and Server Actions re-check the user against the database (src/lib/auth.ts).
import { NextResponse, type NextRequest } from "next/server";
import { homeFor, SESSION_COOKIE, verifySession } from "@/lib/session-token";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);
  const to = (path: string) => NextResponse.redirect(new URL(path, request.url));

  if (pathname === "/") return to(session ? homeFor(session.role) : "/login");

  if (pathname === "/login") return session ? to(homeFor(session.role)) : NextResponse.next();

  const area = pathname.startsWith("/manager") ? "manager" : pathname.startsWith("/employee") ? "employee" : null;
  if (area) {
    if (!session) {
      const login = new URL("/login", request.url);
      login.searchParams.set("next", pathname);
      return NextResponse.redirect(login);
    }
    if (session.role !== area) return to(homeFor(session.role));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login", "/manager/:path*", "/employee/:path*"],
};
