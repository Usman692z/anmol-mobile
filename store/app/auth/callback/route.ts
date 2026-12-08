import { NextResponse, type NextRequest } from "next/server";
import { sessionDb } from "@/lib/supabase";

// Sign-in link from the email (the default Supabase template sends a link, not the 6-digit code).
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next") ?? "";
  const dest = next.startsWith("/") && !next.startsWith("//") ? next : "/account";
  if (code && !(await (await sessionDb()).auth.exchangeCodeForSession(code)).error) {
    return NextResponse.redirect(new URL(dest, url.origin));
  }
  return NextResponse.redirect(new URL("/login?expired=1", url.origin));
}
