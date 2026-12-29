import "server-only";

import { redirect } from "next/navigation";
import { isMissingAuthSession } from "@/lib/supabase/auth-errors.mjs";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function getAuthenticatedActionContext() {
  const supabase = await createSupabaseServerClient({ writeCookies: true });
  const { data, error } = await supabase.auth.getUser();

  if (error && !isMissingAuthSession(error)) {
    throw new Error("Unable to verify your session. Please try again.");
  }
  if (!data.user) {
    redirect("/login");
  }

  return { supabase, userId: data.user.id };
}
