import { NextResponse } from "next/server";
import { getSafeRedirectPath } from "@/lib/supabase/redirects.mjs";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const next = getSafeRedirectPath(requestUrl.searchParams.get("next"));

  if (!code) {
    return NextResponse.redirect(new URL("/login?error=callback", requestUrl));
  }

  const supabase = await createSupabaseServerClient({ writeCookies: true });
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(new URL("/login?error=callback", requestUrl));
  }

  return NextResponse.redirect(new URL(next, requestUrl));
}
