"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { isMissingAuthSession } from "@/lib/supabase/auth-errors.mjs";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const emailSchema = z.string().trim().email().toLowerCase();
const passwordSchema = z.string().min(8, "Use at least 8 characters.").max(128);
const loginSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});
const signupSchema = loginSchema.extend({
  displayName: z.string().trim().max(80, "Name must be 80 characters or fewer."),
});
const profileSchema = z.object({
  displayName: z.string().trim().max(80, "Name must be 80 characters or fewer."),
  yearTheme: z
    .string()
    .trim()
    .min(1, "Enter a theme for 2027.")
    .max(80, "Use 80 characters or fewer."),
  wordForYear: z
    .string()
    .trim()
    .min(1, "Enter a word for the year.")
    .max(40, "Use 40 characters or fewer."),
  declaration: z.string().trim().max(2000, "Use 2,000 characters or fewer."),
  currencyCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, "Enter a three-letter currency code."),
});

function getValues(formData, names) {
  return Object.fromEntries(
    names.map((name) => [name, String(formData.get(name) ?? "")]),
  );
}

function getValidationState(error) {
  return {
    fieldErrors: error.flatten().fieldErrors,
    message: "Check the highlighted fields and try again.",
  };
}

function missingSupabaseState() {
  return {
    message:
      "Supabase is not configured yet. Add the required values from .env.example to .env.local, then restart the app.",
  };
}

export async function signIn(_previousState, formData) {
  const result = loginSchema.safeParse(getValues(formData, ["email", "password"]));

  if (!result.success) {
    return getValidationState(result.error);
  }

  if (!getSupabaseConfig()) {
    return missingSupabaseState();
  }

  const supabase = await createSupabaseServerClient({ writeCookies: true });
  const { error } = await supabase.auth.signInWithPassword(result.data);

  if (error) {
    return {
      message: "We couldn’t sign you in with those details. Check them and try again.",
    };
  }

  redirect("/dashboard");
}

export async function signUp(_previousState, formData) {
  const result = signupSchema.safeParse(
    getValues(formData, ["displayName", "email", "password"]),
  );

  if (!result.success) {
    return getValidationState(result.error);
  }

  const config = getSupabaseConfig();
  if (!config) {
    return missingSupabaseState();
  }

  const supabase = await createSupabaseServerClient({ writeCookies: true });
  const { data, error } = await supabase.auth.signUp({
    email: result.data.email,
    password: result.data.password,
    options: {
      data: { display_name: result.data.displayName },
      emailRedirectTo: new URL(
        "/auth/callback?next=/dashboard",
        config.siteUrl,
      ).toString(),
    },
  });

  if (error) {
    return {
      message: "We couldn’t create the account. Check your details and try again.",
    };
  }

  if (data.session) {
    redirect("/dashboard");
  }

  return {
    success:
      "Account created. Check your email for the confirmation link before signing in.",
  };
}

export async function sendPasswordReset(_previousState, formData) {
  const result = z
    .object({ email: emailSchema })
    .safeParse(getValues(formData, ["email"]));

  if (!result.success) {
    return getValidationState(result.error);
  }

  const config = getSupabaseConfig();
  if (!config) {
    return missingSupabaseState();
  }

  const supabase = await createSupabaseServerClient({ writeCookies: true });
  const { error } = await supabase.auth.resetPasswordForEmail(result.data.email, {
    redirectTo: new URL(
      "/auth/callback?next=/reset-password",
      config.siteUrl,
    ).toString(),
  });

  if (error) {
    return { message: "We couldn’t send the reset email. Please try again." };
  }

  return {
    success:
      "If an account uses that email, a password reset link is on its way.",
  };
}

export async function updatePassword(_previousState, formData) {
  const result = z
    .object({ password: passwordSchema })
    .safeParse(getValues(formData, ["password"]));

  if (!result.success) {
    return getValidationState(result.error);
  }

  if (!getSupabaseConfig()) {
    return missingSupabaseState();
  }

  const supabase = await createSupabaseServerClient({ writeCookies: true });
  const { data, error: sessionError } = await supabase.auth.getUser();

  if (sessionError && !isMissingAuthSession(sessionError)) {
    throw new Error("Unable to verify your password reset session.");
  }
  if (!data.user) {
    return {
      message: "This reset link is missing or has expired. Request a new one.",
    };
  }

  const { error } = await supabase.auth.updateUser({
    password: result.data.password,
  });

  if (error) {
    return {
      message: "We couldn’t update your password. Request a new link and try again.",
    };
  }

  redirect("/dashboard");
}

export async function saveProfile(_previousState, formData) {
  const result = profileSchema.safeParse(
    getValues(formData, [
      "displayName",
      "yearTheme",
      "wordForYear",
      "declaration",
      "currencyCode",
    ]),
  );

  if (!result.success) {
    return getValidationState(result.error);
  }

  if (!getSupabaseConfig()) {
    return missingSupabaseState();
  }

  const supabase = await createSupabaseServerClient({ writeCookies: true });
  const { data: authData, error: authError } = await supabase.auth.getUser();

  if (authError && !isMissingAuthSession(authError)) {
    throw new Error("Unable to verify your session. Please sign in again.");
  }
  if (!authData.user) {
    redirect("/login");
  }

  const { data: updatedProfile, error } = await supabase
    .from("profiles")
    .update({
      display_name: result.data.displayName,
      year_theme: result.data.yearTheme,
      word_for_year: result.data.wordForYear,
      personal_declaration: result.data.declaration,
      currency_code: result.data.currencyCode,
    })
    .eq("id", authData.user.id)
    .select("id")
    .single();

  if (error || !updatedProfile) {
    return { message: "Your profile could not be saved. Please try again." };
  }

  revalidatePath("/dashboard");
  revalidatePath("/profile");
  return { success: "Profile saved." };
}

export async function signOut() {
  if (!getSupabaseConfig()) {
    redirect("/login");
  }

  const supabase = await createSupabaseServerClient({ writeCookies: true });
  const { error } = await supabase.auth.signOut();

  if (error && !isMissingAuthSession(error)) {
    throw new Error("Unable to sign out. Please try again.");
  }

  redirect("/login");
}
