"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getAuthenticatedActionContext } from "@/lib/supabase/action-context";

const deleteAccountSchema = z.object({
  confirmation: z.literal("DELETE", {
    error: "Type DELETE to confirm account deletion.",
  }),
});

export async function deleteOwnAccount(_previousState, formData) {
  const result = deleteAccountSchema.safeParse({
    confirmation: String(formData.get("confirmation") ?? ""),
  });

  if (!result.success) {
    return {
      fieldErrors: result.error.flatten().fieldErrors,
      message: "Type DELETE exactly to confirm account deletion.",
    };
  }

  const { supabase } = await getAuthenticatedActionContext();
  const { error } = await supabase.rpc("delete_current_user_account");

  if (error) {
    return {
      message: "Your account could not be deleted. Please try again.",
    };
  }

  const { error: signOutError } = await supabase.auth.signOut({
    scope: "local",
  });

  redirect(
    signOutError
      ? "/login?accountDeleted=1&sessionWarning=1"
      : "/login?accountDeleted=1",
  );
}
