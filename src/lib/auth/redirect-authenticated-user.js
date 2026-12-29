import { redirect } from "next/navigation";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { isMissingAuthSession } from "@/lib/supabase/auth-errors.mjs";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function redirectAuthenticatedUser() {
  if (!getSupabaseConfig()) {
    return;
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();

  if (error && !isMissingAuthSession(error)) {
    throw new Error("Unable to verify your session. Please try again.");
  }

  if (data.user) {
    redirect("/dashboard");
  }
}
