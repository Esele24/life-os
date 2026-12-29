import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";
import { isMissingAuthSession } from "@/lib/supabase/auth-errors.mjs";
import { getSupabaseConfig } from "@/lib/supabase/config";

export async function proxy(request) {
  const config = getSupabaseConfig();
  if (!config) {
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const { error } = await supabase.auth.getUser();
  if (error && !isMissingAuthSession(error)) {
    throw new Error("Unable to refresh your session. Please try again.");
  }

  return response;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/profile/:path*",
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
    "/auth/callback",
  ],
};
